#!/bin/sh
# Make the animated tour in docs/assets/demo/ (AVIF, with WebP for older browsers).
# It drives the real pages against a new, empty emulator, so none of your own scripts show.
# Needs the setup from README.md, plus Chrome, Node 22+, ffmpeg with SVT-AV1 and img2webp.
# Stop your own emulator first: docker stop awtrix-emulator
set -eu
cd "$(dirname "$0")/.."

name=awtrix-screencast
work=$(mktemp -d)
server=""
emulator=""
cleanup() {
  [ -z "$server" ] || kill "$server" 2>/dev/null || true
  [ -z "$emulator" ] || docker rm -f "$name" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT INT TERM

for tool in docker node ffmpeg img2webp python3 curl; do
  command -v "$tool" >/dev/null || { echo "$tool not found" >&2; exit 1; }
done
if curl -s -o /dev/null http://127.0.0.1:8080 || curl -s -o /dev/null http://127.0.0.1:8081; then
  echo "Ports 8080 and 8081 must be free. Stop your emulator and serve.py first." >&2
  exit 1
fi

docker run -d --name "$name" -p 127.0.0.1:8080:8080 \
  -v "$PWD/awtrix-ng":/repo:ro --tmpfs /data -w /repo awtrix-linux-dev \
  ./build/host/awtrix-linux --data /data --port 8080 --width 32 --height 8 \
  --webui /repo/webui/index.html --lan --listen 0.0.0.0 >/dev/null
emulator=yes
python3 serve.py >/dev/null &
server=$!

tries=0
until curl -sf -o /dev/null http://127.0.0.1:8081/api/v1/apps; do
  tries=$((tries + 1))
  [ "$tries" -lt 60 ] || { echo "The emulator did not start." >&2; exit 1; }
  sleep 0.5
done

node scripts/screencast.mjs "$work"

out=docs/assets/demo
mkdir -p "$out"
ffmpeg -hide_banner -loglevel error -y -framerate 5 -i "$work/f%04d.png" \
  -vf scale=960:-2 -c:v libsvtav1 -preset 4 -crf 35 -pix_fmt yuv420p "$out/tour.avif"
img2webp -loop 0 -d 200 -lossy -q 75 -m 6 "$work"/f*.png -o "$work/full.webp" >/dev/null
cp "$work/full.webp" "$out/tour.webp"
ls -l "$out"
