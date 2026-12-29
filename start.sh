#!/bin/sh
# Start the AWTRIX NG emulator (32x8) on http://127.0.0.1:8080
cd "$(dirname "$0")/awtrix-ng" || exit 1
docker start awtrix-emulator 2>/dev/null && exit 0
# A data volume from an older image belongs to root: hand it to the image's user.
docker run --rm -u root -v awtrix-emulator-data:/data awtrix-linux-dev chown -R awtrix:awtrix /data || exit 1
docker run -d --name awtrix-emulator -p 127.0.0.1:8080:8080 \
  -v "$PWD":/repo:ro -v awtrix-emulator-data:/data -w /repo awtrix-linux-dev \
  ./build/host/awtrix-linux --data /data --port 8080 --width 32 --height 8 \
  --webui /repo/webui/index.html --lan --listen 0.0.0.0
