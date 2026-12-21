#!/usr/bin/env node
/**
 * Site build. Reads data/people.json, data/trees.json and data/works.json,
 * checks them, and writes generated HTML between marker comments in the pages:
 *
 *   <!-- seo:start/end -->      every page: description, canonical, Open Graph
 *   <!-- header:start/end -->   every page: the name, the tagline and the menu
 *   <!-- trees:start/end -->    family-trees.html: every tree
 *   <!-- works:start/end -->    works.html: the catalogue
 *   <!-- people:start/end -->   people.html: the directory of people
 *   <!-- notes:start/end -->    attributions.html: where the notes on the text are
 *
 * It also writes the readers: the Bhagavad Gītā (gita/**, from data/gita/*.json;
 * see scripts/gita.mjs), the Bhāgavata Purāṇa (bhagavata/**, scripts/bhagavata.mjs),
 * the Rāmāyaṇa (ramayana/**, scripts/ramayana.mjs), the Ṛgveda
 * (rigveda/**, scripts/rigveda.mjs), the Harivaṃśa (harivamsha/**,
 * scripts/harivamsha.mjs), the Dhammapada (dhammapada/**,
 * scripts/dhammapada.mjs) and the Upaniṣads (upanisad/**, scripts/upanisad.mjs),
 * and regenerates search.json and
 * sitemap.xml. Nothing else is touched.
 *
 *   node scripts/build.mjs          # write the pages
 *   node scripts/build.mjs --check  # exit 1 if anything is out of date or the data is inconsistent (CI)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMMENTARIES, gitaPages, gitaSearchRows } from "./gita.mjs";
import { bhagavataPages, bhagavataSearchRows } from "./bhagavata.mjs";
import { bhagavataNotes, checkNotes, gitaNotes, notesIndex } from "./notes.mjs";
import { ramayanaPages, ramayanaSearchRows } from "./ramayana.mjs";
import { rigvedaPages, rigvedaSearchRows } from "./rigveda.mjs";
import { harivamshaPages, harivamshaSearchRows } from "./harivamsha.mjs";
import { dhammapadaPages, dhammapadaSearchRows } from "./dhammapada.mjs";
import { checkTexts } from "./texts.mjs";
import { upanisadPages, upanisadSearchRows } from "./upanisad.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkMode = process.argv.includes("--check");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));

/* ---- Site ------------------------------------------------------------------ */

const SITE_NAME = "Indology 101";
// Where the site is served. GitHub Pages serves page.html at /page as well.
const SITE_URL = "https://vimal.my/vamsha";
const THEME = "#ffffff";
const FONT_URL = "https://cdn.jsdelivr.net/gh/sebsan/bagnard/Bagnard.otf";

const PAGES = {
    "index.html": {
        title: "Indology 101: the corpus and family trees of Hinduism",
        description: "The scriptures of Hinduism and the family trees of its epics: the Kurus of the Mahābhārata, Kṛṣṇa's Yādavas, Rāma's Ikṣvākus, with sources for every line.",
    },
    "works.html": {
        title: "Corpus · Indology 101",
        description: "The scriptures of Hinduism, from the four Vedas and the Upaniṣads to the epics, the eighteen Purāṇas, the six schools and the Tamil hymns, with who composed, recited and heard each.",
        nav: "works.html",
    },
    "family-trees.html": {
        title: "Family Trees · Indology 101",
        description: "Family trees from the Mahābhārata and the Rāmāyaṇa: the Kurus and Pāṇḍavas, Kṛṣṇa's Yādavas, Rāma's Ikṣvākus, Sītā's kings of Videha, and Vyāsa's line, each sourced chapter by chapter.",
        nav: "family-trees.html",
    },
    "people.html": {
        title: "Directory · Indology 101",
        description: "Everyone in the family trees, from Brahmā to Janamejaya: parents, marriages, children, the works linked to them, and the chapters that say so.",
        nav: "people.html",
    },
    "kali-yuga.html": {
        title: "Kali Yuga Tracker · Indology 101",
        description: "A live countdown of the time left in the Kali Yuga, the present age in Hindu cosmology, which began when Krishna left the earth in 3102 BCE.",
        nav: "kali-yuga.html",
    },
    "search.html": {
        title: "Search · Indology 101",
        description: "Search Indology 101: the people of the family trees, the works of the corpus, every verse of the Bhagavad Gītā and Dhammapada, every chapter of the Bhāgavata Purāṇa and Harivaṃśa, every sarga of the Rāmāyaṇa, every hymn of the Ṛgveda and every part of the Upaniṣads.",
        nav: "search.html",
    },
    "attributions.html": {
        title: "Attributions · Indology 101",
        description: "Where everything on Indology 101 comes from and on what terms: the sources of the family lines, the texts, translations and commentaries of the Gītā, the Bhāgavata, the Harivaṃśa, the Dhammapada, the Rāmāyaṇa, the Ṛgveda and the Upaniṣads, and the recordings.",
        nav: "attributions.html",
    },
};

