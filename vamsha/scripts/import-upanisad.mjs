/* Builds data/upanisad/<key>.json, one file per Upaniṣad, from GRETIL's
 * e-texts. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-upanisad.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold the GRETIL files named in UPANISADS below, from
 * gretil.sub.uni-goettingen.de/gretil/corpustei/ (CC BY-NC-SA 4.0). Six of them
 * (Īśa, Aitareya, Bṛhadāraṇyaka, Chāndogya, Praśna, Māṇḍūkya) are the SANSKNET
 * files: the text of the Upaniṣad in bold, each part closed by its number
 * ("… || ChUp_1,1.1 ||"), with Śaṅkara's commentary in the paragraphs after it.
 * The Taittirīya marks its text and commentary in TEI (<p xml:id> and <note
 * type="commentary">); the Kaṭha and Śvetāśvatara are the text alone, verse by
 * verse.
 *
 * Each file becomes {key, parts: [{n, intro?, verses: [{id, ref, l, bh?}]}]}: a part is the division a page shows (a vallī, a praśna, an
 * adhyāya, a prapāṭhaka); ref is the usual citation (Kaṭha 1.2.3, Chāndogya
 * 6.8.7); l, the lines of the text in IAST; bh, Śaṅkara's commentary on it, one
 * string per paragraph. The import stops if an Upaniṣad does not come to its
 * known number of parts and verses, or a number repeats. Words the files set
 * between the parts (the peace chants, the closing "iti …" lines) are not
 * kept. What it mends, each described where it is done: the Kaṭha's
 * unnumbered verses; five Chāndogya passages numbered only "//5//" after a
 * reference outside the bold, and 4.17.10 typed twice; Bṛhadāraṇyaka 3.9.28's
 * ślokas (3.9.28:1 to :8, the seventh typed twice, the first time without its
 * last words) and numbers opened with a single bar; two Taittirīya comments set
 * apart from their passage; and verses with something in them that is not
 * theirs, or with something lost (GIVEN). Slips of typing in the verses are put
 * right from data/slips.json, those of the commentary from data/slips-upanisad.json.
 * attributions.html says the same for readers. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseAnvaya } from "./anvaya.mjs";
import { divide } from "./divide.mjs";
import { mend, unused } from "./mend.mjs";
import { count, left, level, right as slips } from "./slips.mjs";

const src = process.argv[2];
if (!src) { console.error("usage: node vamsha/scripts/import-upanisad.mjs SOURCE_DIR"); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "upanisad");
fs.mkdirSync(out, { recursive: true });

const decode = (s) => {
    for (let prev = ""; prev !== s;) { prev = s; s = s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"); }
    return s;
};
const read = (f) => {
    const xml = fs.readFileSync(path.join(src, f), "utf8");
    return xml.slice(xml.indexOf("<body"), xml.indexOf("</body>"));
};
const tidy = (s) => s.replace(/\s+/g, " ").trim();
/* A line of the text: no daṇḍas at either end (the page sets its own). */
const line = (s) => tidy(s).replace(/^[|/\s]+/, "").replace(/[|/\s]+$/, "");

/* Verses given as they are always read. The file has words of Śaṅkara's commentary typed into
 * Praśna 2.9; it breaks Praśna 6.8 one word too late; and it gives the last line of Taittirīya
 * 1.4.2 twice over, the second time misspelt (śāmāyantu). In the others it has lost something,
 * restored from the Sringeri edition: the first words of Taittirīya 3.10.2; "breath" in Chāndogya
 * 1.8.4, where it asks about food twice; one Gautama in Bṛhadāraṇyaka 2.6.3 (4.6.3 has him); the
 * question in 3.4.1, as in 3.5.1; the close of 3.7.14; and the second half of 4.4.22, on which
 * Śaṅkara's commentary stands in the file complete. 3.7.16 has two lines run into one. */
