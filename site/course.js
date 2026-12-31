/* Keygrove course definitions: Course → Section → Unit → nodes.
   Every unit: 4 lessons (with levels), personal practice, review trophy, then an optional Legendary round.
   Every section ends in a checkpoint exam; passing one also lets you jump ahead to the next section. */
(function () {
  const D = window.KG_DATA, AR = window.ARDUINO, LN = window.KG_LINES;
  const ramp = (a, b, i, n) => Math.round(a + (b - a) * (n > 1 ? i / (n - 1) : 1));
  const unitShell = (title, desc, gate, lessons, extra = {}) => ({title, desc, gate, acc:extra.acc || 95, ...extra,
    nodes:[...lessons, {t:"practice", levels:1}, {t:"trophy", levels:1}, {t:"legend", levels:1}]});

  /* ---------- Lightning ---------- */
  function lightning() {
    const order = "etaoinsrhldcumgwyfpbkvxjzq";
    const caps = [4, 6, 8, 10, 12, 14, 17, 20, 23, 26];
    const S = [];
    // S1 letters
    S.push({title:"Letters", desc:"Learn every key by feel", goal:"25 wpm at 97% on all 26 letters", units:caps.map((cap, u) => {
      const prev = u ? caps[u - 1] : 0, nk = order.slice(prev, cap);
      const g = ramp(14, 25, u, 10);
      return unitShell(u ? `New keys: ${[...nk].join(" ")}` : "First keys: e t a o", u ? `Add ${[...nk].join(", ")} to what you know` : "Your first four keys", g,
        [{t:"lesson", kind:"keys", cap, levels:4, name:"Key drills"}, {t:"lesson", kind:"keys", cap, levels:4, name:"Adaptive drills"},
         {t:"lesson", kind:"capwords", cap, levels:4, name:"Words"}, {t:"lesson", kind:"capwords", cap, levels:4, name:"Sprint", sprint:true}], {cap, acc:96});
    }), exam:{kind:"capwords", cap:26, wpm:25, acc:97, name:"Letters checkpoint"}});
    // S2 words by frequency band
    const bands = [[0, 50], [50, 100], [100, 200], [200, 300], [300, 450], [450, 600], [600, 800], [800, 1100], [1100, 1500], [1500, 2985]];
    S.push({title:"Words", desc:"The most common English words", goal:"40 wpm", units:bands.map(([a, b], u) =>
      unitShell(`Top words ${a + 1}–${b}`, u < 3 ? "The words you type all day" : "Less common, longer words", ramp(26, 40, u, 10),
        [{t:"lesson", kind:"band", band:[a, b], levels:4, name:"Word drills"}, {t:"lesson", kind:"band", band:[a, b], levels:4, name:"Mixed review", mix:true},
         {t:"lesson", kind:"band", band:[a, b], levels:4, name:"Weak words"}, {t:"lesson", kind:"band", band:[a, b], levels:4, name:"Sprint", sprint:true}], {band:[a, b]})),
      exam:{kind:"band", band:[0, 1100], wpm:40, acc:96, name:"Words checkpoint"}});
    // S3 sentences
    const sx = [["Capitals", "A capital at the start of every sentence", null], ["Commas", "Pausing mid-sentence", ","], ["Full stops", "Two sentences in a row", "two"],
      ["Questions", "Ending with ?", "?"], ["Apostrophes", "it's, don't, Martin's", "'"], ["Quotes", "Dialogue in quotation marks", '"'], ["Short and fast", "Quick sentences", "short"],
      ["Long sentences", "Keep your rhythm going", "long"], ["Semicolons and colons", "; and :", ";"], ["Mixed", "A bit of everything", null]];
    S.push({title:"Sentences", desc:"Capitals and punctuation", goal:"55 wpm", units:sx.map(([t, d, f], u) =>
      unitShell(t, d, ramp(41, 55, u, 10), [1, 2, 3, 4].map(i => ({t:"lesson", kind:"sent", filter:f, n:i < 3 ? 1 : 2, levels:4, name:["Read and type", "Accuracy", "Pairs", "Sprint"][i - 1], sprint:i === 4}))),
      ), exam:{kind:"sent", filter:null, n:3, wpm:55, acc:96, name:"Sentences checkpoint"}});
    // S4 rollovers: the most common letter pairs, six per unit
    const bg = {}; for (const w of D.words.slice(0, 1500)) for (let i = 0; i < w.length - 1; i++) { const p = w.slice(i, i + 2); if (/^[a-z]{2}$/.test(p) && p[0] !== p[1]) bg[p] = (bg[p] || 0) + (3000 - D.words.indexOf(w)); }
    const top = Object.entries(bg).sort((a, b) => b[1] - a[1]).slice(0, 60).map(x => x[0]);
    S.push({title:"Rollovers", desc:"Press the next key before the last one lifts", goal:"70 wpm", units:Array.from({length:10}, (_, u) => {
      const pairs = top.slice(u * 6, u * 6 + 6);
      return unitShell(`Rolls: ${pairs.join(" ")}`, "Your most common letter pairs, made fluid", ramp(56, 70, u, 10),
        [{t:"lesson", kind:"roll", pairs, levels:4, name:"Pair drills"}, {t:"lesson", kind:"roll", pairs, levels:4, name:"Pair words"},
         {t:"lesson", kind:"sent", filter:null, n:2, levels:4, name:"In sentences"}, {t:"lesson", kind:"roll", pairs, levels:4, name:"Sprint", sprint:true}], {pairs});
    }), exam:{kind:"sent", filter:null, n:3, wpm:70, acc:96, name:"Rollovers checkpoint"}});
    // S5 real text
    S.push({title:"Real text", desc:"Longer passages with full punctuation", goal:"80 wpm", units:Array.from({length:10}, (_, u) =>
      unitShell(`Passages ${u + 1}`, u < 5 ? "Short passages, steady pace" : "Longer passages, no breaks", ramp(71, 80, u, 10),
        [2, 3, 3, 4].map((n, i) => ({t:"lesson", kind:"sent", filter:null, n:n + (u >= 5 ? 1 : 0), levels:4, name:["Warm-up", "Passage", "Passage", "Sprint"][i], sprint:i === 3})))),
      exam:{kind:"sent", filter:null, n:5, wpm:80, acc:97, name:"Real text checkpoint"}});
    // S6 speed
    const secs = [30, 30, 45, 45, 60, 60, 90, 90, 120, 120];
    S.push({title:"Speed", desc:"Timed tests and endurance", goal:"90+ wpm held on three different days", units:secs.map((s, u) =>
      unitShell(`${s}-second tests`, u % 2 ? "Unseen text, full speed" : "Build your top speed", ramp(81, 90, u, 10),
        [1, 2, 3, 4].map(i => ({t:"lesson", kind:"timed", secs:s, levels:4, name:["Warm-up", "Test", "Test", "Sprint"][i - 1], sprint:i === 4})), {acc:97})),
      exam:{kind:"timed", secs:60, wpm:90, acc:97, days:3, levels:3, name:"Final exam: 90 wpm on three days"}});
    return {id:"L", name:"Lightning", sections:S};
  }

  /* ---------- Lightning Code ---------- */
  function code() {
    const order = D.codeOrder, caps = [8, 12, 16, 20, 26, 32, 40, order.length];
    const S = [];
    S.push({title:"Code keys", desc:"Letters and the Right Alt symbol layer", goal:"25 wpm on every code key", units:caps.map((cap, u) => {
      const prev = u ? caps[u - 1] : 0, nk = order.slice(prev, cap);
      return unitShell(`Keys: ${[...nk].join(" ")}`, u ? "New keys join in" : "The letters code uses most", ramp(12, 25, u, 8),
        [{t:"lesson", kind:"keys", cap, levels:3, name:"Key drills"}, {t:"lesson", kind:"keys", cap, levels:3, name:"Adaptive drills"},
         {t:"lesson", kind:"capwords", cap, levels:2, name:"Tokens"}, {t:"lesson", kind:"capwords", cap, levels:2, name:"Sprint", sprint:true}], {cap, acc:95});
    }), exam:{kind:"capwords", cap:order.length, wpm:25, acc:95, name:"Code keys checkpoint"}});
    const topic = (lang, a, b, title, desc, goal) => ({title, desc, goal, units:Object.entries(LN[lang]).map(([k, v], u) =>
      unitShell(v.name, `${lang === "py" ? "Python" : "C++"} lines`, ramp(a, b, u, 8),
        [{t:"lesson", kind:"lines", lang, topic:k, levels:3, name:"Read and type"}, {t:"lesson", kind:"lines", lang, topic:k, levels:3, name:"Accuracy"},
         {t:"lesson", kind:"lines", lang, topic:k, levels:2, name:"Flow"}, {t:"lesson", kind:"lines", lang, topic:k, levels:2, name:"Sprint", sprint:true}], {lang, topic:k, acc:94})),
      exam:{kind:"lines", lang, topic:null, wpm:b, acc:94, name:`${lang === "py" ? "Python" : "C++"} checkpoint`}});
    S.push(topic("py", 26, 35, "Python", "Variables to comprehensions", "35 wpm on Python"));
    S.push(topic("cpp", 36, 45, "C++", "Types to templates", "45 wpm on C++"));
    const arUnit = (u, g, title, desc) => {
      const ls = AR.lessons.filter(l => l.unit === u);
      return {title, desc, gate:g, acc:94, arduino:u, nodes:[{t:"lesson", kind:"arlines", unit:u, levels:3, name:"Code lines"}, ...ls.map(l => ({t:l.kind, id:l.id, levels:1})),
        {t:"practice", levels:1}, {t:"trophy", levels:1}, {t:"legend", levels:1}]};
    };
    const N = {basics:["Sketch basics", "setup(), loop() and your first blink"], serial:["Serial monitor", "Make your board talk to you"], buttons:["Buttons", "digitalRead and INPUT_PULLUP"],
      knobs:["Knobs", "analogRead and map()"], fading:["Fading", "PWM with analogWrite"], distance:["Distance sensor", "HC-SR04 ultrasonic"], temperature:["Temperature", "DHT11 sensor library"],
      servo:["Servo motors", "The Servo library"], millis:["Multitasking", "millis() instead of delay()"], esp32:["ESP32", "Wi-Fi, touch pins and LEDC"], plant:["Plant guardian", "Your automatic watering system"]};
    const mixUnit = (title, desc, g, units) => unitShell(title, desc, g, [0, 1, 2, 3].map(i => ({t:"lesson", kind:"arlines", unit:units, levels:i < 2 ? 3 : 2, name:["Lines", "Accuracy", "Flow", "Sprint"][i], sprint:i === 3})), {acc:94});
    S.push({title:"Arduino basics", desc:"Pins, serial, buttons, knobs, PWM", goal:"Basic sketches written and verified, 45 wpm", units:[
      ...["basics", "serial", "buttons", "knobs", "fading"].map((u, i) => arUnit(u, ramp(40, 45, i, 5), ...N[u])),
      mixUnit("Digital review", "Pins, buttons and LEDs from memory", 45, ["basics", "buttons"]), mixUnit("Analog review", "Knobs, map() and PWM", 45, ["knobs", "fading"]), mixUnit("Basics sprint", "Every basic line at speed", 45, ["basics", "serial", "buttons", "knobs", "fading"])],
      exam:{kind:"arlines", unit:["basics", "serial", "buttons", "knobs", "fading"], wpm:45, acc:94, name:"Arduino basics checkpoint"}});
    S.push({title:"Sensors and ESP32", desc:"Real sensors, libraries and your plant project", goal:"55 wpm", units:[
      ...["distance", "temperature", "servo", "millis", "esp32", "plant"].map((u, i) => arUnit(u, ramp(46, 53, i, 6), ...N[u])),
      mixUnit("Sensor review", "Distance, temperature and servos", 54, ["distance", "temperature", "servo"]), mixUnit("Project sprint", "Your plant guardian at speed", 55, ["millis", "esp32", "plant"])],
      exam:{kind:"arlines", unit:["distance", "temperature", "servo", "millis", "esp32", "plant"], wpm:55, acc:94, name:"Sensors checkpoint"}});
    const sp = [["py", "Python speed"], ["cpp", "C++ speed"], ["ar", "Arduino speed"], ["py", "Python endurance"], ["cpp", "C++ endurance"], ["ar", "Arduino endurance"], ["mix", "Mixed code"], ["mix", "Final push"]];
    S.push({title:"Code speed", desc:"Everything at full speed", goal:"60+ wpm on real code, plus an unseen sketch", units:sp.map(([l, t], u) =>
      unitShell(t, u < 3 ? "Short bursts at full speed" : "Longer runs without a break", ramp(56, 60, u, 8),
        [0, 1, 2, 3].map(i => ({t:"lesson", kind:l === "ar" ? "arlines" : "lines", lang:l === "mix" ? null : l, unit:l === "ar" ? null : undefined, topic:null, n:u < 3 ? 4 : 6, levels:i < 2 ? 3 : 2, name:["Warm-up", "Run", "Run", "Sprint"][i], sprint:i === 3})), {acc:95})),
      exam:{kind:"lines", lang:null, topic:null, n:6, wpm:60, acc:95, levels:2, prompt:true, name:"Final exam: 60 wpm and an unseen sketch"}});
    return {id:"C", name:"Code", sections:S};
  }

  window.KG_COURSES = {L:lightning(), C:code()};

  /* ---------- C++ (from cpp_course.js, verified by compiling every exercise) ---------- */
  function cpp() {
    const K = window.KG_CPP; if (!K) return null;
    const sections = K.sections.map((sec, si) => ({title:sec.title, desc:sec.desc, goal:sec.goal,
      units:[...(si === 0 ? [{title:"Set up C++", desc:"A real compiler checks every exercise", setup:true, nodes:[{t:"lesson", kind:"cppsetup", levels:1, name:"Set up your compiler"}]}] : []),
        ...sec.units.map(u => ({title:u.title, desc:u.desc, challenge:u.challenge,
          nodes:[...u.lessons.map(l => ({t:"lesson", kind:"cpp", cards:l.cards, levels:1, name:l.name})),
            {t:"practice", levels:1}, {t:"trophy", levels:1}, {t:"legend", levels:1}]}))],
      exam:{kind:"cpp", cards:sec.exam.cards, name:sec.exam.name}}));
    return {id:"P", name:"C++", sections};
  }
  const P = cpp(); if (P) window.KG_COURSES.P = P;
})();
