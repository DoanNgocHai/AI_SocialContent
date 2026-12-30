FROM node:24.24.0-bookworm-slim AS runtime
ENV NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && npm install -g pnpm@10.34.10
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/
COPY packages/database/package.json packages/database/
COPY packages/contracts/package.json packages/contracts/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
USER node

# Only the render worker needs the offline word aligner.
FROM python:3.11-slim-bookworm AS speech-tools
RUN pip install --disable-pip-version-check --no-cache-dir --only-binary=:all: \
    faster-whisper==1.2.1 ctranslate2==4.9.5 tokenizers==0.23.3 numpy==2.4.3

FROM runtime AS karaoke
COPY --from=speech-tools /usr/local/lib/python3.11 /usr/local/lib/python3.11
COPY --from=speech-tools /usr/local/lib/libpython3.11.so.1.0 /usr/local/lib/
COPY --from=speech-tools /usr/local/bin/python3.11 /usr/local/bin/
ENV HF_HUB_OFFLINE=1
COPY scripts/word-subtitles.py /app/scripts/word-subtitles.py

FROM runtime AS default