const NAV = [
    {
        href: "works.html",
        label: "Corpus",
        children: [
            {
                label: "Hinduism",
                href: "works.html#hinduism",
                children: [
                    { href: "works.html#s-shruti", label: "Śruti" },
                    { href: "works.html#s-vedanga", label: "Vedāṅga" },
                    { href: "works.html#s-itihasa", label: "Itihāsa" },
                    { href: "works.html#s-purana", label: "Purāṇa" },
                    { href: "works.html#s-dharmashastra", label: "Dharmaśāstra" },
                    { href: "works.html#s-darshana", label: "Darśana" },
                    { href: "works.html#s-agama", label: "Āgama" },
                    { href: "works.html#s-tamil", label: "In Tamil" },
                ],
            },
            {
                label: "Buddhism",
                href: "works.html#s-buddhism",
                children: [
                    { href: "dhammapada/index.html", label: "Dhammapada" },
                ],
            },
            { label: "Jainism", empty: true },
            {
                label: "Political texts",
                href: "works.html#s-political",
                children: [
                    { href: "works.html#arthashastra", label: "Arthaśāstra" },
                ],
            },
            { label: "Sikhism", empty: true },
            {
                label: "Ancient Indian texts",
                href: "works.html#s-ancient",
                children: [
                    { href: "works.html#kama-sutra", label: "Kāma Sūtra" },
                    { href: "works.html#gaha-sattasai", label: "Gāhā Sattasaī" },
                ],
            },
        ],
    },
    { href: "rigveda/index.html", label: "Ṛgveda" },
    { href: "gita/index.html", label: "Bhagavad Gītā" },
    { href: "bhagavata/index.html", label: "Bhāgavata Purāṇa" },
    { href: "ramayana/index.html", label: "Rāmāyaṇa" },
    { href: "upanisad/index.html", label: "Upaniṣads" },
    { href: "family-trees.html", label: "Family Trees" },
    { href: "people.html", label: "Directory" },
    { href: "kali-yuga.html", label: "Kali Yuga Tracker" },
    { href: "attributions.html", label: "Attributions" },
];

/* How citations are written in the data, and how they read on the page. */
const SOURCES = {
    MBh: { name: "Mahābhārata", about: "Kisari Mohan Ganguli's English translation (1883–1896): book and section, as numbered there.", href: "https://archive.org/details/TheMahabharataOfKrishna-dwaipayanaVyasa" },
    VR: { name: "Rāmāyaṇa", about: "Vālmīki's Rāmāyaṇa in Ralph T. H. Griffith's verse translation (1870–1874): book and canto. Griffith covers Book 7 in summary only. The numbers are his, from the vulgate; the Rāmāyaṇa reader follows the critical edition, whose sarga and verse numbers differ in places.", href: "https://archive.org/details/thermyanofvlmkit24869gut" },
    BhP: { name: "Bhāgavata Purāṇa", about: "Book, chapter and verse, as numbered in GRETIL's Sanskrit text; each links to the chapter in this site's reader." },
};

/* ---- Data -------------------------------------------------------------------- */

const people = read("data/people.json");
delete people._about;
const { trees } = read("data/trees.json");
const { sections } = read("data/works.json");
/* data/lives.json: what a person's own page adds to the directory: an image with
   its credit, abodes and a longer life, each with sources (see its _about). */
const lives = fs.existsSync(path.join(root, "data/lives.json")) ? read("data/lives.json") : {};
delete lives._about;

const errors = [];
const fail = (msg) => errors.push(msg);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const person = (id, where) => {
    const p = people[id];
    if (!p) fail(`Unknown person "${id}" in ${where}`);
    return p || { en: id, sa: "" };
};
const isText = (w) => typeof w === "string" && w.startsWith("~");
const plain = (w) => w.slice(1);
const cite = (c) => {
    const m = /^(\w+) (.+)$/.exec(c);
    return m && SOURCES[m[1]] ? `${SOURCES[m[1]].name} ${m[2]}` : c;
};
/* A citation as HTML: a Bhāgavata reference links to its chapter (and verse) in
   the reader; `up` leads from the page's folder back to the site's root. */
const citeHTML = (c, up = "") => {
    const m = /^BhP (\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(c);
    if (!m) return esc(cite(c));
    const href = m[2] ? `${up}bhagavata/${m[1]}/${m[2]}.html${m[3] ? `#v${m[3]}` : ""}` : `${up}bhagavata/${m[1]}/index.html`;
    return `<a href="${href}">${esc(cite(c))}</a>`;
};
const sortKey = (p) =>
    p.en.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^the /i, "").replace(/^\d+ more sons$/, "Kauravas").toLowerCase();
