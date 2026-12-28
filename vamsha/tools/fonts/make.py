"""Makes the site's four font files (vamsha/fonts/) out of Tiro. See README.md.

    python make.py REGULAR.ttf ITALIC.ttf TAMIL.ttf

Three things are done to the faces as Tiro Typeworks made them: the Ṛgveda's accents over and
under the roman letters are given their places (and U+030D, the upright stroke of the svarita,
is drawn: the faces have none), the glyphs that no page of the site needs are left out, and
what is left is packed as woff2. At the end every word in Devanagari is set in both, the whole
face and what is left of it, and it stops if one is not set the same.
"""
import copy, io, os, re, sys
import uharfbuzz as hb
from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

SITE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(SITE, "fonts")

# what a reader or the search box may type or a later text may use, besides what the pages have
LATIN = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | {ord(c) for c in "ĀāĪīŪūṚṛṜṝḶḷḸḹĒēŌōṄṅÑñṬṭḌḍṆṇŚśṢṣṂṃṀṁḤḥḪḫḴḵḺḻṞṟṈṉŒœŠšŽžĆćČčŁłŐőŰű–—‘’‚“”„†‡•…‹›⁄€−×÷✓ʼʾʿ"} | {0x301, 0x300, 0x303, 0x304, 0x308, 0x30D, 0x310, 0x323, 0x325, 0x331, 0x200C, 0x200D, 0x2009, 0x202F}


def pages():
    for folder, dirs, files in os.walk(SITE):
        dirs[:] = [d for d in dirs if d not in ("data", "tools", "scripts", "library", "node_modules")]
        for f in files:
            if f.endswith((".html", ".js", ".json")):
                yield open(os.path.join(folder, f), encoding="utf8").read()


def bounds(font, name):
    pen = BoundsPen(font.getGlyphSet()); font.getGlyphSet()[name].draw(pen); return pen.bounds


def accents(font, slant):
    """The svarita's stroke, and where each accent stands on the letters that carry one."""
    cmap = font.getBestCmap()
    pen = TTGlyphPen(None); x = -170
    top, foot, w = 742, 556, 27
    lean = lambda y: round((y - foot) * slant)
    pen.moveTo((x - w + lean(foot), foot)); pen.lineTo((x - w + lean(top), top)); pen.lineTo((x + w + lean(top), top)); pen.lineTo((x + w + lean(foot), foot)); pen.closePath()
    font.setGlyphOrder(font.getGlyphOrder() + ["svaritacomb"])
    font["glyf"].glyphs["svaritacomb"] = pen.glyph(); font["glyf"].glyphOrder = font.getGlyphOrder()
    font["hmtx"]["svaritacomb"] = (0, x - w)
    for t in font["cmap"].tables:
        if t.isUnicode(): t.cmap[0x30D] = "svaritacomb"
    for c in range(0x300, 0x370):  # a mark that stands over or under a letter is a mark, so that a second can stand there too
        if c in font.getBestCmap(): font["GDEF"].table.GlyphClassDef.classDefs[font.getBestCmap()[c]] = 3
    font["maxp"].numGlyphs = len(font.getGlyphOrder())
    cmap = font.getBestCmap(); over = [0x30D, 0x310]; under = [0x331]
    fea = []
    for c in over + under:
        if c not in cmap: continue
        x0, y0, x1, y1 = bounds(font, cmap[c]); mid = (x0 + x1) / 2
        fea.append(f"markClass {cmap[c]} <anchor {round(mid)} {round(y1 + 40 if c in under else y0 - 40)}> @{'UNDER' if c in under else 'OVER'};")
    fea += ["lookup dotless { sub i by dotlessi; } dotless;", f"feature ccmp {{ sub i' lookup dotless svaritacomb; }} ccmp;", "feature mark {"]
    for ch in "aāiıīuūṛṝḷḹeoêôüAĀIĪUŪEOmṃ123":
        g = cmap.get(ord(ch))
        if not g: continue
        x0, y0, x1, y1 = bounds(font, g); mid = (x0 + x1) / 2
        lean_ = lambda y: round((y - 240) * slant)
        fea.append(f"  pos base {g} <anchor {round(mid + lean_(y1) * .6)} {round(max(y1, 480)) + (30 if ch in '123' else 0)}> mark @OVER <anchor {round(mid + lean_(y0) * .6)} {round(min(y0, 0))}> mark @UNDER;")
    fea.append("} mark;")
    extra = copy.deepcopy(font)
    for t in ("GSUB", "GPOS"): del extra[t]
    addOpenTypeFeaturesFromString(extra, "\n".join(fea), tables=["GSUB", "GPOS"])
    for t in ("GSUB", "GPOS"): join(font[t].table, extra[t].table)


