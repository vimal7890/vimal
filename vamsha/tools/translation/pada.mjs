/* The Ṛgveda's words as its padapāṭha sets them apart, to hold its anvaya against (anvaya.mjs pada FILE).
 *
 * FILE is GRETIL's e-text of it, sa_RgvedasaMhitApadapATha.txt (gretil/corpustei/transformations/plaintext/), typed by the
 * Sansknet project. It has slips of typing, so what it says is a question, not an error: about one verse in forty has
 * something in it that does not fit the verse. Nothing of it is on the site. */
import fs from "node:fs";

/** {"1/1": {v1: ["agnim", "īḷe", "puraḥ-hitam", …], …}, …}: each verse's words as the file has them. */
export function readPada(file) {
    const out = {};
    let text = fs.readFileSync(file, "utf8").normalize("NFC"), from = 0;
    text = text.slice(text.indexOf("# Text") + 6);
    for (const m of text.matchAll(/\/\/\s*rv_(\d+),(\d+)\.(\d+)\s*\/\//g)) {
        const body = text.slice(from, m.index).replace(/\/\/\s*\d+\s*\/\/\.?|-rv_[^-]*-|\(rv_[^)]*\)|mandala\s+\d+/gi, "");
        from = m.index + m[0].length;
        const hymn = (out[`${m[1]}/${m[2]}`] ||= {}), words = body.replace(/\n/g, " ").split("|").map((w) => w.trim()).filter(Boolean);
        // 9.97.35 is numbered 36 in the file
        if (hymn[`v${m[3]}`]) hymn[`v${m[3] - 1}`] ||= hymn[`v${m[3]}`];
        hymn[`v${m[3]}`] = words;
    }
    return out;
}

const plain = (w) => w.replace(/ḻ/g, "ḷ").replace(/ṁ|m̐/g, "ṃ").replace(/\d/g, "").replace(/([āīū])\1/g, "$1");
const alone = (w) => w.replace(/[rs]$/, "ḥ").replace(/ṃ$/, "m");
const LETTER = /^(?:[kgcjṭḍtdpbṅñṇnmyrlvśṣshḥṃḷ]+|[iḥ])$/u;

/** A verse's words, each as it stands alone, without what the padapāṭha adds: “iti” after some of them, and a compound
 *  said again with its members apart (citrabhāno iti citra-bhāno). */
export function padas(list = []) {
    const out = [];
    for (const raw of list) for (let t of plain(raw).replace(/\[[^\]]*\]/g, " ").replace(/#/g, "-").split("/").map((x) => x.trim()).filter(Boolean)) {
        if (/^(?:oṃ|ūm|ṃm|ūṃ|ūm ṃm)\s*iti$/.test(t)) { out.push("u"); continue; }
        const again = t === "iti" ? null : /^(.+?)\s*it[iy]\s*(\S.*)$/.exec(t), bare = (x) => x.replace(/[-\s]/g, "");
        if (again && bare(again[1]).slice(0, 2) === bare(again[2]).slice(0, 2) && Math.abs(bare(again[1]).length - bare(again[2]).length) <= 2) { out.push(bare(again[2]) && again[2].replace(/\s/g, "")); continue; }
        t = t.replace(/^(.*(?:[īūeo]|r))\s*iti$/, "$1").replace(/^(\S+) iti$/, "$1");
        const bits = t.split(/\s+/); // a letter that the typist has set apart goes back to its word
        for (let i = 0; i < bits.length && bits.length > 1; i++) if (LETTER.test(bits[i])) { const j = i && !/^[^aeiouāīūṛḥ]+$/.test(bits[i]) || i === bits.length - 1 || bits[i] === "ḥ" ? Math.max(0, i - 1) : i; bits.splice(j, 2, bits[j] + bits[j + 1]); i = -1; }
        for (const x of bits.flatMap((b) => b.split("--"))) {
            const iva = /^(.{2,}?)-?iva$/.exec(x);
            if (iva && !/(?:^|-)(?:śiva|diva|jīva|pīva|tridiva)$/.test(x)) out.push(alone(iva[1]), "iva"); else out.push(alone(x));
        }
    }
    return out;
}

const WITH_U = { no: "na", upo: "upa", mo: "mā", atho: "atha", uto: "uta", pro: "pra", tatro: "tatra", eṣo: "eṣā", kvo: "kva", o: "ā" };
const apart = (list) => list.flatMap((w) => (WITH_U[w] ? [WITH_U[w], "u"] : [w]));
const bare = (w) => w.replace(/-/g, "").replace(/ṣ/g, "s").replace(/ṇ/g, "n");
/* the same letters, whatever sandhi has done inside a compound */
const loose = (w) => bare(w).replace(/ś/g, "s").replace(/[ñṅṃm]/g, "n").replace(/ṭ/g, "t").replace(/[ḍḷ]/g, "d").replace(/ā/g, "a").replace(/ī/g, "i").replace(/ū/g, "u").replace(/[ḥr]/g, "").replace(/ai|e|y/g, "i").replace(/au|o|v/g, "u").replace(/(.)\1+/g, "$1");
const far = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };

/** Where a verse's anvaya ([[word, meaning], …]) does not agree with its padapāṭha. */
export function against(words, list) {
    let want = apart(padas(list));
    if (!want.length) return [];
    const have = apart(words.flatMap(([w]) => plain(w).replace(/\([^)]*\)/g, " ").trim().split(/\s+/).filter(Boolean)).flatMap((w) => { const m = /^(.+)-\1$/.exec(w); return m ? [m[1], m[1]] : [w]; }));
    const same = (f) => { want = want.filter((p) => { const j = have.findIndex((h) => f(p, h)); if (j < 0) return true; have.splice(j, 1); return false; }); };
    same((p, h) => bare(p) === bare(h));
    same((p, h) => bare(p).slice(0, -1) === bare(h).slice(0, -1) && { ā: "a", ī: "i", ū: "u" }[p.at(-1)] === h.at(-1)); // long only for the metre
    same((p, h) => /-/.test(p + h) && far(loose(p), loose(h)) <= (Math.min(p.length, h.length) > 7 ? 2 : 1));
    for (let i = 0; i < want.length; i++) { // two of its words written as one: a preverb with its verb
        const k = want.findIndex((q, k) => k !== i && have.some((h) => far(loose(want[i] + q), loose(h)) <= 1));
        if (k < 0) continue;
        have.splice(have.findIndex((h) => far(loose(want[i] + want[k]), loose(h)) <= 1), 1);
        want = want.filter((_, n) => n !== i && n !== k); i = -1;
    }
    return [...want.map((p) => {
        const j = have.map((h, j) => [far(loose(p), loose(h)), j]).filter(([d, j]) => d <= Math.max(1, Math.min(p.length, have[j].length) / 3)).sort((a, b) => a[0] - b[0])[0]?.[1];
        return j === undefined ? `“${p}” is missing` : `“${p}” is here “${have.splice(j, 1)[0]}”`;
    }), ...have.map((h) => `“${h}” is not in it`)];
}
