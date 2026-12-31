# Keygrove

A typing school for **Lightning**, a keyboard layout that keeps your fingers on the home row. Keygrove teaches it one key at a time, then puts it to work with Python, C++, Arduino and Fusion lessons that check themselves.

![A typing lesson: the next key is lit up on the Lightning keyboard](docs/screenshots/typing.png)

## Why Lightning

I wanted to type fast without my hands running all over the keyboard, so I built a layout from how English is really written: the most-used letters sit under resting fingers, and letters that often follow each other land on different fingers.

```
 X  .  U  F  Q    V  K  C  P  W
 O  A  E  N  L    D  T  S  I  R      <- your fingers rest here
 /  ,  '  H  Z    G  M  B  Y  J
```

Measured on eight classic novels (2.7 million keystrokes):

| Layout | Home row | Same finger twice | Switches hands | Finger travel |
| --- | --- | --- | --- | --- |
| QWERTY | 26.6% | 6.3% | 53.4% | 162 |
| Dvorak | 57.1% | 2.5% | **69.2%** | 93 |
| Colemak | 60.0% | 1.6% | 56.7% | 87 |
| Workman | **60.8%** | 3.0% | 54.6% | **85** |
| **Lightning** | 60.0% | **1.2%** | 59.6% | 86 |

That's 47% less finger travel than QWERTY, and the fewest same-finger pairs of the five. It doesn't win every column, and a layout alone won't make you fast: practice does. [How it's measured](docs/layouts.md), with a script to run it on your own text.

## What you can learn

| Course | What happens |
| --- | --- |
| **Lightning** | Four keys to start, then all 26, words, sentences and speed. Drills lean on the keys you're slowest at. |
| **Lightning Code** | The same letters, plus brackets and operators under Right Alt. You type Python and C++, then write Arduino sketches that run in a built-in simulator. |
| **Fusion** | Learn Autodesk Fusion's shortcuts by modelling. An add-in checks your model and whether you used the keyboard. |
| **C++** | From your first program to PID controllers and a small neural network. Every exercise is compiled and tested. |

There's a daily goal, a streak, and a cedar that grows from a seed as you practise.

| The path | Fusion course |
| --- | --- |
| ![The lesson path with a plant and daily goal](docs/screenshots/home.png) | ![The Fusion course](docs/screenshots/fusion.png) |

## Try it

You need [Node.js](https://nodejs.org) 22 or newer.

```
git clone https://github.com/Thelaw247/keygrove.git
cd keygrove
npm install
npm start
```

**Just want a look?** Download the repo and open `site/index.html` in a browser. Typing, Arduino and the simpler C++ lessons work there. Fusion and the later C++ lessons need the desktop app.

**You don't have to install the layout to practise.** Keygrove reads which physical key you press, so you can learn Lightning while Windows stays on QWERTY. To use it everywhere, see [installing the layouts](docs/layouts.md#use-it-everywhere-on-windows).

Keygrove is built and used on Windows 11. The typing courses should run on macOS and Linux, but they haven't been tested there.

## Your privacy

- No account, no analytics. Your progress stays on your computer.
- Fusion lessons need to know whether you used the keyboard or the mouse, so the desktop app notes **when** a key or mouse button is pressed while one is running. It never records which key.
- The Fusion add-in only listens on your own computer, and only answers Keygrove. Websites are refused.
- The app goes online for one thing: if you have no C++ compiler, it offers to download [Zig](https://ziglang.org) from PyPI when you ask it to.

## Help out

The easiest way in is **adding practice**: one pattern in `tools/make_code_lines.py` turns into many exercises. New Arduino lessons, typo fixes and testing on macOS or Linux are welcome too. Start with [CONTRIBUTING.md](CONTRIBUTING.md); you don't need to be an expert.

- [How Keygrove fits together](docs/architecture.md)
- [Adding lessons](docs/adding-lessons.md)
- [What changed in each version](CHANGELOG.md)

## Credits

Designed, directed and built by De Wet Luus, using AI-assisted development tools.

Code and layouts are [MIT licensed](LICENSE). Fonts, the C++ interpreter and other people's work are listed in [THIRD_PARTY.md](THIRD_PARTY.md). Keygrove is an independent project and isn't affiliated with Autodesk or Arduino.