const plural = (list, word = "and") =>
    list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} ${word} ${list[list.length - 1]}`;

for (const [id, p] of Object.entries(people)) {
    if (!p.en || !p.sa) fail(`${id}: needs en and sa`);
    if (!Array.isArray(p.src) || !p.src.length) fail(`${id}: needs at least one source`);
    for (const c of p.src || []) if (!/^(MBh|VR|BhP) [\d.]+$/.test(c)) fail(`${id}: unreadable source "${c}"`);
}

/* ---- Relations, gathered from every tree ------------------------------------- */

const rel = {};
const R = (id) =>
    (rel[id] ||= { fathers: new Set(), mothers: new Set(), legal: new Set(), born: "", spouses: new Set(), children: new Set(), teachers: new Set(), pupils: new Set(), trees: new Map(), works: [] });
const female = (id) => people[id]?.g === "f";

function parentOf(child, parent, how = "") {
    if (!parent || isText(parent)) return;
    if (female(parent)) R(child).mothers.add(parent);
    else if (how === "legal") R(child).legal.add(parent);
    else R(child).fathers.add(parent);
    R(parent).children.add(child);
}
function marry(a, b) {
    if (!a || !b || isText(a) || isText(b)) return;
    R(a).spouses.add(b);
    R(b).spouses.add(a);
}
function appears(id, tree, anchor) {
    if (!R(id).trees.has(tree.id)) R(id).trees.set(tree.id, anchor);
}

function walk(node, tree, seen, parentLine) {
    const where = `tree ${tree.id}`;
    person(node.p, where);
    if (seen.has(node.p)) fail(`${node.p} is drawn twice in ${where}`);
    seen.add(node.p);
    appears(node.p, tree, `t-${tree.id}-${node.p}`);
    if (node.by) person(node.by, where);
    if (node.go && !trees.some((t) => t.id === node.go)) fail(`${node.p}: go to unknown tree "${node.go}"`);
    for (const u of node.u || []) {
        if (u.w && !isText(u.w)) {
            person(u.w, where);
            appears(u.w, tree, `c-${tree.id}-${u.w}`);
            if (u.k !== "niyoga") marry(node.p, u.w);
        }
        for (const c of u.c || []) {
            if (c.by) {
                parentOf(c.p, c.by);
                if (!c.before) parentOf(c.p, node.p, "legal");
            } else {
                parentOf(c.p, node.p);
            }
            if (u.w && !isText(u.w)) parentOf(c.p, u.w);
            if (c.before) R(c.p).born = "before";
            if (u.k === "found") R(c.p).born = "found";
            walk(c, tree, seen, node.p);
        }
    }
    for (const t of node.t || []) {
        R(node.p).pupils.add(t.p);
        R(t.p).teachers.add(node.p);
        walk(t, tree, seen, node.p);
    }
}

for (const tree of trees) {
    const seen = new Set();
    let prev = null;
    for (const entry of tree.line || []) {
        if (entry.gap) { prev = null; continue; }
        person(entry.p, `the line of ${tree.id}`);
        appears(entry.p, tree, `l-${tree.id}-${entry.p}`);
        if (prev) {
            parentOf(entry.p, prev.p);
            const wives = (prev.w || []).filter((w) => !isText(w));
            if (wives.length === 1 && !(prev.w || []).some(isText)) parentOf(entry.p, wives[0]);
        }
        for (const w of entry.w || []) if (!isText(w)) { person(w, tree.id); marry(entry.p, w); appears(w, tree, `l-${tree.id}-${entry.p}`); }
        for (const a of entry.also || []) { person(a, tree.id); parentOf(a, entry.p); }
        prev = entry;
    }
    if (prev) parentOf(tree.root.p, prev.p);
    walk(tree.root, tree, seen, null);
}

// The works: who composed, told or heard each one.
const workIds = new Set();
for (const s of sections) for (const g of s.groups) for (const w of g.works) {
    if (workIds.has(w.id)) fail(`Work id ${w.id} is used twice`);
    workIds.add(w.id);
    if (!w.en || !(w.sa || w.ta)) fail(`Work ${w.id}: needs en and sa or ta`);
    for (const r of w.people || []) for (const id of r.p) { person(id, `work ${w.id}`); R(id).works.push({ work: w, role: r.r }); }
}

for (const [id, r] of Object.entries(rel)) {
    if (r.fathers.size > 1) fail(`${id} has more than one father: ${[...r.fathers]}`);
    if (r.mothers.size > 1) fail(`${id} has more than one mother: ${[...r.mothers]}`);
}
for (const id of Object.keys(people)) if (!rel[id]) fail(`${id} is in people.json but in no tree or work`);

/* ---- Rendering: links and names -------------------------------------------- */

// The tree a person leads on to (from a "go" anywhere), else the first other tree they are in.
const goFor = {};
(function collectGo(n) {
    if (Array.isArray(n)) return n.forEach(collectGo);
    if (n && typeof n === "object") {
        if (n.p && n.go && !goFor[n.p]) goFor[n.p] = n.go;
        Object.values(n).forEach(collectGo);
    }
})(trees);
const elsewhere = (id, here) => {
    if (goFor[id] && goFor[id] !== here) return tree(goFor[id]);
    const t = [...(rel[id]?.trees.keys() || [])].find((x) => x !== here);
    return t ? tree(t) : null;
};

// How a role in works.json reads from the person's side, in the who's who.
const ROLE = {
    "Composed by": "composed it",
    "First sung by": "first sang it",
    "The story of": "its story",
    "Recited by": "recited it",
    "to": "heard it",
    "Retold by": "retold it",
    "Spoken by": "spoke it",
    "Relayed to": "heard it from Sañjaya",
    "Told by": "told it",
    "Ascribed to": "ascribed to him",
    "Received from Vyāsa by": "received it from Vyāsa",
    "Book 7 is the family book of": "book 7 is his family's",
    "Hymn 10.95 is a dialogue of": "hymn 10.95 is his dialogue with Urvaśī",
    "Bādarāyaṇa, by tradition": "as Bādarāyaṇa, by tradition",
};

const tree = (id) => trees.find((t) => t.id === id);
const nameHTML = (id) => esc(people[id]?.en ?? id);
/** A person's name, linking to their page; `up` climbs out of a folder ("../" from people/). */
const whoLinkUp = (id, up) => whoLink(id, up);
const whoLink = (id, up = "") => `<a href="${up}people/${id}.html" data-p="${id}">${nameHTML(id)}</a>`;

/* ---- The trees ---------------------------------------------------------------- */

function card(node, t) {
    const p = person(node.p, t.id);
    const cls = ["card", p.g === "f" ? "f" : "", p.kind === "god" ? "god" : "", p.kind === "group" ? "grp" : ""].filter(Boolean).join(" ");
    const notes = [];
    if (node.tag) notes.push(esc(node.tag));
    if (node.by) notes.push(`by ${esc(node.byText || people[node.by].en)}${node.before ? ", before the marriage" : ""}`);
    const extra = [];
    if (node.go) extra.push(`<a class="go" href="#tree-${node.go}">${esc(tree(node.go).title)} ↗</a>`);
    if (node.link) extra.push(`<a class="go" href="${esc(node.link.href)}">${esc(node.link.text)} ↗</a>`);
    return (
        `<a class="${cls}" id="t-${t.id}-${node.p}" href="people/${node.p}.html" data-p="${node.p}">` +
        `<b>${esc(p.en)}</b>` +
        (p.kind === "group" ? "" : `<span lang="sa">${esc(p.sa)}</span>`) +
        notes.map((n) => `<i>${n}</i>`).join("") +
        `</a>` + extra.join("")
    );
}

let chipSeen = new Set();
function chip(u, t) {
    if (u.w === null) return `<span class="chip dot" aria-hidden="true"></span>`;
    if (isText(u.w)) {
        const text = plain(u.w);
        return `<span class="chip">${u.k === "niyoga" ? "with " : u.k === "found" ? "" : "⚭ "}${esc(text)}</span>`;
    }
    const pre = u.k === "niyoga" ? "with " : "⚭ ";
    const id = chipSeen.has(u.w) ? "" : ` id="c-${t.id}-${u.w}"`;
    chipSeen.add(u.w);
    return `<a class="chip"${id} href="people/${u.w}.html" data-p="${u.w}">${pre}${nameHTML(u.w)}</a>`;
}

function node(n, t, extraClass = "") {
    const cls = ["pn", n.before ? "before" : "", extraClass].filter(Boolean).join(" ");
    const unions = n.u || [];
    const pupils = n.t || [];
    let below = "";
    if (unions.length === 1 && unions[0].w === null && !pupils.length) {
        below = `<ul>${unions[0].c.map((c) => node(c, t)).join("")}</ul>`;
    } else if (unions.length || pupils.length) {
        below =
            "<ul>" +
            unions.map((u) => `<li class="un">${chip(u, t)}<ul>${u.c.map((c) => node(c, t)).join("")}</ul></li>`).join("") +
            (pupils.length ? `<li class="un taught"><span class="chip">taught</span><ul>${pupils.map((c) => node(c, t, "pupil")).join("")}</ul></li>` : "") +
            "</ul>";
    }
    return `<li class="${cls}">${card(n, t)}${below}</li>`;
}

function lineHTML(t) {
    const entries = t.line || [];
    if (!entries.length) return "";
    const people_ = entries.filter((e) => !e.gap);
    const first = people_[0], last = people_[people_.length - 1];
    const items = entries.map((e) => {
        if (e.gap) return `<li class="gap">${esc(plain(e.gap))}</li>`;
        const p = person(e.p, t.id);
        const wives = (e.w || []).map((w) => (isText(w) ? esc(plain(w)) : whoLink(w)));
        const also = (e.also || []).map((a) => {
            const other = elsewhere(a, t.id);
            return whoLink(a) + (other ? ` <a class="go" href="#tree-${other.id}">${esc(other.title)} ↗</a>` : "");
        });
        return (
            `<li id="l-${t.id}-${e.p}"><a class="ln" href="people/${e.p}.html" data-p="${e.p}">${esc(p.en)}</a> <span lang="sa">${esc(p.sa)}</span>` +
            (wives.length ? `<span class="w">⚭ ${plural(wives)}</span>` : "") +
            (also.length ? `<span class="also">also the ${p.g === "f" ? "mother" : "father"} of ${plural(also)}</span>` : "") +
            `</li>`
        );
    });
    return (
        `<details class="line"><summary><span>Ancestors</span> ${esc(people[first.p].en)} to ${esc(people[last.p].en)}, ${people_.length} generations</summary>` +
        `<ol>${items.join("")}</ol></details>`
    );
}

function namesList() {
    const inTrees = Object.keys(people).filter((id) => rel[id]?.trees.size);
    const count = {};
    for (const id of inTrees) count[people[id].en] = (count[people[id].en] || 0) + 1;
    const label = (id) => {
        const p = people[id];
        if (count[p.en] < 2) return p.en;
        const r = rel[id];
        const parent = [...r.fathers][0] || [...r.legal][0] || [...r.mothers][0];
        return parent ? `${p.en}, ${p.g === "f" ? "daughter" : "son"} of ${people[parent].en}` : `${p.en} (${id})`;
    };
    return `<datalist id="names">${inTrees
        .sort((a, b) => sortKey(people[a]).localeCompare(sortKey(people[b])))
        .map((id) => `<option value="${esc(label(id))}" data-p="${id}" data-t="${esc([...rel[id].trees.values()][0])}"></option>`)
        .join("")}</datalist>`;
}

function treesHTML() {
    chipSeen = new Set();
    const index = `<nav class="tree-index" aria-label="The trees"><ul>${trees
        .map((t) => `<li><a href="#tree-${t.id}"><b>${esc(t.title)}</b> <span>${esc(t.sub)}</span></a></li>`)
        .join("")}</ul></nav>`;
    const blocks = trees.map(
        (t) =>
            (chipSeen = new Set(), "") +
            `<section class="family" id="tree-${t.id}" aria-labelledby="tree-${t.id}-h">` +
            `<h2 id="tree-${t.id}-h">${esc(t.title)} <span>${esc(t.sub)}</span></h2>` +
            `<p class="intro">${esc(t.intro)}</p>` +
            `<p class="src">Sources: ${t.sources.map((c) => citeHTML(c)).join(", ")}</p>` +
            `<div class="tools" hidden><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="fit">Fit</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button></div>` +
            `<section class="scroll" tabindex="0" aria-label="${esc(t.title)}, family tree"><div class="tree">` +
            lineHTML(t) +
            `<ul class="top">${node(t.root, t)}</ul>` +
            `</div></section></section>`
    );
    return [index, ...blocks, namesList()];
}

/* ---- The who's who ---------------------------------------------------------- */

function parentsLine(id, up = "") {
    const whoLink = (x) => whoLinkUp(x, up);
    const r = rel[id];
    if (!r) return "";
    const p = people[id];
    const kid = p.kind === "group" ? "Sons" : p.g === "f" ? "Daughter" : p.g === "n" ? "Children" : "Son";
    const [f] = [...r.fathers], [m] = [...r.mothers], [l] = [...r.legal];
    if (!f && !m) return "";
    let s;
    if (f && m && (l || r.born === "before")) s = `${kid} of ${whoLink(m)} by ${whoLink(f)}`;
    else if (f && m) s = `${kid} of ${whoLink(f)} and ${whoLink(m)}`;
    else s = `${kid} of ${whoLink(f || m)}`;
    if (r.born === "before") s += `, born before her marriage`;
    if (l) s += `; ${whoLink(l)}'s ${kid.toLowerCase()} by law`;
    if (r.born === "found") s = `Found by ${whoLink(f || m)}, and raised as his daughter`;
    return s;
}

