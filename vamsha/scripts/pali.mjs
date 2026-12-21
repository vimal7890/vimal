/* The Pāli canon: the Tipiṭaka in the reader at pali/, from data/pali/, which
 * scripts/import-pali.mjs makes (see the comment at its top for the format).
 *
 *   pali/index.html             the Pāli Canon: the three baskets and their books
 *   pali/<book>/index.html      a book's contents
 *   pali/<book>/<page>.html     a long discourse or chapter, or a vagga of short ones
 *   pali/<book>/<page>-c.html   the commentary on it, passage by passage
 *
 * Only the Roman letters are in the pages: pali.js sets Devanagari from them when
 * it is asked for, and brings a passage of commentary up under the passage it
 * explains; reader.js does the rest. Without them every page still reads, and each
 * passage has a link to its commentary. The Dhammapada has a reader of its own
 * (scripts/dhammapada.mjs); only its commentary is made here. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { crumbs, readerBar } from "./reader.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "data", "pali");
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, f))));
const num = (n) => n.toLocaleString("en-GB");
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const SC = "https://suttacentral.net";
const VRI = "https://github.com/vipassanatech/tipitaka-xml";
const WHO = { sujato: "Bhikkhu Sujato", brahmali: "Bhikkhu Brahmali", kelly: "John Kelly", kovilo: "Kovilo Bhikkhu" };

let loaded = null;
export function loadPali() {
    if (loaded) return loaded;
    const { baskets, books } = JSON.parse(fs.readFileSync(path.join(dir, "catalogue.json"), "utf8"));
    const where = {}; // every text's page, for the links in the notes
    for (const b of books) {
        const cf = `${b.key}-c.json.gz`;
        b.comm = fs.existsSync(path.join(dir, cf)) ? gz(cf).pages : {};
        b.pages = b.reader ? [] : gz(`${b.key}.json.gz`).pages;
        b.texts = b.pages.reduce((a, p) => a + p.units.length, 0);
        b.english = b.pages.reduce((a, p) => a + p.units.filter((u) => u.by).length, 0);
        // what every page of the book says (the name of its division) is not worth repeating
        while (b.pages.length > 1 && b.pages[0].group.length && b.pages.every((p) => p.group[0]?.pi === b.pages[0].group[0].pi)) for (const p of b.pages) p.group.shift();
        for (const p of b.pages) {
            p.solo = p.units.length === 1;
            p.file = `pali/${b.key}/${p.id}.html`;
            const first = p.units[0].no, last = p.units.at(-1).no;
            p.no = p.solo ? nice(first) : `${nice(first.split("-")[0])}–${last.split(".").at(-1).split("-").at(-1)}`;
            p.ref = b.only ? "" : `${b.ref} ${p.no}`;
            const seen = new Set();
            for (const u of p.units) {
                u.id = p.solo ? "" : u.no;
                const subs = new Set();
                for (const x of u.blocks) {
                    const [sub, seg] = x.s.includes(":") ? x.s.split(":") : ["", x.s];
                    // in a range (an1.1-10) the first passage of each discourse stands for it: #1.5
                    const no = sub.replace(/^\D+/, "");
                    x.id = sub ? (subs.has(sub) ? `${no}-${seg}` : no) : p.solo ? seg : `${u.no}-${seg}`;
                    x.no = (sub ? `${no.split(".").at(-1)}` : seg.replace(/\.?\d+$/, "")) || seg;
                    subs.add(sub);
                    while (seen.has(x.id)) x.id += "b";
                    seen.add(x.id);
                }
                where[u.full || u.uid] = where[u.uid] = { p, u };
                const r = /^(\D+)(?:(\d+)\.)?(\d+)-(\d+)$/.exec(u.uid);
                if (r) for (let i = +r[3]; i <= +r[4]; i++) where[`${r[1]}${r[2] ? `${r[2]}.` : ""}${i}`] ??= { p, u };
            }
        }
    }
    const dhp = JSON.parse(fs.readFileSync(path.join(root, "data/dhammapada/text.json"), "utf8")).vaggas;
    loaded = { baskets, books, where, dhp };
    return loaded;
}
/** pj1 → Pj 1; 1.1-10 → 1.1–10 */
const nice = (no) => no.replace(/^([a-z]+)(?=\d)/, (m) => m[0].toUpperCase() + m.slice(1) + " ").replace(/-/g, "–");

