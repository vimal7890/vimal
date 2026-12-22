#!/usr/bin/env node
/**
 * Site build. Reads data/people.json, data/trees.json and data/works.json,
 * checks them, and writes generated HTML between marker comments in the pages:
 *
 *   <!-- seo:start/end -->      every page: description, canonical, Open Graph
 *   <!-- header:start/end -->   every page: the name, the tagline and the menu
 *   <!-- trees:start/end -->    family-trees.html: every tree
 *   <!-- notes:start/end -->    attributions.html: where the notes on the text are
 *
 * It also writes the readers: the Bhagavad Gītā (gita/**, from data/gita/*.json;
 * see scripts/gita.mjs), the Bhāgavata Purāṇa (bhagavata/**, scripts/bhagavata.mjs),
 * the Rāmāyaṇa (ramayana/**, scripts/ramayana.mjs), the Ṛgveda
 * (rigveda/**, scripts/rigveda.mjs), the Harivaṃśa (harivamsha/**,
 * scripts/harivamsha.mjs), the Upaniṣads (upanisad/**, scripts/upanisad.mjs) and
 * every other text (texts/**, scripts/texts.mjs),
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
import { checkLayers } from "./layers.mjs";
import { upanisadPages, upanisadSearchRows } from "./upanisad.mjs";
import { textsPages, textsCredits, textsSearchRows } from "./texts.mjs";
import { asBooks, DOORS, LIBRARY, SHELF, shelves } from "./book.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkMode = process.argv.includes("--check");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));

/* ---- Site ------------------------------------------------------------------ */

const SITE_NAME = "Indic Library";
// Where the site is served. GitHub Pages serves page.html at /page as well.
const SITE_URL = "https://vimal.my/vamsha";
const THEME = "#ffffff";
const FONT_URL = "https://cdn.jsdelivr.net/gh/sebsan/bagnard/Bagnard.otf";

const PAGES = {
    "index.html": {
        title: "Indic Library: the texts and family trees of Hinduism",
        description: "The scriptures of Hinduism and the family trees of its epics: the Kurus of the Mahābhārata, Kṛṣṇa's Yādavas, Rāma's Ikṣvākus, with sources for every line.",
    },
    "family-trees.html": {
        title: "Family Trees · Indic Library",
        description: "Family trees from the Mahābhārata and the Rāmāyaṇa: the Kurus and Pāṇḍavas, Kṛṣṇa's Yādavas, Rāma's Ikṣvākus, Sītā's kings of Videha, and Vyāsa's line, each sourced chapter by chapter.",
        nav: "family-trees.html",
    },
    "kali-yuga.html": {
        title: "Kali Yuga Tracker · Indic Library",
        description: "A live countdown of the time left in the Kali Yuga, the present age in Hindu cosmology, which began when Krishna left the earth in 3102 BCE.",
        nav: "kali-yuga.html",
    },
    "search.html": {
        title: "Search · Indic Library",
        description: "Search the Indic Library: the people of the family trees, every verse of the Bhagavad Gītā, every chapter of the Bhāgavata Purāṇa and Harivaṃśa, every sarga of the Rāmāyaṇa, every hymn of the Ṛgveda, every part of the Upaniṣads, and every chapter of 81 other texts.",
        nav: "search.html",
    },
    "attributions.html": {
        title: "Attributions · Indic Library",
        description: "Where everything in the Indic Library comes from and on what terms: the sources of the family lines, the texts, translations and commentaries of the Gītā, the Bhāgavata, the Harivaṃśa, the Rāmāyaṇa, the Ṛgveda, the Upaniṣads and 81 other texts, and the recordings.",
        nav: "attributions.html",
    },
};

/** The texts with a reader of their own hang under All Texts, one press from any page;
 *  that page lists them too, and they are the home page's cards, for a phone, which has
 *  no pointer to hover. Attributions is
 *  linked from the home page and from every text's own credits. */
const NAV = [
    {
        href: "texts/index.html",
        label: "All Texts",
        children: [
            { href: "rigveda/index.html", label: "Ṛgveda" },
            { href: "upanisad/index.html", label: "Upaniṣads" },
            { href: "gita/index.html", label: "Bhagavad Gītā" },
            { href: "ramayana/index.html", label: "Rāmāyaṇa" },
            { href: "harivamsha/index.html", label: "Harivaṃśa" },
            { href: "bhagavata/index.html", label: "Bhāgavata Purāṇa" },
        ],
    },
    { href: "family-trees.html", label: "Family Trees" },
    { href: "kali-yuga.html", label: "Kali Yuga" },
];

/* How citations are written in the data, and how they read on the page. */
const SOURCES = { MBh: { name: "Mahābhārata" }, VR: { name: "Rāmāyaṇa" }, BhP: { name: "Bhāgavata Purāṇa" } };

