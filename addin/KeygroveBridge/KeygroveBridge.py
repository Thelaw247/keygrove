"""Keygrove Bridge for Autodesk Fusion.

Runs a tiny web server on 127.0.0.1:47231 (this computer only) so the Keygrove app can:
  GET  /status          -> is Fusion here, which units the active design uses
  GET  /events?since=n  -> commands you started/finished since event n (command id + name + time)
  GET  /model           -> a summary of the active design (bodies, volumes, sizes, sketches, timeline, features)
  POST /start           -> {"builder": "block"} opens a fresh design with a lesson's starting model
Nothing leaves your computer. Every request must carry an "X-Keygrove" header, which web pages cannot
add, so a website open in your browser can neither read your model nor start one. All Fusion API calls run on Fusion's main thread via a custom event.
"""
import adsk.core, adsk.fusion, traceback, threading, json, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = "1.1.0"
PORT = 47231
EVENT_ID = "KeygroveBridgeMainThread"

app = None
ui = None
handlers = []
server = None
custom_event = None
LOCK = threading.Lock()
EVENTS = []          # recent command events
COUNTER = [0]        # total events ever, so clients can ask "since n"
JOBS = {}
LAST_DOC = [None]


# ---------------- command events ----------------
def log_cmd(args, ph):
    try:
        cid = args.commandId or ""
        name = ""
        try:
            if args.commandDefinition:
                name = args.commandDefinition.name or ""
        except Exception:
            pass
        with LOCK:
            EVENTS.append({"i": COUNTER[0], "t": time.time() * 1000.0, "id": cid, "name": name, "ph": ph})
            COUNTER[0] += 1
            if len(EVENTS) > 3000:
                del EVENTS[:1000]
    except Exception:
        pass


class StartingHandler(adsk.core.ApplicationCommandEventHandler):
    def notify(self, args):
        log_cmd(args, "s")


class TerminatedHandler(adsk.core.ApplicationCommandEventHandler):
    def notify(self, args):
        log_cmd(args, "e")


