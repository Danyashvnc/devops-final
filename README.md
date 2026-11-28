# DevOps Final Project

HTTP-сервис на Node.js 20. Маршрут `/metrics` отдаёт стандартные метрики `prom-client` и счётчик HTTP-запросов.

## Локальный запуск

Для запуска трёх сервисов нужен Docker с плагином Compose. Команды выполняются из корня репозитория.

```sh
docker compose up -d
docker compose ps
```

| Адрес | Что возвращает |
| --- | --- |
| [GET /](http://localhost:3000/) | Текст `DevOps Final Project` |
| [GET /health](http://localhost:3000/health) | JSON `{"status":"ok"}` |
| [GET /metrics](http://localhost:3000/metrics) | Метрики процесса и Node.js, а также счётчик завершённых запросов `http_requests_total` с метками `method`, `route` и `status_code` |

Prometheus опрашивает `app:3000/metrics` каждые 5 секунд. Grafana использует Prometheus как источник данных и показывает доступность приложения, число успешных запросов к главной странице и частоту запросов по маршрутам. [Цели Prometheus](http://localhost:9090/targets) · [Дашборд Grafana](http://localhost:3001/d/devops-final)

Проверка стека — `python3 scripts/verify.py` в Linux или `python scripts/verify.py` в Windows. Скрипт обращается ко всем трём маршрутам и проверяет цель в Prometheus. Затем через Grafana выполняет запрос `up{job="app"}`. Значение `1` означает, что последний сбор метрик прошёл успешно.

## Тесты

В CI тесты выполняются на Node.js 20.

```sh
npm ci
npm run lint
npm test
```

Четыре теста проверяют HTTP-ответы и счётчик запросов. Пятый подключается к PostgreSQL и проверяет, что основная версия сервера — 16. Локально этот тест пропускается, если не задана `DATABASE_URL`. В GitHub Actions задача `test` запускает для него контейнер `postgres:16-alpine`.

## Ansible

Плейбук работает на `localhost` с правами root и поддерживает установку Docker в Debian и Ubuntu. Он копирует конфигурацию в `/opt/devops-final`, а при сборке из исходников — и файлы приложения. Затем запускает Compose и ждёт статуса `healthy` у всех трёх сервисов. Для запуска в Linux нужны Python 3 и Ansible Core.

```sh
ansible-playbook -i localhost, -c local deploy.yml
```

Если для sudo нужен пароль, у `ansible-playbook` есть флаг `--ask-become-pass`. На Windows скрипт PowerShell запускает тот же плейбук в Linux-контейнере Docker Desktop.

```powershell
.\ansible\deploy-desktop.ps1
```

По умолчанию плейбук собирает приложение из исходников. После публикации образа в GHCR его можно развернуть с параметром `-e app_image=ghcr.io/danyashvnc/devops-final:latest`. В PowerShell этому соответствует `-AppImage ghcr.io/danyashvnc/devops-final:latest`. Для конкретной версии тегом служит полный SHA коммита.

## GitHub Actions и публикация

Проверки запускаются при push в `develop` или `main` и для PR в эти ветки. После успешного `lint` запускается `test`. Для слияния в `main` нужны обе проверки и ветка PR, обновлённая относительно `main`.

`build-and-push` запускается только при push в `main` после успешных тестов. Задача собирает образ `ghcr.io/danyashvnc/devops-final`, публикует его с тегами `latest` и полным SHA коммита и проверяет, что у обоих тегов совпадает digest. [Конфигурация workflow](.github/workflows/ci-cd.yml) · [Запуски в GitHub Actions](https://github.com/Danyashvnc/devops-final/actions)

## Результаты локальных проверок

| Проверка | Результат | Файлы |
| --- | --- | --- |
| Docker Compose | Все три контейнера получили статус `healthy` | [Вывод команд](evidence/stack.txt) · [Скриншот](evidence/01-app-compose.png) |
| Мониторинг | Цель `app` в состоянии `UP`, Grafana получила `up{job="app"} = 1` | [Prometheus](evidence/02-prometheus.png) · [Grafana](evidence/03-grafana.png) |
| Ansible | Первый запуск — `changed=4`, повторный — `changed=0`. Оба завершились с `failed=0` | [Лог](evidence/ansible.txt) · [Скриншот лога](evidence/04-ansible.png) · [Установка Docker в Debian](evidence/docker-install.txt) |
| Локальный прогон CI | ESLint и все 5 тестов прошли на Node.js 20 с PostgreSQL 16 | [Лог](evidence/ci-local.txt) · [Скриншот лога](evidence/05-ci-local.png) |
