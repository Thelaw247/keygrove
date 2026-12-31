{
const D = window.KG_DATA, AR = window.ARDUINO;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const today = () => new Date().toLocaleDateString("en-CA");
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString("en-CA"); };

/* ---------------- layouts ---------------- */
const CODES = ["KeyQ","KeyW","KeyE","KeyR","KeyT","KeyY","KeyU","KeyI","KeyO","KeyP","KeyA","KeyS","KeyD","KeyF","KeyG","KeyH","KeyJ","KeyK","KeyL","Semicolon","KeyZ","KeyX","KeyC","KeyV","KeyB","KeyN","KeyM","Comma","Period","Slash"];
const QLAB = "QWERTYUIOPASDFGHJKL;ZXCVBNM,./";
const LAY = {
  L: { name:"Lightning", base:"x.ufqvkcpwoaenldtsir/,'hzgmbyj", alt:null, shift:{",":"<",".":">","/":"?","'":'"'}, quote:[";",":"],
       order:"etaoinsrhldcumgwyfpbkvxjzq", words:D.words },
  C: { name:"Lightning Code", base:"x_ufqvkcpwoaenldtsir.,'hzgmbyj", alt:"<>[]&@#*/%;:()!'\"=-+?~{}|`$^\\·", shift:{"_":"-",",":"<",".":">","'":'"'}, quote:[";",":"],
       order:D.codeOrder, words:D.codeTokens }
};
const US = {Digit1:["1","!"],Digit2:["2","@"],Digit3:["3","#"],Digit4:["4","$"],Digit5:["5","%"],Digit6:["6","^"],Digit7:["7","&"],Digit8:["8","*"],Digit9:["9","("],Digit0:["0",")"],
  Minus:["-","_"],Equal:["=","+"],BracketLeft:["[","{"],BracketRight:["]","}"],Backslash:["\\","|"],Backquote:["`","~"]};
const FC = [0,1,2,3,3,4,4,5,6,7];
const zone = i => { const f = FC[i % 10]; return Math.min(f, 7 - f); };
const FN = ["left pinky","left ring","left middle","left index","right index","right middle","right ring","right pinky"];
let altHeld = false;
function physChar(cid, e) {
  const L = LAY[cid];
  if (e.code === "Enter" || e.code === "NumpadEnter") return "\n";
  if (e.code === "Space") return " ";
  const i = CODES.indexOf(e.code);
  if (i >= 0) {
    if (altHeld && L.alt) { const a = L.alt[i]; return a === "·" ? null : a; }
    const c = L.base[i];
    if (!e.shiftKey) return c;
    return /[a-z]/.test(c) ? c.toUpperCase() : (L.shift[c] || c);
  }
  if (e.code === "Quote") return L.quote[e.shiftKey ? 1 : 0];
  if (US[e.code]) return US[e.code][e.shiftKey ? 1 : 0];
  return null;
}
function typedChar(e) {
  if (e.key === "Enter") return "\n";
  return e.key.length === 1 ? e.key : null;
}
// auto: whichever reading matches the expected character tells us whether the layout is installed
function readKey(cid, e, exp) {
  if (S.inp === "phys") return physChar(cid, e);
  if (S.inp === "typed") return typedChar(e);
  const p = physChar(cid, e), t = typedChar(e);
  if (exp != null && p !== t) {
    if (p === exp) { S.det = "phys"; return p; }
    if (t === exp) { S.det = "typed"; return t; }
  }
  return S.det === "typed" ? t : p;
}
// where a character lives on a layout
function where(cid, ch) {
  const L = LAY[cid]; if (ch == null) return null;
  if (ch === " ") return {space:true};
  if (ch === "\n") return {enter:true};
  let i = L.base.indexOf(ch); if (i >= 0) return {i};
  if (/[A-Z]/.test(ch)) { i = L.base.indexOf(ch.toLowerCase()); if (i >= 0) return {i, shift:true}; }
  for (const [b, s] of Object.entries(L.shift)) if (s === ch && b !== s) return {i:L.base.indexOf(b), shift:true};
  if (L.alt) { i = L.alt.indexOf(ch); if (i >= 0) return {i, alt:true}; }
  if (L.quote[0] === ch) return {other:"the ' key (right of your home row)"};
  if (L.quote[1] === ch) return {other:"Shift + the ' key", shift:true};
  for (const [code, [b, s]] of Object.entries(US)) { if (b === ch) return {other:`the ${b} key on the number row`}; if (s === ch) return {other:`Shift + ${b} on the number row`, shift:true}; }
  return null;
}

/* ---------------- state ---------------- */
const KEY = "keygrove-v2", OLDKEY = "keygrove-v1";
const blankCourse = () => ({lv:{}, gold:{}, hl:{}, days:{}, unl:2, k:{}, p:{}, cf:{}, hist:[], best:0, view:null, cal:{}});
const blank = () => ({v:2, updated:0, xp:0, streak:0, lastDay:"", day:"", dayXp:0, goal:30, course:"L", inp:"auto", det:"phys", target:25, fl:"L", c:{L:blankCourse(), C:blankCourse(), F:blankCourse(), P:blankCourse()}});
function migrate(o) { const b = blank(); o = Object.assign(b, o || {}); o.c = Object.assign({L:blankCourse(), C:blankCourse(), F:blankCourse(), P:blankCourse()}, o.c); for (const k of ["L","C","F","P"]) o.c[k] = Object.assign(blankCourse(), o.c[k]); return o; }
const carry = c => c ? {k:c.k || {}, p:c.p || {}, cf:c.cf || {}, hist:c.hist || [], best:c.best || 0} : {};
let S; try {
  const raw = localStorage.getItem(KEY);
  if (raw) S = migrate(JSON.parse(raw));
  else { const o = JSON.parse(localStorage.getItem(OLDKEY) || "null"); S = migrate(o ? {xp:o.xp, streak:o.streak, lastDay:o.lastDay, goal:o.goal, target:o.target, inp:o.inp, det:o.det, c:{L:carry(o.c && o.c.L), C:carry(o.c && o.c.C)}} : null); }
} catch (e) { S = blank(); }
function save() {
  S.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}
function rollDay() { if (S.day !== today()) { S.day = today(); S.dayXp = 0; } }
function streakNow() { return (S.lastDay === today() || S.lastDay === yesterday()) ? S.streak : 0; }
function addXp(n) {
  rollDay(); const before = S.dayXp; S.xp += n; S.dayXp += n;
  let streakUp = false;
  if (before < S.goal && S.dayXp >= S.goal && S.lastDay !== today()) { S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1; S.lastDay = today(); streakUp = true; }
  save(); return streakUp;
}
const STAGES = [0, 40, 120, 300, 650, 1300, 2500];
const STAGE_NAMES = ["Seed", "Sprout", "Seedling", "Sapling", "Young cedar", "Cedar", "Mighty cedar"];
const stageOf = xp => { let s = 0; for (let i = 0; i < STAGES.length; i++) if (xp >= STAGES[i]) s = i; return s; };