function whoEntry(id) {
    const p = people[id], r = R(id);
    const rows = [];
    const add = (dt, list) => list.length && rows.push(`<dt>${dt}</dt><dd>${list.join(", ")}</dd>`);
    const pl = parentsLine(id);
    if (pl) rows.push(`<dt>Parents</dt><dd>${pl}</dd>`);
    add("Married", [...r.spouses].map((x) => whoLink(x)));
    add("Children", [...r.children].map((x) => whoLink(x)));
    add("Teacher", [...r.teachers].map((x) => whoLink(x)));
    add("Pupils", [...r.pupils].map((x) => whoLink(x)));
    add("Works", r.works.map(({ work, role }) => `<a href="works.html#${work.id}">${esc(work.full || work.en)}</a> <span class="role">(${esc(ROLE[role] || role)})</span>`));
    add("In the trees", [...r.trees].map(([t, anchor]) => `<a href="family-trees.html#${anchor}">${esc(tree(t).title)}</a>`));
    add("Sources", (p.src || []).map((c) => citeHTML(c)));
    return (
        `<article class="who" id="p-${id}">` +
        `<h3><a href="people/${id}.html">${esc(p.en)}</a>${p.kind === "group" ? "" : ` <span lang="sa">${esc(p.sa)}</span>`}</h3>` +
        (p.aka?.length ? `<p class="aka">Also called ${plural(p.aka.map(esc), "or")}</p>` : "") +
        (p.note ? `<p>${esc(p.note)}</p>` : "") +
        `<dl>${rows.join("")}</dl></article>`
    );
}

