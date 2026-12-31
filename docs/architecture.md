# How Keygrove fits together

Keygrove is a plain web page inside a small [Electron](https://www.electronjs.org) window. The page has no framework and no build step: edit a file, restart the app, and you'll see the change.

```
 site/ (the page)  ── kgNative ──▶  desktop/main.js  ── http, this computer only ──▶  addin/ (inside Fusion)
   lessons, typing, progress          window, C++ compiler,                             reads the model,
                                      keyboard check                                    reports commands
```

| Where | What |
| --- | --- |
| `site/app.js` | Everything you see: typing, scoring, review, progress, lesson screens |
| `site/course.js` | How the courses are put together: sections, units, targets |
| `site/fusion.js` | Fusion commands, modelling tasks and how they're checked |
| `site/arduino.js` | Arduino lessons, each with tests and a solution |
| `site/cpp_course.js` | C++ lessons and their expected output |
| `site/sim.js` | The Arduino simulator: fake pins, sensors and time on top of JSCPP |
| `site/jscpp.js` | JSCPP, a C++ interpreter written in JavaScript (third party) |
| `site/data.js`, `site/codelines.js` | Practice text, written by the scripts in `tools/` |
| `desktop/` | The Electron window and the only code that touches your computer |
| `addin/KeygroveBridge/` | The Fusion add-in |
| `layouts/` | The layouts for Windows and AutoHotkey |
| `tools/` | Scripts that make practice text and compare layouts |
| `tests/` | Checks for lessons, layouts and the bridge |

## Typing without installing the layout

The browser reports the physical key (`KeyD`) as well as the letter Windows makes of it. `readKey` in `app.js` tries both, and remembers which one matches what you should have typed. That's how it works whether or not Lightning is installed.

## What to practise next

Every key and letter pair keeps a speed and accuracy history. New keys unlock when the current ones are solid, and drills favour slow ones. Things you've learned also have a **half-life**: it doubles each time you get one right and halves when you miss, so review turns up about when you'd forget.

## Running C++

The desktop app uses `g++` or `clang++` if you have one, or a Zig toolchain it can download for you. Each exercise is compiled into a temporary folder and run with test inputs and a time limit. It runs with your normal permissions, just like code you compile yourself.

## The Fusion bridge

The add-in runs a small web server on `127.0.0.1:47231`. A web page can send requests to that address too, so the bridge refuses anything that has a browser origin, lacks the `X-Keygrove` header, or uses another host name. The desktop app makes the requests on the page's behalf. `tests/test_bridge.py` checks this without needing Fusion.

## Progress

Progress lives in the page's `localStorage` under `keygrove-v2`. `migrate` in `app.js` fills in anything missing, so older progress keeps working when fields are added.