const cmp = (a, b) => { const x = a.split(/[.-]/).map(Number), y = b.split(/[.-]/).map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

export function paliPages({ esc, seoLines, headerLines }) {
    const { baskets, books, where, dhp } = loadPali();
    const pages = {};
    const raw = (s) => esc(s).replace(/&lt;(\/?(?:b|i|em))&gt;/g, "<$1>");
    const html = (s) => raw(s).replace(/\n/g, "<br>");
    const target = (uid, seg) => {
        const v = /^dhp(\d+)/.exec(uid);
        if (v) { const g = dhp.find((x) => +v[1] >= x.verses[0].v && +v[1] <= x.verses.at(-1).v); return g ? `../../dhammapada/${g.n}.html#v${v[1]}` : ""; }
        const w = where[uid];
        if (!w) return "";
        let id = w.u.id;
        const no = uid.replace(/^\D+/, "");
        if (w.u.blocks.some((x) => x.id === no)) id = no;
        if (seg) for (const x of w.u.blocks) if (!x.s.includes(":") && cmp(x.s, seg) <= 0) id = x.id;
        return `../${w.p.file.slice(5)}${id ? `#${id}` : ""}`;
    };
    const linked = (s) => html(s).replace(/\[\[([^\]|#]+)(?:#([^\]|]*))?\|(.*?)\]\]/g, (m, uid, seg, t) => { const to = target(uid, seg); return to ? `<a href="${to}">${t}</a>` : t; });

    const page = (file, { title, description, body, bodyClass = "" }) => {
        const up = "../".repeat(file.split("/").length - 1);
        return [
            `<!DOCTYPE html>`, `<html lang="en">`, `<head>`, `<meta charset="UTF-8">`,
            `<meta name="viewport" content="width=device-width, initial-scale=1.0">`,
            `<title>${esc(title)}</title>`,
            `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
            `<link rel="stylesheet" href="${up}site.css">`,
            ...seoLines(file, title, description),
            ...(bodyClass ? [`<script src="${up}reader.js" defer></script>`, `<script src="${up}pali.js" defer></script>`] : []),
            `</head>`, `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ...headerLines(file, "pali/index.html").map((l) => l.trim()),
            body, `</body>`, `</html>`, ``,
        ].join("\n");
    };
    const paCredit = `Pāli: the Mahāsaṅgīti edition of the Sixth Council’s text, from <a href="${SC}">SuttaCentral</a>, public domain.`;
    const enCredit = (by) => by.map((w) => `English by ${WHO[w]}, given to the public domain (<a href="${CC0}">CC0</a>), from <a href="${SC}">SuttaCentral</a>.`).join(" ");
    const cCredit = (b) => `${esc(b.c.pi)}: the Sixth Council’s text, from the <a href="${VRI}">Vipassana Research Institute</a>, which allows its non-commercial use.`;
    const more = `<a href="../../attributions.html#pali">About these texts</a>.`;
    const check = (key, label, on) => ({ key, label, on });
    const bar = (up, items, places, label = "Section") => readerBar({
        up, key: "vamsha-pali-show", groups: [["Each passage", items]], label,
        // a place is named in full in the menu, so its spaces must not end it
        jump: places.length > 1 ? `data-verses="${places.map(([id, name]) => `${esc(id)}:${esc(name).replace(/ /g, "&nbsp;")}`).join(" ")}"` : null,
    });
    const pager = (prev, next) => (prev || next ? `<nav class="pager" aria-label="Before and after">${prev ? `<a class="prev" rel="prev" href="${prev[0]}">← ${esc(prev[1])}</a>` : "<span></span>"}${next ? `<a class="next" rel="next" href="${next[0]}">${esc(next[1])} →</a>` : "<span></span>"}</nav>\n` : "");
    // "2. Nandanavagga": the reference beside it already gives the number
    const bare = (t) => t.replace(/^[\d.]+ +(?=\D)/, "");
    const names = (x, sep = " · ") => [x.pi && `<i lang="pi-Latn">${esc(bare(x.pi))}</i>`, x.en && esc(bare(x.en))].filter(Boolean).join(sep);
    const plain = (x) => bare(x.en || x.pi);
    const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

    for (const b of books) {
        const hasC = Object.keys(b.comm).length > 0;
        const cFile = (p) => `${p.id}-c.html`;

        /* ---- the texts ---- */
        b.pages.forEach((p, i) => {
            const prev = b.pages[i - 1], next = b.pages[i + 1];
            const comm = b.comm[p.id];
            // the passages of commentary on each block: "uid#segment" → its first section's number
            const cAt = {};
            (comm || []).forEach((q, k) => { cAt[q.at] ??= k + 1; });
            const by = [...new Set(p.units.map((u) => u.by).filter(Boolean))];
            const notes = p.units.some((u) => u.n || u.blocks.some((x) => x.n));
            const noteHTML = (n) => (n ? `<div class="pl-notes" data-show="notes">${n.map((x) => `<p>${linked(x)}</p>`).join("")}</div>` : "");
            const cLink = (at) => (cAt[at] ? `<a class="pl-c" href="${cFile(p)}#c${cAt[at]}">Commentary</a>` : "");
            const places = p.solo ? [] : p.units.map((u) => [u.id, nice(u.no)]);
            const bodyHTML = p.units.map((u) => {
                let last = "";
                const head = p.solo ? "" : `<div class="pl-unit" id="${u.id}"><h2><a href="#${u.id}">${esc(b.ref)} ${esc(nice(u.no))}</a> ${names(u, ". ")}</h2>${cLink(u.uid)}${noteHTML(u.n)}</div>\n`;
                return head + u.blocks.map((x) => {
                    const h = /^h\d$/.test(x.t);
                    const label = x.no !== last && !h ? x.no : "";
                    if (!h) last = x.no;
                    if (label && p.solo) places.push([x.id, label]);
                    const tag = h ? "h3" : "p";
                    const pi = x.pi ? `<div class="pl-pi" data-show="iast"><${tag} lang="pi-Latn">${html(x.pi)}</${tag}></div>` : "";
                    const en = x.en || x.n ? `<div class="bv-en" data-show="en">${x.en ? `<${tag}>${linked(x.en)}</${tag}>` : ""}${noteHTML(x.n)}</div>` : "";
                    return `<div class="bv pl${h ? " pl-h" : x.t === "p" ? "" : ` pl-${x.t}`}" id="${x.id}"><p class="bv-n">${label ? `<a href="#${x.id}">${esc(label)}</a>` : ""}${cLink(`${u.uid}#${x.s}`)}</p><div class="bv-body">${pi}${en}</div></div>`;
                }).join("\n");
            }).join("\n");
            const u0 = p.units[0];
            const title = p.solo ? { pi: u0.pi, en: u0.en } : p.group.at(-1) || { pi: b.pi, en: b.en };
            const trail = p.solo ? p.group : p.group.slice(0, -1);
            const untranslated = p.units.filter((u) => !u.by).length;
            const items = [check("iast", "Pāli", true), check("deva", "Pāli in Devanagari", false), ...(by.length ? [check("en", "English translation", true)] : []), ...(notes ? [check("notes", "Translator’s notes", false)] : []), ...(comm ? [check("com", "Commentary, in Pāli", false)] : [])];
            const facts = [
                trail.length ? `${trail.map((g) => names(g)).join(" › ")}.` : "",
                p.solo ? "" : `${num(p.units.length)} ${b.unit[1]}.`,
                !by.length ? "The English translation has not been made yet." : untranslated ? `${untranslated} of them ${untranslated === 1 ? "is" : "are"} not in English yet.` : "",
                comm ? `<a href="${cFile(p)}">The commentary</a>, the ${esc(b.c.pi)}.` : "",
            ].filter(Boolean);
            pages[p.file] = page(p.file, {
                title: `${[p.ref, plain(title)].filter(Boolean).join(": ")} · Indology 101`,
                description: `${p.ref || b.pi}, ${[title.pi, title.en && `‘${title.en}’`].filter(Boolean).join(", ")}: ${b.pi} (${b.en}) in Pāli${by.length ? `, with ${by.map((w) => WHO[w]).join(" and ")}’s English translation` : ""}${comm ? " and the commentary" : ""}.`,
                bodyClass: "reader-page",
                body: `<main class="page reader tx-chapter pl-page">
${bar([["../index.html", "Pāli Canon"], ["index.html", esc(b.pi)]], items, places, p.solo ? "Section" : esc(cap(b.unit[0])))}
<article class="reader-main">
<h1>${p.ref ? `<span class="ref">${esc(p.ref)}</span> ` : ""}${esc(plain(title))}</h1>
<p class="ch-sub">${title.en && title.pi ? `<i lang="pi-Latn">${esc(bare(title.pi))}</i>. ` : ""}${facts.join(" ")}${p.solo && cAt[u0.uid] ? ` ${cLink(u0.uid).replace(">Commentary<", " data-start>Its opening<")}` : ""}</p>
${p.solo ? noteHTML(u0.n) : ""}<div class="bverses${by.length ? "" : " no-en"}">
${bodyHTML}
</div>
${pager(prev && [`${prev.id}.html`, prev.ref || prev.no], next && [`${next.id}.html`, next.ref || next.no])}<footer class="bhp-credits">
<p class="lic">${paCredit} ${enCredit(by)} ${more}</p>
${comm ? `<p class="lic">Commentary: ${cCredit(b)}</p>\n` : ""}</footer>
</article>
</main>`,
            });
        });

        /* ---- the commentary ---- */
        const cPages = [...(b.comm.intro ? [{ id: "intro" }] : []), ...(b.reader ? dhp.map((g, k) => ({ id: Object.keys(b.comm).filter((x) => x !== "intro")[k], vagga: g })) : b.pages)].filter((p) => b.comm[p.id]);
        cPages.forEach((p, i) => {
            const file = `pali/${b.key}/${p.id === "intro" ? "intro" : cFile(p).slice(0, -5)}.html`;
            const link = (x) => `${x.id === "intro" ? "intro" : `${x.id}-c`}.html`;
            const no = (x) => (x.id === "intro" ? "Preface" : x.vagga ? `${x.vagga.verses[0].v}–${x.vagga.verses.at(-1).v}` : x.no);
            const prev = cPages[i - 1], next = cPages[i + 1];
            const text = p.id === "intro" ? "" : p.vagga ? `../../${b.reader}/${p.vagga.n}.html` : `${p.id}.html`;
            const at = (q) => {
                if (!q.at) return null;
                const [uid, seg] = q.at.split("#");
                if (p.vagga) { const v = /^dhp(\d+)/.exec(seg || "") || /^dhp(\d+)/.exec(uid); return { id: `v${v[1]}`, label: seg ? `Dhp ${q.n || v[1]}` : "" }; }
                const { u } = where[uid];
                if (!seg) return { id: u.id, label: p.solo ? "" : `${b.ref} ${nice(u.no)}` };
                const x = u.blocks.find((y) => y.s === seg);
                return { id: x.id, label: p.solo ? `${p.ref}${x.no ? `, ${x.no}` : ""}` : `${b.ref} ${nice(x.s.includes(":") ? x.s.split(":")[0].replace(/^\D+/, "") : u.no)}` };
            };
            const places = [];
            const body = b.comm[p.id].map((q, k) => {
                const t = at(q);
                if (t && t.label && t.label !== places.at(-1)?.[1]) places.push([`c${k + 1}`, t.label]);
                const paras = q.p.map(([ty, x]) => (ty === "h" ? `<h3>${raw(x)}</h3>` : `<p${ty === "v" ? ` class="v"` : ""}>${html(x)}</p>`)).join("\n");
                return `<section class="pl-com" id="c${k + 1}"${t ? ` data-at="${t.id}"` : ""}>${t && t.label ? `<p class="pl-ref"><a href="${text}${t.id ? `#${t.id}` : ""}">${esc(t.label)}</a></p>` : ""}<div lang="pi-Latn">${paras}</div></section>`;
            }).join("\n");
            const name = p.id === "intro" ? "The commentator’s preface" : p.vagga ? `Dhammapada ${no(p)}` : [p.ref, plain(p.solo ? p.units[0] : p.group.at(-1) || b)].filter(Boolean).join(" ");
            pages[file] = page(file, {
                title: `${p.id === "intro" ? `${b.c.pi}: preface` : `Commentary on ${name}`} · Indology 101`,
                description: `${p.id === "intro" ? "The preface of" : `${name} in`} the ${b.c.pi}, the commentary on the ${b.pi}, by ${b.c.by}, in Pāli.`,
                bodyClass: "reader-page",
                body: `<main class="page reader tx-chapter pl-page pl-cpage">
${bar([["../index.html", "Pāli Canon"], [b.reader ? `../../${b.reader}/index.html` : "index.html", esc(b.pi)], ...(text ? [[text, esc(p.vagga ? `Verses ${no(p)}` : p.ref || no(p))]] : [])], [check("iast", "Pāli", true), check("deva", "Pāli in Devanagari", false)], places, "Passage")}
<article class="reader-main">
<h1>${p.id === "intro" ? esc(name) : `Commentary on ${esc(name)}`}</h1>
<p class="ch-sub">From the <i lang="pi-Latn">${esc(b.c.pi)}</i>, by ${esc(b.c.by)}. In Pāli only: it has not been translated here yet. The words in bold are quoted from the text${text ? `; each number leads back to the passage in <a href="${text}">the text itself</a>` : ""}.</p>
<div class="pl-coms">
${body}
</div>
${pager(prev && [link(prev), no(prev)], next && [link(next), no(next)])}<footer class="bhp-credits">
<p class="lic">${cCredit(b)} ${more}</p>
</footer>
</article>
</main>`,
            });
        });
        if (b.reader) continue;

        /* ---- a book's contents ---- */
        const parts = [];
        for (const p of b.pages) {
            const g = b.page === "group" ? p.group.slice(0, -1) : p.group;
            const name = g.map((x) => names(x)).join(" › ");
            if (!parts.length || parts.at(-1).name !== name) parts.push({ name, short: g.map((x) => x.pi).join(", "), list: [] });
            parts.at(-1).list.push(p);
        }
        const item = (p) => {
            const t = p.solo && b.page === "file" ? p.units[0] : p.solo && !p.group.length ? p.units[0] : p.group.at(-1) || p.units[0];
            const count = p.solo ? "" : `${num(p.units.length)} ${b.unit[1]}`;
            const list = p.solo ? "" : `<details><summary>${count}</summary><ul>${p.units.map((u) => `<li><a href="${p.id}.html#${u.id}">${esc(nice(u.no))} ${esc(plain(u))}</a></li>`).join("")}</ul></details>`;
            const x = p.solo && b.page === "group" && p.group.length > 1 ? p.units[0] : t;
            return `<li><a href="${p.id}.html"><span class="n">${esc(p.ref || bare(x.pi))}</span> ${esc(p.ref ? plain(x) : x.en)}${x.en && p.ref ? ` <i class="count" lang="pi-Latn">${esc(bare(x.pi))}</i>` : ""}</a>${list}</li>`;
        };
        const headed = parts.length > 1;
        const id = (k) => `p${k + 1}`;
        const enNote = b.english === b.texts ? `All in English, by ${[...new Set(b.pages.flatMap((p) => p.units.map((u) => u.by)))].map((w) => WHO[w]).join(" and ")}.` : b.english ? `${num(b.english)} of the ${num(b.texts)} are in English so far.` : "In Pāli; the English translation has not been made yet.";
        const file = `pali/${b.key}/index.html`;
        pages[file] = page(file, {
            title: `${b.pi}: ${b.en} · Indology 101`,
            description: `The ${b.pi} (${b.en}), ${num(b.texts)} ${b.unit[b.texts === 1 ? 0 : 1]} of the Pāli canon, in Pāli${b.english ? " with an English translation" : ""}${hasC ? " and the commentary" : ""}. ${b.about}`,
            body: `<main class="page chapter-page tx-contents pl-contents">
${crumbs([["../index.html", "Pāli Canon"]])}
<header>
<h1>${esc(b.pi)} <span class="gloss">${esc(b.en)}</span></h1>
<p class="lede">${esc(b.about)}</p>
<p class="up-facts">${num(b.texts)} ${b.unit[b.texts === 1 ? 0 : 1]}. ${enNote}${hasC ? ` With its commentary, the ${esc(b.c.pi)}, in Pāli${b.comm.intro ? ` (<a href="intro.html">the commentator’s preface</a>)` : ""}.` : ""}</p>
</header>
${headed && parts.length < 60 ? `<nav class="tx-parts" aria-label="Parts"><ul>${parts.map((q, k) => `<li><a href="#${id(k)}">${esc(q.short)}</a></li>`).join("")}</ul></nav>\n` : ""}${parts.map((q, k) => `${headed ? `<h2 class="tx-part" id="${id(k)}">${q.name}</h2>\n` : ""}<ol class="verse-list">
${q.list.map(item).join("\n")}
</ol>`).join("\n")}
<footer class="bhp-credits">
<p class="lic">${paCredit} ${more}</p>
${hasC ? `<p class="lic">Commentary: ${cCredit(b)}</p>\n` : ""}</footer>
</main>`,
        });
    }

    /* ---- the canon ---- */
    const own = { texts: 26, english: 26 };
    const card = (b) => {
        const n = b.reader ? own : b;
        const size = b.reader ? `${num(b.count)} verses` : `${num(b.texts)} ${b.unit[b.texts === 1 ? 0 : 1]}`;
        const en = n.english === n.texts ? "in English" : n.english ? "partly in English" : "in Pāli";
        return `<li><a href="${b.reader ? `../${b.reader}/index.html` : `${b.key}/index.html`}"><span class="n">${esc(b.pi)}</span> <span class="about">${esc(b.en)}. ${esc(b.about)}</span> <span class="count">${size} · ${n.english ? `<b>${en}</b>` : en}${Object.keys(b.comm).length ? " · with its commentary" : ""}</span></a></li>`;
    };
    pages["pali/index.html"] = page("pali/index.html", {
        title: "The Pāli Canon · Indology 101",
        description: "The Tipiṭaka, the canon of Theravāda Buddhism, whole: the discourses, the discipline and the Abhidhamma in Pāli, with English translations and the ancient commentaries passage by passage.",
        body: `<main class="page gita-index tx-index pl-index">
<header>
<h1>The Pāli Canon</h1>
<p class="lede">The Tipiṭaka, “three baskets”, is the scripture of Theravāda Buddhism: what the Buddha taught, as the Theravāda has handed it down in Pāli. All of it can be read here. The discourses and the discipline are in English too, and most books have their ancient commentary, opened under the passage it explains.</p>
</header>
${baskets.map((k) => { const list = books.filter((b) => b.basket === k.id); return `<section class="tx-shelf" aria-labelledby="k-${k.id}">
<h2 id="k-${k.id}">${esc(k.pi)} <span class="count">${esc(k.en)}</span></h2>
<p>${esc(k.about)}</p>
<ol class="chapter-list">
${list.map(card).join("\n")}
</ol>
</section>`; }).join("\n")}
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About these texts</h2>
<p>Pāli is the language of the Theravāda scriptures, close to Sanskrit and to the Prakrits of the Buddha’s time. It has no script of its own: it is written in whatever letters its readers use, and here in Roman letters or, if you choose, in Devanagari. The text is the one recited at the Sixth Council in Rangoon in 1954–56, as SuttaCentral edits it.</p>
<p>The English is by Bhikkhu Sujato (the discourses), Bhikkhu Brahmali (the discipline), John Kelly (part of the Milindapañha) and Kovilo Bhikkhu (one of the Petavatthu), who gave their work to the public domain. Where a book has no free translation yet, it is here in Pāli until one is made.</p>
<p>The commentaries (<i>aṭṭhakathā</i>) were put into Pāli in Sri Lanka and South India, most of them in the fifth and sixth centuries, from older ones in Sinhala that are now lost. They say what the tradition took each passage to mean, which is not always what it first meant. They are in Pāli only for now. <a href="../attributions.html#pali">Attributions</a> says where everything comes from.</p>
</section>
</main>`,
    });
    return pages;
}

/** Rows for the site search ("l"): the books, and every text by its number and names. */
export function paliSearchRows() {
    const { books } = loadPali();
    return books.filter((b) => !b.reader).flatMap((b) => [
        ["l", b.pi, "", b.en, b.about, `pali/${b.key}/index.html`, ""],
        // the Paṭṭhāna's 728 sections are found by its pages
        ...b.pages.flatMap((p) => (b.key === "patthana" ? [{ ...p.units[0], no: p.no.replace("–", "-") }] : p.units).map((u) =>
            ["l", `${b.only ? "" : `${b.ref} ${nice(u.no)}: `}${u.pi || u.en}`, "", u.pi ? u.en || "" : "", b.pi, `${p.file}${u.id && b.key !== "patthana" ? `#${u.id}` : ""}`, b.only ? "" : `${b.ref} ${u.no}`.toLowerCase()])),
    ]);
}
