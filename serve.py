#!/usr/bin/env python3
"""Serve the editor pages and pass /api/ on to the emulator. Local use only."""
import functools
import http.server
import os
import re
import urllib.error
import urllib.parse
import urllib.request

PORT = 8081
# Plain HTTP is fine here: both ends are this computer, and the emulator has no HTTPS.
EMULATOR = "http://127.0.0.1:8080"
HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
PAGES = {"/editor.html", "/side-by-side.html", "/blocks.html", "/style.css", "/gallery.js", "/demo.js"}
VENDOR = "/vendor/blockly/"
# What may be passed on to the emulator: its API and stored icons, in URL characters only.
FORWARD = re.compile(r"/(api/v1|ICONS)/[A-Za-z0-9_.~!'()*%/-]*")
QUERY = re.compile(r"[A-Za-z0-9_.~%=&+-]*")


class Handler(http.server.SimpleHTTPRequestHandler):
    def handle_request(self):
        # Refuse other websites: wrong Host (DNS rebinding) or foreign Origin.
        host = self.headers.get("Host")
        origin = self.headers.get("Origin")
        if host not in HOSTS or (origin and origin != f"http://{host}"):  # NOSONAR: this computer only
            return self.send_error(403)
        # No ".." segments, plain or percent-encoded: they would climb out of the allowed prefixes.
        path = urllib.parse.unquote(self.path.split("?", 1)[0])
        if ".." in path.split("/"):
            return self.send_error(404)
        icon_file = self.command == "GET" and self.path.startswith("/ICONS/")
        if not (self.path.startswith("/api/v1/") or icon_file):
            if self.command != "GET":
                return self.send_error(405)
            if self.path == "/":
                self.path = "/editor.html"
            if self.path not in PAGES and not self.path.startswith(VENDOR):
                return self.send_error(404)
            return super().do_GET()

        target, _, query = self.path.partition("?")
        allowed, parameters = FORWARD.fullmatch(target), QUERY.fullmatch(query)
        if not (allowed and parameters):
            return self.send_error(404)
        url = EMULATOR + allowed.group() + ("?" + parameters.group() if query else "")

        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        request = urllib.request.Request(url, data=body or None, method=self.command)
        if body:
            request.add_header("Content-Type", self.headers.get("Content-Type", "text/plain"))
        try:
            # The URL starts with the fixed http EMULATOR address, so no file: or custom scheme.
            # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected
            with urllib.request.urlopen(request, timeout=10) as reply:  # nosec B310
                status, kind, data = reply.status, reply.headers.get("Content-Type"), reply.read()
        except urllib.error.HTTPError as error:
            status, kind, data = error.code, error.headers.get("Content-Type"), error.read()
        except OSError:
            return self.send_error(502, "Emulator is not running")
        self.send_response(status)
        self.send_header("Content-Type", kind or "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    do_GET = do_PUT = do_PATCH = do_POST = do_DELETE = handle_request

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
    handler = functools.partial(Handler, directory=here)
    print(f"Editor: http://127.0.0.1:{PORT}/editor.html")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()  # NOSONAR: this computer only
