"""The Fusion bridge must answer the Keygrove app and nobody else. Runs without Fusion."""
import http.client, importlib.util, json, sys, threading, types, unittest
from http.server import ThreadingHTTPServer
from pathlib import Path


def load():
    core, fusion = types.ModuleType("adsk.core"), types.ModuleType("adsk.fusion")
    for name in ("ApplicationCommandEventHandler", "CustomEventHandler"):
        setattr(core, name, type(name, (), {}))
    adsk = types.ModuleType("adsk")
    adsk.core, adsk.fusion = core, fusion
    sys.modules.update({"adsk": adsk, "adsk.core": core, "adsk.fusion": fusion})
    path = Path(__file__).parent.parent / "addin" / "KeygroveBridge" / "KeygroveBridge.py"
    spec = importlib.util.spec_from_file_location("KeygroveBridge", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class BridgeTest(unittest.TestCase):
    def setUp(self):
        self.b = load()
        self.b.on_main = lambda fn, timeout=30: fn()
        self.b.status = lambda: {"ok": True}
        self.built = []
        self.b.build = lambda name: self.built.append(name) or {"ok": True}
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), self.b.Handler)
        self.b.PORT = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()

    def ask(self, method, path, body=None, **headers):
        c = http.client.HTTPConnection("127.0.0.1", self.b.PORT, timeout=5)
        c.request(method, path, body, {k.replace("_", "-"): v for k, v in headers.items()})
        r = c.getresponse()
        return r.status, r.getheaders(), r.read()

    def test_app_gets_answers(self):
        status, _, body = self.ask("GET", "/status", X_Keygrove="1")
        self.assertEqual((status, json.loads(body)), (200, {"ok": True}))
        self.assertEqual(self.ask("POST", "/start", '{"builder": "block"}', X_Keygrove="1")[0], 200)
        self.assertEqual(self.built, ["block"])

    def test_web_pages_are_refused(self):
        self.assertEqual(self.ask("GET", "/status")[0], 403)
        self.assertEqual(self.ask("POST", "/start", "{}", Origin="https://example.com")[0], 403)
        self.assertEqual(self.ask("GET", "/model", X_Keygrove="1", Origin="null")[0], 403)
        self.assertEqual(self.ask("GET", "/status", X_Keygrove="1", Host="evil.example:47231")[0], 403)
        self.assertEqual(self.built, [])

    def test_browsers_cannot_get_permission(self):
        status, headers, _ = self.ask("OPTIONS", "/start", Origin="https://example.com")
        self.assertEqual(status, 501)
        self.assertNotIn("access-control-allow-origin", [k.lower() for k, _ in headers])


if __name__ == "__main__":
    unittest.main()