# ---------------- main-thread jobs ----------------
class MainThreadHandler(adsk.core.CustomEventHandler):
    def notify(self, args):
        job = JOBS.get(args.additionalInfo)
        if not job:
            return
        try:
            job["res"] = job["fn"]()
        except Exception:
            job["res"] = {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
        job["done"].set()


def on_main(fn, timeout=30):
    jid = "%f-%d" % (time.time(), id(fn))
    job = {"fn": fn, "done": threading.Event(), "res": None}
    JOBS[jid] = job
    try:
        app.fireCustomEvent(EVENT_ID, jid)
        job["done"].wait(timeout)
    finally:
        JOBS.pop(jid, None)
    return job["res"] or {"ok": False, "error": "Fusion is busy (a dialog may be open). Close it and try again."}


# ---------------- model summary ----------------
def _design():
    return adsk.fusion.Design.cast(app.activeProduct)


UNIT_NAMES = {}


def _units(design):
    try:
        du = design.fusionUnitsManager.distanceDisplayUnits
        D = adsk.fusion.DistanceUnits
        return {D.MillimeterDistanceUnits: "mm", D.CentimeterDistanceUnits: "cm", D.MeterDistanceUnits: "m",
                D.InchDistanceUnits: "in", D.FootDistanceUnits: "ft"}.get(du, "other")
    except Exception:
        return "unknown"


def status():
    design = _design()
    doc = app.activeDocument
    return {"ok": True, "version": VERSION, "units": _units(design) if design else "none",
            "doc": doc.name if doc else ""}


def _op_name(op):
    F = adsk.fusion.FeatureOperations
    return {F.JoinFeatureOperation: "join", F.CutFeatureOperation: "cut", F.IntersectFeatureOperation: "intersect",
            F.NewBodyFeatureOperation: "new", F.NewComponentFeatureOperation: "component"}.get(op, "other")


def model():
    design = _design()
    if not design:
        return {"ok": False, "error": "No active design"}
    root = design.rootComponent
    bodies = []

    def add_body(b, comp_name):
        if not b.isSolid:
            return
        bb = b.boundingBox
        app_name = ""
        try:
            app_name = b.appearance.name if b.appearance else ""
        except Exception:
            pass
        bodies.append({"name": b.name, "vol": b.volume * 1000.0, "comp": comp_name, "app": app_name,
                       "bb": [bb.minPoint.x * 10, bb.minPoint.y * 10, bb.minPoint.z * 10,
                              bb.maxPoint.x * 10, bb.maxPoint.y * 10, bb.maxPoint.z * 10]})

    for i in range(root.bRepBodies.count):
        add_body(root.bRepBodies.item(i), "root")
    occs = root.allOccurrences
    for i in range(occs.count):
        occ = occs.item(i)
        for j in range(occ.bRepBodies.count):
            add_body(occ.bRepBodies.item(j), occ.component.name)

    sketches, feats = [], []
    counts = {"extrudes": 0, "fillets": 0, "chamfers": 0, "shells": 0, "holes": 0, "patterns": 0, "mirrors": 0, "combines": 0, "revolves": 0}
    comps = design.allComponents
    for i in range(comps.count):
        comp = comps.item(i)
        for j in range(comp.sketches.count):
            sk = comp.sketches.item(j)
            sketches.append({"name": sk.name, "full": bool(sk.isFullyConstrained), "profiles": sk.profiles.count,
                             "curves": sk.sketchCurves.count})
        fs = comp.features
        for j in range(fs.extrudeFeatures.count):
            e = fs.extrudeFeatures.item(j)
            try:
                feats.append({"type": "extrude", "op": _op_name(e.operation)})
            except Exception:
                feats.append({"type": "extrude", "op": "other"})
        counts["extrudes"] += fs.extrudeFeatures.count
        counts["fillets"] += fs.filletFeatures.count
        counts["chamfers"] += fs.chamferFeatures.count
        counts["shells"] += fs.shellFeatures.count
        counts["holes"] += fs.holeFeatures.count
        counts["patterns"] += fs.rectangularPatternFeatures.count + fs.circularPatternFeatures.count
        counts["mirrors"] += fs.mirrorFeatures.count
        counts["combines"] += fs.combineFeatures.count
        counts["revolves"] += fs.revolveFeatures.count

    timeline = []
    try:
        tl = design.timeline
        for i in range(tl.count):
            item = tl.item(i)
            if item.isGroup:
                continue
            ent = item.entity
            timeline.append({"name": item.name, "type": ent.objectType.split("::")[-1] if ent else "",
                             "suppressed": item.isSuppressed})
    except Exception:
        pass  # direct-modelling designs have no timeline

    params = []
    up = design.userParameters
    for i in range(up.count):
        p = up.item(i)
        v = p.value * 10 if p.unit in ("mm", "cm", "m", "in", "ft") else p.value
        params.append({"name": p.name, "value": v, "expr": p.expression})

    return {"ok": True, "units": _units(design), "bodies": bodies, "rootBodies": root.bRepBodies.count,
            "components": comps.count, "sketches": sketches, "timeline": timeline, "feats": feats,
            "counts": counts, "params": params}


# ---------------- starting models ----------------
def _p(x, y, z=0):
    return adsk.core.Point3D.create(x / 10.0, y / 10.0, z / 10.0)


def _new_design():
    try:
        if LAST_DOC[0] and LAST_DOC[0].isValid:
            LAST_DOC[0].close(False)   # the previous lesson's scratch model, never saved
    except Exception:
        pass
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    LAST_DOC[0] = doc
    design = _design()
    design.designType = adsk.fusion.DesignTypes.ParametricDesignType
    design.fusionUnitsManager.distanceDisplayUnits = adsk.fusion.DistanceUnits.MillimeterDistanceUnits
    return design


def _box(root, x0, y0, w, d, h, height_expr=None):
    sk = root.sketches.add(root.xYConstructionPlane)
    sk.sketchCurves.sketchLines.addTwoPointRectangle(_p(x0, y0), _p(x0 + w, y0 + d))
    prof = sk.profiles.item(0)
    dist = adsk.core.ValueInput.createByString(height_expr) if height_expr else adsk.core.ValueInput.createByReal(h / 10.0)
    return root.features.extrudeFeatures.addSimple(prof, dist, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)


def build(name):
    design = _new_design()
    root = design.rootComponent
    if name == "block":
        _box(root, 0, 0, 40, 30, 10)
    elif name == "plate":
        _box(root, 0, 0, 60, 40, 5)
    elif name == "twoblocks":
        _box(root, 0, 0, 40, 30, 10)
        _box(root, 30, 20, 20, 20, 20)
    elif name == "paramblock":
        design.userParameters.add("height", adsk.core.ValueInput.createByString("10 mm"), "mm", "Block height")
        _box(root, 0, 0, 40, 30, 0, "height")
    elif name != "blank":
        return {"ok": False, "error": "Unknown starting model: " + name}
    try:
        app.activeViewport.fit()
    except Exception:
        pass
    adsk.doEvents()
    with LOCK:
        n = COUNTER[0]
    return {"ok": True, "n": n}


# ---------------- tiny local web server ----------------
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, obj, code=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _allowed(self):
        """Only the Keygrove app: right header, no browser origin, and addressed to this computer by name."""
        host = (self.headers.get("Host") or "").lower()
        return (self.headers.get("X-Keygrove") == "1" and not self.headers.get("Origin")
                and host in ("127.0.0.1:%d" % PORT, "localhost:%d" % PORT))

    def do_GET(self):
        if not self._allowed():
            return self._send({"ok": False, "error": "forbidden"}, 403)
        try:
            if self.path.startswith("/status"):
                return self._send(on_main(status))
            if self.path.startswith("/events"):
                since = 0
                if "since=" in self.path:
                    since = int(self.path.split("since=")[1].split("&")[0])
                with LOCK:
                    n = COUNTER[0]
                    evs = [e for e in EVENTS if e["i"] >= since]
                return self._send({"events": evs, "n": n})
            if self.path.startswith("/model"):
                return self._send(on_main(model))
            self._send({"ok": False, "error": "not found"}, 404)
        except Exception as e:
            self._send({"ok": False, "error": str(e)}, 500)

    def do_POST(self):
        if not self._allowed():
            return self._send({"ok": False, "error": "forbidden"}, 403)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            req = json.loads(self.rfile.read(n) or b"{}")
            if self.path.startswith("/start"):
                name = req.get("builder", "blank")
                return self._send(on_main(lambda: build(name), timeout=60))
            self._send({"ok": False, "error": "not found"}, 404)
        except Exception as e:
            self._send({"ok": False, "error": str(e)}, 500)


def run(context):
    global app, ui, server, custom_event
    try:
        app = adsk.core.Application.get()
        ui = app.userInterface
        custom_event = app.registerCustomEvent(EVENT_ID)
        h = MainThreadHandler()
        custom_event.add(h)
        handlers.append(h)
        s = StartingHandler()
        ui.commandStarting.add(s)
        handlers.append(s)
        t = TerminatedHandler()
        ui.commandTerminated.add(t)
        handlers.append(t)
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
        server.daemon_threads = True
        threading.Thread(target=server.serve_forever, daemon=True).start()
    except Exception:
        if ui:
            ui.messageBox("Keygrove Bridge couldn't start:\n" + traceback.format_exc())


def stop(context):
    global server
    try:
        if server:
            server.shutdown()
            server.server_close()
            server = None
        if ui:
            for h in handlers:
                if isinstance(h, StartingHandler):
                    ui.commandStarting.remove(h)
                elif isinstance(h, TerminatedHandler):
                    ui.commandTerminated.remove(h)
        if custom_event:
            for h in handlers:
                if isinstance(h, MainThreadHandler):
                    custom_event.remove(h)
        app.unregisterCustomEvent(EVENT_ID)
        handlers.clear()
    except Exception:
        pass