/* ---------------- per-key stats (keybr style) ---------------- */
const CS = () => S.c[S.course];
const kname = ch => /[A-Za-z]/.test(ch) ? ch.toLowerCase() : ch;
const push = (a, v, n) => { a.push(v); if (a.length > n) a.shift(); };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const wpmOf = ms => ms > 0 ? Math.round(12000 / ms) : 0;
function kStat(cs, c) { return cs.k[c] || (cs.k[c] = {r:[], o:[]}); }
function kWpm(cs, c) { const s = cs.k[c]; return s && s.r.length >= 3 ? wpmOf(avg(s.r)) : 0; }
function kErr(cs, c) { const s = cs.k[c]; return s && s.o.length ? avg(s.o) : 0; }
function kReady(cs, c) { const s = cs.k[c]; return s && s.r.length >= 10 && kWpm(cs, c) >= S.target && kErr(cs, c) <= 0.08; }
function record(cid, prev, ch, dt, missed) {
  const cs = S.c[cid], c = kname(ch); if (ch === " " || ch === "\n") return;
  const s = kStat(cs, c); push(s.r, dt, 30); push(s.o, missed ? 1 : 0, 30);
  if (prev && prev !== " " && prev !== "\n") { const p = kname(prev) + c; const ps = cs.p[p] || (cs.p[p] = {r:[], o:[]}); push(ps.r, dt, 20); push(ps.o, missed ? 1 : 0, 20); }
}
function recordMiss(cid, exp, got) { if (exp === " " || exp === "\n" || got == null) return; const cs = S.c[cid]; const k = kname(exp) + "→" + (got === " " ? "space" : got === "\n" ? "enter" : got); cs.cf[k] = (cs.cf[k] || 0) + 1; }
function letterSet(cid, n) { return LAY[cid].order.slice(0, n); }
function focusKey(cid, set) {
  const cs = S.c[cid]; let worst = null, ws = 1e9;
  for (const c of set) { const s = cs.k[c]; const sc = (!s || s.r.length < 10) ? -1 : kWpm(cs, c) / S.target * (1 - 2 * kErr(cs, c)); if (sc < ws) { ws = sc; worst = c; } }
  return worst;
}
function weakPairs(cid, set, n) {
  const cs = S.c[cid];
  return Object.entries(cs.p).filter(([p, s]) => s.r.length >= 4 && [...p].every(c => set.includes(c)))
    .map(([p, s]) => [p, wpmOf(avg(s.r)) * (1 - avg(s.o))]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
}
const BG = {}; for (const w of [...D.words.slice(0, 2500), ...D.codeTokens.slice(0, 2500)]) for (let i = 0; i < w.length - 1; i++) { const k = w[i] + w[i + 1]; BG[k] = (BG[k] || 0) + 1; }
function pseudo(set, need) {
  const arr = [...set].filter(c => /[a-z]/.test(c)); if (!arr.length) return need || "";
  for (let t = 0; t < 60; t++) {
    let w = need && Math.random() < .6 ? need : pick(arr);
    const len = 2 + rnd(4);
    while (w.length < len) { const last = w[w.length - 1]; const opts = arr.map(c => [c, (BG[last + c] || 0) + .3]); let tot = opts.reduce((a, b) => a + b[1], 0), r = Math.random() * tot, p = opts[0][0]; for (const [c, v] of opts) { r -= v; if (r <= 0) { p = c; break; } } w += p; }
    if ((!need || w.includes(need)) && !/(.)\1\1/.test(w)) return w;
  }
  return need;
}
function practiceText(cid, set, nWords, due) {
  const s = new Set(set), f = (due && due[0]) || focusKey(cid, set), wp = weakPairs(cid, set, 3);
  const real = LAY[cid].words.filter(w => [...w].every(c => s.has(c)));
  const pairWords = wp.length ? real.filter(x => wp.some(p => x.includes(p))) : [];
  const focusWords = f ? real.filter(x => x.includes(f)) : [];
  const out = [];
  for (let i = 0; i < nWords; i++) {
    const r = Math.random(); let w;
    if (r < .3 && pairWords.length > 2) w = pick(pairWords.slice(0, 80));
    else if (r < .6 && focusWords.length > 2) w = pick(focusWords.slice(0, 80));
    else if (real.length > 25 && Math.random() < .75) w = real[Math.floor(Math.random() ** 1.5 * Math.min(real.length, 300))];
    else w = pseudo(s, /[a-z]/.test(f || "") ? f : null);
    if (w) out.push(w);
  }
  return out.join(" ");
}

/* ---------------- course engine ---------------- */
const CO = window.KG_COURSES, LN = window.KG_LINES, FU = window.FUSION;
const nodeKey = (cid, s, u, n) => `${cid}.${s}.${u}.${n}`;
const examKey = (cid, s) => `${cid}.${s}.x`;
const lvOf = (cid, id) => S.c[cid].lv[id] || 0;
const levelsOf = node => node.levels || 1;
const isDone = (cid, id, node) => lvOf(cid, id) >= levelsOf(node);
const examNode = sec => ({t:"exam", levels:sec.exam.levels || sec.exam.days || 1, ...sec.exam});
const SEQ = {};
function seq(cid) {
  if (SEQ[cid]) return SEQ[cid];
  const out = [];
  CO[cid].sections.forEach((sec, s) => { if (sec.soon) return;
    sec.units.forEach((unit, u) => unit.nodes.forEach((node, n) => { if (node.t !== "legend") out.push({cid, s, u, n, id:nodeKey(cid, s, u, n), node, unit, sec}); }));
    if (sec.exam) out.push({cid, s, u:null, n:null, id:examKey(cid, s), node:examNode(sec), unit:null, sec, exam:true});
  });
  return SEQ[cid] = out;
}
function curIdx(cid) { const q = seq(cid); const i = q.findIndex(x => !isDone(cid, x.id, x.node)); return i < 0 ? q.length : i; }
function locate(id) {
  const p = id.split("."), cid = p[0], s = +p[1], sec = CO[cid].sections[s];
  if (p[2] === "x") return {cid, s, u:null, n:null, id, node:examNode(sec), unit:null, sec, exam:true};
  const u = +p[2], n = +p[3], unit = sec.units[u]; return {cid, s, u, n, id, node:unit.nodes[n], unit, sec};
}
function nodeState(f) {
  const cid = f.cid;
  if (isDone(cid, f.id, f.node)) return f.node.t === "legend" ? "gold" : "done";
  if (f.node.t === "legend") { const tr = f.unit.nodes[f.n - 1]; return isDone(cid, nodeKey(cid, f.s, f.u, f.n - 1), tr) ? "open" : "lock"; }
  const q = seq(cid), i = q.findIndex(x => x.id === f.id), c = curIdx(cid); return i === c ? "cur" : i < c ? "done" : "lock";
}
function sectionState(cid, s) {
  const sec = CO[cid].sections[s]; if (sec.soon) return "soon";
  const c = seq(cid)[curIdx(cid)];
  if (!c || c.s > s) return "done"; return c.s === s ? "cur" : "lock";
}
function sectionProgress(cid, s) { const q = seq(cid).filter(x => x.s === s); return [q.filter(x => isDone(cid, x.id, x.node)).length, q.length]; }
function jumpTo(cid, s) { for (const x of seq(cid)) if (x.s < s) S.c[cid].lv[x.id] = levelsOf(x.node); S.c[cid].view = s; save(); }
function nodeName(f) {
  const n = f.node;
  if (n.t === "practice") return "Personal practice";
  if (n.t === "trophy") return "Unit review";
  if (n.t === "legend") return "Legendary";
  if (n.t === "copy" || n.t === "prompt") { const l = AR.lessons.find(x => x.id === n.id); return l ? l.title.replace(/^Copy: /, "Copy · ") : ""; }
  return n.name || "Lesson";
}
const lessonIdx = f => f.unit.nodes.slice(0, f.n).filter(x => x.t === "lesson").length;
function targetFor(f, level) {
  const nd = f.node;
  if (f.exam) return {wpm:nd.wpm, acc:nd.acc};
  const g = f.unit.gate, a = f.unit.acc || 95;
  if (nd.t === "trophy") return {wpm:g, acc:Math.max(a, 96)};
  if (nd.t === "legend") return {wpm:Math.round(g * 1.1), acc:98};
  if (nd.t === "practice") return {wpm:Math.round(g * .85), acc:a};
  const L = levelsOf(nd), nl = f.unit.nodes.filter(x => x.t === "lesson").length, frac = (lessonIdx(f) * L + level + 1) / (nl * L);
  return {wpm:Math.max(8, Math.round(g * (nd.sprint ? .9 + .1 * (level + 1) / L : .7 + .28 * frac))), acc:a};
}

/* half-life memory: each key (or Fusion command) has a half-life in days; right answers double it, misses halve it */
const DAY = 864e5;
function hlUpdate(cid, item, good) {
  const h = S.c[cid].hl[item] || {h:1, t:0};
  h.h = good ? Math.min(120, h.h * 2) : Math.max(.25, h.h / 2); h.t = Date.now(); S.c[cid].hl[item] = h;
}
function recall(cid, item) { const h = S.c[cid].hl[item]; return h ? Math.pow(2, -((Date.now() - h.t) / DAY) / h.h) : 1; }
function dueItems(cid, pool, n) {
  return pool.filter(x => S.c[cid].hl[x]).map(x => [x, recall(cid, x)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
}

/* text generators */
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const SENT_F = {",":s => s.includes(","), "?":s => s.includes("?"), "'":s => s.includes("'"), '"':s => s.includes('"'), short:s => s.length < 50, long:s => s.length > 90, ";":s => /[;:]/.test(s)};
function sentPool(filter) { const fn = SENT_F[filter]; const p = fn ? D.sentences.filter(fn) : D.sentences; return p.length >= 15 ? p : D.sentences; }
function allLines(lang) { const langs = lang ? [lang] : ["py", "cpp"]; return langs.flatMap(l => Object.values(LN[l]).flatMap(v => v.lines)); }
function arPool(units) { const list = units == null ? [...new Set(AR.lessons.map(l => l.unit))] : Array.isArray(units) ? units : [units]; return list.flatMap(unitLines); }
function setFor(cid, spec, f) {
  const order = LAY[cid].order, cs = S.c[cid];
  if (spec.kind === "keys") { const cap = spec.cap, prev = f && f.u > 0 ? (f.sec.units[f.u - 1].cap || 2) : 2; return letterSet(cid, Math.min(cap, Math.max(cs.unl, prev + 1, 2))); }
  if (spec.cap) return letterSet(cid, spec.cap);
  return order;
}
// one run of text for a spec
function textFor(cid, spec, f) {
  const set = setFor(cid, spec, f);
  switch (spec.kind) {
    case "keys": return practiceText(cid, set, cid === "C" ? 8 : 10);
    case "capwords": { const real = LAY[cid].words.filter(w => [...w].every(c => set.includes(c))).slice(0, 500); return Array.from({length:12}, () => real.length > 10 ? pick(real) : pseudo(new Set(set))).join(" "); }
    case "band": { const [a, b] = spec.band, band = D.words.slice(a, b), old = D.words.slice(0, Math.max(a, 50)); const due = dueItems(cid, [...LAY[cid].order], 2);
      return Array.from({length:12}, () => { if (due.length && Math.random() < .2) { const m = band.filter(w => w.includes(due[0])); if (m.length) return pick(m); } return spec.mix && Math.random() < .5 ? pick(old) : pick(band); }).join(" "); }
    case "roll": { const ws = D.words.slice(0, 2000).filter(w => spec.pairs.some(p => w.includes(p))); return Array.from({length:12}, () => ws.length ? pick(ws.slice(0, 300)) : pick(D.words)).join(" "); }
    case "sent": { const pool = sentPool(spec.filter); return Array.from({length:spec.filter === "two" ? 2 : (spec.n || 1)}, () => cap1(pick(pool))).join(" "); }
    case "timed": { const need = Math.round((f && f.unit ? f.unit.gate : 60) * 5 * spec.secs / 60); let t = ""; while (t.length < need) t += (t ? " " : "") + cap1(pick(D.sentences)); return t; }
    case "lines": { const pool = spec.lang && spec.topic ? LN[spec.lang][spec.topic].lines : allLines(spec.lang); return pick(pool); }
    case "arlines": return pick(arPool(spec.unit));
  }
  return practiceText(cid, set, 10);
}
const runsFor = spec => spec.kind === "timed" ? 1 : spec.kind === "sent" ? 2 : (spec.kind === "lines" || spec.kind === "arlines") ? (spec.n || 4) : 3;
// what a practice/trophy/legend round types: the unit's own material
function unitSpec(f) { const ls = f.unit.nodes.filter(x => x.t === "lesson"); return ls[ls.length - 1] || {kind:"keys", cap:LAY[f.cid].order.length}; }

const I = d => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  practice: I('<rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M6.5 10h0M10 10h0M13.5 10h0M17 10h0M7.5 14h9"/>'),
  speed: I('<path d="M13.2 3 5 13.5h6.2L10.6 21 19 10.5h-6.3z"/>'),
  sent: I('<path d="M13.2 3 5 13.5h6.2L10.6 21 19 10.5h-6.3z"/>'),
  lines: I('<path d="M4 7h16M4 12h11M4 17h14"/>'),
  copy: I('<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/>'),
  prompt: I('<path d="M9 18.5h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.6v.6h6v-.6c0-.6.3-1.2.8-1.6A6.5 6.5 0 0 0 12 2.5z"/>'),
  lock: I('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  check: I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  flame: I('<path d="M12 21.5c-3.6 0-6.5-2.6-6.5-6.2 0-4.3 4.2-6.1 4.2-10.8 3.6 1.9 6 5 6 7.6.9-.7 1.4-1.9 1.4-3.1 1.5 1.4 1.4 3.6 1.4 5.8 0 3.9-2.9 6.7-6.5 6.7z"/>'),
  bolt: I('<path d="M13.2 3 5 13.5h6.2L10.6 21 19 10.5h-6.3z"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  gear: I('<path d="M4 7h9M19 7h1M4 12h3M13 12h7M4 17h10M20 17h0"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="12" r="2.2"/><circle cx="17" cy="17" r="2.2"/>'),
  braces: I('<path d="M8.5 4C6.5 4 6 5 6 6.5v2.8c0 1.2-.8 2.2-2 2.7 1.2.5 2 1.5 2 2.7v2.8C6 19 6.5 20 8.5 20M15.5 4c2 0 2.5 1 2.5 2.5v2.8c0 1.2.8 2.2 2 2.7-1.2.5-2 1.5-2 2.7v2.8c0 1.5-.5 2.5-2.5 2.5"/>'),
  cube: I('<path d="M12 2.8 20 7.3v9.4L12 21.2 4 16.7V7.3z"/><path d="M4 7.3 12 12l8-4.7M12 12v9.2"/>'),
  dumbbell: I('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'),
  trophy: I('<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5v4M8.5 20.5h7M9.5 17.5h5"/>'),
  crown: I('<path d="M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z"/><path d="M5 20.5h14"/>'),
  flag: I('<path d="M5.5 21V4M5.5 4.5h11l-2.5 4 2.5 4h-11"/>'),
  key: I('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M8 15.5h8M8 9.5h0M12 9.5h0M16 9.5h0"/>'),
  kbL: I('<rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M13 8.5 10 12.5h3l-1 3.5"/>'),
  kbC: I('<rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="m9 9.5-2.5 2.5L9 14.5M15 9.5l2.5 2.5-2.5 2.5"/>'),
};
const MARK = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="9" fill="var(--mark-bg)"/><rect x="6" y="8" width="5" height="5" rx="1.6" fill="var(--mark-line)"/><rect x="13.5" y="8" width="5" height="5" rx="1.6" fill="var(--mark-line)"/><rect x="21" y="8" width="5" height="5" rx="1.6" fill="var(--mark-line)"/><rect x="6" y="15.5" width="20" height="6" rx="2.2" fill="var(--mark-ruler)"/><rect x="9.5" y="23.5" width="13" height="2.6" rx="1.3" fill="var(--mark-line)"/></svg>`;

/* Pen Reader's plants (ported from tools/make_plants.py): one leaf shape, a clay pot, one flower.
   Keygrove's plant grows a stem at a time as you earn XP. */
const nf = v => (Math.round(v * 10) / 10).toString();
function leafP(L, fat = .36) { const W = L * fat;
  return `<g class="leaf"><path class="lf" d="M0 0C${nf(.28*L)} ${nf(-W)} ${nf(.72*L)} ${nf(-.86*W)} ${nf(L)} 0C${nf(.72*L)} ${nf(.86*W)} ${nf(.28*L)} ${nf(W)} 0 0Z"/><path class="lf2" d="M0 0C${nf(.28*L)} ${nf(-W)} ${nf(.72*L)} ${nf(-.86*W)} ${nf(L)} 0Z"/><path class="rib" d="M0 0L${nf(.8*L)} 0"/></g>`; }
const placed = (x, y, a, inner) => `<g transform="translate(${nf(x)} ${nf(y)}) rotate(${nf(a)})">${inner}</g>`;
function bez(p0, p1, p2, p3, t) { const u = 1 - t;
  const x = u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0], y = u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1];
  const dx = 3*u*u*(p1[0]-p0[0]) + 6*u*t*(p2[0]-p1[0]) + 3*t*t*(p3[0]-p2[0]), dy = 3*u*u*(p1[1]-p0[1]) + 6*u*t*(p2[1]-p1[1]) + 3*t*t*(p3[1]-p2[1]);
  return [x, y, Math.atan2(dy, dx) * 180 / Math.PI]; }
function potP(cx, top, wt, wb, h) { const rh = h * .2;
  const body = `M${nf(cx-wt/2)} ${nf(top+rh-1)}L${nf(cx+wt/2)} ${nf(top+rh-1)}L${nf(cx+wb/2)} ${nf(top+h-5)}Q${nf(cx+wb/2-1)} ${nf(top+h)} ${nf(cx+wb/2-6)} ${nf(top+h)}L${nf(cx-wb/2+6)} ${nf(top+h)}Q${nf(cx-wb/2+1)} ${nf(top+h)} ${nf(cx-wb/2)} ${nf(top+h-5)}Z`;
  const shade = `M${nf(cx+wt*.12)} ${nf(top+rh-1)}L${nf(cx+wt/2)} ${nf(top+rh-1)}L${nf(cx+wb/2)} ${nf(top+h-5)}Q${nf(cx+wb/2-1)} ${nf(top+h)} ${nf(cx+wb/2-6)} ${nf(top+h)}L${nf(cx+wb*.2)} ${nf(top+h)}Z`;
  const rw = wt + h * .14;
  return `<path class="pot" d="${body}"/><path class="pot2" d="${shade}"/><rect class="pot3" x="${nf(cx-rw/2)}" y="${nf(top)}" width="${nf(rw)}" height="${nf(rh)}" rx="${nf(rh*.35)}"/>`; }
const STEMS = [[-66, 128, .44, 5], [-36, 164, .3, 7], [-4, 190, .08, 8], [30, 170, .26, 7], [62, 134, .42, 5]];
function plantSVG(stage, size = 110) {
  const g = [.22, .38, .52, .66, .8, .92, 1][Math.max(0, Math.min(6, stage))];
  const show = [[], [2], [1, 2, 3], [1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4]][Math.max(0, Math.min(6, stage))];
  let out = `<svg viewBox="0 0 300 310" width="${size}" aria-hidden="true" focusable="false"><path class="wash" d="M150 22C212 14 276 60 280 128C284 196 244 262 170 268C96 274 26 232 20 158C14 84 82 30 150 22Z"/><ellipse class="shade" cx="150" cy="287" rx="62" ry="7"/>`;
  const base = [150, 226];
  if (!show.length) out += placed(146, 222, -150, leafP(26, .4)) + placed(154, 218, -32, leafP(30, .4));
  for (const k of [0, 4, 1, 3, 2]) { if (!show.includes(k)) continue;
    const [ang, len0, bend, cnt0] = STEMS[k], len = len0 * g, count = Math.max(2, Math.round(cnt0 * (.4 + .6 * g))), r = ang * Math.PI / 180;
    const tip = [base[0] + Math.sin(r) * len, base[1] - Math.cos(r) * len * (1 - bend * .55)], mid = [base[0] + Math.sin(r) * len * .3, base[1] - len * .64];
    const p0 = base, p1 = [base[0] + Math.sin(r) * 5, base[1] - len * .36], p2 = mid, p3 = tip;
    out += `<g class="frond ${k % 2 ? "deep" : ""}"><path class="stem" d="M${nf(p0[0])} ${nf(p0[1])}C${nf(p1[0])} ${nf(p1[1])} ${nf(p2[0])} ${nf(p2[1])} ${nf(p3[0])} ${nf(p3[1])}"/>`;
    for (let n = 0; n < count; n++) { const t = .44 + .5 * n / (count - 1); const [x, y, a] = bez(p0, p1, p2, p3, t); const sz = (27 - 11 * n / (count - 1)) * (.6 + .4 * g);
      for (const side of [1, -1]) out += placed(x, y, a + side * (56 - 10 * n / (count - 1)), leafP(sz, .36)); }
    const [x, y, a] = bez(p0, p1, p2, p3, 1); out += placed(x, y, a, leafP(17 * (.6 + .4 * g), .38)) + "</g>";
    if (stage >= 6 && k === 2) out += `<g transform="translate(${nf(x)} ${nf(y - 4)})">${[0, 1, 2, 3, 4].map(q => `<ellipse class="petal" cx="0" cy="-8" rx="5" ry="7.5" transform="rotate(${q * 72})"/>`).join("")}<circle class="eye" r="4"/></g>`;
  }
  return out + `<ellipse class="soil" cx="150" cy="228" rx="46" ry="5"/>${potP(150, 224, 92, 68, 62)}</svg>`;
}
function sprigSVG() {
  const pts = [[2, 30], [30, 20], [62, 13], [96, 12]]; const segs = [];
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    segs.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]); }
  const along = fr => { const pos = fr * segs.length, i = Math.min(Math.floor(pos), segs.length - 1); return bez(...segs[i], pos - i); };
  let d = `M${segs[0][0][0]} ${segs[0][0][1]}` + segs.map(([, c1, c2, p]) => `C${nf(c1[0])} ${nf(c1[1])} ${nf(c2[0])} ${nf(c2[1])} ${nf(p[0])} ${nf(p[1])}`).join("");
  let out = `<svg class="sprig" viewBox="0 0 112 40" aria-hidden="true"><path class="stem" style="stroke-width:1.8" d="${d}"/>`;
  for (let n = 0; n < 7; n++) { const [x, y, a] = along(.14 + .8 * n / 6); out += placed(x, y, a + (n % 2 ? 50 : -50), leafP(17 - n, .38)); }
  const [x, y, a] = along(1); return out + placed(x, y, a, leafP(12, .4)) + "</svg>";
}
const SPRIG = sprigSVG();

/* ---------------- home ---------------- */
function renderTop() {
  rollDay(); const st = streakNow(), pct = Math.min(1, S.dayXp / S.goal), C = 2 * Math.PI * 9;
  const tab = (id, icon, label) => `<button data-course="${id}" aria-pressed="${S.course === id}">${icon}<span>${label}</span></button>`;
  $("#top").innerHTML = `<div class="in"><div class="brand">${MARK}<span>Keygrove</span></div>
  <div class="tabs" role="group" aria-label="Course">${tab("L", ICON.kbL, "Lightning")}${tab("C", ICON.kbC, "Code")}${tab("F", ICON.cube, "Fusion")}${CO.P ? tab("P", ICON.braces, "C++") : ""}</div>
  <div class="topside"><span class="stat streak ${S.lastDay === today() ? "" : "off"}" title="Day streak">${ICON.flame}${st}</span>
  <span class="stat xp" title="Total XP">${ICON.bolt}${S.xp} XP</span>
  <span class="stat goal" title="Today's goal: ${S.dayXp} of ${S.goal} XP"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="var(--sunken)" stroke-width="4"/><circle cx="12" cy="12" r="9" fill="none" stroke="var(--leaf)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 12 12)"/></svg>${S.dayXp}/${S.goal}</span>
  <button class="x" id="gear" aria-label="Settings" title="Settings">${ICON.gear}</button></div></div>`;
}
const NODE_ICON = n => n.t === "practice" ? ICON.dumbbell : n.t === "trophy" ? ICON.trophy : n.t === "legend" ? ICON.crown : n.t === "exam" ? ICON.flag
  : n.t === "copy" ? ICON.copy : n.t === "prompt" ? ICON.prompt : n.kind === "fusion" || n.kind === "connect" || n.kind === "units" || n.kind === "calibrate" ? ICON.cube
  : n.kind === "cpp" ? ICON.braces : n.kind === "cppsetup" ? ICON.gear : n.kind === "recog" || n.kind === "chain" ? ICON.key : n.sprint ? ICON.speed : ICON.practice;
function viewSection(cid) { const v = S.c[cid].view, c = seq(cid)[curIdx(cid)]; return v != null && sectionState(cid, v) !== "lock" && sectionState(cid, v) !== "soon" ? v : c ? c.s : 0; }
function renderHome() {
  renderTop();
  const cid = S.course, co = CO[cid], vs = viewSection(cid);
  const narrow = innerWidth < 600, offs = [0, 56, 92, 56, 0, -56, -92, -56].map(o => narrow ? Math.round(o * .45) - 44 : o);
  let h = "", firstLocked = co.sections.findIndex((_, s) => sectionState(cid, s) === "lock");
  co.sections.forEach((sec, s) => {
    const st = sectionState(cid, s), [dn, tot] = sec.soon ? [0, 0] : sectionProgress(cid, s), open = s === vs;
    h += `<section class="sec ${st} ${open ? "open" : ""}"><div class="sechead"><div class="secnum">${st === "done" ? ICON.check : st === "lock" || st === "soon" ? ICON.lock : s + 1}</div>
      <div class="sectxt"><small>${co.name} · Section ${s + 1}${sec.soon ? " · coming in an update" : ""}</small><h2>${esc(sec.title)}</h2><p>${esc(sec.desc)} <span class="mut">· Goal: ${esc(sec.goal)}</span></p>${!sec.soon ? `<div class="meter"><i style="width:${tot ? 100 * dn / tot : 0}%"></i></div>` : ""}</div>
      <div class="secact">${open ? "" : st === "lock" && s === firstLocked ? `<button class="btn ghost" data-jump="${s}">Jump here?</button>` : st !== "lock" && st !== "soon" ? `<button class="btn ghost" data-view="${s}">${st === "done" ? "Review" : "Continue"}</button>` : ""}</div></div>`;
    if (sec.soon && open === false) { h += `<div class="soonlist">${sec.units.map((u, i) => `<span><b>Unit ${i + 1}</b> ${esc(u.title)}</span>`).join("")}</div>`; }
    if (open && !sec.soon) {
      let k = 0;
      sec.units.forEach((u, ui) => {
        const fs = u.nodes.map((node, ni) => ({cid, s, u:ui, n:ni, id:nodeKey(cid, s, ui, ni), node, unit:u, sec}));
        const req = fs.filter(f => f.node.t !== "legend"), doneN = req.filter(f => isDone(cid, f.id, f.node)).length, gold = fs.some(f => f.node.t === "legend" && isDone(cid, f.id, f.node));
        h += `<section class="unit ${gold ? "gold" : ""}"><div class="ubar">${SPRIG}<div><small>Unit ${ui + 1}${u.gate ? ` · ${u.gate} wpm` : ""}${gold ? " · Legendary" : ""}</small><h2>${esc(u.title)}</h2><p>${esc(u.desc)}</p></div>
          <div class="uprog">${doneN}/${req.length}<div class="meter"><i style="width:${100 * doneN / req.length}%"></i></div></div></div><div class="nodes">`;
        for (const f of fs) {
          const state = nodeState(f), lv = lvOf(cid, f.id), L = levelsOf(f.node);
          const icon = state === "done" || state === "gold" ? (f.node.t === "legend" ? ICON.crown : ICON.check) : state === "lock" ? ICON.lock : NODE_ICON(f.node);
          const off = offs[k++ % offs.length], side = narrow || off >= 0 ? "r" : "l";
          const ring = L > 1 && state !== "done" ? `<svg class="lvring" viewBox="0 0 80 80" aria-hidden="true">${Array.from({length:L}, (_, i) => { const a0 = -90 + i * 360 / L + 4, a1 = -90 + (i + 1) * 360 / L - 4, r = 38, p = a => [40 + r * Math.cos(a * Math.PI / 180), 40 + r * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `<path d="M${nf(x0)} ${nf(y0)} A${r} ${r} 0 0 1 ${nf(x1)} ${nf(y1)}" class="${i < lv ? "on" : ""}"/>`; }).join("")}</svg>` : "";
          const label = nodeName(f) + (L > 1 && state !== "done" ? ` · ${lv}/${L}` : "");
          h += `<div class="nodewrap" style="transform:translateX(${off}px)">${state === "cur" ? `<div class="mascot ${side === "r" ? "ml" : "mr"}">${plantSVG(stageOf(S.xp), 120)}</div>` : ""}<button class="node ${state} t-${f.node.t}" data-node="${f.id}" aria-label="${esc(label)}${state === "lock" ? " (locked)" : ""}">${ring}${icon}${state === "cur" ? `<span class="bubble">${lv ? "Continue" : "Start"}</span>` : ""}</button><div class="nlabel ${side}">${esc(label)}</div></div>`;
        }
        h += `</div></section>`;
      });
      if (sec.exam) { const f = locate(examKey(cid, s)), st2 = nodeState(f), lv = lvOf(cid, f.id), L = levelsOf(f.node);
        h += `<div class="exam ${st2}"><div>${ICON.flag}</div><div><small>Section ${s + 1} checkpoint</small><h3>${esc(f.node.name)}</h3><p class="mut">${f.node.wpm ? `${f.node.wpm} wpm at ${f.node.acc}% accuracy${f.node.days ? `, on ${f.node.days} different days (${lv}/${L})` : ""}` : f.node.cards ? `${f.node.cards.length} coding challenge${f.node.cards.length > 1 ? "s" : ""}, checked by running your code` : esc(FU && f.node.task ? FU.T[f.node.task].brief : "")}</p></div><button class="btn" data-node="${f.id}" ${st2 === "lock" ? "disabled" : ""}>${st2 === "done" ? "Retake" : "Start"}</button></div>`; }
    }
    h += `</section>`;
  });
  if (curIdx(cid) >= seq(cid).length) h += `<div class="card" style="text-align:center">${plantSVG(6, 200)}<h3>Everything available is finished</h3><p class="mut">Keep your streak with personal practice; new sections arrive in updates.</p></div>`;
  $("#path").innerHTML = h;
  renderSide(); drawVines();
  const curBtn = document.querySelector(".node.cur"); if (curBtn && !renderHome.scrolled) { renderHome.scrolled = true; curBtn.scrollIntoView({block:"center"}); }
}
// the vine: a stem runs through each unit's lessons; it's solid (grown) up to your last finished lesson, and every finished lesson grows a pair of leaves
function drawVines() {
  for (const box of document.querySelectorAll(".nodes")) {
    const old = box.querySelector(".vinesvg"); if (old) old.remove();
    const br = box.getBoundingClientRect(), nodes = [...box.querySelectorAll(".node")];
    if (nodes.length < 2 || !br.width) continue;
    const pts = nodes.map(n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2 - br.left, r.top + r.height / 2 - br.top, n.classList.contains("done")]; });
    let d = `M${nf(pts[0][0])} ${nf(pts[0][1])}`, grown = "", leaves = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], my = (y1 + y2) / 2, seg = ` C${nf(x1)} ${nf(my)} ${nf(x2)} ${nf(my)} ${nf(x2)} ${nf(y2)}`;
      d += seg; if (pts[i][2]) { grown += `M${nf(x1)} ${nf(y1)}` + seg;
        const [lx, ly, la] = bez([x1, y1], [x1, my], [x2, my], [x2, y2], .5);
        leaves += placed(lx, ly, la - 58, leafP(22, .38)) + placed(lx, ly, la + 58 + 180, leafP(20, .38)); }
    }
    box.insertAdjacentHTML("afterbegin", `<svg class="vinesvg" aria-hidden="true"><path class="stem" d="${d}"/><path class="stem grown" d="${grown}"/>${leaves}</svg>`);
  }
}
window.addEventListener("resize", () => { clearTimeout(drawVines.t); drawVines.t = setTimeout(() => { if ($("#lesson").hidden) { const sy = scrollY; renderHome(); scrollTo(0, sy); } }, 150); });
function weakKeysHtml(cid) {
  const cs = S.c[cid];
  const keys = Object.keys(cs.k).filter(c => cs.k[c].r.length >= 5).sort((a, b) => kWpm(cs, a) - kWpm(cs, b)).slice(0, 5);
  if (!keys.length) return `<p class="mut">After a few lessons, your slowest keys and letter pairs show up here.</p>`;
  const top = Math.max(S.target * 1.5, ...keys.map(c => kWpm(cs, c)));
  const pairs = Object.entries(cs.p).filter(([p, s]) => s.r.length >= 4).map(([p, s]) => [p, wpmOf(avg(s.r))]).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const conf = Object.entries(cs.cf).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `<div class="rows">${keys.map(c => `<div class="r"><b>${esc(c.toUpperCase())}</b><div class="meter"><i style="width:${100 * kWpm(cs, c) / top}%"></i></div><span class="mut">${kWpm(cs, c)} wpm</span></div>`).join("")}</div>
   ${pairs.length ? `<p class="mut" style="margin-top:8px">Slowest pairs</p><div class="pairs">${pairs.map(([p, w]) => `<span><b>${esc(p)}</b> ${w}</span>`).join("")}</div>` : ""}
   ${conf.length ? `<p class="mut" style="margin-top:8px">Most mixed up</p><div class="pairs">${conf.map(([k, n]) => `<span><b>${esc(k)}</b> ${n}×</span>`).join("")}</div>` : ""}`;
}
function miniKb(cid) {
  const L = LAY[cid];
  return `<div class="kb">${[0, 1, 2].map(r => `<div class="krow" style="padding-left:${[0, 2.5, 7.5][r]}%">${[...L.base.slice(r * 10, r * 10 + 10)].map((c, j) => { const i = r * 10 + j, a = L.alt ? L.alt[i] : null;
    return `<div class="k z${zone(i)}${[13, 16].includes(i) ? " hm" : ""}">${a && a !== "·" ? `<span class="al">${esc(a)}</span>` : ""}${esc(c === "'" ? "’" : c.toUpperCase())}</div>`; }).join("")}</div>`).join("")}</div>`;
}
function renderSide() {
  const cid = S.course, st = stageOf(S.xp), next = STAGES[st + 1];
  const plant = `<div class="card"><div class="plantbox">${plantSVG(st, 110)}<div><h3>Your ${STAGE_NAMES[st].toLowerCase()}</h3><p class="mut" style="margin-bottom:10px">${next ? `${next - S.xp} XP until it grows` : "Fully grown, and blooming."}</p><div class="meter"><i style="width:${next ? 100 * (S.xp - STAGES[st]) / (next - STAGES[st]) : 100}%"></i></div></div></div></div>
  <div class="card"><h3>Today</h3><p class="mut" style="margin-bottom:10px">${S.dayXp >= S.goal ? "Goal reached. Your streak is safe." : `${S.goal - S.dayXp} XP to keep your streak going`}</p><div class="meter honey"><i style="width:${Math.min(100, 100 * S.dayXp / S.goal)}%"></i></div><p style="margin-top:10px"><span class="today">${ICON.flame}${streakNow()} day streak</span></p></div>`;
  if (cid === "P") {
    const cs = S.c.P, seen = Object.keys(cs.hl), due = seen.filter(k => recall("P", k) < .5).length;
    const [dn, tot] = [seq("P").filter(x => isDone("P", x.id, x.node)).length, seq("P").length];
    $("#side").innerHTML = plant + `<div class="card"><h3>C++ compiler</h3><p class="mut" id="cppst" style="margin:0">${window.kgNative ? "Checking…" : "In the browser, simple lessons run in a built-in interpreter. The desktop app compiles real C++."}</p></div>
    <div class="card"><h3>Your road</h3><p class="mut" style="margin-bottom:10px">${dn} of ${tot} lessons done. It ends with PID controllers and a neural network written from scratch.</p><div class="meter"><i style="width:${100 * dn / tot}%"></i></div>
      <p class="mut" style="margin:10px 0 0">${seen.length ? `${due} exercise${due === 1 ? "" : "s"} due for review in your next personal practice.` : "Exercises you get wrong come back in personal practice."}</p></div>`;
    if (window.kgNative) cppStatus().then(st => { const el = $("#cppst"); if (el) el.textContent = st.found ? `Using ${st.label}.` : "Not set up yet. The first lesson does it for you."; });
    return;
  }
  if (cid === "F") {
    const cs = S.c.F, cal = Object.keys(cs.cal).length;
    const weak = dueItems("F", Object.keys(FU.CMDS), 5);
    $("#side").innerHTML = plant + `<div class="card"><h3>Fusion bridge</h3><p class="mut" id="brstat" style="margin-bottom:8px">${BR.ok ? "Connected to Fusion." : "Not connected. The first Setup lesson walks you through it."}</p>
      <p class="mut" style="margin:0">${window.kgNative ? (BR.hook ? "Keyboard check is on." : "Keyboard check starts during Fusion lessons.") : "Fusion lessons need the Keygrove desktop app."}</p></div>
    <div class="card"><h3>Shortcut keyboard</h3><p class="mut" style="margin-bottom:10px">Where the keys sit in lessons. Lightning is the default.</p><div class="seg"><button data-fl="L" aria-pressed="${S.fl === "L"}">Lightning</button><button data-fl="Q" aria-pressed="${S.fl === "Q"}">QWERTY</button></div></div>
    <div class="card"><h3>Due for review</h3>${weak.length ? `<div class="pairs">${weak.map(k => `<span><b>${esc(keyLabel(FU.CMDS[k]))}</b> ${esc(FU.CMDS[k].name)}</span>`).join("")}</div>` : `<p class="mut">Commands you've practised show up here when they're due.</p>`}
      <p class="mut" style="margin:10px 0 0">${cal}/${FU.CUSTOM.length} custom shortcuts set up in Fusion.</p></div>`;
    return;
  }
  $("#side").innerHTML = plant + `<div class="card"><h3>Weak spots</h3>${weakKeysHtml(cid)}<button class="btn ghost" id="freeprac" style="width:100%;margin-top:12px">Practise weak spots</button></div>
  <div class="card"><h3>${LAY[cid].name} layout</h3>${cid === "C" ? `<p class="mut" style="margin-bottom:10px">Symbols sit under <b>Right Alt</b>. Lessons show them in terracotta.</p>` : `<p class="mut" style="margin-bottom:10px">Each colour is one finger.</p>`}${miniKb(cid)}</div>`;
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-course],[data-node],[data-view],[data-jump],[data-fl],#gear,#freeprac");
  if (!t || t.disabled) return;
  if (t.dataset.course) { S.course = t.dataset.course; save(); renderHome.scrolled = false; renderHome(); if (S.course === "F") bridgePing(); }
  else if (t.dataset.node) openNode(t.dataset.node);
  else if (t.dataset.view) { S.c[S.course].view = +t.dataset.view; save(); renderHome.scrolled = false; renderHome(); }
  else if (t.dataset.jump) { const s = +t.dataset.jump, prev = s - 1; const f = locate(examKey(S.course, prev)); f.jump = s; openNode(f.id, f); }
  else if (t.dataset.fl) { S.fl = t.dataset.fl; save(); renderSide(); }
  else if (t.id === "gear") openSettings();
  else if (t.id === "freeprac") { const cid = S.course; runTyping({cid, free:true, node:{t:"practice", levels:1}, unit:{gate:S.target, acc:94, nodes:[]}, id:null}, 0); }
});

/* ---------------- lesson shell ---------------- */
let active = null;         // current typing session
function openLesson(title) {
  const el = $("#lesson"); el.hidden = false; document.body.style.overflow = "hidden";
  el.innerHTML = `<div class="lhead"><button class="x" id="quit" aria-label="Quit lesson">${ICON.x}</button><div class="prog"><i id="lprog" style="width:0%"></i></div><span class="chip" id="lchip">–</span></div>
  <div class="lbody" id="lbody"></div><div class="lfoot" id="lfoot"><div class="in" id="lfootin"></div></div>`;
  $("#quit").onclick = closeLesson;
  return $("#lbody");
}
function closeLesson() { active = null; if (typeof fusionStop === "function") fusionStop(); $("#lesson").hidden = true; $("#lesson").innerHTML = ""; document.body.style.overflow = ""; renderHome(); }
function setProg(p) { const i = $("#lprog"); if (i) i.style.width = Math.round(100 * p) + "%"; }
function foot(html, cls = "") { const f = $("#lfoot"); if (!f) return; f.className = "lfoot " + cls; $("#lfootin").innerHTML = html; }

/* keyboard view inside lessons */
function kbHtml(cid) {
  const L = LAY[cid];
  return `<div class="kb" id="kb">${[0, 1, 2].map(r => `<div class="krow" style="padding-left:${[0, 2.5, 7.5][r]}%">${[...L.base.slice(r * 10, r * 10 + 10)].map((c, j) => { const i = r * 10 + j, a = L.alt ? L.alt[i] : null;
    return `<div class="k z${zone(i)}${[13, 16].includes(i) ? " hm" : ""}" id="k${i}"><span class="ql">${QLAB[i]}</span>${a && a !== "·" ? `<span class="al">${esc(a)}</span>` : ""}${esc(c === "'" ? "’" : c.toUpperCase())}</div>`; }).join("")}</div>`).join("")}</div>
   <div class="mods"><span class="mod" id="mShift">Shift</span><span class="mod sp" id="mSpace">space</span>${L.alt ? `<span class="mod" id="mAlt">Right Alt</span>` : ""}<span class="mod" id="mEnter">Enter</span></div>`;
}
function paintKb(cid, next, set) {
  const L = LAY[cid]; if (!$("#kb")) { const h = $("#hint"); if (h) h.textContent = ""; return; }
  for (let i = 0; i < 30; i++) { const el = $("#k" + i); if (!el) return; el.classList.remove("nx"); el.classList.toggle("off", !!set && !set.includes(L.base[i]) && !(L.alt && set.includes(L.alt[i]))); }
  for (const m of ["mShift", "mSpace", "mAlt", "mEnter"]) { const el = $("#" + m); if (el) el.classList.remove("on"); }
  const w = where(cid, next), hint = $("#hint");
  if (!w) { if (hint) hint.textContent = ""; return; }
  if (w.space) { $("#mSpace").classList.add("on"); if (hint) hint.textContent = "Space: either thumb"; return; }
  if (w.enter) { $("#mEnter").classList.add("on"); if (hint) hint.textContent = "Enter: new line (indent is automatic)"; return; }
  if (w.shift) $("#mShift").classList.add("on");
  if (w.alt && $("#mAlt")) $("#mAlt").classList.add("on");
  if (w.i != null) { const el = $("#k" + w.i); el.classList.add("nx");
    if (hint) hint.innerHTML = `<span class="fn" style="background:var(--f${zone(w.i)}s);color:var(--f${zone(w.i)})">${FN[FC[w.i % 10]]}</span>${w.alt ? " + hold Right Alt" : ""}${w.shift ? " + Shift" : ""} <span class="mut">· your ${esc(QLAB[w.i])} key</span>`; }
  else if (hint) hint.innerHTML = `<span class="mut">Type it with ${esc(w.other)}</span>`;
}
function flash(cid, ch, bad) { const w = where(cid, ch); if (!w || w.i == null) return; const el = $("#k" + w.i); if (!el) return; el.classList.add(bad ? "ms" : "hit"); setTimeout(() => el.classList.remove("ms", "hit"), 140); }

/* ---------------- typing session ---------------- */
function TypeSession(o) {
  // o: {cid, text, code:bool, set, el, onDone(res), onKey()}
  const T = {o, text:o.text, pos:0, miss:0, missAt:new Set(), t0:0, last:0, typed:0};
  T.render = () => {
    const t = T.text; let h = "";
    if (o.code) {
      let lead = true;
      for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === "\n") { h += `<span class="ch nl ${i === T.pos ? "cc" : ""}">↵</span>\n`; lead = true; continue; }
        if (c !== " ") lead = false;
        const k = lead && c === " " ? "ind" : i < T.pos ? (T.missAt.has(i) ? "cx" : "cd") : i === T.pos ? "cc" : "cf";
        h += `<span class="ch ${k}">${c === " " ? " " : esc(c)}</span>`; }
      o.el.innerHTML = `<div class="typecode" id="tc">${h}</div><div class="paused">Click here, then type</div>`;
      const cur = o.el.querySelector(".ch.cc"); if (cur) { const box = $("#tc"); const top = cur.offsetTop - box.offsetTop; if (top > box.scrollTop + box.clientHeight - 60 || top < box.scrollTop) box.scrollTop = top - 60; }
    } else {
      h = "<span class=wd>";
      for (let i = 0; i < t.length; i++) { const c = t[i], k = i < T.pos ? (T.missAt.has(i) ? "cx" : "cd") : i === T.pos ? "cc" : "cf";
        h += c === " " ? `</span><span class="ch ${k}">&nbsp;</span><wbr><span class=wd>` : `<span class="ch ${k}">${esc(c)}</span>`; }
      o.el.innerHTML = `<div class="typeline">${h}</span></div><div class="paused">Click here, then type</div>`;
    }
    paintKb(o.cid, T.text[T.pos], o.set);
  };
  T.key = (e) => {
    const exp = T.text[T.pos];
    const c = readKey(o.cid, e, exp); if (c == null) return false;
    const now = performance.now(); if (!T.t0) { T.t0 = now; T.last = now; }
    if (c === exp) {
      const dt = now - T.last;
      if (T.pos > 0 && dt < 2500) record(o.cid, T.text[T.pos - 1], c, dt, T.missAt.has(T.pos));
      if (o.tally && c !== " " && c !== "\n") { const t = o.tally[kname(c)] || (o.tally[kname(c)] = {n:0, m:0}); t.n++; if (T.missAt.has(T.pos)) t.m++; }
      T.last = now; T.pos++; T.typed++; flash(o.cid, c, false);
      if (exp === "\n") { while (T.text[T.pos] === " ") T.pos++; }
      if (T.pos >= T.text.length) { T.finish(); return true; }
    } else {
      flash(o.cid, c, true);
      if (!T.missAt.has(T.pos)) { T.miss++; T.missAt.add(T.pos); recordMiss(o.cid, exp, c); }
    }
    T.render(); o.onKey && o.onKey(T); return true;
  };
  T.wpm = () => { if (!T.t0 || T.typed < 2) return 0; return Math.round(T.typed / 5 / ((performance.now() - T.t0) / 60000)); };
  T.finish = () => { const mins = (performance.now() - T.t0) / 60000; const wpm = Math.round(T.typed / 5 / mins), acc = Math.max(0, Math.round(100 * (1 - T.miss / Math.max(1, T.typed)))); active = null; save(); o.onDone({wpm, acc}); };
  while (T.text[T.pos] === " ") T.pos++;
  T.render(); active = T; return T;
}
document.addEventListener("keydown", e => {
  if (e.code === "AltRight") { altHeld = true; if (active) e.preventDefault(); return; }
  if (!active || e.ctrlKey || e.metaKey || (e.altKey && !altHeld)) return;
  if (e.target.closest && e.target.closest("textarea,select,input")) return;
  if (e.code === "Backspace" || e.code === "Tab") { e.preventDefault(); return; }
  if (active.key(e)) e.preventDefault();
});
document.addEventListener("keyup", e => { if (e.code === "AltRight") altHeld = false; });
window.addEventListener("blur", () => { altHeld = false; const s = document.querySelector(".stage"); if (s) s.classList.add("blur"); });
window.addEventListener("focus", () => { const s = document.querySelector(".stage"); if (s) s.classList.remove("blur"); });

/* ---------------- node launchers ---------------- */
function toast(msg) { const t = document.createElement("div"); t.textContent = msg; t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:12px 18px;border-radius:14px;font-weight:800;z-index:50"; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function openNode(id, pre) {
  const f = pre || locate(id), st = nodeState(f);
  if (!pre && st === "lock") { toast(f.node.t === "legend" ? "Pass the unit review first." : "Finish the lessons before this one first."); return; }
  const level = Math.min(lvOf(f.cid, f.id), levelsOf(f.node) - 1);
  if (f.cid === "F") return runFusion(f, level);
  if (f.cid === "P") return runCppNode(f);
  const n = f.node;
  if (n.t === "copy") return startCopy(f);
  if (n.t === "prompt") return startPrompt(f);
  if (f.exam && n.prompt && level === 1) return startPrompt(f, {random:true, par:15 * 60});
  runTyping(f, level);
}
function stageHtml(extra = "") { return `<div class="stage" id="stage" tabindex="0" aria-label="Typing area. Click, then type."></div><div class="hint" id="hint"></div>${extra}`; }
function bindStage() { const st = $("#stage"); st.addEventListener("click", () => { window.focus(); st.focus(); st.classList.remove("blur"); }); if (!document.hasFocus()) st.classList.add("blur"); st.focus(); }

/* one typing level: a few runs, then a pass/fail against the level's target */
function runTyping(f, level) {
  const cid = f.cid, n = f.node, cs = S.c[cid];
  const kind = n.t === "lesson" || f.exam ? "lesson" : n.t;
  let spec = kind === "lesson" ? n : unitSpec(f);
  if (kind === "practice") { const all = f.free || f.s > 0 ? LAY[cid].order : letterSet(cid, Math.max(cs.unl, f.unit.cap || 4)); spec = {kind:"practiceDue", set:all}; }
  const tg = f.free ? {wpm:0, acc:0} : targetFor(f, level), runs = kind === "practice" ? 3 : kind === "trophy" || kind === "legend" ? runsFor(spec) + 1 : runsFor(spec);
  const hideKb = kind === "legend" || f.exam;
  const title = f.free ? "Weak-spot practice" : f.exam ? n.name : `${nodeName(f)}${levelsOf(n) > 1 ? ` · level ${level + 1} of ${levelsOf(n)}` : ""}`;
  const body = openLesson(); let k = 0, tot = {wpm:0, acc:0}; const tally = {};
  const goal = f.free ? "Your slowest and most-forgotten keys." : `Pass: <b>${tg.wpm} wpm</b> at <b>${tg.acc}%</b> accuracy${hideKb ? ", no keyboard shown" : ""}.`;
  body.innerHTML = `<h1 class="ltitle">${esc(title)}</h1><p class="mut" id="sub">${goal}</p>${stageHtml()}${hideKb ? "" : kbHtml(cid)}`;
  bindStage();
  const go = () => {
    let set = spec.set || setFor(cid, spec, f), text;
    if (spec.kind === "practiceDue") { const due = dueItems(cid, [...set], 3); text = practiceText(cid, set, 10, due); $("#sub").innerHTML = goal + (due.length ? ` Due for review: <b class="mono">${esc(due.join(" "))}</b>` : ""); }
    else { text = textFor(cid, spec, f); if (spec.kind === "keys") { cs.unl = Math.max(cs.unl, set.length); $("#sub").innerHTML = `${goal} Keys in play: <b class="mono">${esc(set)}</b>`; } }
    TypeSession({cid, set:spec.kind === "keys" || spec.kind === "capwords" ? set : null, el:$("#stage"), text, tally,
      onKey:T => { $("#lchip").textContent = T.wpm() + " wpm"; if (tg.wpm) $("#lchip").style.color = T.wpm() >= tg.wpm ? "var(--leaf-ink)" : ""; setProg((k + T.pos / text.length) / runs); },
      onDone:r => {
        k++; tot.wpm += r.wpm; tot.acc += r.acc; push(cs.hist, r.wpm, 60); cs.best = Math.max(cs.best, r.wpm);
        let unlocked = "";
        if (spec.kind === "keys" && set.length < spec.cap && [...set].every(c => kReady(cs, c))) { cs.unl = set.length + 1; unlocked = LAY[cid].order[set.length]; toast(`New key unlocked: ${unlocked}`); }
        save();
        if (k < runs) return go();
        for (const [c, v] of Object.entries(tally)) if (v.n >= 3) hlUpdate(cid, c, v.m / v.n <= .05);
        const wpm = Math.round(tot.wpm / runs), acc = Math.round(tot.acc / runs);
        if (f.free || (wpm >= tg.wpm && acc >= tg.acc)) return levelUp(f, {wpm, acc, unlocked});
        save();
        foot(`<div><h3>${wpm < tg.wpm ? `${wpm} wpm. This level needs ${tg.wpm}.` : `${acc}% accuracy. This level needs ${tg.acc}%.`}</h3><p class="mut" style="margin:0">${wpm < tg.wpm ? "Stay relaxed and keep a steady rhythm; speed follows accuracy." : "Slow down a touch and aim for clean keystrokes."}</p></div><div style="display:flex;gap:10px"><button class="btn ghost" id="bquit2">Back to path</button><button class="btn" id="bretry">Try again</button></div>`, "bad");
        $("#bretry").onclick = () => { foot(""); k = 0; tot = {wpm:0, acc:0}; go(); }; $("#bquit2").onclick = closeLesson;
      }});
  };
  go();
}
const XP_FOR = {lesson:10, practice:10, trophy:20, legend:40, exam:50, copy:20, prompt:30};
function levelUp(f, r) {
  if (f.free) return complete(null, {...r, xp:5, title:"Practice done!"});
  const cs = S.c[f.cid], L = levelsOf(f.node);
  let note = "";
  if (f.exam && f.node.days) {
    const days = cs.days[f.id] || (cs.days[f.id] = []);
    if (!days.includes(today())) days.push(today()); else note = "Already counted today. Pass it again on another day.";
    cs.lv[f.id] = Math.min(L, days.length);
  } else cs.lv[f.id] = Math.min(L, lvOf(f.cid, f.id) + 1);
  if (f.jump != null) { jumpTo(f.cid, f.jump); note = `Section ${f.jump + 1} unlocked.`; }
  if (f.node.t === "legend") cs.gold[nodeKey(f.cid, f.s, f.u, 0)] = 1;
  const doneNow = isDone(f.cid, f.id, f.node);
  const title = f.exam ? (doneNow ? "Checkpoint passed!" : "Day counted!") : f.node.t === "legend" ? "Legendary!" : f.node.t === "trophy" ? "Unit complete!" : doneNow ? "Lesson complete!" : `Level ${lvOf(f.cid, f.id)} of ${L} done!`;
  complete(f, {...r, xp:r.xp || XP_FOR[f.exam ? "exam" : f.node.t] || 10, title, note});
}

/* ---------------- C++ course ---------------- */
const CPP = {status:null};
async function cppStatus(refresh) {
  if (!window.kgNative || !window.kgNative.cppStatus) return CPP.status = {found:false, web:true};
  if (CPP.status && !refresh) return CPP.status;
  try { CPP.status = await window.kgNative.cppStatus(); } catch (e) { CPP.status = {found:false, error:e.message}; }
  return CPP.status;
}
// compile once, run once per test input. Desktop: real compiler. Browser: built-in interpreter for simple programs.
async function cppRun(code, inputs) {
  if (window.kgNative && window.kgNative.cppRun) return window.kgNative.cppRun({code, inputs});
  const res = [];
  for (const inp of inputs) {
    let out = "";
    try { JSCPP.run(code.replace(/#include\s*<(string|vector|algorithm|iomanip|memory|random|cctype)>\n/g, ""), inp, {stdio:{write:s => out += s}, maxTimeout:4000}); res.push({out}); }
    catch (e) { return {ok:false, web:true, compileError:"The browser can't run this program: it needs the real C++ compiler in the Keygrove desktop app.\n\n" + String(e.message || e).split("\n")[0]}; }
  }
  return {ok:true, results:res};
}
const normOut = s => String(s).replace(/\r/g, "").trim().split("\n").map(l => l.replace(/\s+$/, "")).join("\n");
function sameOut(a, b) {
  const ta = normOut(a).split(/\s+/).filter(Boolean), tb = normOut(b).split(/\s+/).filter(Boolean);
  if (ta.length !== tb.length) return false;
  return ta.every((x, i) => { const y = tb[i]; if (x === y) return true; const fx = +x, fy = +y; return x.trim() !== "" && !isNaN(fx) && !isNaN(fy) && Math.abs(fx - fy) <= 1e-3 * Math.max(1, Math.abs(fy)); });
}
// tiny markdown: paragraphs, `code`, **bold**, ``` blocks and "- " bullets
function md(t) {
  const parts = String(t || "").split(/```/);
  return parts.map((p, i) => {
    if (i % 2) return `<pre class="cblock">${esc(p.replace(/^\w*\n/, "").replace(/\n$/, ""))}</pre>`;
    return p.split(/\n\s*\n/).map(par => {
      const lines = par.split("\n").map(l => l.trim()).filter(Boolean); if (!lines.length) return "";
      const fmt = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      if (lines.every(l => l.startsWith("- "))) return `<ul class="mdl">${lines.map(l => `<li>${fmt(l.slice(2))}</li>`).join("")}</ul>`;
      const head = [], items = [];
      for (const l of lines) (l.startsWith("- ") ? items : head).push(l);
      return `<p>${fmt(head.join(" "))}</p>${items.length ? `<ul class="mdl">${items.map(l => `<li>${fmt(l.slice(2))}</li>`).join("")}</ul>` : ""}`;
    }).join("");
  }).join("");
}
function codeView(code) { return `<pre class="cblock">${esc(String(code).replace(/\n$/, ""))}</pre>`; }
function bindCodeEditor(ed, onChange) {
  ed.addEventListener("input", onChange);
  ed.addEventListener("keydown", e => {
    if (e.code === "AltRight") { altHeld = true; e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey) return;
    const ins = s => { ed.setRangeText(s, ed.selectionStart, ed.selectionEnd, "end"); onChange(); };
    if (e.key === "Tab") { e.preventDefault(); ins("    "); return; }
    if (e.key === "Enter") { e.preventDefault(); const before = ed.value.slice(0, ed.selectionStart); const ln = before.slice(before.lastIndexOf("\n") + 1); let ind = (ln.match(/^\s*/) || [""])[0]; if (/\{\s*$/.test(ln)) ind += "    "; ins("\n" + ind); return; }
    if (e.key === "Backspace" || e.key.startsWith("Arrow") || e.key === "Delete" || e.key === "Home" || e.key === "End") return;
    let c = S.inp === "typed" || (S.inp === "auto" && S.det === "typed") ? null : physChar("C", e);
    if (c == null || c === "\n") return;
    e.preventDefault();
    if (c === "}") { const p = ed.selectionStart, before = ed.value.slice(0, p), ls = before.lastIndexOf("\n") + 1; if (/^\s+$/.test(before.slice(ls))) ed.setRangeText(before.slice(ls).slice(4), ls, p, "end"); }
    ins(c);
  });
  ed.addEventListener("keyup", e => { if (e.code === "AltRight") altHeld = false; });
}
function cppCardsFor(f) {
  const n = f.node, cs = S.c.P;
  if (f.exam) return n.cards;
  if (n.t === "lesson") return n.cards;
  if (n.t === "trophy") return f.unit.challenge;
  if (n.t === "legend") { const pool = f.unit.nodes.filter(x => x.t === "lesson").flatMap(x => x.cards).filter(c => c.t === "write"); return [...f.unit.challenge, ...shuffle(pool).slice(0, 2)]; }
  // practice: due cards from this and earlier units, else this unit's own
  const all = [];
  CO.P.sections.forEach((sec, s) => sec.units.forEach((u, ui) => { if (s < f.s || (s === f.s && ui <= f.u)) for (const x of u.nodes) if (x.cards) for (const c of x.cards) if (c.t !== "teach") all.push(c); }));
  const byId = Object.fromEntries(all.map(c => [c.id, c]));
  const due = dueItems("P", Object.keys(byId), 6).map(id => byId[id]);
  const own = f.unit.nodes.filter(x => x.cards).flatMap(x => x.cards).filter(c => c.t !== "teach");
  const pick = [...due, ...shuffle(own)].filter((c, i, a) => a.indexOf(c) === i);
  return pick.slice(0, 5);
}
function runCppNode(f) {
  if (f.node.kind === "cppsetup") return runCppSetup(f);
  const hard = f.node.t === "legend" || f.exam;
  const queue = cppCardsFor(f).map(c => ({c, tries:0})), total = queue.length;
  let done = 0, mistakes = 0;
  const body = openLesson();
  $("#lchip").textContent = "C++";
  const title = f.exam ? f.node.name : nodeName(f);
  const next = () => {
    setProg(done / total);
    if (!queue.length) { save(); return levelUp(f, {xp:XP_FOR[f.exam ? "exam" : f.node.t] || 10, note:mistakes ? `${mistakes} card${mistakes > 1 ? "s" : ""} needed another go.` : "No mistakes."}); }
    const item = queue.shift(), c = item.c;
    const again = ok => { hlUpdate("P", c.id, ok && !item.tries); if (ok) { done++; next(); } else { item.tries++; mistakes++; queue.push(item); next(); } };
    const head = `<h1 class="ltitle">${esc(title)}</h1>`;
    if (c.t === "teach") {
      body.innerHTML = `${head}<div class="teach">${md(c.text)}${c.code ? codeView(c.code) : ""}</div>`;
      foot(`<span class="mut">Read it, then continue.</span><button class="btn" id="bgo">Continue</button>`);
      $("#bgo").onclick = () => { done++; next(); }; $("#bgo").focus(); return;
    }
    if (c.t === "choose") {
      body.innerHTML = `${head}<div class="qtitle">${md(c.q)}</div>${c.code ? codeView(c.code) : ""}<div class="opts">${c.opts.map((o, i) => `<button class="opt" data-o="${i}">${esc(o)}</button>`).join("")}</div>`;
      foot(`<span class="mut">Pick one.</span><span></span>`);
      body.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        const i = +b.dataset.o, ok = i === c.a;
        body.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (+x.dataset.o === c.a) x.classList.add("good"); });
        if (!ok) b.classList.add("bad");
        foot(`<div><h3>${ok ? "Correct!" : "Not quite."}</h3><p class="mut" style="margin:0">${md(c.why)}</p></div><button class="btn" id="bgo">Continue</button>`, ok ? "good" : "bad");
        $("#bgo").onclick = () => again(ok); $("#bgo").focus();
      });
      return;
    }
    if (c.t === "predict") {
      body.innerHTML = `${head}<div class="qtitle">What does this program print?</div>${codeView(c.code)}${c.inp ? `<p class="mut">Input typed in: <code>${esc(c.inp)}</code></p>` : ""}
        <textarea class="ed small" id="pans" spellcheck="false" placeholder="Type the exact output"></textarea>`;
      const ta = $("#pans"); ta.focus();
      foot(`<span class="mut">Spaces and line breaks matter only between values.</span><button class="btn" id="bgo">Check</button>`);
      $("#bgo").onclick = () => {
        const ok = sameOut(ta.value, c.answer); ta.disabled = true;
        foot(`<div><h3>${ok ? "Correct!" : "Not quite."}</h3>${ok ? "" : `<p class="mut" style="margin:0">It prints:</p><pre class="cblock out">${esc(c.answer)}</pre>`}${c.why ? `<p class="mut" style="margin:4px 0 0">${md(c.why)}</p>` : ""}</div><button class="btn" id="bgo2">Continue</button>`, ok ? "good" : "bad");
        $("#bgo2").onclick = () => again(ok); $("#bgo2").focus();
      };
      return;
    }
    // write / fix
    const key = "kg-cpp-" + c.id; let draft = c.starter; try { if (!hard) draft = localStorage.getItem(key) || c.starter; } catch (e) {}
    const shown = c.tests.map((t, i) => ({t, o:c.outs[i]})).filter(x => c.show_in || !x.t);
    body.innerHTML = `${head}<div class="pgrid"><div class="task">${md(c.task)}
        ${c.show_in && c.tests[0] ? `<p class="mut" style="margin-top:10px"><b>Example</b>: input <code>${esc(c.tests[0])}</code> → output <code>${esc(c.outs[0]).replace(/\n/g, "↵")}</code></p>` : ""}
        <div id="chint"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${hard ? "" : `<button class="btn ghost small" id="bhint" ${c.hint ? "" : "hidden"}>Hint</button>`}<button class="btn ghost small" id="breset">Reset code</button></div>
        <div id="out" style="margin-top:12px"></div></div>
      <div><textarea class="ed" id="ed" spellcheck="false" autocapitalize="off" aria-label="Code editor">${esc(draft)}</textarea>
        <p class="mut" style="margin:6px 0 0;font-size:14px">Type with Lightning Code. Enter keeps your indent, Tab adds four spaces.</p></div></div>`;
    const ed = $("#ed"); ed.focus();
    bindCodeEditor(ed, () => { try { localStorage.setItem(key, ed.value); } catch (e) {} });
    if ($("#bhint")) $("#bhint").onclick = () => { $("#chint").innerHTML = `<p class="tip"><b>Hint:</b> ${md(c.hint)}</p>`; };
    $("#breset").onclick = () => { ed.value = c.starter; try { localStorage.removeItem(key); } catch (e) {} };
    let fails = 0;
    foot(`<span class="mut">${window.kgNative ? "Compiled with a real C++ compiler and checked against test inputs." : "Runs in the browser's simple interpreter."}</span><button class="btn" id="brun">Run &amp; check</button>`);
    $("#brun").onclick = async () => {
      const out = $("#out"); $("#brun").disabled = true; out.innerHTML = `<p class="mut">Compiling…</p>`;
      let r; try { r = await cppRun(ed.value, c.tests); } catch (e) { r = {ok:false, compileError:String(e.message || e)}; }
      $("#brun").disabled = false;
      if (!r.ok) { fails++; out.innerHTML = `<p><b>${r.web ? "Needs the desktop app" : "It didn't compile"}</b></p><div class="err">${esc((r.compileError || r.error || "").slice(0, 1500))}</div>${r.web ? "" : `<p class="mut">The first error is usually the real one. Check for a missing ; or } near that line.</p>`}`; return; }
      const res = c.tests.map((t, i) => { const g = r.results[i] || {}; return {t, want:c.outs[i], got:g.timedOut ? "(took too long: is there a loop that never ends?)" : g.out || "", pass:!g.timedOut && sameOut(g.out || "", c.outs[i])}; });
      const reqOk = c.req.every(rx => new RegExp(rx).test(ed.value)) && !c.forbid.some(rx => new RegExp(rx).test(ed.value));
      out.innerHTML = `<ul class="tests">${res.map((x, i) => `<li class="${x.pass ? "p" : "f"}"><b>${x.pass ? "✓" : "✕"}</b><span>Test ${i + 1}${x.t ? `: input <code>${esc(x.t)}</code>` : ""}${x.pass ? "" : `<br><span class="mut">expected</span><pre class="cblock out">${esc(x.want)}</pre><span class="mut">your program printed</span><pre class="cblock out">${esc(normOut(x.got)) || "(nothing)"}</pre>`}</span></li>`).join("")}
        ${res.every(x => x.pass) && !reqOk ? `<li class="f"><b>✕</b><span>The output is right, but this exercise asks you to use the specific technique in the task. Have another look at it.</span></li>` : ""}</ul>`;
      if (res.every(x => x.pass) && reqOk) {
        foot(`<div><h3>It works!</h3><p class="mut" style="margin:0">All ${res.length} test${res.length > 1 ? "s" : ""} passed.</p></div><button class="btn" id="bgo">Continue</button>`, "good");
        $("#bgo").onclick = () => { try { localStorage.removeItem(key); } catch (e) {} if (fails) mistakes++; hlUpdate("P", c.id, !fails); done++; next(); };
      } else { fails++; if (fails === 1 && c.hint && !hard && $("#chint")) $("#chint").innerHTML = `<p class="tip"><b>Hint:</b> ${md(c.hint)}</p>`; }
    };
  };
  next();
}
async function runCppSetup(f) {
  const body = openLesson(); $("#lchip").textContent = "C++";
  body.innerHTML = `<h1 class="ltitle">Set up your compiler</h1>
    <p>Every C++ exercise is compiled with a real compiler and run against test inputs, so you can't pass by guessing.</p><div id="cst" class="card" style="margin-top:12px"><p class="mut">Checking for a compiler…</p></div>`;
  const st = await cppStatus(true), box = $("#cst");
  const test = async () => {
    box.innerHTML = `<p><b>Compiling a test program…</b></p><p class="mut">The very first build can take a minute or two while the compiler prepares its library. After that it is quick.</p>`;
    const r = await cppRun('#include <iostream>\nint main() { std::cout << "ready" << std::endl; }\n', [""]);
    if (r.ok && normOut(r.results[0].out) === "ready") { box.innerHTML = `<p><b>Ready.</b> ${esc(r.compiler || (CPP.status && CPP.status.label) || "")}</p>`; return levelUp(f, {xp:10}); }
    box.innerHTML = `<p><b>The test program didn't run.</b></p><div class="err">${esc(r.compileError || r.error || "Unknown error")}</div>`;
    foot(`<span class="mut">You can retry, or download Keygrove's own compiler.</span><div style="display:flex;gap:8px">${window.kgNative ? `<button class="btn ghost" id="binst">Download compiler</button>` : ""}<button class="btn" id="bre">Retry</button></div>`, "bad");
    $("#bre").onclick = () => runCppSetup(f); if ($("#binst")) $("#binst").onclick = install;
  };
  const install = async () => {
    box.innerHTML = `<p><b>Downloading the C++ compiler</b> (Zig's clang-based toolchain, about 100 MB, saved in Keygrove's own folder).</p><div class="meter"><i id="dlbar" style="width:0%"></i></div><p class="mut" id="dlmsg">Starting…</p>`;
    foot(`<span class="mut">Keep this open until it finishes.</span><span></span>`);
    const off = window.kgNative.onCppProgress ? window.kgNative.onCppProgress(p => { const b = $("#dlbar"); if (b && p.pct != null) b.style.width = p.pct + "%"; const m = $("#dlmsg"); if (m) m.textContent = p.msg || ""; }) : null;
    const r = await window.kgNative.cppInstall();
    if (off) off();
    if (!r.ok) { box.innerHTML = `<p><b>The download didn't finish.</b></p><div class="err">${esc(r.error || "")}</div>`; foot(`<span class="mut">Check your internet connection.</span><button class="btn" id="bre">Try again</button>`, "bad"); $("#bre").onclick = install; return; }
    await cppStatus(true); test();
  };
  if (st.web) {
    box.innerHTML = `<p><b>You're in the browser.</b> Simple lessons run in a built-in interpreter here. Classes, strings, vectors and everything from Section 4 on need the Keygrove desktop app, which uses a real compiler.</p>`;
    foot(`<span class="mut">You can carry on here and switch later.</span><button class="btn" id="bok">Continue</button>`); $("#bok").onclick = () => levelUp(f, {xp:10}); return;
  }
  if (st.found) { box.innerHTML = `<p>Found <b>${esc(st.label)}</b>.</p>`; foot(`<span class="mut">Keygrove will use this compiler.</span><button class="btn" id="bok">Test it</button>`); $("#bok").onclick = test; return; }
  box.innerHTML = `<p>No C++ compiler was found on this computer.</p><p class="mut">Keygrove can download one into its own folder (about 100 MB). Nothing else on your computer changes, and you only do this once.</p>`;
  foot(`<span class="mut">Needs an internet connection.</span><button class="btn" id="binst">Download compiler</button>`); $("#binst").onclick = install;
}

/* ---------------- Fusion: bridge client ---------------- */
const BR = {ok:false, hook:false, info:null};
// the desktop app makes these requests: the bridge turns web pages away, so a site you visit can't reach Fusion
async function brCall(method, p, b) { if (!window.kgNative || !window.kgNative.bridge) throw new Error("desktop app only"); return window.kgNative.bridge(method, p, b); }
const brGet = p => brCall("GET", p), brPost = (p, b) => brCall("POST", p, b || {});
async function bridgePing() {
  try { BR.info = await brGet("/status"); BR.ok = !!(BR.info && BR.info.ok); } catch (e) { BR.ok = false; BR.info = null; }
  const el = $("#brstat"); if (el) el.textContent = BR.ok ? "Connected to Fusion." : "Not connected. The first Setup lesson walks you through it.";
  return BR.ok;
}
// key and mouse timing from the desktop app (only timestamps, never which key)
const INP = [];
if (window.kgNative && window.kgNative.onInput) window.kgNative.onInput(ev => { INP.push(ev); if (INP.length > 600) INP.shift(); });
async function hookOn(on) { if (!window.kgNative || !window.kgNative.hook) { BR.hook = false; return; } try { BR.hook = !!(await window.kgNative.hook(on)) && on; } catch (e) { BR.hook = false; } }
function byKey(t) {
  if (!BR.hook) return null;
  let last = null;
  for (const e of INP) { if (e.t > t + 60) break; if (e.k === "key" && t - e.t < 1500) last = e; else if (e.k === "mouse" && last && e.t > last.t) last = null; }
  return !!last;
}
function cmdOf(ev) {
  for (const [k, v] of Object.entries(S.c.F.cal)) if (v.id && v.id === ev.id) return k;
  const nm = (ev.name || "").toLowerCase(), id = (ev.id || "").toLowerCase();
  let best = null, bl = 0;
  for (const [k, c] of Object.entries(FU.CMDS)) for (const m of c.match) {
    const mm = m.replace(/[ -]/g, "");
    if ((nm === m || id === mm || (m.length >= 5 && (nm.includes(m) || id.includes(mm)))) && m.length > bl) { best = k; bl = m.length; }
  }
  return best;
}
const isUndo = ev => /undo/i.test(ev.id || "") || /^undo/i.test(ev.name || "");
let FT = {alive:false};
function fusionStop() { FT.alive = false; hookOn(false); }

/* ---------------- Fusion: keys ---------------- */
const keyLabel = c => (c.shift ? "Shift+" : "") + (c.key.length > 1 ? c.key : c.key.toUpperCase());
const FLAY = () => S.fl === "L" ? LAY.L.base : QLAB.toLowerCase();
function fkbHtml() {
  const B = FLAY();
  return `<div class="kb" id="fkb">${[0, 1, 2].map(r => `<div class="krow" style="padding-left:${[0, 2.5, 7.5][r]}%">${[...B.slice(r * 10, r * 10 + 10)].map((c, j) => { const i = r * 10 + j;
    return `<div class="k z${zone(i)}${[13, 16].includes(i) ? " hm" : ""}" id="fk${i}">${S.fl === "L" ? `<span class="ql">${QLAB[i]}</span>` : ""}${esc(c === "'" ? "’" : c.toUpperCase())}</div>`; }).join("")}</div>`).join("")}</div>
   <div class="mods"><span class="mod" id="fShift">Shift</span><span class="mod" id="fF6">F6</span></div>`;
}
function fpaint(c) {
  for (let i = 0; i < 30; i++) { const el = $("#fk" + i); if (el) el.classList.remove("nx"); }
  for (const m of ["fShift", "fF6"]) { const el = $("#" + m); if (el) el.classList.remove("on"); }
  if (!c || !$("#fkb")) return;
  if (c.key === "F6") { $("#fF6").classList.add("on"); return; }
  const i = FLAY().indexOf(c.key); if (i >= 0) $("#fk" + i).classList.add("nx");
  if (c.shift) $("#fShift").classList.add("on");
}
function fMatch(e, c) {
  if (c.key.length > 1) return e.code === c.key ? true : /^F\d+$/.test(e.code) ? false : null;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  let ch;
  if (S.fl === "L") { const pc = physChar("L", e), tc = typedChar(e), pl = pc && pc.toLowerCase(), tl = tc && tc.toLowerCase();
    if (pc == null && tc == null) return null;
    if (S.inp === "phys") ch = pl; else if (S.inp === "typed") ch = tl;
    else if (pl !== tl && (pl === c.key || tl === c.key)) { S.det = pl === c.key ? "phys" : "typed"; ch = c.key; } else ch = S.det === "typed" ? tl : pl; }
  else { const i = CODES.indexOf(e.code); ch = i >= 0 ? QLAB[i].toLowerCase() : null; }
  if (ch == null) return null;
  return ch.toLowerCase() === c.key && e.shiftKey === !!c.shift;
}

/* ---------------- Fusion: recognition and chains (in Keygrove) ---------------- */
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function runRecog(f, level, opt) {
  const cs = S.c.F, n = f.node, unitCmds = (f.unit && f.unit.cmds) || FU.CUSTOM;
  const chains = opt.chains || (n.kind === "recog" && level === 3);
  const showKb = !opt.trophy && (opt.practice || (chains ? level < 2 : level < 2));
  const hint = !opt.trophy && !opt.practice && level === 0;
  const timed = opt.trophy || level >= (chains ? 3 : 2) || (n.kind === "recog" && level === 3);
  let pool = unitCmds;
  if (opt.practice || opt.trophy) { const seen = Object.keys(FU.CMDS).filter(k => cs.hl[k]); const due = dueItems("F", seen, 6); pool = [...new Set([...due, ...unitCmds])]; }
  const items = chains ? Array.from({length:5}, (_, i) => (n.chains && n.chains.length && !opt.practice ? n.chains[i % n.chains.length] : shuffle(pool).slice(0, 3)))
    : Array.from({length:12}, (_, i) => pool[i % pool.length]).sort(() => Math.random() - .5).map(k => [k]);
  const total = items.reduce((a, b) => a + b.length, 0);
  const title = opt.practice ? "Personal practice" : opt.trophy ? "Unit review" : `${nodeName(f)} · level ${level + 1} of ${levelsOf(n)}`;
  const body = openLesson();
  body.innerHTML = `<h1 class="ltitle">${esc(title)}</h1><p class="mut">${chains ? "Press each key in the chain, in order." : "Press the shortcut for each command."}${timed ? " <b>You have 3 seconds per key.</b>" : ""} Pass: 90% right. Keys shown for <b>${S.fl === "L" ? "Lightning" : "QWERTY"}</b>.</p>
    <div class="fcard" id="fcard"></div><div class="hint" id="hint"></div>${showKb ? fkbHtml() : ""}`;
  let ii = 0, jj = 0, right = 0, done = 0, timer = 0, busy = false;
  const cur = () => FU.CMDS[items[ii][jj]];
  const draw = () => {
    busy = false; if (ii >= items.length) return; const it = items[ii];
    $("#fcard").innerHTML = `<div class="fchain">${it.map((k, j) => `<span class="${j < jj ? "ok" : j === jj ? "now" : ""}">${esc(FU.CMDS[k].name)}${j < jj ? ` <b>${esc(keyLabel(FU.CMDS[k]))}</b>` : ""}</span>`).join(`<i>→</i>`)}</div>`;
    fpaint(hint ? cur() : null); $("#hint").textContent = hint ? `${keyLabel(cur())}` : "";
    setProg(done / total); $("#lchip").textContent = `${right}/${done}`;
    clearTimeout(timer); if (timed) timer = setTimeout(() => answer(false), 3000);
  };
  const answer = ok => {
    if (busy || ii >= items.length) return; busy = true; clearTimeout(timer); const k = items[ii][jj]; hlUpdate("F", k, ok); done++; if (ok) right++;
    const card = $("#fcard"); card.classList.remove("good", "bad"); void card.offsetWidth; card.classList.add(ok ? "good" : "bad");
    if (!ok) { $("#hint").innerHTML = `<b>${esc(cur().name)}</b> is <b>${esc(keyLabel(cur()))}</b>`; }
    jj++; if (jj >= items[ii].length) { ii++; jj = 0; }
    if (ii >= items.length) { active = null; save(); const acc = Math.round(100 * right / total);
      if (acc >= 90) return levelUp(f, {acc, xp:opt.trophy ? 20 : 10});
      foot(`<div><h3>${acc}% right. You need 90%.</h3><p class="mut" style="margin:0">The red ones come back sooner in your personal practice.</p></div><button class="btn" id="bretry">Try again</button>`, "bad");
      $("#bretry").onclick = () => runRecog(f, level, opt); return; }
    setTimeout(draw, ok ? 120 : 900);
  };
  active = {key:e => { const m = fMatch(e, cur()); if (m === null) return false; answer(m); return true; }};
  draw();
}

/* ---------------- Fusion: model checks ---------------- */
function ubox(m) { const b = m.bodies; if (!b.length) return null; const mn = [0, 1, 2].map(i => Math.min(...b.map(x => x.bb[i]))), mx = [0, 1, 2].map(i => Math.max(...b.map(x => x.bb[i + 3]))); return {mn, dims:mx.map((v, i) => v - mn[i])}; }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
function evalChecks(checks, m, m0) {
  const box = ubox(m), vol = m.bodies.reduce((a, b) => a + b.vol, 0);
  return checks.map(c => {
    let pass = false;
    switch (c.k) {
      case "sketches": pass = m.sketches.length === c.eq; break;
      case "fully": pass = m.sketches.length > 0 && m.sketches.every(s => s.full); break;
      case "bodies": pass = m.bodies.length === c.eq; break;
      case "bbox": pass = !!box && [...box.dims].sort((a, b) => a - b).every((v, i) => near(v, c.eq[i], .05)); break;
      case "vol": pass = near(vol, c.eq, c.eq * (c.tol || .003)); break;
      case "op": pass = m.feats.some(x => x.type === c.feat && x.op === c.op); break;
      case "count": pass = (m.counts[c.what] || 0) >= c.min; break;
      case "minx": pass = !!box && near(box.mn[0], c.eq, .05); break;
      case "appearanceChanged": pass = m.bodies.some((b, i) => m0 && m0.bodies[i] && b.app !== m0.bodies[i].app); break;
      case "components": pass = m.components >= c.min; break;
      case "rootBodies": pass = m.rootBodies === c.eq; break;
      case "timeline": pass = m.timeline.length === c.eq; break;
      case "param": { const p = m.params.find(x => x.name === c.name); pass = !!p && near(p.value, c.eq, .01); break; }
    }
    return {say:c.say, pass};
  });
}

/* ---------------- Fusion: tasks in Fusion ---------------- */
function needBridge(f, retry) {
  const body = openLesson();
  body.innerHTML = `<h1 class="ltitle">Connect Fusion first</h1><p>This lesson happens in Fusion. Open Fusion with the Keygrove Bridge add-in running (Setup, lesson 1).</p>${window.kgNative ? "" : `<p class="tip">Fusion lessons need the Keygrove desktop app on Windows.</p>`}`;
  foot(`<span class="mut">Keygrove checks again when you press retry.</span><button class="btn" id="bretry">Retry</button>`);
  $("#bretry").onclick = async () => { if (await bridgePing()) retry(); else toast("Still can't reach Fusion."); };
}
const coachBtn = () => window.kgNative && window.kgNative.coach ? `<button class="btn ghost small" id="bcoach">Coach mode</button>` : "";
function bindCoach() { const b = $("#bcoach"); if (!b) return; b.onclick = async () => { const on = !document.body.classList.contains("coach"); document.body.classList.toggle("coach", on); await window.kgNative.coach(on); b.textContent = on ? "Full window" : "Coach mode"; }; }
async function runTask(f, taskId, level, opt) {
  if (!(await bridgePing())) return needBridge(f, () => runTask(f, taskId, level, opt));
  const T0 = FU.T[taskId], mode = opt.mode || T0.mode, steps = mode === "method" ? T0.steps : [];
  const parF = opt.mode === "result" && !f.exam ? 1 : [1.6, 1.25, 1.1, 1][Math.min(level, 3)], par = Math.round(T0.par * parF);
  const body = openLesson(); fusionStop(); const run = FT = {alive:true};
  body.innerHTML = `<div class="frow"><h1 class="ltitle">${esc(f.exam ? f.node.name : T0.title)}</h1>${coachBtn()}</div>
   <p class="brief">${esc(T0.brief)}</p>
   <p class="mut">${mode === "method" ? `Graded on <b>method and result</b>: start each step with its shortcut, in order. Par ${par} s.` : `Graded on <b>result and time</b>: any method. Beat <b>${Math.floor(par / 60)}:${String(par % 60).padStart(2, "0")}</b>.`}</p>
   <div class="fgrid">${steps.length ? `<div><h3>Steps</h3><ol class="steps" id="fsteps">${steps.map(([k, say], i) => `<li id="st${i}"><b>${esc(keyLabel(FU.CMDS[k]))}</b><span>${esc(say)}</span><em></em></li>`).join("")}</ol></div>` : ""}
   <div><h3>Checks</h3><ul class="tests" id="fchecks">${T0.checks.map((c, i) => `<li id="ck${i}"><b>·</b><span>${esc(c.say)}</span></li>`).join("")}</ul><p class="mut" id="fnote"></p></div></div>`;
  bindCoach();
  $("#lchip").textContent = "Fusion";
  const startIt = async () => {
    foot(`<span class="mut">Setting up the model in Fusion…</span><span></span>`);
    let r; try { r = await brPost("/start", {builder:T0.start}); } catch (e) { r = {ok:false, error:"Lost connection to Fusion."}; }
    if (!r.ok) { foot(`<div><h3>Fusion didn't set up the model</h3><p class="mut" style="margin:0">${esc(r.error || "")}</p></div><button class="btn" id="bgo">Try again</button>`, "bad"); $("#bgo").onclick = startIt; return; }
    await hookOn(true);
    let since = r.n || 0, p = 0, undos = 0, extras = 0, bad = [], m0 = null, t0 = Date.now(), lastCheck = 0, finished = false;
    try { m0 = await brGet("/model"); } catch (e) {}
    $("#fnote").textContent = BR.hook ? "" : "Keyboard check is off here, so steps are matched by command only.";
    steps.forEach((_, i) => { const li = $("#st" + i); li.className = ""; li.querySelector("em").textContent = ""; });
    const clock = () => { const s = Math.round((Date.now() - t0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    foot(`<span class="mut" id="fclock">0:00</span><div style="display:flex;gap:10px"><button class="btn ghost" id="brestart">Restart</button><button class="btn" id="bcheck">Check now</button></div>`);
    $("#brestart").onclick = startIt; $("#bcheck").onclick = () => { lastCheck = 0; };
    const tick = async () => {
      if (!run.alive || finished || !$("#fchecks")) return;
      const c = $("#fclock"); if (c) c.textContent = `${clock()} · par ${Math.floor(par / 60)}:${String(par % 60).padStart(2, "0")}`;
      try {
        const ev = await brGet("/events?since=" + since); since = ev.n;
        for (const e of ev.events) {
          if (e.ph !== "s") continue;
          if (isUndo(e)) { undos++; continue; }
          const k = cmdOf(e); if (!k) continue;
          if (p < steps.length && k === steps[p][0]) { const bk = byKey(e.t); const li = $("#st" + p); li.className = bk === false ? "mouse" : "ok"; li.querySelector("em").textContent = bk === false ? "toolbar, not the key" : "✓"; if (bk === false) bad.push(p); p++; }
          else if (steps.length) extras++;
        }
        const stepsDone = p >= steps.length;
        if (stepsDone && Date.now() - lastCheck > 1500) {
          lastCheck = Date.now();
          const m = await brGet("/model"); const res = evalChecks(T0.checks, m, m0);
          res.forEach((x, i) => { const li = $("#ck" + i); if (li) { li.className = x.pass ? "p" : "f"; li.querySelector("b").textContent = x.pass ? "✓" : "✕"; } });
          if (res.every(x => x.pass)) {
            finished = true; fusionStop(); const secs = Math.round((Date.now() - t0) / 1000);
            for (const [k] of steps) hlUpdate("F", k, !bad.length);
            if (bad.length) { foot(`<div><h3>Right result, wrong method</h3><p class="mut" style="margin:0">Step ${bad.map(i => i + 1).join(", ")} came from the toolbar. Run it again with the keys.</p></div><button class="btn" id="bgo">Try again</button>`, "bad"); $("#bgo").onclick = startIt; return; }
            if (mode === "result" && secs > par) { foot(`<div><h3>Correct, in ${clock()}</h3><p class="mut" style="margin:0">Par is ${Math.floor(par / 60)}:${String(par % 60).padStart(2, "0")}. Plan the order first, then go.</p></div><button class="btn" id="bgo">Try again</button>`, "bad"); $("#bgo").onclick = startIt; return; }
            return levelUp(f, {xp:mode === "result" ? 40 : 20, time:secs, title2:undos ? `${undos} undo${undos > 1 ? "s" : ""}` : ""});
          }
        }
      } catch (e) { $("#fnote").textContent = "Lost contact with Fusion. Is the add-in still running?"; }
      setTimeout(tick, 700);
    };
    tick();
  };
  foot(`<span class="mut">Keygrove opens a fresh model in Fusion for this task.</span><button class="btn" id="bgo">Start in Fusion</button>`);
  $("#bgo").onclick = startIt;
}

/* ---------------- Fusion: setup lessons ---------------- */
function runConnect(f) {
  const body = openLesson(); fusionStop(); const run = FT = {alive:true};
  body.innerHTML = `<div class="frow"><h1 class="ltitle">Connect the bridge</h1>${coachBtn()}</div>
   <p>The Keygrove Bridge is a small Fusion add-in. It tells Keygrove which commands you run and what your model looks like, so every lesson is checked automatically.</p>
   <ol class="steps plain"><li><span>${window.kgNative ? `<button class="btn ghost small" id="binst">Install the bridge into Fusion</button> <span class="mut" id="instres"></span>` : "Open this lesson in the Keygrove desktop app."}</span></li>
   <li><span>In Fusion, press <b>Shift+S</b> (Scripts and Add-Ins), open the <b>Add-Ins</b> tab, pick <b>KeygroveBridge</b> and press <b>Run</b>. Tick <b>Run on Startup</b>.</span></li>
   <li><span>Keygrove connects by itself. Leave this lesson open.</span></li></ol><p class="mut" id="cst">Waiting for Fusion…</p>`;
  bindCoach();
  const ib = $("#binst"); if (ib) ib.onclick = async () => { const r = await window.kgNative.installAddin(); $("#instres").textContent = r.ok ? "Installed. Now run it in Fusion." : `Couldn't install: ${r.error}`; };
  const poll = async () => { if (!run.alive) return; if (await bridgePing()) { $("#cst").textContent = `Connected to Fusion${BR.info.version ? " (bridge " + BR.info.version + ")" : ""}.`; return levelUp(f, {xp:10}); } setTimeout(poll, 1200); };
  poll();
}
function runUnits(f) {
  const body = openLesson(); fusionStop(); const run = FT = {alive:true};
  body.innerHTML = `<div class="frow"><h1 class="ltitle">Work in millimetres</h1>${coachBtn()}</div>
   <ol class="steps plain"><li><span>In Fusion: your name (top right) → <b>Preferences</b> → <b>Default Units</b> → <b>Design</b> → set <b>Millimeter</b>.</span></li>
   <li><span>Also in Preferences → <b>General</b>: set the default modelling orientation to <b>Z up</b>, the same as your P1S.</span></li>
   <li><span>Make a new design (<b>File → New Design</b>). Keygrove checks its units.</span></li></ol><p class="mut" id="cst">Checking…</p>`;
  bindCoach();
  const poll = async () => { if (!run.alive) return; try { const s = await brGet("/status"); if (s.units === "mm") return levelUp(f, {xp:10}); $("#cst").textContent = `Active design is in ${s.units || "unknown units"}.`; } catch (e) { $("#cst").textContent = "Can't reach Fusion. Is the bridge running?"; } setTimeout(poll, 1200); };
  poll();
}
const CAL_TIP = {FinishSketch:"Be inside a sketch first (press N and pick a plane).", Isolate:"Select a body first.", LookAt:"Select a face first.", Combine:"Any design works.", Section:"Any design with a body works."};
async function runCalibrate(f) {
  if (!(await bridgePing())) return needBridge(f, () => runCalibrate(f));
  const body = openLesson(); fusionStop(); const run = FT = {alive:true}; const cs = S.c.F;
  const todo = FU.CUSTOM.filter(k => !cs.cal[k]); const list = todo.length ? todo : [...FU.CUSTOM];
  body.innerHTML = `<div class="frow"><h1 class="ltitle">Add your shortcuts</h1>${coachBtn()}</div>
   <p>In Fusion, hover over a command in the toolbar, click its <b>⋮</b> menu → <b>Change Keyboard Shortcut</b>, and press the key. Then press the key here in Fusion and Keygrove records it.</p>
   <div class="fcard" id="fcard"></div><p class="mut" id="cst"></p>
   <div class="pairs" id="calls">${FU.CUSTOM.map(k => `<span id="cl-${k}" class="${cs.cal[k] ? "ok" : ""}"><b>${esc(keyLabel(FU.CMDS[k]))}</b> ${esc(FU.CMDS[k].name)}</span>`).join("")}</div>`;
  bindCoach();
  let i = 0, since = (await brGet("/events?since=999999999")).n;
  const show = () => { const c = FU.CMDS[list[i]]; $("#fcard").innerHTML = `<div class="fchain"><span class="now">In Fusion, press <b>${esc(keyLabel(c))}</b> for ${esc(c.name)}</span></div>`; $("#cst").textContent = CAL_TIP[list[i]] || "Then press Esc in Fusion to close it."; setProg(i / list.length); };
  const accept = (k, e) => { cs.cal[k] = {id:e.id, name:e.name}; save(); const el = $("#cl-" + k); if (el) el.className = "ok"; i++; if (i >= list.length) { run.alive = false; return levelUp(f, {xp:20}); } show(); };
  const poll = async () => {
    if (!run.alive) return;
    try { const ev = await brGet("/events?since=" + since); since = ev.n;
      for (const e of ev.events) { if (e.ph !== "s" || isUndo(e)) continue; const want = list[i], got = cmdOf(e);
        if (got === want) { accept(want, e); if (!run.alive) return; continue; }
        if (got) { $("#cst").innerHTML = `Fusion started <b>${esc(FU.CMDS[got].name)}</b>, so ${esc(keyLabel(FU.CMDS[want]))} isn't set to ${esc(FU.CMDS[want].name)} yet. Change it and try again.`; continue; }
        $("#cst").innerHTML = `Fusion started <b>${esc(e.name || e.id)}</b>. Is that ${esc(FU.CMDS[want].name)}? <button class="btn ghost small" id="byes">Yes, that's it</button>`;
        const y = $("#byes"); if (y) y.onclick = () => accept(want, e);
      } } catch (e) { $("#cst").textContent = "Lost contact with Fusion."; }
    setTimeout(poll, 500);
  };
  show(); poll();
}
function runFusion(f, level) {
  const n = f.node;
  if (f.exam) return runTask(f, n.task, 0, {mode:"result"});
  if (n.t === "practice") return runRecog(f, 0, {practice:true});
  if (n.t === "trophy") return runRecog(f, 2, {trophy:true});
  if (n.t === "legend") return n.task ? runTask(f, n.task, 3, {mode:"result"}) : runRecog(f, 3, {chains:true, trophy:true});
  if (n.kind === "recog") return runRecog(f, level, {});
  if (n.kind === "chain") return runRecog(f, level, {chains:true});
  if (n.kind === "fusion") return runTask(f, n.task, level, {});
  if (n.kind === "connect") return runConnect(f);
  if (n.kind === "units") return runUnits(f);
  if (n.kind === "calibrate") return runCalibrate(f);
}

function unitLines(u) {
  const seen = new Set(), out = [];
  for (const l of AR.lessons.filter(x => x.unit === u)) for (const src of [l.code, l.solution, l.starter]) if (src) for (let s of src.split("\n")) { s = s.trim(); if (s.length >= 6 && s.length <= 64 && !seen.has(s)) { seen.add(s); out.push(s); } }
  return out;
}
function startCopy(f) {
  const cid = f.cid, l = AR.lessons.find(x => x.id === f.node.id), body = openLesson();
  const go = () => {
    body.innerHTML = `<h1 class="ltitle">${esc(l.title)}</h1><p>${esc(l.intro)}</p><p class="mut">Type the whole sketch at <b>${l.wpm} wpm</b> with 90% accuracy. Press Enter at the end of each line; indents fill in by themselves.</p>${stageHtml()}${kbHtml(cid)}`;
    bindStage(); foot("");
    TypeSession({cid, el:$("#stage"), code:true, text:l.code, onKey:T => { $("#lchip").textContent = T.wpm() + " wpm"; setProg(T.pos / l.code.length); },
      onDone:r => {
        if (r.wpm >= l.wpm && r.acc >= 90) return levelUp(f, {wpm:r.wpm, acc:r.acc, xp:20});
        foot(`<div><h3>${r.wpm < l.wpm ? `${r.wpm} wpm. You need ${l.wpm}.` : `${r.acc}% accuracy. You need 90%.`}</h3><p class="mut" style="margin:0">Every run makes the symbols more automatic.</p></div><button class="btn" id="bretry">Try again</button>`, "bad");
        $("#bretry").onclick = go;
      }});
  };
  go();
}

/* ---------------- prompt challenges: write code, run it in the simulator ---------------- */
function startPrompt(f, opt = {}) {
  const cid = f.cid, prompts = AR.lessons.filter(x => x.kind === "prompt"), l = opt.random ? pick(prompts.filter(x => ["distance", "temperature", "servo", "millis", "esp32", "plant"].includes(x.unit))) : AR.lessons.find(x => x.id === f.node.id), body = openLesson(), t0 = Date.now();
  const draftKey = "kg-draft-" + l.id; let draft = l.starter; try { if (!opt.random) draft = localStorage.getItem(draftKey) || l.starter; } catch (e) {}
  let hintsShown = 0, fails = 0, anim = 0;
  body.innerHTML = `<h1 class="ltitle">${esc(l.title)}</h1>
  <div class="pgrid"><div class="task"><p><b>Your task</b></p><p>${esc(l.prompt)}</p>${l.inputs ? `<p class="mut"><b>Test setup:</b> ${esc(l.inputs)}</p>` : ""}
    <div id="hints"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn ghost" id="bhint">Hint</button><button class="btn ghost" id="bsol" hidden>Show solution</button><button class="btn ghost" id="breset">Reset code</button></div>
    <div id="out" style="margin-top:14px"></div></div>
   <div><textarea class="ed" id="ed" spellcheck="false" autocapitalize="off" aria-label="Code editor">${esc(draft)}</textarea><p class="mut" style="margin:6px 0 0;font-size:14px">Type with ${LAY[cid].name}. Enter keeps your indent, Tab adds two spaces. Letters coming out wrong? Change "My keyboard" in settings.</p></div></div>
   <div style="margin-top:12px">${kbHtml(cid)}</div><div class="hint" id="hint"></div>`;
  const ed = $("#ed");
  $("#lchip").textContent = "Arduino";
  foot(`<p class="mut" style="margin:0">Your sketch runs in a simulated board and gets checked.</p><button class="btn" id="brun">Run &amp; check</button>`);
  const saveDraft = () => { try { localStorage.setItem(draftKey, ed.value); } catch (e) {} };
  ed.addEventListener("input", saveDraft);
  ed.addEventListener("keydown", e => {
    if (e.code === "AltRight") { altHeld = true; e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey) return;
    const ins = s => { ed.setRangeText(s, ed.selectionStart, ed.selectionEnd, "end"); saveDraft(); };
    if (e.key === "Tab") { e.preventDefault(); ins("  "); return; }
    if (e.key === "Enter") { e.preventDefault(); const before = ed.value.slice(0, ed.selectionStart); const ln = before.slice(before.lastIndexOf("\n") + 1); let ind = (ln.match(/^\s*/) || [""])[0]; if (/\{\s*$/.test(ln)) ind += "  "; ins("\n" + ind); return; }
    if (e.key === "Backspace" || e.key.startsWith("Arrow") || e.key === "Delete" || e.key === "Home" || e.key === "End") return;
    let c = S.inp === "typed" || (S.inp === "auto" && S.det === "typed") ? null : physChar(cid, e);
    if (c == null || c === "\n") return;
    e.preventDefault();
    if (c === "}") { const p = ed.selectionStart, before = ed.value.slice(0, p), ls = before.lastIndexOf("\n") + 1; if (/^\s+$/.test(before.slice(ls))) { ed.setRangeText(before.slice(ls).slice(2), ls, p, "end"); } }
    ins(c); flash(cid, c, false);
  });
  ed.addEventListener("keyup", e => { if (e.code === "AltRight") altHeld = false; });
  $("#bhint").onclick = () => { if (hintsShown < l.hints.length) { hintsShown++; $("#hints").innerHTML = l.hints.slice(0, hintsShown).map(h => `<p class="tip"><b>Hint:</b> ${esc(h)}</p>`).join(""); } if (hintsShown >= l.hints.length) $("#bhint").disabled = true; };
  $("#bsol").onclick = () => { ed.value = l.solution; saveDraft(); toast("Read it, then try typing it yourself next time."); };
  $("#breset").onclick = () => { ed.value = l.starter; saveDraft(); };
  const run = () => {
    cancelAnimationFrame(anim);
    const r = AR.check(l, ed.value);
    const out = $("#out");
    if (r.error) { fails++; out.innerHTML = `<p><b>It didn't compile</b></p><div class="err">${esc(r.error)}</div><p class="mut">Check for a missing ; or } near that line.</p>`; }
    else {
      const pins = l.pins || []; const sv = l.servo;
      out.innerHTML = `<ul class="tests">${r.results.map(t => `<li class="${t.pass ? "p" : "f"}"><b>${t.pass ? "✓" : "✕"}</b><span>${esc(t.name)}${t.msg ? `<br><span class="mut">${esc(t.msg)}</span>` : ""}</span></li>`).join("")}</ul>
        ${pins.length || sv ? `<div class="board">${pins.map(p => `<div class="led"><i id="led${p}"></i>pin ${p}</div>`).join("")}${sv ? `<div class="led"><svg class="servo" viewBox="0 0 70 44"><path d="M5 40 A30 30 0 0 1 65 40" fill="none" stroke="var(--line-strong)" stroke-width="4"/><line id="arm" x1="35" y1="40" x2="35" y2="12" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/></svg>servo</div>` : ""}<span class="mut" id="simt"></span></div>` : ""}
        <p class="mut" style="margin:8px 0 4px">Serial monitor</p><div class="serial">${esc(r.sim.lines.slice(0, 60).join("\n")) || "(nothing printed)"}</div>`;
      replay(r.sim, pins, sv);
      if (r.pass) {
        const xp = 30 + (hintsShown ? 0 : 10);
        foot(`<div><h3>It works!</h3><p class="mut" style="margin:0">Every check passed${hintsShown ? "" : ", no hints needed: +10 bonus XP"}.</p></div><button class="btn" id="bdone">Continue</button>`, "good");
        const secs = Math.round((Date.now() - t0) / 1000);
        if (opt.par && secs > opt.par) { foot(`<div><h3>It works, in ${Math.round(secs / 60)} min</h3><p class="mut" style="margin:0">The exam needs it inside ${Math.round(opt.par / 60)} minutes. Try a fresh one.</p></div><button class="btn" id="bdone">New sketch</button>`, "bad"); $("#bdone").onclick = () => startPrompt(f, opt); return; }
        $("#bdone").onclick = () => levelUp(f, {xp, code:true});
        return;
      }
      fails++;
    }
    if (fails >= 3) $("#bsol").hidden = false;
    foot(`<div><h3>Not yet</h3><p class="mut" style="margin:0">Fix the red checks and run it again.</p></div><button class="btn" id="brun">Run &amp; check</button>`, "bad");
    $("#brun").onclick = run;
  };
  $("#brun").onclick = run;
  function replay(sim, pins, sv) {
    const start = performance.now(), end = Math.min(sim.t, 6000);
    const step = () => { const t = Math.min(end, performance.now() - start);
      for (const p of pins) { let v = 0, pwm = null; for (const e of sim.events) { if (e.t > t) break; if (e.pin === p && e.type === "dw") { v = e.v; pwm = null; } if (e.pin === p && e.type === "aw") pwm = e.v; }
        const el = $("#led" + p); if (!el) return; const lvl = pwm != null ? pwm / 255 : v; el.style.background = lvl > 0 ? `color-mix(in srgb,var(--bloom) ${Math.round(30 + 70 * lvl)}%,var(--card))` : ""; el.style.boxShadow = lvl > 0 ? `0 0 ${6 + 16 * lvl}px color-mix(in srgb,var(--bloom) ${Math.round(100 * lvl)}%,transparent)` : ""; }
      if (sv) { let a = 90; for (const e of sim.events) { if (e.t > t) break; if (e.type === "servo") a = e.v; } const arm = $("#arm"); if (arm) { const r = (180 - a) * Math.PI / 180; arm.setAttribute("x2", 35 + 28 * Math.cos(r)); arm.setAttribute("y2", 40 - 28 * Math.sin(r)); } }
      const st = $("#simt"); if (st) st.textContent = (t / 1000).toFixed(1) + " s";
      if (t < end) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
}

/* ---------------- completion ---------------- */
function complete(f, r) {
  const before = stageOf(S.xp);
  const streakUp = addXp(r.xp); const after = stageOf(S.xp);
  active = null;
  const body = $("#lbody"); setProg(1);
  body.innerHTML = `<div class="cele"><div class="art growin">${plantSVG(after, 260)}</div><h2>${esc(r.title)}</h2>
   ${after > before ? `<p class="lede">Your plant grew into a ${STAGE_NAMES[after].toLowerCase()}.</p>` : ""}
   ${streakUp ? `<p class="lede streak">${S.streak} day streak. Today's goal is done.</p>` : ""}
   ${r.note ? `<p class="lede">${esc(r.note)}</p>` : ""}${r.time ? `<p class="lede">Done in ${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, "0")}${r.title2 ? " · " + esc(r.title2) : ""}</p>` : ""}
   ${r.unlocked ? `<p class="lede">New key unlocked: <span class="mono">${esc(r.unlocked)}</span></p>` : ""}
   <div class="scores"><div class="score xp"><small>XP earned</small><b>+${r.xp}</b></div>${r.wpm != null ? `<div class="score"><small>Speed</small><b>${r.wpm} wpm</b></div><div class="score"><small>Accuracy</small><b>${r.acc}%</b></div>` : ""}</div></div>`;
  foot(`<span></span><button class="btn" id="bcont">Continue</button>`, "good");
  $("#bcont").onclick = closeLesson; $("#bcont").focus();
  confetti();
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("div"); c.className = "confetti";
  const leafS = `<svg viewBox="-2 -10 34 20">${leafP(28, .38)}</svg>`, petal = `<svg viewBox="-10 -10 20 20"><ellipse class="petal" rx="5" ry="8"/></svg>`;
  c.innerHTML = Array.from({length:36}, (_, i) => { const el = i % 5 === 0 ? petal : leafS; return el.replace("<svg ", `<svg style="left:${Math.random() * 100}%;--dx:${Math.round(Math.random() * 160 - 80)}px;--rot:${Math.round(Math.random() * 540 - 270)}deg;animation-duration:${2.4 + Math.random() * 1.8}s;animation-delay:${Math.random() * .6}s" `); }).join("");
  document.body.appendChild(c); setTimeout(() => c.remove(), 5200);
}

/* ---------------- settings ---------------- */
function openSettings() {
  const m = $("#modal"); m.hidden = false;
  m.innerHTML = `<div class="card" role="dialog" aria-label="Settings"><h3>Settings</h3>
  <label>My keyboard<select id="sInp"><option value="auto">Auto-detect (recommended)</option><option value="phys">Normal QWERTY (the app translates)</option><option value="typed">Lightning script or layout is on</option></select></label>
  <label>Speed each key must reach to unlock the next<select id="sTarget">${[15, 20, 25, 30, 35, 45, 60].map(v => `<option ${v === S.target ? "selected" : ""}>${v}</option>`).join("")}</select></label>
  <label>Daily goal (XP)<select id="sGoal">${[20, 30, 50, 80, 120].map(v => `<option ${v === S.goal ? "selected" : ""}>${v}</option>`).join("")}</select></label>
  <p class="mut" style="margin:0">Detected: ${S.det === "typed" ? "your layout is on" : "regular keyboard"}. Progress is saved on this computer.</p>
  <div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap"><button class="btn ghost" id="sReset">Reset ${LAY[S.course].name}</button><button class="btn" id="sClose">Done</button></div></div>`;
  $("#sInp").value = S.inp;
  $("#sInp").onchange = e => { S.inp = e.target.value; save(); };
  $("#sTarget").onchange = e => { S.target = +e.target.value; save(); };
  $("#sGoal").onchange = e => { S.goal = +e.target.value; save(); };
  $("#sReset").onclick = () => { const b = $("#sReset"); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to erase"; return; } S.c[S.course] = blankCourse(); save(); m.hidden = true; renderHome(); };
  $("#sClose").onclick = () => { m.hidden = true; renderHome(); };
  m.onclick = e => { if (e.target === m) { m.hidden = true; renderHome(); } };
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) { $("#modal").hidden = true; renderHome(); } });

renderHome();
}
