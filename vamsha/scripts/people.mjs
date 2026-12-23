/* The people: the family trees (family-trees.html), what the panel beside a tree says of each
 * person (who.json), and a page for those of whom there is more to say, with a picture and
 * perhaps a life (people/<id>.html, for everyone in data/lives.json).
 *
 *   data/people.json   every name: {en, sa, aka, g, kind, note, src}
 *   data/trees.json    how they are related
 *   data/works.json    what they composed, told or heard
 *   data/lives.json    a picture, abodes and a life
 *
 * Each file says at its top what its fields are. */
import { readFileSync } from "node:fs";
import { curly, esc, page, short } from "./reader.mjs";
import { BOOKS } from "./book.mjs";

const read = (f) => { const { _about, ...rest } = JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8")); return rest; };
const people = read("people.json"), lives = read("lives.json"), { trees } = read("trees.json"), { works } = read("works.json");
const say = (s) => esc(curly(s));

/* ---- what can go wrong in the data ---------------------------------------------------------- */

const errors = [];
const fail = (m) => errors.push(m);
const person = (id, where) => people[id] || (fail(`unknown person "${id}" in ${where}`), { en: id, sa: "" });
const isText = (w) => typeof w === "string" && w.startsWith("~");
const plain = (w) => w.slice(1);
const cited = (list, where) => {
    if (!Array.isArray(list) || !list.length) return fail(`${where}: needs at least one source`);
    for (const c of list) if (!/^(MBh|VR|BhP) [\d.]+$/.test(c)) fail(`${where}: unreadable source "${c}"`);
};
for (const [id, p] of Object.entries(people)) {
    if (!p.en || !p.sa) fail(`${id}: needs en and sa`);
    cited(p.src, id);
}
for (const [id, l] of Object.entries(lives)) {
    if (!people[id]) fail(`data/lives.json: unknown person "${id}"`);
    for (const x of [...(l.life || []), ...(l.abode || [])]) cited(x.src, `data/lives.json: ${id}`);
    for (const k of ["file", "w", "h", "alt", "title", "artist", "licence", "source"]) if (!l.image?.[k]) fail(`data/lives.json: ${id}: image needs ${k}`);
}

/* ---- how they are related, gathered from every tree -------------------------------------------- */

const rel = {};
const R = (id) => (rel[id] ||= { fathers: new Set(), mothers: new Set(), legal: new Set(), born: "", spouses: new Set(), children: new Set(), teachers: new Set(), pupils: new Set(), trees: new Map(), works: [] });

function parentOf(child, parent, how = "") {
    if (!parent || isText(parent)) return;
    if (people[parent]?.g === "f") R(child).mothers.add(parent);
    else if (how === "legal") R(child).legal.add(parent);
    else R(child).fathers.add(parent);
    R(parent).children.add(child);
}
function marry(a, b) {
    if (!a || !b || isText(a) || isText(b)) return;
    R(a).spouses.add(b);
    R(b).spouses.add(a);
}
const appears = (id, tree, anchor) => { if (!R(id).trees.has(tree.id)) R(id).trees.set(tree.id, anchor); };
// someone who is only named beside another is found where that other one stands
const beside = [];

function walk(node, tree, seen) {
    const where = `tree ${tree.id}`;
    person(node.p, where);
    if (seen.has(node.p)) fail(`${node.p} is drawn twice in ${where}`);
    seen.add(node.p);
    appears(node.p, tree, `t-${tree.id}-${node.p}`);
    if (node.by) { person(node.by, where); beside.push([node.by, tree, `t-${tree.id}-${node.p}`]); }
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
            } else parentOf(c.p, node.p);
            if (u.w && !isText(u.w)) parentOf(c.p, u.w);
            if (c.before) R(c.p).born = "before";
            if (u.k === "found") R(c.p).born = "found";
            walk(c, tree, seen);
        }
    }
    for (const t of node.t || []) {
        R(node.p).pupils.add(t.p);
        R(t.p).teachers.add(node.p);
        walk(t, tree, seen);
    }
}
for (const tree of trees) {
    const seen = new Set();
    let prev = null;
    cited(tree.sources, `tree ${tree.id}`);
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
        for (const a of entry.also || []) { person(a, tree.id); parentOf(a, entry.p); beside.push([a, tree, `l-${tree.id}-${entry.p}`]); }
        prev = entry;
    }
    if (prev) parentOf(tree.root.p, prev.p);
    walk(tree.root, tree, seen);
}
for (const [id, tree, anchor] of beside) if (!R(id).trees.size) appears(id, tree, anchor);
for (const w of works) {
    if (!w.en || !w.people?.length) fail(`data/works.json: ${w.id}: needs en and people`);
    if (w.at && !BOOKS.some((b) => b.at === w.at)) fail(`data/works.json: ${w.id}: ${w.at} is not on the bookcase`);
    for (const r of w.people) for (const id of r.p) { person(id, `work ${w.id}`); R(id).works.push({ work: w, role: r.r }); }
}
for (const [id, r] of Object.entries(rel)) {
    if (r.fathers.size > 1) fail(`${id} has more than one father: ${[...r.fathers]}`);
    if (r.mothers.size > 1) fail(`${id} has more than one mother: ${[...r.mothers]}`);
}
for (const id of Object.keys(people)) if (!rel[id]?.trees.size && !lives[id]) fail(`${id} is in people.json but in no tree, and has no page`);