function peopleHTML() {
    const ids = Object.keys(people).sort((a, b) => sortKey(people[a]).localeCompare(sortKey(people[b])) || a.localeCompare(b));
    const byLetter = new Map();
    for (const id of ids) {
        const letter = sortKey(people[id])[0].toUpperCase();
        if (!byLetter.has(letter)) byLetter.set(letter, []);
        byLetter.get(letter).push(id);
    }
    const letters = `<nav class="letters" aria-label="By letter"><ul>${[...byLetter.keys()].map((l) => `<li><a href="#letter-${l}">${l}</a></li>`).join("")}</ul></nav>`;
    const groups = [...byLetter].map(
        ([l, list]) => `<section class="letter" id="letter-${l}" aria-labelledby="letter-${l}-h"><h2 id="letter-${l}-h">${l}</h2>${list.map(whoEntry).join("")}</section>`
    );
    const sources =
        `<section class="sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h">Sources</h2>` +
        `<p>Every line in the trees comes from the texts below, and each person's sources are listed with them. Where the texts disagree, the trees follow the chapter cited and say so.</p><dl>` +
        Object.values(SOURCES)
            .map((s) => `<dt>${esc(s.name)}</dt><dd>${esc(s.about)}${s.href ? ` <a href="${s.href}" target="_blank" rel="noopener noreferrer">Read it on the Internet Archive</a>.` : ""}</dd>`)
            .join("") +
        `</dl></section>`;
    return [letters, ...groups, sources];
}

/* ---- The works -------------------------------------------------------------- */

function workArticle(w) {
    const name = w.sa ? `<span lang="sa">${esc(w.sa)}</span>` : w.ta ? `<span lang="ta">${esc(w.ta)}</span>` : "";
    const facts = [w.gloss && `‘${esc(w.gloss)}’`, w.size && esc(w.size)].filter(Boolean).join(" · ");
    const who = (w.people || [])
        .map((r, i) => (i && r.r === "to" ? " " : i ? " · " : "") + `${esc(r.r)} ${plural(r.p.map((id) => whoLink(id)))}`)
        .join("");
    const see = (w.see || []).map((s) => `<a href="${esc(s.href)}">${esc(s.text)}</a>`).join(" · ");
    return (
        `<article class="work" id="${w.id}"><h4>${esc(w.en)} ${name}</h4>` +
        (facts ? `<p class="facts">${facts}</p>` : "") +
        (w.about ? `<p>${esc(w.about)}</p>` : "") +
        (w.parts ? `<p class="parts">${esc(w.parts)}</p>` : "") +
        (who ? `<p class="by">${who}</p>` : "") +
        (see ? `<p class="see">${see}</p>` : "") +
        `</article>`
    );
}

function workRow(w, head) {
    const name = w.sa ? `<span lang="sa">${esc(w.sa)}</span>` : w.ta ? `<span lang="ta">${esc(w.ta)}</span>` : "";
    const second = w.veda ?? w.verses ?? "";
    const about = esc(w.about || "") + (w.ref ? ` <a href="#${w.ref}">More above</a>` : "") + (w.see || []).map((s) => ` <a href="${esc(s.href)}">${esc(s.text)}</a>`).join("");
    return `<tr id="${w.id}"><th scope="row">${esc(w.en)} ${name}</th><td>${esc(second)}</td><td>${about}</td></tr>`;
}

function worksHTML() {
    const toc = `<nav class="shelves" aria-label="The kinds of work"><ul>${sections
        .map((s) => `<li><a href="#s-${s.id}"><b>${esc(s.en)}</b> <span>${esc(s.gloss)}</span></a></li>`)
        .join("")}</ul></nav>`;
    const blocks = sections.map((s) => {
        const name = s.sa ? `<span lang="sa">${esc(s.sa)}</span>` : s.ta ? `<span lang="ta">${esc(s.ta)}</span>` : "";
        const groups = s.groups.map((g) => {
            const title = g.title ? `<h3>${esc(g.title)}</h3>` : "";
            if (g.compact) {
                return (
                    title +
                    `<div class="table-wrap"><table class="list"><thead><tr>${g.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>` +
                    g.works.map((w) => workRow(w, g.head)).join("") +
                    `</tbody></table></div>`
                );
            }
            return title + `<div class="works">${g.works.map(workArticle).join("")}</div>`;
        });
        return (
            `<section class="shelf" id="s-${s.id}" aria-labelledby="s-${s.id}-h">` +
            `<h2 id="s-${s.id}-h">${esc(s.en)} ${name} <span class="gloss">${esc(s.gloss)}</span></h2>` +
            `<p class="intro">${esc(s.intro)}</p>` +
            (s.see ? `<p class="see">${s.see.map((x) => `<a href="${esc(x.href)}">${esc(x.text)}</a>`).join(" · ")}</p>` : "") +
            groups.join("") +
            `</section>`
        );
    });
    return [toc, ...blocks];
}

