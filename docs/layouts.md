# The Lightning layouts

## Lightning (writing)

```
 X  .  U  F  Q    V  K  C  P  W
 O  A  E  N  L    D  T  S  I  R
 /  ,  '  H  Z    G  M  B  Y  J
```

`;` and `:` move to the key right of the home row (where QWERTY has `'`). Numbers and the other symbols stay put. Shortcuts follow the letters, so Ctrl+C is wherever C is now.

Three ideas shape it:

1. **Common letters go where fingers rest.** The eight resting keys are O, A, E, N, T, S, I and R: eight of the nine most-used letters in English. H, the ninth, is one short reach away.
2. **Common pairs use different fingers.** Pressing two keys in a row with one finger is the slowest thing in typing, so pairs like *th*, *he* and *in* never share a finger.
3. **Strong fingers do more.** Index fingers get the most work and pinkies the least.

## Lightning Code (coding)

The letters don't move, so you only learn them once. `_` takes the full stop's place on the top row (Shift gives `-`), `.` and `,` sit together at the bottom left, and holding **Right Alt** turns the letters into symbols:

```
 <  >  [  ]  &    @  #  *  /  %
 ;  :  (  )  !    '  "  =  -  +
 ?  ~  {  }  |    `  $  ^  \
```

## Use it everywhere on Windows

**Quick, and easy to undo:** install [AutoHotkey v2](https://www.autohotkey.com) and run [`layouts/Lightning.ahk`](../layouts/Lightning.ahk).

| Shortcut | Does |
| --- | --- |
| Ctrl + CapsLock | Lightning on or off |
| Ctrl + Shift + CapsLock | Switch between Lightning and Lightning Code |

It adds itself to Windows startup, switched off until you turn it on. Right-click its tray icon to change that.

**As a real Windows keyboard:** install Microsoft Keyboard Layout Creator 1.4, open a `.klc` file from [`layouts/`](../layouts), choose **Project > Build DLL and Setup Package**, and run the setup it makes. Then add the keyboard under **Settings > Time & language > Language & region** and switch with Win + Space.

## How it's measured

```
python tools/compare_layouts.py book1.txt book2.txt
```

Use any plain-text files. The table in the README comes from the eight Project Gutenberg books listed in [THIRD_PARTY.md](../THIRD_PARTY.md). The script counts letters and `, . ' /` on the three main rows, for five layouts:

- **Home row:** keystrokes on the eight keys your fingers rest on.
- **Same finger twice:** letter pairs that need one finger on two different keys. Lower is better.
- **Switches hands:** letter pairs that go from one hand to the other.
- **Finger travel:** distance from the resting key to the pressed key and back, in key widths per 100 keystrokes. Lower is better.

It's a simple model on purpose. It assumes each finger returns to rest between keys, and it can't tell you how a layout *feels*. Colemak, Workman and Lightning are close enough on travel that the difference between them won't matter to most people.
