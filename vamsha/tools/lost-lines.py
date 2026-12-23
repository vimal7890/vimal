"""Which lines of GRETIL's files are nowhere in the data made from them.

    python3 -I vamsha/tools/lost-lines.py SOURCE_DIR [key …]

SOURCE_DIR holds GRETIL's TEI files, as the import scripts want it. A key is a work's in
data/texts/catalogue.json, or one of ramayana, harivamsha, rigveda, bhagavata, gita and an
Upaniṣad's; without one, every work is looked through (ten seconds or so).

A line counts as there when most of its runs of six letters are, so a slip put right or a
word divided otherwise does not matter. What is printed should be headings, colophons,
opening prayers and what an edition sets outside its text; a verse among them was lost by
the import. Run it whenever a text is imported: this is how verses that nobody missed were
found in December 2026.
"""
import glob
import json
import os
import re
import sys
import unicodedata

if len(sys.argv) < 2:
    sys.exit(__doc__)
SRC, only = sys.argv[1], sys.argv[2:]
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
UPANISADS = {
    "isa": "sa_IzopaniSad-or-IzAvAsyopaniSadkANva-recension-comm",
    "katha": "sa_kathopaniSad",
    "prasna": "sa_praznopaniSad-comm",
    "mandukya": "sa_mANDUkyopaniSad-comm",
    "taittiriya": "sa_taittirIyopaniSad-zaMkarabhASya",
    "aitareya": "sa_aitareyopaniSad-comm",
    "chandogya": "sa_chAndogyopaniSad-comm",
    "brhadaranyaka": "sa_bRhadAraNyakopaniSadkANva-recension-comm",
    "svetasvatara": "sa_zvetAzvataropaniSad",
}
NOT_SANSKRIT = {"_about", "en", "notes", "note", "w", "anvaya"}


def letters(s):
    s = unicodedata.normalize("NFC", s.lower()).replace("ṁ", "ṃ").replace("\u0310", "")
    return re.sub(r"[^a-zāīūṛṝḷḹṃḥśṣñṅṇṭḍēō]", "", s)


def strings(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, list):
        for x in o:
            yield from strings(x)
    elif isinstance(o, dict):
        for k, x in o.items():
            if k not in NOT_SANSKRIT:
                yield from strings(x)


def lines(path):
    """The lines of a file, without their references, which stand in front or behind."""
    s = open(path, encoding="utf8").read()
    s = s[s.index("<body"):]
    s = re.sub(r"<note[^>]*/>", "", s)
    s = re.sub(r"<(note|rdg|del|orig|sic)\b[^>]*>.*?</\1>", " ", s, flags=re.S)
    s = re.sub(r"<lb[^>]*>|<br[^>]*>|</?(l|p|lg|head|trailer|div|ab|item|list|row|cell)\b[^>]*>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"').replace("&apos;", "'").replace("&amp;", "&")
    for x in s.split("\n"):
        x = re.sub(r"^\s*[A-Za-z]{2,8}_?\d[\d.,]*[a-z]*(?:-\d+)?[/:|]?\s*", "", x)
        x = re.sub(r"^\d+\.\d+[.\d]*[a-z]?:?\s", "", x)
        x = re.sub(r"\(?[A-Za-z]{2,8}[_ ][\dA-Z][\d.,]*[a-z]*\)?[ |/.]*$", "", x)
        x = re.sub(r"(?<=[/|])\s*\([^()]*(?:\([^()]*\))?[^()]*\)\s*$", "", x)  # what the passage is about
        x = re.sub(r"\[[^\]]*\]", " ", x).replace("H", "ḥ").strip()
        if x:
            yield x


def works():
    data = lambda pattern, no="^$": sorted(f for f in glob.glob(os.path.join(DATA, pattern)) if not re.search(no, os.path.basename(f)))
    source = lambda pattern: sorted(glob.glob(os.path.join(SRC, pattern)))
    for w in json.load(open(os.path.join(DATA, "texts", "catalogue.json"), encoding="utf8"))["works"]:
        yield w["key"], [os.path.join(SRC, w["file"] + ".xml")], data(f"texts/{w['key']}.json")
    for k, f in UPANISADS.items():
        yield k, [os.path.join(SRC, f + ".xml")], data(f"upanisad/{k}.json")
    yield "harivamsha", source("*harivaM*"), data("harivamsha/*.json", r"^en")
    yield "ramayana", source("*rAmAyaNa*"), data("ramayana/*.json", r"^en|^ours")
    yield "bhagavata", source("*bhAgavata*"), data("bhagavata/*.json", r"^en|anvaya")
    yield "rigveda", source("*Rgveda*") + source("*Rg-veda*"), data("rigveda/*.json", r"^en")
    yield "gita", source("sa_bhagavadgItA*comm.xml") + source("sa_rAmAnuja-bhagavadgItAbhASya.xml"), data("gita/*.json", r"-en|^(besant|aruna|notes)")


for key, files, data in works():
    if only and key not in only:
        continue
    files = [f for f in files if os.path.exists(f)]
    if not files:
        print(f"{key}: its file is not in {SRC}")
        continue
    text = " ".join(letters(" ".join(strings(json.load(open(f, encoding="utf8"))))) for f in data)
    runs = {text[i:i + 6] for i in range(len(text) - 5)}
    lost, n = [], 0
    for line in (x for f in files for x in lines(f)):
        s = letters(line)
        if len(s) < 4:
            continue
        n += 1
        mine = [s[i:i + 6] for i in range(len(s) - 5)]
        if s not in text if len(s) < 9 else sum(r in runs for r in mine) < 0.6 * len(mine):
            lost.append(line)
    print(f"{key}: {len(lost)} of {n} lines are not in the data")
    for line in lost:
        print("   ", line[:160])