/* ---- Data -------------------------------------------------------------------- */

const people = read("data/people.json");
delete people._about;
const { trees } = read("data/trees.json");
const { works } = read("data/works.json");
/* data/lives.json: what a person's own page adds to people.json: an image with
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
for (const w of works) {
    if (workIds.has(w.id)) fail(`Work id ${w.id} is used twice`);
    workIds.add(w.id);
    if (!w.en || !w.people?.length) fail(`Work ${w.id}: needs en and people`);
    if (w.href && !fs.existsSync(path.join(root, w.href))) fail(`Work ${w.id}: there is no ${w.href}`);
    for (const r of w.people) for (const id of r.p) { person(id, `work ${w.id}`); R(id).works.push({ work: w, role: r.r }); }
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

// How a role in works.json reads from the person's side, on their page.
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

/** A work as a person's entry names it, linked if it can be read here. */
const workHTML = (w, role, up = "") => `${w.href ? `<a href="${up}${w.href}">${esc(w.en)}</a>` : esc(w.en)} <span class="role">(${esc(ROLE[role] || role)})</span>`;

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
    const mark = (n) => (n.href === current ? ` aria-current="page"` : (n.children || []).some((c) => c.href === current) ? ` aria-current="true"` : "");
    const navItem = (n) => n.children
        ? `<li class="menu-dropdown"><a href="${up}${n.href}"${mark(n)}>${n.label}</a><ul class="menu-submenu">${n.children.map((c) => `<li>${navLink(c)}</li>`).join("")}</ul></li>`
        : `<li>${navLink(n)}</li>`;
    const navLink = (n) => `<a href="${up}${n.href}"${mark(n)}>${n.label}</a>`;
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
        ? `<section aria-labelledby="works-h"><h2 id="works-h">Works</h2><ul>${r.works.map(({ work, role }) => `<li>${workHTML(work, role, up)}</li>`).join("")}</ul></section>`
        : "";
    // every citation on the page: people.json's, then those of the life and abodes
    const allSrc = [...new Set([...(p.src || []), ...(life.life || []).flatMap((x) => x.src), ...(life.abode || []).flatMap((x) => x.src)])];
    const sources = `<section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul>${allSrc.map((c) => `<li>${citeHTML(c, up)}</li>`).join("")}</ul><p class="src-note">How the sources are cited: <a href="${up}attributions.html#family">Attributions</a>.</p></section>`;
    const i = order.indexOf(id), prev = order[i - 1], next = order[i + 1];
    const pager = `<nav class="pager" aria-label="People, A to Z">${prev ? `<a class="prev" rel="prev" href="${prev}.html">← ${nameHTML(prev)}</a>` : `<span class="prev"></span>`}${next ? `<a class="next" rel="next" href="${next}.html">${nameHTML(next)} →</a>` : `<span class="next"></span>`}</nav>`;
    const description = p.note ? (p.note.length > 155 ? p.note.slice(0, 155).replace(/\s\S*$/, "") + "…" : p.note) : `${p.en} in the family trees of the Mahābhārata and the Rāmāyaṇa.`;
    const title = `${p.en} · Indic Library`;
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
        ind(headerLines(file, "family-trees.html"), 4),
        `<main class="page person">`,
        `<nav class="crumbs" aria-label="Breadcrumb"><a href="${up}family-trees.html">Family Trees</a></nav>`,
        // the name first, then (in the markup) the infobox, so on a phone the picture and
        // facts come straight after the name; on a wide screen the infobox sits on the right
        `<header class="person-head">`,
        `<h1>${esc(p.en)}${p.kind === "group" ? "" : ` <span class="name-sa" lang="sa">${esc(p.sa)}</span>`}</h1>`,
        p.aka?.length ? `<p class="aka">Also called ${plural(p.aka.map(esc), "or")}</p>` : "",
        `</header>`,
        `<div class="person-grid">`,
        img || rows.length ? `<aside class="infobox" aria-label="At a glance">${img}${rows.length ? `<dl>${rows.join("")}</dl>` : ""}</aside>` : "",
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
    "index.html": {
        shelf: LIBRARY ? SHELF : [],
        library: LIBRARY ? shelves(esc) : DOORS,
    },
    "family-trees.html": { trees: treesHTML() },
    "attributions.html": { texts: textsCredits({ esc }), notes: notesIndex(esc, COMMENTARIES) },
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

