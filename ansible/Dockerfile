FROM docker:29-cli AS cli
FROM python:3.13-slim
COPY --from=cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=cli /usr/local/libexec/docker/cli-plugins/ /usr/local/libexec/docker/cli-plugins/
RUN pip install --no-cache-dir ansible-core==2.19.14
WORKDIR /work
ENTRYPOINT ["ansible-playbook", "-i", "localhost,", "-c", "local"]
