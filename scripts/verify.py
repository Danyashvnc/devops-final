import json
import re
import time
from urllib.parse import urlencode
from urllib.request import urlopen

APP = "http://127.0.0.1:3000"
PROMETHEUS = "http://127.0.0.1:9090"
GRAFANA = "http://127.0.0.1:3001"


def get(url):
    with urlopen(url, timeout=5) as response:
        return response.headers, response.read().decode()


def check(name, probe):
    deadline = time.monotonic() + 60
    while True:
        try:
            result = probe()
            print(f"{name}  {result}", flush=True)
            return
        except (AssertionError, OSError, ValueError, KeyError, IndexError):
            if time.monotonic() >= deadline:
                raise
            time.sleep(2)


def root():
    _, body = get(APP + "/")
    assert body == "DevOps Final Project", body
    return body


def health():
    _, body = get(APP + "/health")
    assert json.loads(body) == {"status": "ok"}, body
    return body


def metrics():
    headers, body = get(APP + "/metrics")
    assert "version=0.0.4" in headers["Content-Type"], headers
    assert "# TYPE http_requests_total counter" in body
    runtime = re.search(r"^nodejs_version_info\{.*$", body, re.M)
    labels = ('method="GET"', 'route="/"', 'status_code="200"')
    samples = (line for line in body.splitlines() if line.startswith("http_requests_total{"))
    count = next((line for line in samples if all(label in line for label in labels)), None)
    assert runtime and count and float(count.rsplit(" ", 1)[1]) >= 1
    return f"{headers['Content-Type']}\n  {runtime[0]}\n  {count}"


def target():
    _, body = get(PROMETHEUS + "/api/v1/targets")
    targets = json.loads(body)["data"]["activeTargets"]
    app = next((item for item in targets if item["labels"]["job"] == "app"), None)
    assert app and app["health"] == "up", app
    return f"{app['scrapeUrl']}  {app['health'].upper()}"


def grafana():
    _, body = get(GRAFANA + "/api/health")
    info = json.loads(body)
    assert info["database"] == "ok", info
    query = 'up{job="app"}'
    params = urlencode({"query": query})
    _, body = get(f"{GRAFANA}/api/datasources/proxy/uid/prometheus/api/v1/query?{params}")
    rows = json.loads(body)["data"]["result"]
    assert len(rows) == 1 and rows[0]["value"][1] == "1", rows
    return f"v{info['version']}  database=ok  Prometheus via Grafana: {query} = {rows[0]['value'][1]}"


if __name__ == "__main__":
    for label, probe in [("GET /", root), ("GET /health", health), ("GET /metrics", metrics),
                         ("Prometheus target", target), ("Grafana :3001", grafana)]:
        check(label, probe)