const GIVEN = {
    "prasna 2 v9": () => ["indras tvaṃ prāṇa tejasā rudro 'si parirakṣitā", "tvam antarikṣe carasi sūryas tvaṃ jyotiṣāṃ patiḥ"],
    "prasna 6 v8": (l) => l.join(" / ").replace("tārayasīti namaḥ / paramaṛṣibhyo", "tārayasīti / namaḥ paramaṛṣibhyo").split(" / "),
    "taittiriya 1 v4-2": (l) => l.filter((x) => !x.startsWith("śāmāyantu")),
    "taittiriya 3 v10-2": (l) => ["ya evaṃ veda", ...l],
    "chandogya 1 v8-4": (l) => l.with(4, "prāṇasya kā gatir iti"),
    "brhadaranyaka 2 v6-3": (l) => l.toSpliced(l.indexOf("māṇṭir gautamāt") + 1, 0, "gautamo gautamāt"),
    "brhadaranyaka 3 v4-1": (l) => l.toSpliced(3, 0, "katamo yājñavalkya sarvāntaraḥ"),
    "brhadaranyaka 3 v7-14": (l) => [...l, "ity adhidaivatam"],
    "brhadaranyaka 3 v7-16": (l) => l.flatMap((x) => x.split(" | ")),
    "brhadaranyaka 4 v4-22": (l) => [...l,
        "etad dha sma vai tat pūrve vidvāṃsaḥ prajāṃ na kāmayante kiṃ prajayā kariṣyāmo yeṣāṃ no 'yam ātmāyaṃ loka iti",
        "te ha sma putraiṣaṇāyāś ca vittaiṣaṇāyāś ca lokaiṣaṇāyāś ca vyutthāyātha bhikṣācaryaṃ caranti",
        "yā hy eva putraiṣaṇā sā vittaiṣaṇā yā vittaiṣaṇā sā lokaiṣaṇā",
        "ubhe hy ete eṣaṇe eva bhavataḥ",
        "sa eṣa neti nety ātmā",
        "agṛhyo na hi gṛhyate",
        "aśīryo na hi śīryate",
        "asaṅgo na hi sajyate",
        "asito na vyathate na riṣyati",
        "etam u haivaite na tarata ity ataḥ pāpam akaravam ity ataḥ kalyāṇam akaravam iti",
        "ubhe u haivaiṣa ete tarati",
        "nainaṃ kṛtākṛte tapataḥ"],
};

/* The body as a list of runs {bold, text, block}: block changes at every <p>,
 * <lg> and <head>; </l> and <lb/> are line breaks. */
function runs(body) {
    const res = [];
    const stack = [];
    let block = 0;
    const re = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(body))) {
        if (m[5] !== undefined) {
            const bold = stack.some((e) => e.bold);
            if (stack.some((e) => e.skip)) continue;
            res.push({ bold, text: decode(m[5]), block });
            continue;
        }
        const [, close, tag, attrs, selfClose] = m;
        if (["p", "lg", "head", "div"].includes(tag)) block++;
        if (tag === "lb" || (tag === "l" && close)) { res.push({ bold: stack.some((e) => e.bold), text: "\n", block }); }
        if (selfClose) continue;
        if (close) {
            for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag) { stack.splice(i); break; }
        } else {
            stack.push({ tag, bold: /rend="bold"/.test(attrs), skip: tag === "note" && /type="(?:legacy|editorial)/.test(attrs) });
        }
    }
    return res;
}

/* What is left of a paragraph of introduction once a peace chant at its start
 * ("… oṃ śāntiḥ śāntiḥ śāntiḥ") is taken away. */
const noChant = (p) => {
    const i = p.lastIndexOf("śāntiḥ");
    return i < 0 ? p : p.slice(i + "śāntiḥ".length).replace(/^[\s!|/]+/, "");
};
/* An introduction without the chant before it (in the first paragraphs, up
 * to the one that ends "… śāntiḥ") and without a closing line ("iti …") of
 * the part before. */
const introOnly = (ps) => {
    const i = ps.slice(0, 5).findLastIndex((p) => p.includes("śāntiḥ"));
    if (i >= 0) ps = [noChant(ps[i]), ...ps.slice(i + 1)];
    return ps.filter((p) => p.length > 80 && !/[A-Z]/.test(p) && !/^iti\s/.test(p));
};

/* The SANSKNET files. A unit of text ends at its number; what is not bold
 * after it is Śaṅkara's commentary on it, paragraph by paragraph. `skip` is
 * the prefix of numbered units that belong to another text (Gauḍapāda's
 * kārikās in the Māṇḍūkya), left out with the commentary on them. */
