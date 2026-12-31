// Arduino / ESP32 lessons: copy sketches and prompt challenges with tests run in the simulator.
(function(root){
const H = {
  lines: s => s.lines.map(l => l.trim()),
  writes: (s, pin) => s.events.filter(e => e.type === "dw" && e.pin === pin),
  aw: (s, pin) => s.events.filter(e => e.type === "aw" && e.pin === pin),
  servo: (s, pin) => s.events.filter(e => e.type === "servo" && e.pin === pin),
  mode: (s, pin) => s.mode[pin],
  // collapse repeated writes, keep value changes only
  changes(s, pin){ const out=[]; let last; for(const e of H.writes(s,pin)){ if(e.v!==last){ out.push(e); last=e.v; } } return out; },
  // check a pin blinks with the given on/off times (ms)
  blinks(s, pin, onMs, offMs, minToggles=4){
    const c = H.changes(s, pin);
    if (c.length < minToggles) return `Pin ${pin} only changed ${c.length} time(s). It should keep switching on and off.`;
    for (let i=1;i<c.length;i++){ const dt=c[i].t-c[i-1].t, want=c[i-1].v?onMs:offMs;
      if (Math.abs(dt-want) > Math.max(15, want*0.1)) return `Pin ${pin} stayed ${c[i-1].v?"on":"off"} for ${Math.round(dt)} ms, expected ${want} ms.`; }
    return true;
  },
  ok(cond, msg){ return cond ? true : msg; }
};
const pot = (t) => 1023 * (0.5 - 0.5 * Math.cos(t / 1000 * Math.PI)); // knob sweeps 0 -> 1023 -> 0 every 2 s
const L = [
// ---------------- Unit: Sketch basics ----------------
{ id:"blink-copy", unit:"basics", kind:"copy", title:"Copy: Blink", wpm:8,
  intro:"Every Arduino sketch has setup() (runs once) and loop() (runs forever). This one blinks the built-in LED.",
  code:`void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`},
{ id:"blink-12", unit:"basics", kind:"prompt", title:"Fast blink on pin 12",
  prompt:"An LED is wired to pin 12. Make it blink fast: on for 250 ms, off for 250 ms, forever.",
  starter:`void setup() {
  
}

void loop() {
  
}`,
  hints:["Set pin 12 as an output in setup() with pinMode(12, OUTPUT);","In loop(): digitalWrite(12, HIGH); delay(250); then LOW and delay(250) again."],
  solution:`void setup() {
  pinMode(12, OUTPUT);
}

void loop() {
  digitalWrite(12, HIGH);
  delay(250);
  digitalWrite(12, LOW);
  delay(250);
}`,
  sim:{simMs:3000}, pins:[12],
  tests:[ ["Pin 12 is set as an OUTPUT", s=>H.ok(H.mode(s,12)===1, "Use pinMode(12, OUTPUT) in setup().")],
          ["LED blinks 250 ms on / 250 ms off", s=>H.blinks(s,12,250,250)] ]},
{ id:"sos", unit:"basics", kind:"prompt", title:"Heartbeat",
  prompt:"Make the LED on pin 13 do a heartbeat: on 100 ms, off 100 ms, on 100 ms, then off for 700 ms. Repeat.",
  starter:`void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  
}`,
  hints:["That's two quick blinks and a long pause, all inside loop().","digitalWrite(13, HIGH); delay(100); digitalWrite(13, LOW); delay(100); ... then the second blink and delay(700)."],
  solution:`void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(100);
  digitalWrite(13, LOW);
  delay(100);
  digitalWrite(13, HIGH);
  delay(100);
  digitalWrite(13, LOW);
  delay(700);
}`,
  sim:{simMs:3000}, pins:[13],
  tests:[ ["Two quick beats, then a 700 ms pause", s=>{ const c=H.changes(s,13); if(c.length<8) return "The LED should keep beating."; 
      const d=[]; for(let i=1;i<c.length;i++) d.push(Math.round(c[i].t-c[i-1].t)); const want=[100,100,100,700];
      for(let i=0;i<d.length;i++){ if(Math.abs(d[i]-want[i%4])>20) return `Got gaps of ${d.slice(0,6).join(", ")} ms. Expected 100, 100, 100, 700.`; } return true; }] ]},
// ---------------- Unit: Serial monitor ----------------
{ id:"hello-copy", unit:"serial", kind:"copy", title:"Copy: Hello, Serial", wpm:10,
  intro:"Serial lets your board talk to your computer. Serial.begin() starts it, Serial.println() prints a line.",
  code:`int count = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("Hello from Arduino!");
}

void loop() {
  count++;
  Serial.print("Count: ");
  Serial.println(count);
  delay(1000);
}`},
{ id:"count5", unit:"serial", kind:"prompt", title:"Count to five",
  prompt:"Start Serial at 9600 baud. Print the numbers 1 to 5, one per line, then print Done! once. Do it all in setup() with a for loop. Leave loop() empty.",
  starter:`void setup() {
  
}

void loop() {
}`,
  hints:["Serial.begin(9600); comes first.","for (int i = 1; i <= 5; i++) { Serial.println(i); }","After the loop: Serial.println(\"Done!\");"],
  solution:`void setup() {
  Serial.begin(9600);
  for (int i = 1; i <= 5; i++) {
    Serial.println(i);
  }
  Serial.println("Done!");
}

void loop() {
}`,
  sim:{simMs:200, maxLoops:200},
  tests:[ ["Serial started at 9600", s=>H.ok(s.serialBegun===9600,"Call Serial.begin(9600) in setup().")],
          ["Prints 1, 2, 3, 4, 5, Done!", s=>{ const l=H.lines(s); const want=["1","2","3","4","5","Done!"]; return H.ok(JSON.stringify(l)===JSON.stringify(want), `Serial showed: ${l.slice(0,8).join(" | ")||"(nothing)"}`); }] ]},
{ id:"evenodd", unit:"serial", kind:"prompt", title:"Even or odd",
  prompt:"Start Serial at 9600. For the numbers 1 to 6, print a line like 1 odd or 2 even (number, space, word). Use the % operator. Do it in setup().",
  starter:`void setup() {
  Serial.begin(9600);
  
}

void loop() {
}`,
  hints:["n % 2 == 0 is true for even numbers.","Serial.print(i); Serial.print(\" \"); then Serial.println(\"even\") or (\"odd\")."],
  solution:`void setup() {
  Serial.begin(9600);
  for (int i = 1; i <= 6; i++) {
    Serial.print(i);
    if (i % 2 == 0) {
      Serial.println(" even");
    } else {
      Serial.println(" odd");
    }
  }
}

void loop() {
}`,
  sim:{simMs:200, maxLoops:200},
  tests:[ ["Prints 1 odd ... 6 even", s=>{ const l=H.lines(s).map(x=>x.replace(/\s+/g," ")); const want=["1 odd","2 even","3 odd","4 even","5 odd","6 even"]; return H.ok(JSON.stringify(l)===JSON.stringify(want), `Serial showed: ${l.slice(0,7).join(" | ")||"(nothing)"}`); }] ]},
// ---------------- Unit: Buttons ----------------
{ id:"button-copy", unit:"buttons", kind:"copy", title:"Copy: Button lights the LED", wpm:11,
  intro:"INPUT_PULLUP turns on the board's internal resistor, so the pin reads HIGH normally and LOW while the button is pressed.",
  code:`const int buttonPin = 2;
const int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  if (digitalRead(buttonPin) == LOW) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
}`},
{ id:"button-hold", unit:"buttons", kind:"prompt", title:"Hold to light",
  prompt:"A button is on pin 4 (wired to ground, use INPUT_PULLUP) and an LED on pin 8. The LED should be on only while the button is held down.",
  starter:`void setup() {
  
}

void loop() {
  
}`,
  hints:["pinMode(4, INPUT_PULLUP); pinMode(8, OUTPUT);","Pressed reads LOW: if (digitalRead(4) == LOW) { ... }"],
  solution:`void setup() {
  pinMode(4, INPUT_PULLUP);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(4) == LOW) {
    digitalWrite(8, HIGH);
  } else {
    digitalWrite(8, LOW);
  }
}`,
  sim:{simMs:1500, buttons:{4:[[300,600],[900,1100]]}}, pins:[8], inputs:"Button on pin 4 is pressed at 0.3–0.6 s and 0.9–1.1 s.",
  tests:[ ["Button pin uses INPUT_PULLUP", s=>H.ok(H.mode(s,4)===2,"Use pinMode(4, INPUT_PULLUP).")],
          ["LED follows the button", s=>{ const st=t=>{let v=0; for(const e of H.writes(s,8)) if(e.t<=t) v=e.v; return v;};
            for(const [t,w] of [[200,0],[450,1],[750,0],[1000,1],[1300,0]]) if(st(t)!==w) return `At ${t} ms the LED was ${st(t)?"on":"off"}, expected ${w?"on":"off"}.`; return true; }] ]},
{ id:"button-count", unit:"buttons", kind:"prompt", title:"Count the presses",
  prompt:"Button on pin 2 with INPUT_PULLUP. Start Serial at 9600. Each time the button is pressed (not while held!) print the total, like Presses: 1",
  starter:`int presses = 0;
bool wasPressed = false;

void setup() {
  
}

void loop() {
  
}`,
  hints:["Read it into a bool: bool pressed = digitalRead(2) == LOW;","Only count when pressed is true and wasPressed is false. Then set wasPressed = pressed; at the end of loop()."],
  solution:`int presses = 0;
bool wasPressed = false;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    presses++;
    Serial.print("Presses: ");
    Serial.println(presses);
  }
  wasPressed = pressed;
}`,
  sim:{simMs:2000, buttons:{2:[[200,500],[800,900],[1300,1700]]}}, inputs:"The button is pressed 3 times.",
  tests:[ ["Prints Presses: 1, 2, 3 (once each)", s=>{ const l=H.lines(s); const want=["Presses: 1","Presses: 2","Presses: 3"]; return H.ok(JSON.stringify(l)===JSON.stringify(want), `Serial showed: ${l.slice(0,6).join(" | ")||"(nothing)"}${l.length>6?" …":""}`); }] ]},
// ---------------- Unit: Knobs ----------------
{ id:"pot-copy", unit:"knobs", kind:"copy", title:"Copy: Read a potentiometer", wpm:12,
  intro:"analogRead() turns a voltage into a number from 0 to 1023. Turn the knob, the number changes.",
  code:`const int potPin = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int value = analogRead(potPin);
  float volts = value * 5.0 / 1023.0;
  Serial.print("Raw: ");
  Serial.print(value);
  Serial.print("  Volts: ");
  Serial.println(volts);
  delay(250);
}`},
{ id:"pot-dim", unit:"knobs", kind:"prompt", title:"Knob dimmer",
  prompt:"A knob is on A0 and an LED on PWM pin 9. Set the LED brightness from the knob: map 0–1023 to 0–255 and analogWrite it. Update every 20 ms.",
  starter:`void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  
}`,
  hints:["int value = analogRead(A0);","int brightness = map(value, 0, 1023, 0, 255); analogWrite(9, brightness); delay(20);"],
  solution:`void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  int value = analogRead(A0);
  int brightness = map(value, 0, 1023, 0, 255);
  analogWrite(9, brightness);
  delay(20);
}`,
  sim:{simMs:2000, knob:true}, pins:[9], inputs:"The knob turns from 0 to full and back over 2 s.",
  tests:[ ["Brightness tracks the knob", s=>{ const a=H.aw(s,9); if(a.length<20) return "analogWrite(9, …) should run every loop."; 
      for(const e of a){ const want=Math.round(pot(e.t)*255/1023); if(Math.abs(e.v-want)>6) return `At ${Math.round(e.t)} ms the knob was ${Math.round(pot(e.t))} but brightness was ${e.v} (expected about ${want}).`; } return true; }] ]},
{ id:"pot-levels", unit:"knobs", kind:"prompt", title:"Three-level meter",
  prompt:"Knob on A0, LEDs on pins 5, 6 and 7. Below 341 light only pin 5. From 341 to 681 light 5 and 6. Above 681 light all three. Check every 20 ms.",
  starter:`void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
  int value = analogRead(A0);
  
  delay(20);
}`,
  hints:["Pin 5 is always on: digitalWrite(5, HIGH);","digitalWrite(6, value >= 341); and digitalWrite(7, value > 681); work because true is 1 and false is 0."],
  solution:`void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
  int value = analogRead(A0);
  digitalWrite(5, HIGH);
  if (value >= 341) {
    digitalWrite(6, HIGH);
  } else {
    digitalWrite(6, LOW);
  }
  if (value > 681) {
    digitalWrite(7, HIGH);
  } else {
    digitalWrite(7, LOW);
  }
  delay(20);
}`,
  sim:{simMs:2000, knob:true}, pins:[5,6,7], inputs:"The knob turns from 0 to full and back over 2 s.",
  tests:[ ["The right LEDs light at each level", s=>{ const st=(p,t)=>{let v=0; for(const e of H.writes(s,p)) if(e.t<=t) v=e.v; return v;};
      for(const t of [100,500,800,1000,1250,1700]){ const k=pot(t-20); if(Math.abs(k-341)<40||Math.abs(k-681)<40) continue; const want=[1,k>=341?1:0,k>681?1:0];
        const got=[st(5,t),st(6,t),st(7,t)]; if(got.join()!==want.join()) return `With the knob at ${Math.round(k)}, LEDs 5/6/7 were ${got.join("/")}, expected ${want.join("/")}.`; } return true; }] ]},
// ---------------- Unit: Fading ----------------
{ id:"fade", unit:"fading", kind:"prompt", title:"Breathing LED",
  prompt:"Fade the LED on pin 9 up from 0 to 255 in steps of 5, waiting 10 ms each step. Then fade back down to 0 the same way. Repeat.",
  starter:`void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  
}`,
  hints:["for (int b = 0; b <= 255; b += 5) { analogWrite(9, b); delay(10); }","Then a second loop counting down: for (int b = 255; b >= 0; b -= 5)"],
  solution:`void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b += 5) {
    analogWrite(9, b);
    delay(10);
  }
  for (int b = 255; b >= 0; b -= 5) {
    analogWrite(9, b);
    delay(10);
  }
}`,
  sim:{simMs:1500}, pins:[9],
  tests:[ ["Fades up 0 → 255 in steps of 5", s=>{ const a=H.aw(s,9).map(e=>e.v); const up=a.slice(0,52); for(let i=0;i<52;i++) if(up[i]!==i*5) return `Step ${i+1} wrote ${up[i]}, expected ${i*5}.`; return true; }],
          ["Then fades back down", s=>{ const a=H.aw(s,9).map(e=>e.v); return H.ok(a[52]===255 && a[53]===250 && a[103]===0, "After reaching 255 it should count down 255, 250, … 0."); }],
          ["10 ms per step", s=>{ const a=H.aw(s,9); return H.ok(a.length>20 && Math.abs(a[20].t-a[10].t-100)<15, "Wait 10 ms after each analogWrite."); }] ]},
// ---------------- Unit: Distance ----------------
{ id:"sonar-copy", unit:"distance", kind:"copy", title:"Copy: Ultrasonic distance", wpm:13,
  intro:"The HC-SR04 sends a 10 µs ping on TRIG and times the echo on ECHO. Sound travels about 0.034 cm per µs, and it goes there and back.",
  code:`const int trigPin = 9;
const int echoPin = 10;

void setup() {
  Serial.begin(9600);
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
}

void loop() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH);
  int distance = duration * 0.034 / 2;
  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");
  delay(100);
}`},
{ id:"sonar-alarm", unit:"distance", kind:"prompt", title:"Parking sensor",
  prompt:"HC-SR04 with TRIG on 9 and ECHO on 10. Measure the distance every 100 ms. If something is closer than 20 cm, turn on the warning LED on pin 13, otherwise turn it off.",
  starter:`const int trigPin = 9;
const int echoPin = 10;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  
}`,
  hints:["Copy the ping from the last lesson: LOW 2 µs, HIGH 10 µs, LOW.","int distance = pulseIn(echoPin, HIGH) * 0.034 / 2; then if (distance < 20) …"],
  solution:`const int trigPin = 9;
const int echoPin = 10;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH);
  int distance = duration * 0.034 / 2;
  if (distance < 20) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
  delay(100);
}`,
  sim:{simMs:3000, distance:[[0,80],[800,15],[1600,45],[2200,8]]}, pins:[13], inputs:"An object sits at 80 cm, moves to 15 cm, back to 45 cm, then 8 cm.",
  tests:[ ["Sends a trigger ping", s=>H.ok(H.writes(s,9).some(e=>e.v===1),"Pulse the trigger pin HIGH for 10 µs.")],
          ["LED warns under 20 cm", s=>{ const st=t=>{let v=0; for(const e of H.writes(s,13)) if(e.t<=t) v=e.v; return v;};
            for(const [t,w] of [[600,0],[1300,1],[2000,0],[2800,1]]) if(st(t)!==w) return `At ${t} ms the LED was ${st(t)?"on":"off"}, expected ${w?"on":"off"}.`; return true; }] ]},
// ---------------- Unit: Temperature ----------------
{ id:"dht-copy", unit:"temperature", kind:"copy", title:"Copy: DHT11 temperature", wpm:14,
  intro:"The DHT library talks to the sensor for you. Create the sensor object, call begin(), then read.",
  code:`#include <DHT.h>

DHT dht(2, DHT11);

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  Serial.print("Temp: ");
  Serial.print(temp);
  Serial.print(" C  Humidity: ");
  Serial.print(hum);
  Serial.println(" %");
  delay(2000);
}`},
{ id:"dht-fan", unit:"temperature", kind:"prompt", title:"Smart fan",
  prompt:"DHT11 on pin 2. A fan relay is on pin 7. Read the temperature every second. Turn the fan on above 28 °C and off at 28 °C or below. Also print the temperature each time.",
  starter:`#include <DHT.h>

DHT dht(2, DHT11);

void setup() {
  Serial.begin(9600);
  dht.begin();
  pinMode(7, OUTPUT);
}

void loop() {
  
}`,
  hints:["float temp = dht.readTemperature();","if (temp > 28) { digitalWrite(7, HIGH); } else { digitalWrite(7, LOW); } then Serial.println(temp); and delay(1000);"],
  solution:`#include <DHT.h>

DHT dht(2, DHT11);

void setup() {
  Serial.begin(9600);
  dht.begin();
  pinMode(7, OUTPUT);
}

void loop() {
  float temp = dht.readTemperature();
  Serial.println(temp);
  if (temp > 28) {
    digitalWrite(7, HIGH);
  } else {
    digitalWrite(7, LOW);
  }
  delay(1000);
}`,
  sim:{simMs:6000, temps:[[0,24.5],[2500,30.2],[4500,27.0]]}, pins:[7], inputs:"The room warms from 24.5 °C to 30.2 °C, then cools to 27 °C.",
  tests:[ ["Prints the temperature", s=>H.ok(H.lines(s).some(l=>l.includes("30.2")),"Print the temperature with Serial.println(temp).")],
          ["Fan turns on when hot, off when cool", s=>{ const st=t=>{let v=0; for(const e of H.writes(s,7)) if(e.t<=t) v=e.v; return v;};
            for(const [t,w] of [[1500,0],[3500,1],[5500,0]]) if(st(t)!==w) return `At ${t/1000} s the fan was ${st(t)?"on":"off"}, expected ${w?"on":"off"}.`; return true; }] ]},
// ---------------- Unit: Servo ----------------
{ id:"servo-copy", unit:"servo", kind:"copy", title:"Copy: Servo sweep", wpm:14,
  intro:"Servo.h drives a hobby servo. attach() picks the pin, write() sets an angle from 0 to 180.",
  code:`#include <Servo.h>

Servo arm;

void setup() {
  arm.attach(9);
}

void loop() {
  for (int angle = 0; angle <= 180; angle++) {
    arm.write(angle);
    delay(15);
  }
  for (int angle = 180; angle >= 0; angle--) {
    arm.write(angle);
    delay(15);
  }
}`},
{ id:"servo-knob", unit:"servo", kind:"prompt", title:"Knob steers the servo",
  prompt:"Servo on pin 9, knob on A0. Make the servo angle follow the knob: 0–1023 becomes 0–180 degrees. Update every 15 ms.",
  starter:`#include <Servo.h>

Servo arm;

void setup() {
  
}

void loop() {
  
}`,
  hints:["arm.attach(9); in setup().","int angle = map(analogRead(A0), 0, 1023, 0, 180); arm.write(angle); delay(15);"],
  solution:`#include <Servo.h>

Servo arm;

void setup() {
  arm.attach(9);
}

void loop() {
  int angle = map(analogRead(A0), 0, 1023, 0, 180);
  arm.write(angle);
  delay(15);
}`,
  sim:{simMs:2000, knob:true}, servo:9, inputs:"The knob turns from 0 to full and back over 2 s.",
  tests:[ ["Servo attached to pin 9", s=>H.ok(s.events.some(e=>e.type==="attach"&&e.pin===9),"Call arm.attach(9) in setup().")],
          ["Angle follows the knob", s=>{ const a=H.servo(s,9); if(a.length<20) return "Call arm.write() every loop.";
            for(const e of a){ const want=Math.round(pot(e.t)*180/1023); if(Math.abs(e.v-want)>5) return `At ${Math.round(e.t)} ms the knob wanted ${want}° but the servo got ${e.v}°.`; } return true; }] ]},
// ---------------- Unit: Multitasking ----------------
{ id:"millis-copy", unit:"millis", kind:"copy", title:"Copy: Blink without delay", wpm:15,
  intro:"delay() freezes the board. millis() lets you check the clock and do other work in between.",
  code:`const int ledPin = 13;
unsigned long lastToggle = 0;
int ledState = LOW;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  if (now - lastToggle >= 500) {
    lastToggle = now;
    ledState = !ledState;
    digitalWrite(ledPin, ledState);
  }
}`},
{ id:"millis-two", unit:"millis", kind:"prompt", title:"Two things at once",
  prompt:"Blink the LED on pin 13 every 400 ms (400 on, 400 off) WITHOUT delay(). At the same time, the LED on pin 8 must copy the button on pin 2 (INPUT_PULLUP, pressed = LOW) instantly.",
  starter:`unsigned long lastToggle = 0;
int ledState = LOW;

void setup() {
  pinMode(13, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  
}`,
  hints:["Use the millis() pattern from the copy lesson with 400.","Then, outside the if: digitalWrite(8, digitalRead(2) == LOW);"],
  solution:`unsigned long lastToggle = 0;
int ledState = LOW;

void setup() {
  pinMode(13, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  unsigned long now = millis();
  if (now - lastToggle >= 400) {
    lastToggle = now;
    ledState = !ledState;
    digitalWrite(13, ledState);
  }
  if (digitalRead(2) == LOW) {
    digitalWrite(8, HIGH);
  } else {
    digitalWrite(8, LOW);
  }
}`,
  sim:{simMs:2500, buttons:{2:[[310,420],[1050,1130]]}}, pins:[13,8], inputs:"The button is tapped at 0.31 s and 1.05 s.",
  tests:[ ["Pin 13 blinks every 400 ms", s=>H.blinks(s,13,400,400)],
          ["Pin 8 reacts to the button instantly", s=>{ const st=t=>{let v=0; for(const e of H.writes(s,8)) if(e.t<=t) v=e.v; return v;};
            for(const [t,w] of [[300,0],[330,1],[440,0],[1070,1],[1200,0]]) if(st(t)!==w) return `At ${t} ms pin 8 was ${st(t)?"on":"off"}, expected ${w?"on":"off"}. Did you use delay()?`; return true; }] ]},
// ---------------- Unit: ESP32 ----------------
{ id:"wifi-copy", unit:"esp32", kind:"copy", title:"Copy: ESP32 joins Wi-Fi", wpm:15,
  intro:"The ESP32 has Wi-Fi built in. WiFi.begin() starts connecting; you wait until WiFi.status() is WL_CONNECTED.",
  code:`#include <WiFi.h>

const char* ssid = "Athabasca";
const char* password = "plantsrule";

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(500);
  }
  Serial.println();
  Serial.println("Connected!");
}

void loop() {
}`},
{ id:"touch", unit:"esp32", kind:"prompt", title:"Touch switch",
  prompt:"On an ESP32, touchRead(4) gives about 70 when nobody touches the pin and under 30 when touched. Light the LED on GPIO 2 while the pin is touched. Check every 50 ms.",
  starter:`void setup() {
  pinMode(2, OUTPUT);
}

void loop() {
  
}`,
  hints:["int t = touchRead(4);","if (t < 30) { digitalWrite(2, HIGH); } else { digitalWrite(2, LOW); } delay(50);"],
  solution:`void setup() {
  pinMode(2, OUTPUT);
}

void loop() {
  int t = touchRead(4);
  if (t < 30) {
    digitalWrite(2, HIGH);
  } else {
    digitalWrite(2, LOW);
  }
  delay(50);
}`,
  sim:{simMs:2000, touch:{4:[[500,900],[1400,1600]]}}, pins:[2], inputs:"The pin is touched at 0.5–0.9 s and 1.4–1.6 s.",
  tests:[ ["LED lights while touched", s=>{ const st=t=>{let v=0; for(const e of H.writes(s,2)) if(e.t<=t) v=e.v; return v;};
      for(const [t,w] of [[300,0],[700,1],[1100,0],[1500,1],[1800,0]]) if(st(t)!==w) return `At ${t} ms the LED was ${st(t)?"on":"off"}, expected ${w?"on":"off"}.`; return true; }] ]},
{ id:"ledc", unit:"esp32", kind:"prompt", title:"ESP32 dimmer",
  prompt:"ESP32 has no analogWrite on older cores, so use LEDC. In setup() call ledcAttach(2, 5000, 8) (pin 2, 5 kHz, 8-bit). In loop(), read the knob on pin 34 (0–4095) and write it to the LED as 0–255 with ledcWrite(2, value). Update every 20 ms.",
  starter:`void setup() {
  
}

void loop() {
  
}`,
  hints:["ledcAttach(2, 5000, 8);","int duty = map(analogRead(34), 0, 4095, 0, 255); ledcWrite(2, duty); delay(20);"],
  solution:`void setup() {
  ledcAttach(2, 5000, 8);
}

void loop() {
  int duty = map(analogRead(34), 0, 4095, 0, 255);
  ledcWrite(2, duty);
  delay(20);
}`,
  sim:{simMs:2000, knob:true, adcMax:4095, knobScale:4}, pins:[2], inputs:"The knob on pin 34 sweeps 0 → 4095 → 0 over 2 s.",
  tests:[ ["LEDC set up on pin 2", s=>H.ok(s.events.some(e=>e.type==="ledc"&&e.pin===2),"Call ledcAttach(2, 5000, 8) in setup().")],
          ["Brightness follows the knob", s=>{ const a=H.aw(s,2); if(a.length<20) return "Call ledcWrite(2, …) every loop.";
            for(const e of a){ const want=Math.round(pot(e.t)*4*255/4095); if(Math.abs(e.v-want)>6) return `At ${Math.round(e.t)} ms brightness was ${e.v}, expected about ${want}.`; } return true; }] ]},
// ---------------- Unit: Plant guardian ----------------
{ id:"plant-copy", unit:"plant", kind:"copy", title:"Copy: Soil moisture sensor", wpm:16,
  intro:"A capacitive soil sensor reads HIGH numbers when the soil is dry and lower numbers when it's wet. Calibrate by reading it in air and in water.",
  code:`const int soilPin = A0;
const int dryValue = 620;
const int wetValue = 280;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(soilPin);
  int moisture = map(raw, dryValue, wetValue, 0, 100);
  moisture = constrain(moisture, 0, 100);
  Serial.print("Moisture: ");
  Serial.print(moisture);
  Serial.println(" %");
  delay(1000);
}`},
{ id:"plant-guardian", unit:"plant", kind:"prompt", title:"Plant guardian",
  prompt:"Your watering system: soil sensor on A0 (dry = 620, wet = 280), pump relay on pin 7. Every 500 ms, work out moisture % like the copy lesson. If moisture drops below 30 %, run the pump (pin 7 HIGH). Keep it running until moisture reaches 60 %, then stop. Print the moisture each time.",
  starter:`const int soilPin = A0;
const int pumpPin = 7;
bool pumping = false;

void setup() {
  Serial.begin(9600);
  pinMode(pumpPin, OUTPUT);
}

void loop() {
  
}`,
  hints:["Compute moisture with map(raw, 620, 280, 0, 100) and constrain it.","if (moisture < 30) pumping = true;  if (moisture >= 60) pumping = false;","digitalWrite(pumpPin, pumping); Serial.println(moisture); delay(500);"],
  solution:`const int soilPin = A0;
const int pumpPin = 7;
bool pumping = false;

void setup() {
  Serial.begin(9600);
  pinMode(pumpPin, OUTPUT);
}

void loop() {
  int raw = analogRead(soilPin);
  int moisture = map(raw, 620, 280, 0, 100);
  moisture = constrain(moisture, 0, 100);
  if (moisture < 30) {
    pumping = true;
  }
  if (moisture >= 60) {
    pumping = false;
  }
  digitalWrite(pumpPin, pumping);
  Serial.println(moisture);
  delay(500);
}`,
  sim:{simMs:10000, soil:true}, pins:[7], inputs:"The soil dries out over a few seconds. When the pump runs, it gets wetter.",
  tests:[ ["Prints the moisture", s=>H.ok(H.lines(s).length>=5 && H.lines(s).every(l=>/^-?\d+$/.test(l)),"Print just the number with Serial.println(moisture).")],
          ["Pump starts below 30 % and stops at 60 %", s=>{ const c=H.changes(s,7); if(!c.some(e=>e.v===1)) return "The pump never turned on.";
            const lines=H.lines(s).map(Number); const on=c.find(e=>e.v===1); const idxOn=Math.round(on.t/500); 
            if(lines[idxOn]!==undefined && lines[idxOn]>=30) return `The pump started at ${lines[idxOn]} %. It should wait until below 30 %.`;
            const off=c.find(e=>e.v===0&&e.t>on.t); if(!off) return "The pump never turned off again.";
            const idxOff=Math.round(off.t/500); if(lines[idxOff]!==undefined && lines[idxOff]<60) return `The pump stopped at ${lines[idxOff]} %. Keep it running until 60 %.`; return true; }] ]},
];
// Inputs that each lesson's sim options describe
function simOptions(l){
  const o = Object.assign({}, l.sim||{});
  const b = o.buttons||{}, tc = o.touch||{};
  o.digitalIn = (p,t)=> b[p] ? (b[p].some(([a,z])=>t>=a&&t<z) ? 0 : 1) : 1;
  o.analogIn = (p,t,sim)=>{
    if (tc[p]) return tc[p].some(([a,z])=>t>=a&&t<z) ? 18 : 70;
    if (o.soil) { sim.soil ??= 400; const pump = sim.pin[7]===1; sim.soil += pump ? -25 : 12; return sim.soil = Math.max(250, Math.min(650, sim.soil)); }
    if (o.knob) return pot(t) * (o.knobScale||1);
    return 0; };
  if (o.distance) o.distanceCm = t => { let v=o.distance[0][1]; for(const [a,d] of o.distance) if(t>=a) v=d; return v; };
  if (o.temps) o.temp = t => { let v=o.temps[0][1]; for(const [a,d] of o.temps) if(t>=a) v=d; return v; };
  return o;
}
function check(l, code){
  const r = root.ArduinoSim.runSketch(code, simOptions(l));
  if (r.error) return {error:r.error, sim:r.sim, results:[]};
  const results = (l.tests||[]).map(([name, fn]) => { let v; try { v = fn(r.sim); } catch(e){ v = "Test crashed: " + e.message; } return {name, pass:v===true, msg:v===true?"":v}; });
  return {sim:r.sim, results, pass: results.every(x=>x.pass)};
}
root.ARDUINO = {lessons:L, check, simOptions};
})(typeof window!=="undefined"?window:globalThis);
