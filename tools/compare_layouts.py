"""Score keyboard layouts on any plain text.

    python tools/compare_layouts.py BOOK.txt [BOOK.txt ...]

Counts, for letters and , . ' / on the three main rows:
  home row     share of keystrokes on the eight resting keys
  same finger  share of letter pairs that need one finger twice in a row on different keys (lower is better)
  alternation  share of letter pairs that switch hands
  travel       distance fingers move from their resting key and back, in key widths per 100 keystrokes
It is a simple model on purpose: every number can be checked by hand.
"""
import json, math, re, sys
from collections import Counter
from pathlib import Path

LAYOUTS = {
    "QWERTY":    "qwertyuiop" "asdfghjkl'" "zxcvbnm,./",
    "Dvorak":    "',.pyfgcrl" "aoeuidhtns" "/qjkxbmwvz",
    "Colemak":   "qwfpgjluy'" "arstdhneio" "zxcvbkm,./",
    "Workman":   "qdrwbjfup'" "ashtgyneoi" "zxmcvkl,./",
    "Lightning": "x.ufqvkcpw" "oaenldtsir" "/,'hzgmbyj",
}
FINGER = [0, 1, 2, 3, 3, 4, 4, 5, 6, 7]     # left pinky .. right pinky, by column
REST = {0: 0, 1: 1, 2: 2, 3: 3, 4: 6, 5: 7, 6: 8, 7: 9}
STAGGER = [-0.25, 0.0, 0.5]                 # how far each row is shifted sideways, in keys


def score(layout, letters, pairs):
    where = {ch: divmod(i, 10) for i, ch in enumerate(layout)}
    finger = {ch: FINGER[c] for ch, (r, c) in where.items()}
    move = {ch: 2 * math.hypot(r - 1, c + STAGGER[r] - REST[FINGER[c]]) for ch, (r, c) in where.items()}
    n, m = sum(letters.values()), sum(pairs.values())
    return {
        "home row %": 100 * sum(k for ch, k in letters.items() if where[ch] == (1, REST[finger[ch]])) / n,
        "same finger %": 100 * sum(k for (a, b), k in pairs.items() if a != b and finger[a] == finger[b]) / m,
        "alternation %": 100 * sum(k for (a, b), k in pairs.items() if (finger[a] < 4) != (finger[b] < 4)) / m,
        "travel": 100 * sum(k * move[ch] for ch, k in letters.items()) / n,
    }


def read(path):
    text = Path(path).read_text(encoding="utf-8", errors="ignore").lower().replace("\u2019", "'")
    a, b = re.search(r"\*\*\* ?start of.*?\*\*\*", text, re.S), re.search(r"\*\*\* ?end of", text)
    return text[a.end() if a else 0:b.start() if b else None]


def compare(texts):
    letters, pairs = Counter(), Counter()
    for text in texts:
        for run in re.findall(r"[a-z,.'/]+", text):
            letters.update(run)
            pairs.update(zip(run, run[1:]))
    return {name: score(keys, letters, pairs) for name, keys in LAYOUTS.items()}, sum(letters.values())


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    results, n = compare([read(p) for p in sys.argv[1:]])
    heads = list(next(iter(results.values())))
    print(f"{n:,} keystrokes\n\n| Layout | " + " | ".join(heads) + " |\n|" + " --- |" * (len(heads) + 1))
    for name, row in results.items():
        print(f"| {name} | " + " | ".join(f"{row[h]:.1f}" for h in heads) + " |")
