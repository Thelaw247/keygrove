const { app, BrowserWindow, Menu, shell, ipcMain, screen } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os");
if (!app.requestSingleInstanceLock()) app.quit();
let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 640,
    title: "Keygrove", icon: path.join(__dirname, "icon.ico"),
    backgroundColor: "#ffffff", autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, "preload.js") }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "..", "site", "index.html"));
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file://")) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
}

/* keyboard check for Fusion lessons: only the time of each key press or click is sent, never which key */
let hook = null, hookRunning = false;
const send = ev => { if (win && !win.isDestroyed()) win.webContents.send("kg-input", ev); };
function getHook() {
  if (hook !== null) return hook;
  try { hook = require("uiohook-napi").uIOhook; hook.on("keydown", () => send({ t: Date.now(), k: "key" })); hook.on("mousedown", () => send({ t: Date.now(), k: "mouse" })); }
  catch (e) { hook = false; }
  return hook;
}
ipcMain.handle("kg-hook", (_, on) => {
  const h = getHook(); if (!h) return false;
  try { if (on && !hookRunning) { h.start(); hookRunning = true; } else if (!on && hookRunning) { h.stop(); hookRunning = false; } return true; } catch (e) { return false; }
});

/* coach mode: a slim always-on-top window you can park beside Fusion or on your other screen */
let normal = null;
ipcMain.handle("kg-coach", (_, on) => {
  if (!win) return false;
  if (on) {
    normal = win.getBounds();
    const wa = screen.getDisplayMatching(normal).workArea;
    win.setMinimumSize(380, 560); win.setAlwaysOnTop(true, "floating");
    win.setBounds({ x: wa.x + wa.width - 470, y: wa.y + 16, width: 450, height: Math.min(860, wa.height - 32) });
  } else {
    win.setAlwaysOnTop(false); win.setMinimumSize(900, 640);
    if (normal) win.setBounds(normal);
  }
  return true;
});

/* talk to the Keygrove Bridge add-in. The X-Keygrove header is what tells it this isn't a web page */
ipcMain.handle("kg-bridge", async (_, { method, path: p, body }) => {
  if (!/^\/(status|events|model|start)(\?|$)/.test(p)) throw new Error("Unknown bridge request");
  const r = await fetch("http://127.0.0.1:47231" + p, {
    method: method === "POST" ? "POST" : "GET", headers: { "X-Keygrove": "1", "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body || {}) : undefined, signal: AbortSignal.timeout(65000)
  });
  return r.json();
});

/* copy the Keygrove Bridge add-in into Fusion's add-ins folder */
ipcMain.handle("kg-install-addin", () => {
  try {
    const src = app.isPackaged ? path.join(process.resourcesPath, "addin", "KeygroveBridge") : path.join(__dirname, "..", "addin", "KeygroveBridge");
    const base = process.platform === "win32" ? path.join(process.env.APPDATA, "Autodesk", "Autodesk Fusion 360", "API", "AddIns")
      : path.join(os.homedir(), "Library", "Application Support", "Autodesk", "Autodesk Fusion 360", "API", "AddIns");
    const dest = path.join(base, "KeygroveBridge");
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dest, f));
    return { ok: true, path: dest };
  } catch (e) { return { ok: false, error: e.message }; }
});