/* Write a reader's generated pages, or in --check count those out of date. */
function writePages(made) {
    for (const [file, html] of Object.entries(made)) {
        const filePath = path.join(root, file);
        if (fs.existsSync(filePath) && fs.readFileSync(filePath, "utf8") === html) continue;
        changed++;
        if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, html, "utf8"); }
    }
}
const gita = asBooks(gitaPages({ esc, seoLines, headerLines, siteUrl: SITE_URL }));
writePages(gita);
const bhagavata = asBooks(bhagavataPages({ esc, seoLines, headerLines }));
writePages(bhagavata);
const ramayana = asBooks(ramayanaPages({ esc, seoLines, headerLines }));
writePages(ramayana);
const rigveda = asBooks(rigvedaPages({ esc, seoLines, headerLines }));
writePages(rigveda);
const harivamsha = asBooks(harivamshaPages({ esc, seoLines, headerLines }));
writePages(harivamsha);
const upanisad = asBooks(upanisadPages({ esc, seoLines, headerLines }));
writePages(upanisad);
const texts = textsPages({ esc, seoLines, headerLines });
writePages(texts);
// every text has every layer, or says why not (data/layers.json, ADDING-A-TEXT.md)
checkLayers({ ...gita, ...bhagavata, ...ramayana, ...rigveda, ...harivamsha, ...upanisad, ...texts }).forEach(fail);
const order = sortedIds();
const personPages = Object.fromEntries(order.map((id) => [`people/${id}.html`, personPage(id, order)]));
writePages(personPages);
if (fs.existsSync(path.join(root, "people"))) {
    for (const f of fs.readdirSync(path.join(root, "people"))) if (!personPages[`people/${f}`]) fail(`people/${f} is not made by the build any more: delete it`);
}
// a page under gita/ that the build no longer makes is stale
const walkDir = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walkDir(path.join(dir, d.name)) : [path.join(dir, d.name)]));
for (const [dir, made] of [["gita", gita], ["bhagavata", bhagavata], ["ramayana", ramayana], ["rigveda", rigveda], ["harivamsha", harivamsha], ["upanisad", upanisad], ["texts", texts]]) {
    if (!fs.existsSync(path.join(root, dir))) continue;
    for (const f of walkDir(path.join(root, dir))) {
        const rel = path.relative(root, f).split(path.sep).join("/");
        if (!made[rel]) fail(`${rel} is not made by the build any more: delete it`);
    }
}

/* The site search's index: one row per person, tree, Gītā chapter and verse,
   and page — [kind, name, Devanagari, other names, description, url, more words]. */
const searchRows = [];
for (const [id, p] of Object.entries(people)) {
    searchRows.push(["p", p.en, p.sa || "", (p.aka || []).join("; "), p.note || "", `people/${id}.html`, ""]);
}
for (const t of trees) searchRows.push(["t", `Family tree: ${t.title}`, "", "", t.intro || "", `family-trees.html#tree-${t.id}`, ""]);
searchRows.push(...gitaSearchRows());
searchRows.push(...bhagavataSearchRows());
searchRows.push(...ramayanaSearchRows());
searchRows.push(...rigvedaSearchRows());
searchRows.push(...harivamshaSearchRows());
searchRows.push(...upanisadSearchRows());
searchRows.push(...textsSearchRows());
for (const [file, page] of Object.entries(PAGES)) {
    if (file !== "search.html") searchRows.push(["g", page.title.replace(/ · Indic Library$/, ""), "", "", page.description, file, ""]);
}
const searchJSON = JSON.stringify({ about: "The Indic Library's search index, written by scripts/build.mjs.", rows: searchRows }) + "\n";
const searchPath = path.join(root, "search.json");
if (!fs.existsSync(searchPath) || fs.readFileSync(searchPath, "utf8") !== searchJSON) {
    changed++;
    if (!checkMode) fs.writeFileSync(searchPath, searchJSON, "utf8");
}

const sitemap = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...[...Object.keys(PAGES), ...Object.keys(gita), ...Object.keys(bhagavata), ...Object.keys(ramayana), ...Object.keys(rigveda), ...Object.keys(harivamsha), ...Object.keys(upanisad), ...Object.keys(texts), ...Object.keys(personPages)].map((f) => `  <url><loc>${canonicalFor(f)}</loc></url>`),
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
        ? `Check complete: ${changed} file(s) out of date; ${count} people, ${trees.length} trees, ${workIds.size} linked works.`
        : `Built ${Object.keys(PAGES).length} pages, ${Object.keys(gita).length} Gītā pages, ${Object.keys(bhagavata).length} Bhāgavata pages, ${Object.keys(ramayana).length} Rāmāyaṇa pages, ${Object.keys(rigveda).length} Ṛgveda pages, ${Object.keys(harivamsha).length} Harivaṃśa pages, ${Object.keys(upanisad).length} Upaniṣad pages, ${Object.keys(texts).length} pages of other texts and ${Object.keys(personPages).length} person pages; ${changed} file(s) updated; ${count} people, ${trees.length} trees, ${workIds.size} linked works.`
);
if (checkMode && changed) process.exit(1);
