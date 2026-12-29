#!/usr/bin/env python3
"""Check that serve.py and the running emulator still work together.

Start the emulator first (./start.sh). Uses serve.py on its usual port, or starts it.
"""
import functools
import http.server
import json
import os
import sys
import threading
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import serve  # noqa: E402

BASE = f"http://127.0.0.1:{serve.PORT}/api/v1/"  # NOSONAR: this computer only
NAME = "smoke-test"
# A few of the calls the editor and the blocks page write.
SCRIPT = """class Smoke
  def draw()
    clear()
    font("small")
    text(1, 6, "OK", 0x00FF00)
    rect_fill(20, 0, 4, 4, 0xFF0000)
    pixel(31, 7, 0x0000FF)
  end
end
return Smoke()
"""


def ask(method, path, body=None, kind="application/json"):
    headers = {"Content-Type": kind} if body else {}
    request = urllib.request.Request(BASE + path, data=body, method=method, headers=headers)
    # BASE is a fixed http address on this computer.
    # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected
    with urllib.request.urlopen(request, timeout=10) as reply:  # nosec B310
        data = reply.read()
    return data.decode() if path.startswith("apps/script/") and method == "GET" else json.loads(data or "{}")


def wait_for_emulator():
    for _ in range(60):
        try:
            return ask("GET", "device")
        except OSError:
            time.sleep(1)
    sys.exit("The emulator does not answer. Start it with ./start.sh")


def start_server():
    handler = functools.partial(serve.Handler, directory=os.path.join(ROOT, "web"))
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", serve.PORT), handler)
    except OSError:
        return  # serve.py is already running
    threading.Thread(target=server.serve_forever, daemon=True).start()


def check(condition, what):
    print(("ok   " if condition else "FAIL ") + what)
    if not condition:
        sys.exit(1)


def main():
    start_server()
    device = wait_for_emulator()
    with open(os.path.join(ROOT, "FIRMWARE_VERSION"), encoding="utf-8") as file:
        wanted = file.read().strip().lstrip("v")
    check(device.get("version") == wanted, f"firmware is {wanted} (the emulator says {device.get('version')})")

    saved = ask("PUT", "apps/script/" + NAME, SCRIPT.encode(), "text/plain")
    try:
        check(not saved.get("error"), f"script is accepted {saved.get('error') or ''}")
        ask("PUT", "apps/active", json.dumps({"name": NAME, "fast": True}).encode())
        time.sleep(1)
        screen = ask("GET", "display/screen")
        width, pixels = screen["width"], screen["pixels"]
        check((width, screen["height"]) == (32, 8), "panel is 32x8")
        check(pixels[2] == 0 and pixels[20] == 0xFF0000 and pixels[7 * width + 31] == 0x0000FF,
              "box and pixel are drawn where asked")
        check(0x00FF00 in pixels, "text is drawn")
        check(ask("GET", "apps/script/" + NAME) == SCRIPT, "script reads back")
        check(any(app["name"] == NAME for app in ask("GET", "apps")), "script is listed")
        check("files" in ask("GET", "files?dir=%2FICONS"), "icons are listed")
    finally:
        ask("DELETE", "apps/" + NAME)


if __name__ == "__main__":
    main()