/* ---- Shared blocks ------------------------------------------------------------ */

/** Canonical URLs are extensionless; a folder's index.html is the folder. */
const canonicalFor = (file) => `${SITE_URL}/${file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "")}`;
/** "../" once for each folder a page is in, so links work from gita/<c>/<v>.html too. */
const upFrom = (file) => "../".repeat(file.split("/").length - 1);

function seoLines(file, title = PAGES[file].title, description = PAGES[file].description) {
    const canonical = canonicalFor(file);
    return [
        `<link rel="preload" href="${FONT_URL}" as="font" type="font/otf" crossorigin>`,
        `<meta name="description" content="${esc(description)}">`,
        `<link rel="canonical" href="${canonical}">`,
        `<meta property="og:site_name" content="${SITE_NAME}">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(description)}">`,
        `<meta property="og:url" content="${canonical}">`,
        `<meta name="twitter:card" content="summary">`,
        `<meta name="theme-color" content="${THEME}">`,
    ];
}

function headerLines(file, current = PAGES[file] && PAGES[file].nav) {
    const up = upFrom(file);
    const navItem = (n) => {
        if (!n.children) {
            return `<li><a href="${up}${n.href}"${n.href === current ? ` aria-current="page"` : ""}>${n.label}</a></li>`;
        }
        const submenu = n.children.map((child) => {
            if (child.empty) {
                return `<li><span class="menu-empty">${child.label}</span></li>`;
            }
            if (child.children) {
                const nested = child.children.map((item) =>
                    `<li><a href="${up}${item.href}">${item.label}</a></li>`
                ).join("");
                return `<li class="menu-flyout"><a href="${up}${child.href}">${child.label}<span class="menu-arrow" aria-hidden="true">›</span></a><ul>${nested}</ul></li>`;
            }
            return `<li><a href="${up}${child.href}">${child.label}</a></li>`;
        }).join("");
        return `<li class="menu-dropdown"><a href="${up}${n.href}"${n.href === current ? ` aria-current="page"` : ""} aria-haspopup="true">${n.label}</a><ul class="menu-submenu">${submenu}</ul></li>`;
    };
    return [
        `<header class="top">`,
        `    <a class="brand" href="${up}index.html"${file === "index.html" ? ` aria-current="page"` : ""}><span class="brand-en">${SITE_NAME}</span></a>`,
        `    <nav class="menu" aria-label="Site">`,
        `        <ul>`,
        ...NAV.map((n) => `            ${navItem(n)}`),
        // a magnifying glass: search.js opens the search panel from it (or on / or
        // Ctrl+K); without the script it is a link to the search page
        `            <li class="menu-search"><a class="search-open" href="${up}search.html" title="Search (/)" aria-label="Search texts and people"${file === "search.html" ? ` aria-current="page"` : ""}><svg class="icon-glass" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></a></li>`,
        `        </ul>`,
        `    </nav>`,
        `</header>`,
        `<script src="${up}search.js" defer></script>`,
    ];
}

/** Replace the lines between `<!-- marker:start -->` and `<!-- marker:end -->`, keeping their indentation. */
function stamp(html, marker, lines, file) {
    const re = new RegExp(`([ \\t]*)<!-- ${marker}:start -->[\\s\\S]*?<!-- ${marker}:end -->`);
    const m = re.exec(html);
    if (!m) {
        fail(`${file}: missing <!-- ${marker}:start/end --> markers`);
        return html;
    }
    const at = m[1];
    const block = [`${at}<!-- ${marker}:start -->`, ...lines.map((l) => at + l), `${at}<!-- ${marker}:end -->`].join("\n");
    return html.replace(m[0], () => block);
}


/* ---- A page for every person ---------------------------------------------------- */

const sortedIds = () => Object.keys(people).sort((a, b) => sortKey(people[a]).localeCompare(sortKey(people[b])) || a.localeCompare(b));