/** Everything wrong with the data of the people, a line each. */
export const peopleErrors = () => errors;

/* ---- names and sources ------------------------------------------------------------------------- */

/** Where a link to a person goes: to their page, or, if they have none, to their place in the trees. */
const hrefOf = (id, up = "") => (lives[id] ? `${up}people/${id}.html` : `${up ? `${up}family-trees.html` : ""}#${[...rel[id].trees.values()][0]}`);
const who = (id, up) => `<a href="${hrefOf(id, up)}" data-p="${id}">${esc(people[id].en)}</a>`;
const all = (set, up) => [...set].map((id) => who(id, up)).join(", ");
const and = (list, word = "and") => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} ${word} ${list[list.length - 1]}`);

/* "BhP 1.4.21" is read as book 1, chapter 4, verse 21: a text that is on the bookcase is linked there. */
const SOURCES = { MBh: ["Mahābhārata"], VR: ["Rāmāyaṇa", "ramayana"], BhP: ["Bhāgavata Purāṇa", "bhagavata"] };
function ref(c, up) {
    const [text, n] = c.split(" "), at = SOURCES[text][1], [book, chapter, verse] = n.split(".");
    return at ? `<a href="${up}${at}/${book}/${chapter || "index"}.html${verse ? `#v${verse}` : ""}">${n}</a>` : n;
}
/** A list of sources, those of one text together: "Mahābhārata 1.95, 1.100; Rāmāyaṇa 1.69". */
const sources = (list, up = "") => Object.keys(SOURCES).map((k) => [k, [...new Set(list)].filter((c) => c.startsWith(`${k} `))]).filter(([, l]) => l.length)
    .map(([k, l]) => `${SOURCES[k][0]} ${l.map((c) => ref(c, up)).join(", ")}`).join("; ");

/* ---- the trees ---------------------------------------------------------------------------------- */

function card(node, tree) {
    const p = people[node.p], notes = [];
    const cls = ["card", p.g === "f" ? "f" : "", p.kind === "god" ? "god" : ""].filter(Boolean).join(" ");
    if (node.tag) notes.push(say(node.tag));
    if (node.by) notes.push(`by ${say(node.byText || people[node.by].en)}${node.before ? ", before the marriage" : ""}`);
    return `<a class="${cls}" id="t-${tree.id}-${node.p}" href="${hrefOf(node.p)}" data-p="${node.p}"><b>${esc(p.en)}</b>${p.kind === "group" ? "" : `<span lang="sa">${esc(p.sa)}</span>`}${notes.map((n) => `<i>${n}</i>`).join("")}</a>`;
}
function chip(u, tree, seen) {
    if (u.w === null) return `<span class="chip dot" aria-hidden="true"></span>`;
    const pre = u.k === "found" && isText(u.w) ? "" : u.k === "niyoga" ? "with " : "and ";
    if (isText(u.w)) return `<span class="chip">${pre}${say(plain(u.w))}</span>`;
    const id = seen.has(u.w) ? "" : ` id="c-${tree.id}-${u.w}"`;
    seen.add(u.w);
    return `<a class="chip"${id} href="${hrefOf(u.w)}" data-p="${u.w}">${pre}${esc(people[u.w].en)}</a>`;
}
function branch(n, tree, seen, cls = "pn") {
    const unions = n.u || [], pupils = n.t || [], kids = (list, c) => `<ul>${list.map((x) => branch(x, tree, seen, c)).join("")}</ul>`;
    let below = "";
    if (unions.length === 1 && unions[0].w === null && !pupils.length) below = kids(unions[0].c);
    else if (unions.length || pupils.length) below = `<ul>${unions.map((u) => `<li class="un">${chip(u, tree, seen)}${kids(u.c)}</li>`).join("")}${pupils.length ? `<li class="un"><span class="chip">taught</span>${kids(pupils, "pn pupil")}</li>` : ""}</ul>`;
    return `<li class="${cls}${n.before ? " before" : ""}">${card(n, tree)}${below}</li>`;
}
function ancestors(tree) {
    const line = tree.line || [], named = line.filter((e) => !e.gap);
    if (!named.length) return "";
    const rows = line.map((e) => {
        if (e.gap) return `<li class="gap">${say(plain(e.gap))}</li>`;
        const p = people[e.p], wives = (e.w || []).map((w) => (isText(w) ? say(plain(w)) : who(w, ""))), also = (e.also || []).map((a) => who(a, ""));
        return `<li id="l-${tree.id}-${e.p}"><a class="ln" href="${hrefOf(e.p)}" data-p="${e.p}">${esc(p.en)}</a>${wives.length ? ` <span class="w">and ${and(wives)}</span>` : ""}${also.length ? ` <span class="w">also the ${p.g === "f" ? "mother" : "father"} of ${and(also)}</span>` : ""}</li>`;
    });
    return `<details class="line"><summary>Ancestors: ${esc(people[named[0].p].en)} to ${esc(people[named[named.length - 1].p].en)}, ${named.length} generations</summary><ol>${rows.join("")}</ol></details>`;
}

/** The lines of family-trees.html between its markers: the list of the trees, and each of them. */
export const treesHTML = () => [
    `<ol class="toc">${trees.map((t) => `<li><a href="#tree-${t.id}"><span class="t">${esc(t.title)}</span> <span class="d">${say(t.sub)}</span></a></li>`).join("")}</ol>`,
    ...trees.map((t) => `<section class="family" id="tree-${t.id}" aria-labelledby="tree-${t.id}-h"><h2 id="tree-${t.id}-h">${esc(t.title)}</h2><p class="intro">${say(t.intro)}</p>${ancestors(t)}<div class="scroll"><ul class="tree">${branch(t.root, t, new Set())}</ul></div><p class="src">Sources: ${sources(t.sources)}</p></section>`),
];

/* ---- a person ------------------------------------------------------------------------------------ */

function parents(id, up) {
    const r = R(id), p = people[id], kid = p.kind === "group" ? "Sons" : p.g === "f" ? "Daughter" : p.g === "n" ? "Children" : "Son";
    const [f] = r.fathers, [m] = r.mothers, [law] = r.legal, by = (x) => who(x, up);
    if (!f && !m) return "";
    if (r.born === "found") return `Found by ${by(f || m)}, and raised as his daughter`;
    const s = f && m && (law || r.born === "before") ? `${kid} of ${by(m)} by ${by(f)}` : `${kid} of ${[f, m].filter(Boolean).map(by).join(" and ")}`;
    return `${s}${r.born === "before" ? ", born before her marriage" : ""}${law ? `; ${by(law)}’s ${kid.toLowerCase()} by law` : ""}`;
}

/* How a role in works.json reads from the person's side. */
const ROLE = {
    "Composed by": "composed it", "First sung by": "first sang it", "The story of": "its story", "Recited by": "recited it", "to": "heard it", "Retold by": "retold it",
    "Spoken by": "spoke it", "Relayed to": "heard it from Sañjaya", "Told by": "told it", "Ascribed to": "ascribed to him", "Received from Vyāsa by": "received it from Vyāsa",
    "Book 7 is the family book of": "book 7 is his family’s", "Hymn 10.95 is a dialogue of": "hymn 10.95 is his dialogue with Urvaśī", "Bādarāyaṇa, by tradition": "as Bādarāyaṇa, by tradition",
};

/** What is known of a person, as a list of facts; `up` leads back to the library's root. */
function facts(id, up) {
    const r = R(id), p = people[id], life = lives[id] || {}, siblings = new Set();
    // brothers and sisters through either parent, or through a father by law (Pāṇḍu's five sons)
    for (const x of [...r.fathers, ...r.mothers, ...r.legal]) for (const c of R(x).children) if (c !== id) siblings.add(c);
    return `<dl class="facts">${[
        ["Parents", parents(id, up)],
        ["Married", all(r.spouses, up)],
        ["Children", all(r.children, up)],
        ["Brothers and sisters", all(siblings, up)],
        ["Teacher", all(r.teachers, up)],
        ["Pupils", all(r.pupils, up)],
        ["Home", (life.abode || []).map((a) => `${say(a.place)} <span class="src">(${sources(a.src, up)})</span>`).join("<br>")],
        ["Texts", r.works.map(({ work: w, role }) => `${w.at ? `<a href="${up}${w.at}/index.html">${esc(w.en)}</a>` : esc(w.en)} <span class="src">(${ROLE[role] || esc(role)})</span>`).join("<br>")],
        ["Family trees", [...r.trees].map(([t, anchor]) => `<a href="${up ? `${up}family-trees.html` : ""}#${anchor}">${esc(trees.find((x) => x.id === t).title)}</a>`).join(", ")],
        ["Sources", sources([...p.src, ...(life.life || []).flatMap((x) => x.src)], up)],
    ].filter(([, html]) => html).map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`).join("")}</dl>`;
}
const aka = (p) => (p.aka?.length ? `<p class="aka">Also called ${and(p.aka.map(esc), "or")}</p>` : "");
const heading = (p) => p.en.charAt(0).toUpperCase() + p.en.slice(1);