function sansknet(file, prefix, skip) {
    const marker = new RegExp(`(?:\\|\\|?|//)\\s*(${[prefix, skip].filter(Boolean).join("|")})_([0-9][0-9.,:]*)\\s*(?:\\|\\||//)`);
    // three passages of the Chāndogya are numbered only "//5//", after a label "3.15.5" or "4.7.1-2" outside the bold
    const bare = /\/\/\s*(\d+)\s*\/\/\s*$/;
    let label = null;
    const units = [];
    const intro = [];
    let cur = null;      // the unit the commentary now belongs to
    let buf = [];        // bold text waiting for its number, as [{block, text}]
    let para = null, paraBlock = -1;
    const stray = [];
    const addComm = (text, block) => {
        const target = cur ? (cur.skip ? null : (cur.bh ||= [])) : intro;
        if (!target) return;
        if (block !== paraBlock || para === null) { para = { text: "" }; target.push(para); paraBlock = block; }
        para.text += text;
    };
    const joined = () => buf.map((x) => x.text).join("");
    /* The lines of a unit from the buffer up to `end` characters. A block that
       only repeats the block the number closes (the Chāndogya gives 4.17.10
       twice, the first time without its number) is dropped. */
    const take = (end) => {
        const groups = [];
        let n = 0;
        for (const x of buf) {
            if (n >= end) break;
            const t = x.text.slice(0, end - n);
            n += x.text.length;
            const g = groups[groups.length - 1];
            if (g && g.block === x.block) g.text += t; else groups.push({ block: x.block, text: t });
        }
        const last = groups[groups.length - 1].text;
        const tri = (t) => { const z = t.replace(/[^a-zāīūṛṝḷṃḥṅñṭḍṇśṣ]/g, ""); const set = new Set(); for (let i = 0; i + 3 <= z.length; i++) set.add(z.slice(i, i + 3)); return set; };
        const tl = tri(last);
        const kept = groups.filter((g, i) => {
            if (i === groups.length - 1) return true;
            const tg = tri(g.text);
            let common = 0; for (const x of tg) if (tl.has(x)) common++;
            const dup = tg.size > 20 && common / tg.size > 0.6;
            if (dup && process.env.STRAY) console.log("  dropped repeat:", g.text.replace(/\s+/g, " ").slice(0, 120));
            return !dup;
        });
        return kept.map((g) => g.text).join("\n").split("\n").map(line).filter(Boolean);
    };
    const rest = (from) => {
        const t = joined().slice(from);
        buf = t ? [{ block: buf[buf.length - 1].block, text: t }] : [];
    };
    for (const r of runs(read(file))) {
        if (r.bold) {
            buf.push({ block: r.block, text: r.text });
            let mm;
            if (label && !marker.test(joined()) && (mm = joined().match(bare))) {
                cur = { ref: `${label[0]},${label[1]}.${mm[1]}`, l: take(mm.index), bare: true };
                buf = [];
                para = null;
                units.push(cur);
                continue;
            }
            while ((mm = marker.exec(joined()))) {
                label = null;
                // the editors' marks in the Bṛhadāraṇyaka ("add.", "(VAR for agātram: amātram)") go
                const lines = take(mm.index).map((x) => line(x.replace(/\s*\(VAR[^)]*\)/g, "").replace(/\s+add\.\s+/g, " "))).filter(Boolean);
                if (lines[0] === "oṃ") lines.shift();
                rest(mm.index + mm[0].length);
                cur = { ref: mm[2], l: lines, skip: mm[1] === skip };
                para = null;
                units.push(cur);
            }
            continue;
        }
        if (!r.text.trim()) { if (buf.length) buf.push({ block: r.block, text: r.text }); else addComm(r.text, r.block); continue; }
        if (joined().trim()) stray.push(tidy(joined()));
        buf = [];
        const lab = r.text.match(/^\s*(\d+)\.(\d+)\.\d+(?:-\d+)?\s*$/);
        if (lab) { label = [lab[1], lab[2]]; continue; }
        // the commentary's own numbers and the editors' START lines go
        const t = r.text.replace(/START\s+(?:[A-Za-z]\S*\s+)?[0-9][0-9.,:-]*/g, "").replace(new RegExp(`(?:\\|\\||//)?\\s*[A-Za-z]+_[0-9][0-9.,:-]*\\s*(?:\\|\\||//)?`, "g"), "");
        addComm(t, r.block);
    }
    // a passage given both with a bare number and with its proper one keeps the proper one
    for (let i = units.length - 1; i >= 0; i--) {
        const u = units[i];
        if (u.bare && units.some((x) => x !== u && x.ref === u.ref)) units.splice(i, 1);
    }
    // a paragraph's leftover numbering ("-23 //", "9.1-4, 10.1-4") goes; a paragraph of punctuation alone goes
    const finish = (ps) => ps.map((p) => tidy(p.text).replace(/^[-0-9.,:;\s]+(?=[^-0-9.,:;\s])/, "").replace(/^[-0-9.,:\s]*[|/]+\s*/, "")).map((p) => p.replace(/\s*[=_*]{4,}\s*/g, " ").trim()).filter((p) => p && !/^[-0-9|/.,:\s]*$/.test(p));
    for (const u of units) if (u.bh) u.bh = finish(u.bh);
    if (process.env.STRAY) for (const x of stray) if (!/^(iti|oṃ$|om$)/.test(x)) console.log("  stray:", x.slice(0, 160));
    // the editors' titles ("Īśa-Upaniṣad (Īśopaniṣad …)", "praśnopaniṣad") are not Śaṅkara's introduction
    // nor are the peace chants (śānti) set before it
    const introText = introOnly(finish(intro));
    return { units: units.filter((u) => !u.skip), intro: introText, stray };
}

