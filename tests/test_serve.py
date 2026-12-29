"""Tests for serve.py, with a small stand-in for the emulator."""
import functools
import http.client
import http.server
import os
import sys
import threading
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import serve  # noqa: E402


class FakeEmulator(http.server.BaseHTTPRequestHandler):
    def answer(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        status = 404 if self.path.endswith("/missing") else 200
        data = f"{self.command} {self.path} {self.headers.get('Content-Type')} ".encode() + body
        self.send_response(status)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    do_GET = do_PUT = do_POST = do_PATCH = do_DELETE = answer

    def log_message(self, *args):
        pass


def start(handler):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def stop(server):
    server.shutdown()
    server.server_close()


class ServeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.emulator = start(FakeEmulator)
        handler = functools.partial(serve.Handler, directory=os.path.join(ROOT, "web"))
        cls.server = start(handler)
        cls.port = cls.server.server_address[1]
        cls.saved = serve.EMULATOR, serve.HOSTS
        serve.EMULATOR = f"http://127.0.0.1:{cls.emulator.server_address[1]}"
        serve.HOSTS = {f"127.0.0.1:{cls.port}"}

    @classmethod
    def tearDownClass(cls):
        serve.EMULATOR, serve.HOSTS = cls.saved
        stop(cls.server)
        stop(cls.emulator)

    def ask(self, method, path, body=None, headers=None):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        self.addCleanup(connection.close)
        connection.request(method, path, body, headers or {})
        reply = connection.getresponse()
        return reply.status, reply.read()

    def test_pages_are_served(self):
        for path in serve.PAGES:
            self.assertEqual(self.ask("GET", path)[0], 200, path)
        self.assertIn(b"AWTRIX text editor", self.ask("GET", "/")[1])
        self.assertEqual(self.ask("GET", "/vendor/blockly/en.js")[0], 200)

    def test_other_files_are_not_served(self):
        for path in ("/nothing.html", "/../serve.py", "/vendor/blockly/../../../serve.py",
                     "/vendor/blockly/%2e%2e/%2e%2e/%2e%2e/serve.py",
                     "/ICONS/..%2f..%2fapi", "/api/v1/../secret"):
            self.assertEqual(self.ask("GET", path)[0], 404, path)

    def test_unusual_addresses_are_not_passed_on(self):
        for path in ("/api/v1/a;b", "/api/v1/a@example.com", "/api/v1/files?dir=<x>"):
            self.assertEqual(self.ask("GET", path)[0], 404, path)
        status, data = self.ask("GET", "/api/v1/files?dir=%2FICONS")
        self.assertEqual(status, 200)
        self.assertIn(b"/api/v1/files?dir=%2FICONS", data)

    def test_only_get_outside_the_api(self):
        self.assertEqual(self.ask("POST", "/editor.html", b"x")[0], 405)

    def test_foreign_host_and_origin_are_refused(self):
        self.assertEqual(self.ask("GET", "/", headers={"Host": "example.com"})[0], 403)
        self.assertEqual(self.ask("GET", "/", headers={"Origin": "http://example.com"})[0], 403)
        own = {"Origin": f"http://127.0.0.1:{self.port}"}
        self.assertEqual(self.ask("GET", "/", headers=own)[0], 200)

    def test_api_and_icons_go_to_the_emulator(self):
        status, data = self.ask("PUT", "/api/v1/apps/active", b'{"a":1}',
                                {"Content-Type": "application/json"})
        self.assertEqual((status, data), (200, b'PUT /api/v1/apps/active application/json {"a":1}'))
        self.assertIn(b"GET /ICONS/a.gif", self.ask("GET", "/ICONS/a.gif")[1])

    def test_emulator_errors_are_passed_on(self):
        self.assertEqual(self.ask("GET", "/api/v1/missing")[0], 404)

    def test_stopped_emulator_gives_502(self):
        stopped = start(FakeEmulator)
        address = f"http://127.0.0.1:{stopped.server_address[1]}"
        stop(stopped)
        before, serve.EMULATOR = serve.EMULATOR, address
        self.addCleanup(setattr, serve, "EMULATOR", before)
        self.assertEqual(self.ask("GET", "/api/v1/apps")[0], 502)


if __name__ == "__main__":
    unittest.main()
