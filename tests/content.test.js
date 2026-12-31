// Checks the lessons themselves: every task is solvable, every line can be typed, and layouts agree everywhere.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), site = f => path.join(root, "site", f);
global.window = global;
for (const f of ["data.js", "codelines.js", "jscpp.js", "sim.js", "arduino.js", "cpp_course.js", "course.js", "fusion.js"]) require(site(f));
const D = global.KG_DATA, app = fs.readFileSync(site("app.js"), "utf8");
const layout = id => app.match(new RegExp(`\\n  ${id}: \\{[^\\n]*base:"([^"]+)"`))[1];
const ROWS = ["10 11 12 13 14 15 16 17 18 19", "1e 1f 20 21 22 23 24 25 26 27", "2c 2d 2e 2f 30 31 32 33 34 35"].join(" ").split(" ");

test("a layout has 30 different keys", () => {
  for (const id of ["L", "C"]) assert.equal(new Set(layout(id)).size, 30);
});

test("the Windows layout files match the trainer", () => {
  for (const [id, file] of [["L", "Lightning.klc"], ["C", "Lightning Code.klc"]]) {
    const klc = fs.readFileSync(path.join(root, "layouts", file), "utf16le");
    const keys = ROWS.map(sc => {
      const c = klc.match(new RegExp(`^${sc}\\t\\S+\\s+\\d\\t(\\S+)`, "mi"))[1];
      return c.length === 4 ? String.fromCharCode(parseInt(c, 16)) : c;
    }).join("");
    assert.equal(keys, layout(id), file);
  }
});

test("the AutoHotkey script matches the trainer", () => {
  const ahk = fs.readFileSync(path.join(root, "layouts", "Lightning.ahk"), "utf8");
  const L = ahk.split('#HotIf Mode = "L"')[1].split("#HotIf Mode")[0];
  const vk = { vkBE: ".", vkBF: "/", vkBC: ",", vkDE: "'" };
  const keys = ROWS.map(sc => { const k = L.match(new RegExp(`^SC0${sc}::(\\S+)`, "mi"))[1]; return vk[k] || k; }).join("");
  assert.equal(keys, layout("L"));
});

test("practice sentences and code lines can be typed on a US keyboard", () => {
  const lines = Object.values(global.KG_LINES).flatMap(l => Object.values(l).flatMap(t => t.lines));
  assert.ok(D.sentences.length >= 400 && lines.length >= 1000);
  for (const s of [...D.sentences, ...lines]) assert.match(s, /^[\x20-\x7e]+$/);
});

test("every punctuation lesson has real sentences to use", () => {
  for (const ch of [",", "?", "'", '"', ";"]) assert.ok(D.sentences.filter(s => s.includes(ch)).length >= 15, ch);
});

for (const l of global.ARDUINO.lessons.filter(l => l.solution)) {
  test(`Arduino: ${l.title}`, () => {
    const r = global.ARDUINO.check(l, l.solution);
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.results.filter(t => !t.pass), []);
  });
}