/* The Taittirīya: <p xml:id="TaittU_v.a.n"> is the text; a <note
 * type="commentary" target="#… #…"> follows the units it explains (its
 * commentary goes with the last of them); a note with no target before a
 * vallī's text is Śaṅkara's introduction to it. */
function taittiriya(file) {
    const body = read(file);
    const units = [];
    const intros = {};
    const lead = {};
    const re = /<p xml:id="TaittU_(\d+)\.(\d+)\.(\d+)">([\s\S]*?)<\/p>|<note type="commentary"([^>]*)>([\s\S]*?)<\/note>/g;
    const strip = (s) => decode(s.replace(/<[^>]+>/g, " "));
    let m;
    let vall = 1;
    while ((m = re.exec(body))) {
        if (m[1]) {
            vall = +m[1];
            // the file gives each passage as one paragraph, its sentences divided by daṇḍas; they become its lines
            const text = tidy(strip(m[4])).replace(/\s*\/\/?\s*iti [^/]*?(?:'nuvākaḥ|'nuvādakaḥ)\s*(?:\/\/\s*\d+\s*)?\/*\s*$/, "");
            // a reference label typed into the text (2.5.1) and a stray number (3.3.1) go
            const lines = text.replace(/\bTaittU_[0-9.,]+/g, "").split(/\s*\/+\s*/).map(line).filter((x) => x && !/^\d+$/.test(x));
            units.push({ ref: `${m[1]}.${m[2]}.${m[3]}`, l: lines, bh: null });
            continue;
        }
        const attrs = m[5];
        const paras = [...m[6].matchAll(/<(p|lg)\b[^>]*>([\s\S]*?)<\/\1>/g)]
            .map((x) => tidy(strip(x[2]).replace(/\/\/\s*TaittU(?:Bh)?_[0-9.,-]+\s*\/\//g, "//")))
            .filter((p) => p && !/^iti [^/]*?'nuvākaḥ\s*\/\/\s*\d+\s*\/\/$/.test(p));
        const t = attrs.match(/target="([^"]+)"/);
        if (!t) {
            const next = body.slice(m.index).match(/xml:id="TaittU_(\d+)\./);
            (intros[next ? next[1] : vall] ||= []).push(...paras);
            continue;
        }
        // the note the file numbers 2.1.5 stands after the text of 2.8.5, and is on it ("sa yaś cāyaṃ puruṣe")
        const last = t[1].trim().split(/\s+/).pop().replace(/^#TaittU_/, "").replace(/^2\.1\.5$/, "2.8.5");
        const u = units.find((x) => x.ref === last);
        // a note set before the text it introduces (on 1.6.1) goes before its commentary
        if (!u) { (lead[last] ||= []).push(...paras); continue; }
        u.bh = [...(lead[last] || []), ...(u.bh || []), ...paras];
        delete lead[last];
    }
    for (const k of Object.keys(intros)) intros[k] = introOnly(intros[k]);
    if (Object.keys(lead).length) throw new Error(`Taittirīya: commentary on ${Object.keys(lead)} with no text`);
    return { units, intros };
}

/* Verse texts in <lg>: Kaṭha (numbers at the end of the last line) and
 * Śvetāśvatara (numbers in xml:id). In the Kaṭha, thirteen verses have no
 * number: twelve end in the refrain "etad vai tat", set as a line of its own
 * after the verse with the number ("etad vai tat // KaU_4.3 //"), which is
 * joined to it; the other (1.2.15) takes the number after the verse before it. */
function verses(file, prefix) {
    const body = read(file);
    const units = [];
    const numRe = new RegExp(`//\\s*${prefix}_([0-9.]+)\\s*//`);
    const lgs = [...body.matchAll(/<lg\b([^>]*)>([\s\S]*?)<\/lg>/g)];
    lgs.forEach((m, i) => {
        const id = m[1].match(new RegExp(`xml:id="${prefix}_([0-9.]+)"`));
        const lines = [...m[2].matchAll(/<l\b[^>]*>([\s\S]*?)<\/l>/g)].map((x) => decode(x[1].replace(/<[^>]+>/g, " ")));
        let ref = id && id[1];
        const tail = lines.length && lines[lines.length - 1].match(numRe);
        if (tail) { ref = tail[1]; lines[lines.length - 1] = lines[lines.length - 1].slice(0, tail.index); }
        if (!ref) {
            const between = body.slice(m.index + m[0].length, i + 1 < lgs.length ? lgs[i + 1].index : body.length);
            const extra = between.match(/<l\b[^>]*>([\s\S]*?)<\/l>/);
            const n = extra && extra[1].match(numRe);
            if (n) { lines.push(decode(extra[1].slice(0, n.index))); ref = n[1]; }
            else {
                const prev = units[units.length - 1];
                if (!prev) throw new Error(`${prefix}: an unnumbered verse at the start`);
                const [a, b] = prev.ref.split(".").map(Number);
                ref = `${a}.${b + 1}`;
            }
        }
        units.push({ ref, l: lines.map(line).filter(Boolean) });
    });
    units.forEach((u, i) => {
        const [a, b] = u.ref.split(".").map(Number);
        const p = units[i - 1] && units[i - 1].ref.split(".").map(Number);
        if (!(b === 1 ? !p || p[0] === a - 1 : p && p[0] === a && p[1] === b - 1)) throw new Error(`${prefix}: ${u.ref} out of order`);
    });
    return units;
}

/* ---- the Upaniṣads ---- */
const UPANISADS = [
    { key: "isa", file: "sa_IzopaniSad-or-IzAvAsyopaniSadkANva-recension-comm.xml", kind: "sansknet", prefix: "IsUp", verse: true, count: 18 },
    { key: "kena", skip: true },
    { key: "katha", file: "sa_kathopaniSad.xml", kind: "lg", prefix: "KaU", verse: true, count: 119 },
    { key: "prasna", file: "sa_praznopaniSad-comm.xml", kind: "sansknet", prefix: "PrUp", count: 67 },
    { key: "mandukya", file: "sa_mANDUkyopaniSad-comm.xml", kind: "sansknet", prefix: "MandUp", skipPrefix: "MandUpK", count: 12 },
    { key: "taittiriya", file: "sa_taittirIyopaniSad-zaMkarabhASya.xml", kind: "taittiriya" },
    { key: "aitareya", file: "sa_aitareyopaniSad-comm.xml", kind: "sansknet", prefix: "AitUp", count: 33 },
    { key: "chandogya", file: "sa_chAndogyopaniSad-comm.xml", kind: "sansknet", prefix: "ChUp", count: null },
    { key: "brhadaranyaka", file: "sa_bRhadAraNyakopaniSadkANva-recension-comm.xml", kind: "sansknet", prefix: "BrhUp", count: null },
    { key: "svetasvatara", file: "sa_zvetAzvataropaniSad.xml", kind: "lg", prefix: "SvetUp", verse: true, count: 113 },
].filter((u) => !u.skip);

/* How a unit's number divides into part (the page) and the rest. */
function split(key, ref) {
    const n = ref.split(/[.,:]/).map(Number);
    switch (key) {
        case "isa": case "mandukya": return { part: 1, ref: `${n[0]}`, id: `v${n[0]}` };
        // GRETIL numbers the Kaṭha by vallī (1 to 6); it is cited adhyāya.vallī.verse
        case "katha": return { part: n[0], ref: `${n[0] <= 3 ? 1 : 2}.${n[0] <= 3 ? n[0] : n[0] - 3}.${n[1]}`, id: `v${n[1]}` };
        case "prasna": case "svetasvatara": return { part: n[0], ref: `${n[0]}.${n[1]}`, id: `v${n[1]}` };
        // the Aitareya's second and third adhyāyas are one khaṇḍa each, numbered 2.1 to 2.6 in the file
        default: if (n.length === 2) n.splice(1, 0, 1);
            // Bṛhadāraṇyaka 3.9.28 is seven ślokas, numbered 3.9.28:1 to :8 in the file: its seventh is
            // there twice, and the first time (:7) without its last words
            if (n[3] === 7) return null;
            if (n[3] === 8) n[3] = 7;
            return n[3] ? { part: n[0], ref: `${n[0]}.${n[1]}.${n[2]} (${n[3]})`, id: `v${n[1]}-${n[2]}-${n[3]}` } : { part: n[0], ref: `${n[0]}.${n[1]}.${n[2]}`, id: `v${n[1]}-${n[2]}` };
    }
}


for (const u of UPANISADS) {
    let units, intro = [], intros = {}, stray = [];
    if (u.kind === "sansknet") ({ units, intro, stray } = sansknet(u.file, u.prefix, u.skipPrefix));
    else if (u.kind === "taittiriya") ({ units, intros } = taittiriya(u.file));
    else units = verses(u.file, u.prefix);
    if (u.count && units.length !== u.count) throw new Error(`${u.key}: ${units.length} units, expected ${u.count}`);
    const parts = [];
    const seen = new Set();
    for (const x of units) {
        const s = split(u.key, x.ref);
        if (!s) continue;
        if (seen.has(`${s.part}:${s.id}`)) throw new Error(`${u.key}: ${x.ref} twice`);
        seen.add(`${s.part}:${s.id}`);
        let p = parts.find((q) => q.n === s.part);
        if (!p) { p = { n: s.part, verses: [] }; parts.push(p); }
        const v = { id: s.id, ref: s.ref, l: x.l };
        if (x.bh && x.bh.length) v.bh = x.bh;
        p.verses.push(v);
    }
    parts.sort((a, b) => a.n - b.n);
    parts.forEach((p, i) => { if (p.n !== i + 1) throw new Error(`${u.key}: part ${i + 1} is missing`); });
    if (intro.length) parts[0].intro = intro;
    for (const [k, v] of Object.entries(intros)) parts[+k - 1].intro = v;
    const right = (list, verse) => list.map((x) => mend(`upanisad/${u.key}`, x, verse)).filter(Boolean);
    for (const p of parts) { if (p.intro) p.intro = right(p.intro); for (const v of p.verses) { v.l = right(v.l, true); if (v.bh) v.bh = right(v.bh); if (v.bh && !v.bh.length) delete v.bh; } }
    const idle = unused(`upanisad/${u.key}`);
    if (idle.length) throw new Error(`scripts/mend.mjs has slips that are no longer in the file: ${idle.join("; ")}`);
    // the Taittirīya's file runs its words together, and the others a few: the anvaya's words set them apart
    for (const p of parts) {
        const file = path.join(out, "anvaya", `${u.key}-${p.n}.txt`), words = fs.existsSync(file) ? parseAnvaya(fs.readFileSync(file, "utf8")) : {};
        for (const v of p.verses) {
            if (words[v.id]) v.l = v.l.map((l) => divide(l, words[v.id]));
            const given = GIVEN[`${u.key} ${p.n} ${v.id}`];
            if (given) v.l = given(v.l);
            v.l = level(slips(`upanisad/${u.key}`, String(p.n), v.id, v.l));
        }
    }
    const unmet = left(`upanisad/${u.key}`);
    if (unmet.length) throw new Error(`data/slips.json has verses that the file does not: ${unmet.join("; ")}`);
    const data = { _about: "Made by scripts/import-upanisad.mjs from GRETIL; see the comment at its top.", key: u.key, source: u.file.replace(/\.xml$/, ""), parts };
    fs.writeFileSync(path.join(out, `${u.key}.json`), JSON.stringify(data, null, 1) + "\n");
    const n = parts.reduce((a, p) => a + p.verses.length, 0);
    const put = count(`upanisad/${u.key}`);
    const withBh = parts.reduce((a, p) => a + p.verses.filter((v) => v.bh).length, 0);
    console.log(`${u.key}: ${parts.length} parts, ${n} units${withBh ? `, ${withBh} with commentary` : ""}${put ? `, ${put} slips put right in the text` : ""}; parts: ${parts.map((p) => p.verses.length).join(" ")}${stray.length ? `; ${stray.length} bold lines without a number: ${stray.slice(0, 6).map((s) => JSON.stringify(s.slice(0, 50))).join(", ")}` : ""}`);
}