def join(old, new):
    """Adds the lookups and features of one layout table to another, for roman text."""
    n = len(old.LookupList.Lookup)
    for l in new.LookupList.Lookup:
        for st in l.SubTable:
            for rec in getattr(st, "SubstLookupRecord", []) or []: rec.LookupListIndex += n
            for sets in ("SubRuleSet", "ChainSubRuleSet"):
                for s in getattr(st, sets, None) or []:
                    for r in (getattr(s, "SubRule", None) or getattr(s, "ChainSubRule", None) or []) if s else []:
                        for rec in r.SubstLookupRecord: rec.LookupListIndex += n
        old.LookupList.Lookup.append(l)
    old.LookupList.LookupCount = len(old.LookupList.Lookup)
    records = old.FeatureList.FeatureRecord
    for fr in new.FeatureList.FeatureRecord:
        mine = [i + n for i in fr.Feature.LookupListIndex]; at = len(records); done = set(); fresh = False
        for sr in old.ScriptList.ScriptRecord:
            if sr.ScriptTag not in ("DFLT", "latn"): continue
            for ls in [sr.Script.DefaultLangSys] + [r.LangSys for r in sr.Script.LangSysRecord]:
                if not ls: continue
                have = [i for i in ls.FeatureIndex if records[i].FeatureTag == fr.FeatureTag] if at else []
                if have:  # it has such a feature already: a shaper reads only the first
                    if have[0] not in done and not (fresh and have[0] == at): records[have[0]].Feature.LookupListIndex = sorted(records[have[0]].Feature.LookupListIndex + mine); records[have[0]].Feature.LookupCount = len(records[have[0]].Feature.LookupListIndex)
                    done.add(have[0])
                else:
                    if not fresh: fr.Feature.LookupListIndex = mine; records.append(fr); fresh = True
                    ls.FeatureIndex.append(at); ls.FeatureCount = len(ls.FeatureIndex)
    old.FeatureList.FeatureCount = len(records)


def pack(data, name, unicodes=None, glyphs=None):
    font = TTFont(io.BytesIO(data)); o = subset.Options()
    o.flavor, o.layout_features, o.hinting, o.notdef_outline, o.name_IDs, o.glyph_names = "woff2", ["*"], False, True, [0, 1, 2, 3, 4, 5, 6, 13, 14], False
    o.layout_closure = glyphs is None
    s = subset.Subsetter(o); s.populate(unicodes=unicodes, gids=glyphs) if glyphs is not None else s.populate(unicodes=unicodes); s.subset(font)
    os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name); subset.save_font(font, path, o)
    print(f"{name}: {os.path.getsize(path) / 1024:.0f} KB, {font['maxp'].numGlyphs} glyphs")
    return path, s.glyph_index_map  # and the number each glyph has now, by the one it had


def saved(font):
    b = io.BytesIO(); font.save(b); return b.getvalue()


def shaped(data, words):
    """The glyphs each of these words is set with, once its letters have joined."""
    f = hb.Font(hb.Face(data)); out = {}
    for w in words:
        b = hb.Buffer(); b.add_str(w); b.guess_segment_properties(); hb.shape(f, b); out[w] = [i.codepoint for i in b.glyph_infos]
    return out


def steps(font, used):
    """These glyphs, and those that they are joined from. A half letter that only ever stands within a joining
    is in no finished word, and without it the joining is not made: ध्य then falls into ध, a virāma and य."""
    order = {n: k for k, n in enumerate(font.getGlyphOrder())}; rules = []
    for l in font["GSUB"].table.LookupList.Lookup:
        for st in l.SubTable:
            st = getattr(st, "ExtSubTable", st)
            if st.LookupType == 1: rules += [(order[made], {order[of]}) for of, made in st.mapping.items()]
            if st.LookupType == 4: rules += [(order[x.LigGlyph], {order[g] for g in (first, *x.Component)}) for first, all_ in st.ligatures.items() for x in all_]
    while more := set().union(*(of for made, of in rules if made in used)) - used: used = used | more
    return used


def main(regular, italic, tamil):
    chars, deva, ta = set(), set(), set()
    for p in pages():
        chars.update(p); deva.update(re.findall(r"[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D]+", p)); ta.update(re.findall(r"[\u0B80-\u0BFF\u200C\u200D]+", p))
    print(f"{len(deva)} words in Devanagari, {len(ta)} in Tamil")
    latin = {ord(c) for c in chars if ord(c) < 0x900 or 0x1E00 <= ord(c) < 0x2600} | LATIN
    r, i = TTFont(regular), TTFont(italic); accents(r, 0); accents(i, .2)
    r, i = saved(r), saved(i)
    has = set(TTFont(io.BytesIO(r)).getBestCmap()); print("not in the face:", " ".join(f"{chr(c)} (U+{c:04X})" for c in sorted(({ord(c) for c in chars if ord(c) > 32} - has)) if not 0xB80 <= c <= 0xBFF))
    pack(r, "tiro.woff2", latin); pack(i, "tiro-italic.woff2", latin)
    # every Devanagari letter by itself, and every joining of letters the texts have
    letters = {c for c in has if 0x900 <= c <= 0x97F or 0x1CD0 <= c <= 0x1CFF or c in (0x200C, 0x200D, 0x25CC)}
    whole = TTFont(io.BytesIO(r)); order = {n: k for k, n in enumerate(whole.getGlyphOrder())}; cm = whole.getBestCmap()
    words = shaped(r, deva); used = {g for w in words.values() for g in w}
    path, now = pack(r, "tiro-devanagari.woff2", letters, steps(whole, used) | {order[cm[c]] for c in letters})
    cut = TTFont(path); cut.flavor = None; cut = shaped(saved(cut), deva)
    wrong = sorted(w for w in deva if cut[w] != [now.get(g) for g in words[w]])
    if wrong: sys.exit(f"{len(wrong)} words are not set as in the whole face: {' '.join(wrong[:20])}")
    if tamil: pack(open(tamil, "rb").read(), "tiro-tamil.woff2", {ord(c) for w in ta for c in w})


main(*(sys.argv[1:] + [None])[:3])
