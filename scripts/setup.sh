#!/bin/sh
# Get the firmware release named in FIRMWARE_VERSION, build it and start the emulator.
# Run it for the first set up, and again when FIRMWARE_VERSION or the Dockerfile changes.
# Saved scripts, icons and settings are kept. Needs Docker and Git.
set -eu
cd "$(dirname "$0")/.."

version=$(tr -d '\r\n' < FIRMWARE_VERSION)
echo "$version" | grep -qE '^v[0-9]+\.[0-9]+\.[0-9]+$' || { echo "FIRMWARE_VERSION '$version' is not vMAJOR.MINOR.PATCH" >&2; exit 1; }

[ -d awtrix-ng ] || git clone https://github.com/Blueforcer/awtrix-ng
git -C awtrix-ng rev-parse -q --verify "refs/tags/$version" >/dev/null || git -C awtrix-ng fetch --tags origin
git -C awtrix-ng checkout -q "refs/tags/$version"

docker build -t awtrix-linux-dev - < Dockerfile
# Built as you, so the files in awtrix-ng/ stay yours. --fresh: forget paths from an older image.
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD/awtrix-ng":/repo -w /repo awtrix-linux-dev \
  bash -c "pio pkg install -e native && cmake --preset host --fresh && cmake --build --preset host --target awtrix-linux"

# The old container still uses the old image.
docker rm -f awtrix-emulator >/dev/null 2>&1 || true
./start.sh
echo "Emulator $version is running. Now: python3 serve.py"