function personPage(id, order) {
    const file = `people/${id}.html`;
    const up = "../";
    const p = people[id], r = R(id), life = lives[id] || {};
    const link = (x) => whoLink(x, up);
    const sibs = new Set();
    // brothers and sisters through either parent, or through a father by law (Pāṇḍu's five sons)
    for (const par of [...r.fathers, ...r.mothers, ...r.legal]) for (const c of R(par).children) if (c !== id) sibs.add(c);
    const rows = [];
    const add = (dt, html) => { if (html) rows.push(`<dt>${dt}</dt><dd>${html}</dd>`); };
    if (p.kind !== "group") add("Sanskrit", `<span lang="sa">${esc(p.sa)}</span>`);
    add("Also called", (p.aka || []).map(esc).join(", "));
    add("Parents", parentsLine(id, up));
    add("Married", [...r.spouses].map(link).join(", "));
    add("Children", [...r.children].map(link).join(", "));
    add("Brothers and sisters", [...sibs].map(link).join(", "));
    add("Teacher", [...r.teachers].map(link).join(", "));
    add("Pupils", [...r.pupils].map(link).join(", "));
    add("Abode", (life.abode || []).map((a) => `${esc(a.place)} <span class="src">(${(a.src || []).map((c) => citeHTML(c, up)).join("; ")})</span>`).join("<br>"));
    add("Family trees", [...r.trees].map(([t, anchor]) => `<a href="${up}family-trees.html#${anchor}">${esc(tree(t).title)}</a>`).join(", "));
    const img = life.image
        ? `<figure class="portrait"><img src="${up}${esc(life.image.file)}" width="${life.image.w}" height="${life.image.h}" alt="${esc(life.image.alt)}"><figcaption><i>${esc(life.image.title)}</i>, ${esc(life.image.artist)}${life.image.date ? `, ${esc(life.image.date)}` : ""}. ${esc(life.image.licence)}; <a href="${esc(life.image.source)}">Wikimedia Commons</a>.</figcaption></figure>`
        : "";
    const lifeHTML = (life.life || []).length
        ? `<section aria-labelledby="life-h"><h2 id="life-h">Life</h2>${life.life.map((para) => `<p>${esc(para.text)} <span class="src">(${para.src.map((c) => citeHTML(c, up)).join("; ")})</span></p>`).join("")}</section>`
        : "";
    const works = r.works.length
        ? `<section aria-labelledby="works-h"><h2 id="works-h">Works</h2><ul>${r.works.map(({ work, role }) => `<li><a href="${up}works.html#${work.id}">${esc(work.full || work.en)}</a> <span class="role">(${esc(ROLE[role] || role)})</span></li>`).join("")}</ul></section>`
        : "";
    // every citation on the page: the directory's, then those of the life and abodes
    const allSrc = [...new Set([...(p.src || []), ...(life.life || []).flatMap((x) => x.src), ...(life.abode || []).flatMap((x) => x.src)])];
    const sources = `<section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul>${allSrc.map((c) => `<li>${citeHTML(c, up)}</li>`).join("")}</ul><p class="src-note">How the sources are cited: <a href="${up}people.html#sources">the directory's sources</a>.</p></section>`;
    const i = order.indexOf(id), prev = order[i - 1], next = order[i + 1];
    const pager = `<nav class="pager" aria-label="People, A to Z">${prev ? `<a class="prev" rel="prev" href="${prev}.html">← ${nameHTML(prev)}</a>` : `<span class="prev"></span>`}<a class="up" href="${up}people.html">Directory</a>${next ? `<a class="next" rel="next" href="${next}.html">${nameHTML(next)} →</a>` : `<span class="next"></span>`}</nav>`;
    const description = p.note ? (p.note.length > 155 ? p.note.slice(0, 155).replace(/\s\S*$/, "") + "…" : p.note) : `${p.en} in the family trees of the Mahābhārata and the Rāmāyaṇa.`;
    const title = `${p.en} · Indology 101`;
    const ind = (lines, n) => lines.map((l) => " ".repeat(n) + l).join("\n");
    return [
        `<!DOCTYPE html>`,
        `<html lang="en">`,
        `<head>`,
        `    <meta charset="UTF-8">`,
        `    <meta name="viewport" content="width=device-width, initial-scale=1.0">`,
        `    <title>${esc(title)}</title>`,
        `    <link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
        `    <link rel="stylesheet" href="${up}site.css">`,
        ind(seoLines(file, title, description), 4),
        `</head>`,
        `<body>`,
        ind(headerLines(file, "people.html"), 4),
        `<main class="page person">`,
        `<nav class="crumbs" aria-label="Breadcrumb"><a href="${up}people.html">Directory</a> › ${esc(p.en)}</nav>`,
        // the name first, then (in the markup) the infobox, so on a phone the picture and
        // facts come straight after the name; on a wide screen the infobox sits on the right
        `<header class="person-head">`,
        `<h1>${esc(p.en)}${p.kind === "group" ? "" : ` <span class="name-sa" lang="sa">${esc(p.sa)}</span>`}</h1>`,
        p.aka?.length ? `<p class="aka">Also called ${plural(p.aka.map(esc), "or")}</p>` : "",
        `</header>`,
        `<div class="person-grid">`,
        `<aside class="infobox" aria-label="At a glance">`,
        img,
        `<dl>${rows.join("")}</dl>`,
        `</aside>`,
        `<article class="person-main">`,
        p.note ? `<p class="lead">${esc(p.note)}</p>` : "",
        lifeHTML,
        works,
        sources,
        pager,
        `</article>`,
        `</div>`,
        `</main>`,
        `</body>`,
        `</html>`,
        ``,
    ].filter((l) => l !== "").join("\n") + "\n";
}

/* ---- Write ---------------------------------------------------------------------- */

for (const id of Object.keys(lives)) if (!people[id]) fail(`data/lives.json: unknown person "${id}"`);
for (const [id, l] of Object.entries(lives)) {
    for (const part of [...(l.life || []), ...(l.abode || [])]) {
        if (!Array.isArray(part.src) || !part.src.length) fail(`data/lives.json: ${id}: every abode and paragraph needs src`);
        for (const c of part.src || []) if (!/^(MBh|VR|BhP) [\d.]+$/.test(c)) fail(`data/lives.json: ${id}: unreadable source "${c}"`);
    }
    if (l.image) for (const k of ["file", "w", "h", "alt", "title", "artist", "licence", "source"]) if (!l.image[k]) fail(`data/lives.json: ${id}: image needs ${k}`);
}

const generated = {
    "family-trees.html": { trees: treesHTML() },
    "works.html": { works: worksHTML() },
    "people.html": { people: peopleHTML() },
    "attributions.html": { notes: notesIndex(esc, COMMENTARIES) },
};
checkNotes({ chapters: bhagavataNotes(), commentaries: gitaNotes() }).forEach((m) => fail(`notes on the text: ${m}`));

let changed = 0;
for (const file of Object.keys(PAGES)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath)) { fail(`${file} is listed in PAGES but missing`); continue; }
    const html = fs.readFileSync(filePath, "utf8");
    let next = stamp(html, "seo", seoLines(file), file);
    next = stamp(next, "header", headerLines(file), file);
    for (const [marker, lines] of Object.entries(generated[file] || {})) next = stamp(next, marker, lines, file);
    const title = PAGES[file].title;
    next = next.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
    if (next !== html) {
        changed++;
        if (!checkMode) fs.writeFileSync(filePath, next, "utf8");
    }
}
for (const file of fs.readdirSync(root).filter((f) => f.endsWith(".html"))) if (!PAGES[file]) fail(`${file} is not in PAGES in scripts/build.mjs`);

const gita = gitaPages({ esc, seoLines, headerLines, siteUrl: SITE_URL });
for (const [file, html] of Object.entries(gita)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const bhagavata = bhagavataPages({ esc, seoLines, headerLines });
for (const [file, html] of Object.entries(bhagavata)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const ramayana = ramayanaPages({ esc, seoLines, headerLines });
for (const [file, html] of Object.entries(ramayana)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const rigveda = rigvedaPages({ esc, seoLines, headerLines });
for (const [file, html] of Object.entries(rigveda)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const harivamsha = harivamshaPages({ esc, seoLines, headerLines });
for (const [file, html] of Object.entries(harivamsha)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const dhammapada = dhammapadaPages({ esc, seoLines, headerLines });
for (const [file, html] of Object.entries(dhammapada)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const upanisad = upanisadPages({ esc, seoLines, headerLines });
// every text has every layer, or says why not (data/texts.json, ADDING-A-TEXT.md)
checkTexts({ ...gita, ...bhagavata, ...ramayana, ...rigveda, ...harivamsha, ...dhammapada, ...upanisad }).forEach(fail);
for (const [file, html] of Object.entries(upanisad)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const order = sortedIds();
const personPages = Object.fromEntries(order.map((id) => [`people/${id}.html`, personPage(id, order)]));
for (const [file, html] of Object.entries(personPages)) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== html) {
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
if (fs.existsSync(path.join(root, "people"))) {
    for (const f of fs.readdirSync(path.join(root, "people"))) if (!personPages[`people/${f}`]) fail(`people/${f} is not made by the build any more: delete it`);
}
// a page under gita/ that the build no longer makes is stale
const walkDir = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walkDir(path.join(dir, d.name)) : [path.join(dir, d.name)]));
for (const [dir, made] of [["gita", gita], ["bhagavata", bhagavata], ["ramayana", ramayana], ["rigveda", rigveda], ["harivamsha", harivamsha], ["dhammapada", dhammapada], ["upanisad", upanisad]]) {
    if (!fs.existsSync(path.join(root, dir))) continue;
    for (const f of walkDir(path.join(root, dir))) {
        const rel = path.relative(root, f).split(path.sep).join("/");
        if (!made[rel]) fail(`${rel} is not made by the build any more: delete it`);
    }
}

/* The site search's index: one row per person, work, tree, Gītā chapter and verse,
   and page — [kind, name, Devanagari, other names, description, url, more words]. */
const searchRows = [];
for (const [id, p] of Object.entries(people)) {
    searchRows.push(["p", p.en, p.sa || "", (p.aka || []).join("; "), p.note || "", `people/${id}.html`, ""]);
}
const workRows = (list) => {
    for (const w of list || []) {
        if (w && w.id && w.en) searchRows.push(["w", w.full || w.en, w.sa || w.ta || "", "", [w.gloss && `‘${w.gloss}’`, w.about].filter(Boolean).join(" "), `works.html#${w.id}`, w.parts || ""]);
    }
};
for (const sec of sections) {
    workRows(sec.works);
    for (const g of sec.groups || []) workRows(g.works);
}
for (const t of trees) searchRows.push(["t", `Family tree: ${t.title}`, "", "", t.intro || "", `family-trees.html#tree-${t.id}`, ""]);
searchRows.push(...gitaSearchRows());
searchRows.push(...bhagavataSearchRows());
searchRows.push(...ramayanaSearchRows());
searchRows.push(...rigvedaSearchRows());
searchRows.push(...harivamshaSearchRows());
searchRows.push(...dhammapadaSearchRows());
searchRows.push(...upanisadSearchRows());
for (const [file, page] of Object.entries(PAGES)) {
    if (file !== "search.html") searchRows.push(["g", page.title.replace(/ · Indology 101$/, ""), "", "", page.description, file, ""]);
}
const searchJSON = JSON.stringify({ about: "Indology 101's search index, written by scripts/build.mjs.", rows: searchRows }) + "\n";
const searchPath = path.join(root, "search.json");
if (!fs.existsSync(searchPath) || fs.readFileSync(searchPath, "utf8") !== searchJSON) {
    changed++;
    if (!checkMode) fs.writeFileSync(searchPath, searchJSON, "utf8");
}

