"""Pick Keygrove's practice sentences from public-domain books.

    python tools/make_sentences.py BOOK.txt [BOOK.txt ...]

Give it Project Gutenberg plain-text files (the ones used are listed in THIRD_PARTY.md). It keeps
short, modern-sounding sentences made of common words, and makes sure every punctuation lesson has
enough to work with. The result replaces "sentences" in site/data.js.
"""
import json, random, re, sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "site" / "data.js"
PREFIX = "window.KG_DATA="
AVOID = set("""die died dead death kill killed murder murdered blood hang hanged hell damn devil god lord slave slaves savage
savages native natives black blacks white whites indian indians gypsy gypsies coloured heathen queer gay ass whip whipped beat
opium cocaine drunk wine gun revolver shot suicide thou thee thy hath doth ye tis twas ain't stupid ugly fat idiot coroner's deaths""".split())
random.seed(247)


def sentences(path):
    text = Path(path).read_text(encoding="utf-8", errors="ignore").replace("\r", "")
    start = re.search(r"\*\*\* ?START OF.*?\*\*\*", text, re.S)
    end = re.search(r"\*\*\* ?END OF", text) or re.search(r"End of (the )?Project Gutenberg", text)
    text = text[start.end() if start else 0:end.start() if end else None]
    text = text.translate(str.maketrans({"\u2019": "'", "\u2018": "'", "\u201c": '"', "\u201d": '"'}))
    for para in re.split(r"\n\s*\n", text):
        para = re.sub(r"\s+", " ", para).strip()
        para = re.sub(r"\b(Mr|Mrs|Dr|St|Esq)\.", r"\1#", para)  # not the end of a sentence
        yield from re.findall(r'(?:(?<=^)|(?<=[.?!"] ))"?[A-Z][^.?!"]*(?:[.?](?:"|(?= |$))|,?" [a-z][^.?!"]*\.)', para)


def good(s, common):
    if not re.fullmatch(r"""[A-Za-z ,.;?'"]+""", s) or not 35 <= len(s) <= 130:
        return False
    if s.count('"') not in (0, 2) or re.search(r"(^|\s)'|'(\s|$)", s) or re.search(r"\b[A-Z]{2,}\b", s):
        return False
    words = re.findall(r"[a-z']+", s.lower())
    known = sum(w in common or w.rstrip("s") in common for w in words)
    names = len(re.findall(r"(?<=[a-z,;] )[A-Z][a-z]+", s))
    return len(words) >= 7 and known / len(words) >= .9 and names <= 1 and not AVOID & set(words)


def main(books):
    raw = DATA.read_text(encoding="utf-8")
    data = json.loads(raw[len(PREFIX):].rstrip().rstrip(";"))
    common, pool = set(data["words"]), []
    for book in books:
        found = sorted({s for s in sentences(book) if good(s, common)})
        random.shuffle(found)
        print(f"{Path(book).name}: {len(found)} usable")
        pool.append(found)
    mixed = [s for row in zip(*[f + [None] * (max(map(len, pool)) - len(f)) for f in pool]) for s in row if s]
    chosen = []

    def take(n, test):
        for s in mixed:
            if n and s not in chosen and test(s):
                chosen.append(s); n -= 1
        if n:
            sys.exit(f"Not enough sentences for a lesson ({n} short). Add another book.")

    plain = lambda s: not re.search(r'[;?"]', s)
    take(35, lambda s: "?" in s and '"' not in s)
    take(35, lambda s: '"' in s)
    take(35, lambda s: ";" in s and '"' not in s)
    take(40, lambda s: "'" in s and plain(s))
    take(60, lambda s: "," in s and len(s) <= 90 and plain(s))
    take(30, lambda s: len(s) > 90 and plain(s))
    take(50, lambda s: len(s) < 50 and plain(s))
    take(115, lambda s: len(s) <= 90 and plain(s))
    random.shuffle(chosen)
    data["sentences"] = chosen
    DATA.write_text(PREFIX + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(len(chosen), "sentences written")


if __name__ == "__main__":
    main(sys.argv[1:])
