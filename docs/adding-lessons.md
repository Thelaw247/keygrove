# Adding lessons

After any change, run `npm test`. It types nothing and needs no Fusion; it checks that lessons can be solved.

## Python and C++ practice lines

Open `tools/make_code_lines.py` and add a pattern to a topic:

```
for «=name|item|word» in «=names|basket|words»:
```

- `«a|b|c»` means one of these.
- `«=a|b»` choices in the same line move together, so you get `for name in names:` and never `for name in basket:`.
- Repeating the exact same choice in a line also keeps the same pick.

Then write the file the app reads, and look at what changed:

```
python tools/make_code_lines.py
git diff --stat site/codelines.js
```

Please write your own lines instead of copying them from another project. That keeps everything here MIT licensed.

## Practice sentences

`tools/make_sentences.py` picks sentences from public-domain books. Give it Project Gutenberg text files:

```
python tools/make_sentences.py alice.txt oz.txt
```

It replaces all the sentences at once, so list every book you want to keep. If you add a book, add it to `THIRD_PARTY.md`.

## Arduino lessons

Lessons are in `site/arduino.js`. A lesson you solve yourself looks like this:

| Field | Meaning |
| --- | --- |
| `id`, `title` | A unique name and what the learner sees |
| `unit` | Where it goes: `basics`, `serial`, `buttons`, `knobs` and so on |
| `kind: "prompt"` | The learner writes the code (`"copy"` lessons are typed from an example) |
| `prompt`, `starter`, `hints` | The task, the code it starts with, and help |
| `solution` | A working answer. `npm test` runs it against your tests |
| `sim` | What the fake board does: how long to run, button presses, sensor values |
| `tests` | Pairs of a description and a function that returns `true` or a message explaining what's wrong |

Make the failure messages helpful: "Pin 12 stayed on for 500 ms, expected 250 ms" teaches more than "Wrong".
