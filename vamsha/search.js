/* The search. The magnifying glass in the bar on every page opens a panel (so do / and Ctrl+K or
   ⌘K), and search.html shows the same results in full. The index (search.json, written by
   scripts/build.mjs) is fetched the first time it is needed.

   Names are found however they are spelt: with accents or without (Kṛṣṇa, Krsna), in the usual
   English way (Krishna, Shiva, Bheeshma), in Devanagari, or, when nothing matches, one letter off.
   A place in a book is found by its numbers, by one rule for every book: "gita 2.47",
   "rig veda 10.90", "vishnu purana 5.13.4", "vishnu purana book 1 chapter 5". */
(() => {
    'use strict';
    const base = new URL('.', document.currentScript.src), PAGE = new URL('search.html', base);
    const KINDS = { place: 'Places in the books', book: 'Books', person: 'People', tree: 'Family trees', page: 'Pages', chapter: 'Chapters', verse: 'Verses of the Bhagavad Gītā' };
    const ORDER = Object.keys(KINDS), MIDDLE = 60;

    /* ---- Reading names the forgiving way ------------------------------------------------- */

    const EN = { ā: 'a', ī: 'i', ū: 'u', ṛ: 'ri', ṝ: 'ri', ḷ: 'li', ḻ: 'l', ṅ: 'n', ñ: 'n', ṭ: 't', ḍ: 'd', ṇ: 'n', ś: 'sh', ṣ: 'sh', ṃ: 'm', ṁ: 'm', ḥ: 'h' };
    const bare = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const english = (s) => bare(s.normalize('NFC').toLowerCase().replace(/[āīūṛṝḷḻṅñṭḍṇśṣṃṁḥ]/g, (c) => EN[c]).replace(/c(?!h)/g, 'ch'));
    const plain = (s) => s.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v').replace(/x/g, 'ksh').replace(/m(?=[^aeiou\W\d])/g, 'n').replace(/[^a-z0-9]+/g, ' ').trim();
    const spellings = (s) => [...new Set([plain(bare(s)), plain(english(s))])];
    const close = (s) => s.replace(/ /g, '');

    // Devanagari is read as Roman letters
    const CONS = Object.fromEntries('क k ख kh ग g घ gh ङ ṅ च c छ ch ज j झ jh ञ ñ ट ṭ ठ ṭh ड ḍ ढ ḍh ण ṇ त t थ th द d ध dh न n प p फ ph ब b भ bh म m य y र r ल l व v श ś ष ṣ स s ह h ळ ḻ'.split(' ').reduce((a, x, i, all) => (i % 2 ? a : [...a, [x, all[i + 1]]]), []));
    const VOWELS = { अ: 'a', आ: 'ā', इ: 'i', ई: 'ī', उ: 'u', ऊ: 'ū', ऋ: 'ṛ', ॠ: 'ṝ', ऌ: 'ḷ', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', 'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'ṃ', 'ः': 'ḥ', 'ऽ': '', '्': '' };
    const roman = (s) => [...s].map((c, i, all) => (CONS[c] ? CONS[c] + (/[ा-्ॢ]/.test(all[i + 1] || '') ? '' : 'a') : VOWELS[c] ?? (/[०-९]/.test(c) ? c.charCodeAt(0) - 0x966 : c))).join('');

    // is `q` within one letter (wrong, missing, extra, or two swapped) of a part of `text`?
    function near(q, text) {
        const m = q.length;
        let a = [], b = Array.from({ length: m + 1 }, (_, j) => j), c = [];
        for (let i = 1; i <= text.length; i++) {
            c[0] = 0;
            for (let j = 1; j <= m; j++) {
                c[j] = Math.min(b[j] + 1, c[j - 1] + 1, b[j - 1] + (text[i - 1] === q[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && text[i - 1] === q[j - 2] && text[i - 2] === q[j - 1]) c[j] = Math.min(c[j], a[j - 2] + 1);
            }
            if (c[m] <= 1) return true;
            [a, b, c] = [b, c, a];
        }
        return false;
    }

    /* ---- The index ------------------------------------------------------------------------- */

    let books, items, loading = null;

    const load = () => (loading ||= fetch(new URL('search.json', base)).then((r) => { if (!r.ok) throw r.status; return r.json(); }).then(read).catch((e) => { loading = null; throw e; }));

    function read(data) {
        // names and others: what it is called; words: what is said in it
        const item = (kind, name, side, note, url, { others = [], words = '', sa = '' } = {}) => ({ kind, name, side, note, sa, url: new URL(url, base).href, names: name ? spellings(name) : [], others: others.flatMap(spellings), words: words ? spellings(words) : [] });
        books = data.books.map(([en, sa, also, about, at, chapters, parts]) => {
            // (a name in brackets is that of what the book is a part of, where its places have other numbers)
            const b = { at, en, names: [en, ...also.filter((n) => n[0] !== '(')].flatMap(spellings).map(close), places: new Map(), verses: new Map() };
            b.item = item('book', en, sa, about, `${at}/index.html`, { others: also, sa });
            b.chapters = [...parts.map(([ref, title, file]) => {
                b.places.set(ref, { title, file: `${at}/${file}` });
                return item('chapter', title, `${en} ${ref}`, '', `${at}/${file}`);
            }), ...chapters.map(([ref, title, file, line, last]) => {
                const place = { title, file: `${at}/${file}`, last };
                if (/^\d/.test(ref) || !ref) b.places.set(ref, place);
                return title ? item('chapter', title, `${en}${ref ? ` ${ref}` : ''}`, '', place.file, { words: line }) : null;
            }).filter(Boolean)];
            return b;
        });
        const gita = books.find((b) => b.at === 'gita');
        const verses = data.verses.map(([ref, line, text]) => {
            const v = item('verse', '', '', text, `gita/${ref.replace('.', '/')}.html`, { words: `${text} ${line}` });
            v.name = `${gita.en} ${ref}`;
            gita.verses.set(ref, v);
            return v;
        });
        items = [
            ...books.map((b) => b.item),
            ...data.people.map(([en, sa, aka, note, url]) => item('person', en, sa, note, url, { others: aka, sa })),
            ...data.trees.map(([name, note, url]) => item('tree', name, '', note, url)),
            ...data.pages.map(([name, note, url]) => item('page', name, '', note, url)),
            ...books.flatMap((b) => b.chapters),
            ...verses,
        ];
    }

    /* ---- Finding ------------------------------------------------------------------------------- */

    // has a chapter, whose verses go to `last` (47, or [13, 4, …] where they are in sections), this one?
    const has = (last, [a, b]) => (a === undefined ? true : last === undefined ? false : Array.isArray(last) ? (b === undefined ? a <= last.length : b <= last[a - 1]) : b === undefined && a <= last);

    // a place in a book: its name, or none, and its numbers
    function places(raw) {
        const m = /^(\D*)(\d+(?:[\s.,:/-]+\d+)*)[\s.,:/-]*$/.exec(raw.replace(/\b(chapter|verse|book|hymn|canto|passage)s?\b/g, ' '));
        if (!m) return [];
        const nums = m[2].split(/\D+/).filter(Boolean).map(Number), asked = spellings(m[1]).map(close).filter(Boolean);
        let among = books;
        if (asked.length) {
            const by = (test) => books.filter((b) => b.names.some((n) => asked.some((q) => test(n, q))));
            among = [(n, q) => n === q, (n, q) => q.length > 1 && n.startsWith(q), (n, q) => q.length > 4 && (q.startsWith(n) || near(q, n))].map(by).find((x) => x.length) || [];
        } else if (nums.length < 2) return [];
        const found = [];
        for (const b of among) {
            for (let k = nums.length; k >= 0; k--) {
                const place = b.places.get(nums.slice(0, k).join('.')), verse = nums.slice(k);
                if (!place) continue;
                if (verse.length > 2 || !has(place.last, verse)) break;
                const v = b.verses.get(nums.join('.')), id = Array.isArray(place.last) && verse.length === 1 ? [...verse, 1] : verse;
                found.push(v ? { ...v, kind: 'place', note: '' } : { kind: 'place', name: `${b.en} ${nums.join('.')}`, side: '', note: verse.length ? '' : place.title, url: new URL(place.file, base).href + (verse.length ? `#v${id.join('-')}` : '') });
                break;
            }
        }
        // with no name, two numbers most often mean the Gītā
        return asked.length ? found : found.sort((a, b) => /gita\/\d/.test(b.url) - /gita\/\d/.test(a.url));
    }

    // Every word must be found. A whole name counts for most, then the beginning of a name, then
    // another name, then a word inside one, then what is said in a chapter or a verse.
    function score(it, whole, words) {
        const begins = (list, w) => list.some((k) => ` ${k}`.includes(` ${w}`)), holds = (list, w) => list.some((k) => k.includes(w));
        if (it.names.some((k) => k === whole || close(k) === close(whole))) return 100;
        if (it.others.some((k) => k === whole || close(k) === close(whole))) return 95;
        if (it.names.some((k) => k.startsWith(whole))) return 88;
        let least = 80;
        for (const w of words) {
            const s = begins(it.names, w) ? 80 : begins(it.others, w) ? 72 : w.length > 2 && holds(it.names, w) ? MIDDLE : begins(it.words, w) ? 45 : w.length > 3 && holds(it.words, w) ? 35 : 0;
            if (!s) return 0;
            least = Math.min(least, s);
        }
        return words.length ? least : 0;
    }

    function search(query) {
        const typed = query.trim().toLowerCase(), raw = /[\u0900-\u097f]/.test(typed) ? roman(typed) : typed;
        const whole = [...new Set([plain(bare(raw)), plain(english(raw))])].filter(Boolean);
        // in a phrase, words of one or two letters ("is", "of") are not looked for
        const split = (q) => { const all = q.split(' '), long = all.filter((w) => w.length > 2 || /\d/.test(w)); return long.length ? long : all; };
        const run = (rate) => {
            const hits = items.map((it) => ({ it, s: it.sa && it.sa === query.trim() ? 100 : Math.max(0, ...whole.map((q) => rate(it, q))) })).filter((h) => h.s);
            // when something is called just that, the middles of other names (Asita, for Sita) are not wanted
            const named = hits.some((h) => h.s > 90);
            return hits.filter((h) => !named || h.s !== MIDDLE).sort((a, b) => b.s - a.s || ORDER.indexOf(a.it.kind) - ORDER.indexOf(b.it.kind)).map((h) => h.it);
        };
        const exact = [...places(raw), ...run((it, q) => score(it, q, split(q)))];
        if (exact.length || !whole.length) return { hits: exact };
        return { hits: run((it, q) => (it.names.length && split(q).every((w) => w.length > 3 && [...it.names, ...it.others].some((k) => near(w, k))) ? 30 : 0)), close: true };
    }

    /* ---- What is found, as rows ------------------------------------------------------------------ */

    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const link = (it, more = '') => `<a href="${esc(it.url)}"${more}>${esc(it.name)}${it.side ? ` <span class="s"${it.sa ? ' lang="sa"' : ''}>${esc(it.side)}</span>` : ''}${it.note ? ` <span class="d">${esc(it.note)}</span>` : ''}</a>`;
    const nothing = (q) => `<p>Nothing found for “${esc(q)}”.</p>`, CLOSE = '<p>Nothing is spelt quite like that, but these are close:</p>';
    const waiting = '<p>Searching…</p>', failed = '<p>The search could not be loaded. Type another letter to try again.</p>';
    const all = (q, kind) => { const url = new URL(PAGE); url.searchParams.set('q', q); if (kind) url.searchParams.set('all', kind); return url.href; };

    /* ---- The page: every group, ten of each, or all of one ----------------------------------------- */

    const results = document.getElementById('results');
    if (results) {
        const field = document.querySelector('.search-page .field');
        const show = () => {
            const q = field.value.trim(), kind = new URLSearchParams(location.search).get('all');
            if (!q) { results.innerHTML = ''; return; }
            if (!items) results.innerHTML = waiting;
            load().then(() => {
                if (field.value.trim() !== q) return;
                const r = search(q);
                // the kind with the best match comes first
                results.innerHTML = !r.hits.length ? nothing(q) : (r.close ? CLOSE : '') + [...new Set(r.hits.map((it) => it.kind))].map((k) => {
                    const list = r.hits.filter((it) => it.kind === k), some = kind === k ? list : list.slice(0, 10);
                    return !list.length || kind && kind !== k ? '' : `<h2>${KINDS[k]}</h2><ul>${some.map((it) => `<li>${link(it)}</li>`).join('')}${list.length > some.length ? `<li><a class="more" href="${esc(all(q, k))}">All ${list.length.toLocaleString('en-GB')}</a></li>` : ''}</ul>`;
                }).join('');
            }).catch(() => { results.innerHTML = failed; });
        };
        field.value = new URLSearchParams(location.search).get('q') || '';
        show();
        let timer = 0;
        const update = () => {
            const url = new URL(PAGE);
            if (field.value.trim()) url.searchParams.set('q', field.value.trim());
            history.replaceState(null, '', url);
            show();
        };
        field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 120); });
        field.form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); update(); });
    }

    /* ---- The panel, on every other page -------------------------------------------------------------- */

    let dialog = null, field, list, status, at = -1;

    function mark(i) {
        const rows = list.querySelectorAll('a');
        at = i;
        rows.forEach((a, k) => { a.classList.toggle('on', k === i); a.setAttribute('aria-selected', k === i); });
        if (rows[i]) { field.setAttribute('aria-activedescendant', rows[i].id); rows[i].scrollIntoView({ block: 'nearest' }); } else field.removeAttribute('aria-activedescendant');
    }

    // for those who do not see the list: whether there is one, and how long it is
    function tell(some, words) {
        field.setAttribute('aria-expanded', some);
        status.textContent = words;
    }

    function render() {
        const q = field.value.trim();
        if (!q) { list.innerHTML = ''; tell(false, ''); mark(-1); return; }
        if (!items) list.innerHTML = waiting;
        load().then(() => {
            if (field.value.trim() !== q) return;
            const r = search(q), some = r.hits.slice(0, 8), option = (i) => ` role="option" id="found-${i}" tabindex="-1"`;
            list.innerHTML = !some.length ? nothing(q) : `${r.close ? CLOSE : ''}<div role="listbox" id="found" aria-label="Results">${some.map((it, i) => link(it, option(i))).join('')}${r.hits.length > 8 ? `<a class="more" href="${esc(all(q))}"${option(8)}>All ${r.hits.length.toLocaleString('en-GB')} results</a>` : ''}</div>`;
            tell(some.length > 0, some.length ? `${r.hits.length.toLocaleString('en-GB')} result${r.hits.length > 1 ? 's' : ''}` : 'Nothing found');
            mark(some.length ? 0 : -1);
        }).catch(() => { list.innerHTML = failed; tell(false, 'The search could not be loaded'); });
    }

    function build() {
        dialog = document.createElement('dialog');
        dialog.className = 'search';
        dialog.setAttribute('aria-label', 'Search');
        dialog.innerHTML = `<form role="search" action="${esc(PAGE.href)}"><input class="field" name="q" type="search" placeholder="Search" aria-label="Search" autocomplete="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-autocomplete="list" aria-controls="found" aria-expanded="false"><button type="button" class="close" aria-label="Close">×</button></form><div class="found"></div><p class="visually-hidden" role="status"></p>`;
        document.body.append(dialog);
        field = dialog.querySelector('.field');
        list = dialog.querySelector('.found');
        status = dialog.querySelector('[role="status"]');
        field.addEventListener('input', render);
        field.addEventListener('keydown', (e) => {
            const rows = list.querySelectorAll('a'), n = rows.length;
            if (/^Arrow(Up|Down)$/.test(e.key) && n) { e.preventDefault(); mark((at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); }
            else if (e.key === 'Enter' && rows[at]) { e.preventDefault(); location.href = rows[at].href; dialog.close(); }
            else if (e.key === 'Escape') { e.preventDefault(); dialog.close(); } // at once, even with words in the field
        });
        list.addEventListener('mousemove', (e) => { const a = e.target.closest('a'); if (a) mark([...list.querySelectorAll('a')].indexOf(a)); });
        // a link may lead to another place on this same page
        list.addEventListener('click', (e) => { if (e.target.closest('a') && !e.metaKey && !e.ctrlKey && !e.shiftKey) dialog.close(); });
        dialog.querySelector('.close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // the page round it
    }

    function open() {
        if (results) { document.querySelector('.search-page .field').focus(); return; }
        if (!dialog) build();
        if (!dialog.open) dialog.showModal();
        field.focus();
        field.select();
        load().catch(() => {});
    }

    document.querySelector('.glass').addEventListener('click', (e) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open();
    });
    document.addEventListener('keydown', (e) => {
        const typing = e.target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName), key = e.key.toLowerCase();
        if (key === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey || key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open(); }
    });
})();
