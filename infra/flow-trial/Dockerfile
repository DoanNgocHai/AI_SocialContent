FROM python:3.11-slim-bookworm@sha256:239247b4474bd06f64928957080b8b3f0e6b889288c1d1c9cbe77ad489628254
ENV PIP_DISABLE_PIP_VERSION_CHECK=1 PYTHONDONTWRITEBYTECODE=1
RUN echo "pip==26.3.1 --hash=sha256:5a08f47025d7d2502ca1434017098ba9ad26ab253cbfde8065aa4accc0d22afb" | python -m pip install --only-binary=:all: --no-cache-dir --require-hashes -r /dev/stdin
COPY requirements.txt /locked.txt
RUN python -m pip install --only-binary=:all: --no-cache-dir --require-hashes -r /locked.txt && python -m pip check
RUN python -m pip uninstall -y setuptools wheel packaging && python -m pip check
USER 65534:65534
WORKDIR /tmp
ENV HOME=/tmp/home GFLOW_CLI_HOME=/tmp/home/gflow GFLOW_CLI_TELEMETRY=0 DO_NOT_TRACK=1 GFLOW_CLI_UPDATE_CHECK=0 GFLOW_CLI_HISTORY_PROMPTS=redacted GFLOW_CLI_MAX_CREDITS=0
ENTRYPOINT ["gflow"]
