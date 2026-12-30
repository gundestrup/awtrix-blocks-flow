FROM ubuntu:26.04
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential cmake ninja-build libssl-dev liblzma-dev libjpeg-turbo8-dev \
    openssl python3 python3-pip python3-venv git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/pio && /opt/pio/bin/pip install --no-cache-dir platformio
ENV PATH=/opt/pio/bin:$PATH
# Run as an ordinary user. /data exists and is theirs, so a new data volume is too.
RUN useradd --create-home awtrix && mkdir /data && chown awtrix:awtrix /data
USER awtrix
WORKDIR /repo