/** who.json: what the panel beside the trees says of each person, for trees.js. */
export const whoJSON = () => `${JSON.stringify(Object.fromEntries(Object.entries(people).filter(([id]) => rel[id]?.trees.size).map(([id, p]) => [id,
    `<h2>${esc(heading(p))}${p.kind === "group" ? "" : ` <span lang="sa">${esc(p.sa)}</span>`}</h2>${aka(p)}${p.note ? `<p>${say(p.note)}</p>` : ""}${lives[id] ? `<p class="more"><a href="people/${id}.html">${lives[id].life?.length ? "A picture and a life" : "A picture"}</a></p>` : ""}${facts(id, "")}`])), null, 0)}\n`;

function portrait({ file, w, h, alt, title, artist, date, licence, source }, up) {
    const free = /^(Public domain|CC0)$/.test(licence);
    return `<figure class="portrait"><img src="${up}${esc(file)}" width="${w}" height="${h}" alt="${esc(alt)}"><figcaption><a href="${esc(source)}"><i>${say(title)}</i></a>, ${say(artist)}${date ? `, ${say(date)}` : ""}.${free ? "" : ` ${esc(licence)}.`}</figcaption></figure>`;
}

/** The pages of the people who have one: {file: html}. */
export const personPages = (site) => Object.fromEntries(Object.entries(lives).map(([id, life]) => {
    const p = people[id], up = "../", file = `people/${id}.html`;
    return [file, page(site, file, {
        title: heading(p),
        description: p.note ? short(curly(p.note), 155) : `${p.en} in the family trees of the Mahābhārata and the Rāmāyaṇa.`,
        current: "family-trees.html", script: "",
        body: `<main class="page person">
<header class="title">
<p class="title-sa" lang="sa">${esc(p.sa)}</p>
<h1>${esc(heading(p))}</h1>
${p.aka?.length ? `${aka(p)}\n` : ""}${p.note ? `<p class="lede">${say(p.note)}</p>\n` : ""}</header>
${portrait(life.image, up)}
${life.life?.length ? `<div class="life">\n${life.life.map((x) => `<p>${say(x.text)} <span class="src">(${sources(x.src, up)})</span></p>`).join("\n")}\n</div>\n` : ""}${facts(id, up)}
</main>`,
    })];
}));

/** The search's rows: the people, by all their names, and the trees. */
export const peopleRows = () => [
    ...Object.entries(people).map(([id, p]) => ["p", p.en, p.sa, (p.aka || []).join("; "), curly(p.note || ""), hrefOf(id, "../").slice(3), ""]),
    ...trees.map((t) => ["t", t.title, "", "", curly(t.sub), `family-trees.html#tree-${t.id}`, ""]),
];
export const peopleCount = { people: Object.keys(people).length, trees: trees.length };
