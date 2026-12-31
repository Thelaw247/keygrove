// Arduino simulator on top of JSCPP. Works in node and browser (global JSCPP).
(function(root){
const PRELUDE = `#include <stdio.h>
#include <Arduino.h>
const int HIGH=1; const int LOW=0; const int INPUT=0; const int OUTPUT=1; const int INPUT_PULLUP=2;
const int LED_BUILTIN=13; const int A0=14; const int A1=15; const int A2=16; const int A3=17; const int A4=18; const int A5=19;
const int DHT11=11; const int DHT22=22; const int CHANGE=1; const int RISING=3; const int FALLING=2;
const int WL_CONNECTED=3; const int WL_DISCONNECTED=6; const int WIFI_STA=1;
void Serial_print(const char* s){ printf("%s", s); }
void Serial_print(char c){ printf("%c", c); }
void Serial_print(int x){ printf("%d", x); }
void Serial_print(long x){ printf("%d", x); }
void Serial_print(double x){ printf("%.2f", x); }
void Serial_print(double x, int d){ if(d==0) printf("%.0f", x); else if(d==1) printf("%.1f", x); else if(d==3) printf("%.3f", x); else printf("%.2f", x); }
void Serial_println(){ printf("\\n"); }
void Serial_println(const char* s){ printf("%s\\n", s); }
void Serial_println(char c){ printf("%c\\n", c); }
void Serial_println(int x){ printf("%d\\n", x); }
void Serial_println(long x){ printf("%d\\n", x); }
void Serial_println(double x){ printf("%.2f\\n", x); }
void Serial_println(double x, int d){ Serial_print(x, d); printf("\\n"); }
void Serial_begin(long baud){ __serialBegin(baud); }
int Serial_available(){ return __serialAvailable(); }
int Serial_read(){ return __serialRead(); }
long map(long x, long a, long b, long c, long d){ return (x - a) * (d - c) / (b - a) + c; }
long constrain(long x, long a, long b){ if(x<a) return a; if(x>b) return b; return x; }
long min(long a, long b){ return a<b?a:b; }
long max(long a, long b){ return a>b?a:b; }
`;
const CLASSES = {Servo:"Servo", DHT:"DHT", LiquidCrystal_I2C:"LCD", Adafruit_NeoPixel:"Pixels"};
// Rewrite Arduino-isms into plain C++ the interpreter understands.
function translate(src){
  let s = src.replace(/^\s*#include.*$/mg, "");
  s = s.replace(/\bString\b/g, "const char*").replace(/\bbyte\b/g, "int").replace(/\bboolean\b/g, "bool").replace(/\bfloat\b/g, "double")
       .replace(/\bunsigned long\b/g, "long").replace(/\buint8_t\b/g, "int").replace(/\buint16_t\b/g,"int").replace(/\buint32_t\b/g,"long").replace(/\bint16_t\b/g,"int").replace(/\bint32_t\b/g,"long").replace(/\bsize_t\b/g,"int");
  const objs = {};
  // object declarations:  Servo s;   DHT dht(2, DHT11);
  s = s.replace(/\b(Servo|DHT|LiquidCrystal_I2C|Adafruit_NeoPixel)\s+(\w+)\s*(\(([^)]*)\))?\s*;/g, (m, cls, name, _, args) => {
    objs[name] = CLASSES[cls]; return `int ${name} = ${CLASSES[cls]}_new(${args||""});`; });
  s = s.replace(/\b(\w+)\.(\w+)\s*\(/g, (m, obj, meth) => {
    if (obj === "Serial") return `Serial_${meth}(`;
    if (obj === "WiFi") return `WiFi_${meth}(`;
    if (objs[obj]) return `${objs[obj]}_${meth}(${obj}, `;
    return m; });
  s = s.replace(/,\s*\)/g, ")");
  return s;
}
function runSketch(src, opts={}){
  const sim = { t:0, mode:{}, pin:{}, events:[], out:"", servo:{}, objs:0, serialBegun:0,
    simMs: opts.simMs||5000, maxLoops: opts.maxLoops||20000,
    digitalIn: opts.digitalIn || (()=>0), analogIn: opts.analogIn || (()=>0),
    distanceCm: opts.distanceCm || (()=>100), temp: opts.temp || (()=>22.5), hum: opts.hum || (()=>45),
    serialInput: (opts.serialInput||"").split(""), wifiAfter: opts.wifiAfter ?? 1500, wifiBegun:-1 };
  const ev = (type, pin, v) => sim.events.push({t:sim.t, type, pin, v});
  const A = {load(rt){
    const I=rt.intTypeLiteral, L=rt.longTypeLiteral, D=rt.doubleTypeLiteral, V=rt.voidTypeLiteral, g="global";
    const charp = rt.normalPointerType(rt.charTypeLiteral);
    const reg=(name, args, ret, fn)=>rt.regFunc((rt,_t,...a)=>{const r=fn(...a.map(x=>x.v)); return ret===V?undefined:rt.val(ret, ret===I||ret===L?Math.trunc(r):r)}, g, name, args, ret);
    reg("pinMode",[I,I],V,(p,m)=>{sim.mode[p]=m; ev("mode",p,m)});
    reg("digitalWrite",[I,I],V,(p,v)=>{v=v?1:0; sim.pin[p]=v; ev("dw",p,v)});
    reg("digitalRead",[I],I,p=>{const v=sim.digitalIn(p,sim.t,sim); return v?1:0});
    reg("analogRead",[I],I,p=>Math.max(0,Math.min(opts.adcMax||1023, Math.round(sim.analogIn(p,sim.t,sim)))));
    reg("analogWrite",[I,I],V,(p,v)=>{sim.pin[p]=v; ev("aw",p,v)});
    reg("delay",[L],V,ms=>{sim.t+=ms; if(sim.t>sim.simMs) throw new Error("__SIM_DONE__")});
    reg("delayMicroseconds",[I],V,us=>{sim.t+=us/1000});
    reg("millis",[],L,()=>Math.floor(sim.t));
    reg("micros",[],L,()=>Math.floor(sim.t*1000));
    reg("pulseIn",[I,I],L,(p,lvl)=>{const cm=sim.distanceCm(sim.t,sim); const us=cm*58; sim.t+=us/1000; return us});
    reg("tone",[I,I],V,(p,f)=>ev("tone",p,f)); reg("tone",[I,I,L],V,(p,f,d)=>ev("tone",p,f));
    reg("noTone",[I],V,p=>ev("tone",p,0));
    reg("random",[L,L],L,(a,b)=>a+Math.floor(Math.random()*(b-a))); reg("random",[L],L,(b)=>Math.floor(Math.random()*b));
    reg("randomSeed",[L],V,()=>{});
    reg("__serialBegin",[L],V,b=>{sim.serialBegun=b});
    reg("__serialAvailable",[],I,()=>sim.serialInput.length);
    reg("__serialRead",[],I,()=>sim.serialInput.length?sim.serialInput.shift().charCodeAt(0):-1);
    reg("__tick",[],I,()=>{ if(sim.t>=sim.simMs) return 0; sim.t+=1; return 1;});
    // Servo
    reg("Servo_new",[],I,()=>++sim.objs);
    reg("Servo_attach",[I,I],V,(o,p)=>{sim.servo[o]={pin:p,angle:null}; ev("attach",p,o)});
    reg("Servo_write",[I,I],V,(o,a)=>{a=Math.max(0,Math.min(180,a)); if(sim.servo[o]){sim.servo[o].angle=a; ev("servo",sim.servo[o].pin,a)}});
    reg("Servo_read",[I],I,o=>sim.servo[o]?.angle??90);
    // DHT
    reg("DHT_new",[I,I],I,(p,t)=>{ev("dht",p,t);return ++sim.objs});
    reg("DHT_begin",[I],V,()=>{});
    reg("DHT_readTemperature",[I],D,()=>sim.temp(sim.t,sim));
    reg("DHT_readHumidity",[I],D,()=>sim.hum(sim.t,sim));
    // ESP32 extras
    reg("touchRead",[I],I,p=>Math.round(sim.analogIn(p,sim.t,sim)));
    reg("ledcAttach",[I,I,I],V,(p,f,r)=>ev("ledc",p,f));
    reg("ledcWrite",[I,I],V,(p,v)=>{sim.pin[p]=v; ev("aw",p,v)});
    reg("WiFi_mode",[I],V,()=>{});
    reg("WiFi_begin",[charp,charp],V,()=>{sim.wifiBegun=sim.t; ev("wifi",0,1)});
    reg("WiFi_status",[],I,()=> (sim.wifiBegun>=0 && sim.t-sim.wifiBegun>=sim.wifiAfter)?3:6);
    reg("WiFi_RSSI",[],I,()=>-58);
  }};
  const user = translate(src);
  const code = PRELUDE + user + `\nint main(){ setup(); int __n=0; while(__tick() && __n < ${sim.maxLoops}){ loop(); __n++; } return 0; }\n`;
  const preludeLines = PRELUDE.split("\n").length - 1;
  let error=null;
  try {
    root.JSCPP.run(code, "", {stdio:{write:s=>{sim.out+=s}}, includes:Object.assign({}, root.JSCPP.includes, {"Arduino.h":A, "arduino":A}), maxTimeout: opts.maxTimeout||3000, unsigned_overflow:"ignore", loadedLibraries:[]} );
  } catch(e) {
    const msg = String(e && e.message || e);
    if (!msg.includes("__SIM_DONE__")) error = msg.replace(/(\d+):(\d+)/g, (m,l,c)=> (+l>preludeLines? (+l-preludeLines)+":"+c : m));
  }
  sim.lines = sim.out.split("\n").filter((x,i,a)=>!(i===a.length-1 && x===""));
  return {sim, error};
}
root.ArduinoSim = {runSketch, translate, PRELUDE};
})(typeof window!=="undefined"?window:globalThis);