const sitemap = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...[...Object.keys(PAGES), ...Object.keys(gita), ...Object.keys(bhagavata), ...Object.keys(ramayana), ...Object.keys(rigveda), ...Object.keys(harivamsha), ...Object.keys(dhammapada), ...Object.keys(upanisad), ...Object.keys(personPages)].map((f) => `  <url><loc>${canonicalFor(f)}</loc></url>`),
    `</urlset>`,
    ``,
].join("\n");
const sitemapPath = path.join(root, "sitemap.xml");
if (!fs.existsSync(sitemapPath) || fs.readFileSync(sitemapPath, "utf8") !== sitemap) {
    changed++;
    if (!checkMode) fs.writeFileSync(sitemapPath, sitemap, "utf8");
}

if (errors.length) {
    console.error(`${errors.length} problem(s) in the data or pages:\n  ${errors.join("\n  ")}`);
    process.exit(1);
}
const count = Object.keys(people).length;
console.log(
    checkMode
        ? `Check complete: ${changed} file(s) out of date; ${count} people, ${trees.length} trees, ${workIds.size} works.`
        : `Built ${Object.keys(PAGES).length} pages, ${Object.keys(gita).length} Gītā pages, ${Object.keys(bhagavata).length} Bhāgavata pages, ${Object.keys(ramayana).length} Rāmāyaṇa pages, ${Object.keys(rigveda).length} Ṛgveda pages, ${Object.keys(harivamsha).length} Harivaṃśa pages, ${Object.keys(dhammapada).length} Dhammapada pages, ${Object.keys(upanisad).length} Upaniṣad pages and ${Object.keys(personPages).length} person pages; ${changed} file(s) updated; ${count} people, ${trees.length} trees, ${workIds.size} works.`
);
if (checkMode && changed) process.exit(1);