/* C++ course: use g++/clang++ if installed, otherwise a Zig toolchain Keygrove downloads into its own folder */
const { spawn, execFile } = require("child_process");
const https = require("https"), crypto = require("crypto");
const zigDir = () => path.join(app.getPath("userData"), "cpp");
const zigExe = () => path.join(zigDir(), "ziglang", process.platform === "win32" ? "zig.exe" : "zig");
function which(cmd) {
  return new Promise(res => execFile(process.platform === "win32" ? "where" : "which", [cmd], { windowsHide: true }, (err, out) => res(err ? null : String(out).split(/\r?\n/)[0].trim() || null)));
}
let compiler = null;
async function findCompiler(refresh) {
  if (compiler && !refresh) return compiler;
  if (fs.existsSync(zigExe())) return compiler = { kind: "zig", path: zigExe(), label: "Keygrove's C++ compiler (Zig)" };
  for (const [cmd, label] of [["g++", "g++"], ["clang++", "clang++"]]) { const p = await which(cmd); if (p) return compiler = { kind: "gcc", path: p, label: `${label} (${p})` }; }
  return compiler = null;
}
ipcMain.handle("kg-cpp-status", async () => { const c = await findCompiler(true); return c ? { found: true, kind: c.kind, label: c.label } : { found: false }; });
function run(cmd, args, opt = {}) {
  return new Promise(resolve => {
    const p = spawn(cmd, args, { cwd: opt.cwd, windowsHide: true });
    let out = "", err = "", done = false;
    const t = setTimeout(() => { if (!done) { try { p.kill(); } catch (e) {} resolve({ code: -1, out, err, timedOut: true }); done = true; } }, opt.timeout || 3000);
    p.stdout.on("data", d => { if (out.length < 200000) out += d; });
    p.stderr.on("data", d => { if (err.length < 50000) err += d; });
    p.on("error", e => { if (!done) { done = true; clearTimeout(t); resolve({ code: -1, out, err: String(e.message), failed: true }); } });
    p.on("close", code => { if (!done) { done = true; clearTimeout(t); resolve({ code, out, err }); } });
    if (opt.input != null) { p.stdin.on("error", () => {}); p.stdin.end(opt.input); }
  });
}
ipcMain.handle("kg-cpp-run", async (_, { code, inputs }) => {
  const c = await findCompiler();
  if (!c) return { ok: false, compileError: "No C++ compiler yet. Open the first C++ lesson (Set up your compiler)." };
  const dir = path.join(os.tmpdir(), "keygrove-cpp", crypto.createHash("sha1").update(code).digest("hex").slice(0, 12));
  fs.mkdirSync(dir, { recursive: true });
  const exe = path.join(dir, process.platform === "win32" ? "main.exe" : "main");
  if (!fs.existsSync(exe)) {
    fs.writeFileSync(path.join(dir, "main.cpp"), code);
    const args = ["-std=gnu++17", "-O0", "-D_USE_MATH_DEFINES", "main.cpp", "-o", exe];
    const r = c.kind === "zig" ? await run(c.path, ["c++", ...args], { cwd: dir, timeout: 300000 }) : await run(c.path, args, { cwd: dir, timeout: 120000 });
    if (r.code !== 0 || !fs.existsSync(exe)) return { ok: false, compileError: (r.err || r.out || (r.timedOut ? "Compiling took too long." : "Compile failed.")).replace(/^[^\n]*main\.cpp: In function[^\n]*\n/gm, "").replace(/[^\n]*main\.cpp:(\d+):(\d+):/g, "line $1:").trim() };
  }
  const results = [];
  for (const input of inputs) { const r = await run(exe, [], { input, timeout: 4000 }); results.push({ out: r.out, err: r.err, timedOut: !!r.timedOut, code: r.code }); }
  return { ok: true, results, compiler: c.label };
});
function get(url, onData) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "User-Agent": "Keygrove" } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(get(new URL(res.headers.location, url).toString(), onData)); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
      if (onData) onData(res, resolve, reject); else { let b = ""; res.on("data", d => b += d); res.on("end", () => resolve(b)); }
    }).on("error", reject);
  });
}
ipcMain.handle("kg-cpp-install", async e => {
  const say = (msg, pct) => { try { e.sender.send("kg-cpp-progress", { msg, pct }); } catch (x) {} };
  try {
    const plat = process.platform === "win32" ? "win_amd64" : process.platform === "darwin" ? (process.arch === "arm64" ? "macosx_11_0_arm64" : "macosx_10_9_x86_64") : "manylinux_2_12_x86_64";
    say("Finding the latest compiler…", 0);
    const meta = JSON.parse(await get("https://pypi.org/pypi/ziglang/json"));
    const file = meta.urls.find(u => u.filename.includes(plat));
    if (!file) throw new Error("No compiler build for this computer (" + plat + ").");
    fs.mkdirSync(zigDir(), { recursive: true });
    const whl = path.join(zigDir(), "ziglang.zip");
    await get(file.url, (res, resolve, reject) => {
      const total = +res.headers["content-length"] || file.size || 0; let got = 0;
      const hash = crypto.createHash("sha256"), out = fs.createWriteStream(whl);
      res.on("data", d => { got += d.length; hash.update(d); if (total) say(`Downloading… ${Math.round(got / 1048576)} of ${Math.round(total / 1048576)} MB`, Math.round(90 * got / total)); });
      res.pipe(out);
      out.on("finish", () => { if (file.digests && file.digests.sha256 && hash.digest("hex") !== file.digests.sha256) reject(new Error("The download was damaged. Please try again.")); else resolve(); });
      res.on("error", reject);
    });
    say("Unpacking…", 92);
    const r = process.platform === "win32" ? await run("tar", ["-xf", whl, "-C", zigDir()], { timeout: 600000 }) : await run("unzip", ["-oq", whl, "-d", zigDir()], { timeout: 600000 });
    try { fs.unlinkSync(whl); } catch (x) {}
    if (r.code !== 0 || !fs.existsSync(zigExe())) throw new Error("Unpacking failed: " + (r.err || "").slice(0, 300));
    if (process.platform !== "win32") fs.chmodSync(zigExe(), 0o755);
    compiler = null; await findCompiler(true);
    say("Done", 100);
    return { ok: true };
  } catch (err) { return { ok: false, error: err.message }; }
});

app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on("window-all-closed", () => { try { if (hookRunning) hook.stop(); } catch (e) {} app.quit(); });
