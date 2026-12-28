/* Sets a page of a reader as a book: facing pages, the Sanskrit on the left and the English on
   the right, turned with the arrow keys, the wheel, a swipe or a press at the edge. A screen too
   narrow for two pages shows one, with the English under the Sanskrit. A commentary is set round
   its verse in smaller type, as in a glossed Bible or the Talmud.

   The text is the page's own, moved; only a commentary that is cut to fit its pages, and a text
   that runs over both pages, are copied. Columns do the paging: a "flow" is a text in columns the
   size of a page, and a page is a window on one of them. An "opening" is what two pages show at
   once. This runs before the first paint and after reader.js, so that what is to be shown is
   known before the text is measured. The build puts it on the pages of the books
   (scripts/book.mjs); without it they are plain pages. */
(() => {
    'use strict';
    const root = document.documentElement;
    if (!root.classList.contains('book')) return;
    if (!getComputedStyle(root).getPropertyValue('--stage')) { root.classList.remove('book'); return; } // book.css has not come
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const make = (cls, tag = 'div') => { const el = document.createElement(tag); el.className = cls; return el; };
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), two = matchMedia('(min-width: 760px)');
    const GAP = 40;       // between two columns of a flow
    const PIECE = [24000, 6000]; // letters of a long chapter that are set at a time, on one page and on two
    const main = $('main'), article = $('.reader-main'), menu = $('.jump select');
    const before = $('head link[rel="prev"]') || $('.pager a[rel="prev"]'), after = $('head link[rel="next"]') || $('.pager a[rel="next"]');

    let stage, store, book, winL, winR, runL, runR, count, says; // the furniture
    let kind, front = null, rows = [];                           // the text
    let flows = [], copies = [], cuts = [];                      // what has been made, to be taken away again
    let openings = [], view = openings, open = null, used = 0;   // the pages being made, and those there are to turn
    let waiting = [], earlier = [], work = null, edge = null;    // what is still to be set
    let cw, ch, size = '', later = 0;                            // a page's text: its width and height
    let at = 0, spot = null;                                     // where we are: the page, and the verse at its head

    /* ---- The text, taken apart into rows -------------------------------------------------
       A row is what stands side by side: `node`, which holds all of it and on one page is set as
       it is, and `twin`, which takes the English to the right-hand page. */

    function pair(node, english) {
        const twin = make(node.className + ' twin'), moved = $$(english, node);
        return { node, twin, moved: moved.map((el) => ({ el, home: el.parentNode, next: el.nextSibling })) };
    }

    function verse(node) {
        const r = pair(node, ':scope > .bv-en');
        if (r.moved.length) r.twin.append($('.bv-n', node).cloneNode(true)); // the English has the number too
        r.gloss = $(':scope > .bv-bh', node);
        // a long passage may run from page to page; a short one stays whole (book.css)
        const lines = $$('.sloka', node);
        node.classList.toggle('long', lines.reduce((n, el) => n + el.textContent.length, 0) > 240 || $$('.sloka br', node).length > 6);
        return r;
    }

    function read() {
        const picture = $('.frontis', main), title = $('header.title', main);
        if (title) front = { picture, title, words: [...title.children] };
        if (!article) {
            kind = 'contents';
            rows = [...main.children].filter((el) => ![picture, title, stage].includes(el)).map((node) => ({ node }));
            return;
        }
        if ($('.texts', article)) { // a verse of the Gītā, with its commentaries
            kind = 'gloss';
            const by = (s) => $$(s, article);
            rows = [{ sa: by('.verse'), en: by('.text:is([data-show="besant"], [data-show="aruna"])'), saNotes: by('.text:not([data-show="besant"], [data-show="aruna"], [data-show$="-en"])'), enNotes: by('.text[data-show$="-en"]') }];
            const head = $('.ch-head', article); // the heads of the pages say it; this is for those who do not see them
            head.classList.add('visually-hidden');
            main.prepend(head);
            return;
        }
        kind = 'verses';
        const head = $('.ch-head', article), notes = $('.tnotes', article);
        if (head) rows.push(Object.assign(pair(head, '.over, h1, .by-en'), { head: true }));
        for (const node of $$('.intro', article)) rows.push({ node, alone: true });
        for (const node of $('.bverses', article).children) rows.push(node.matches('.bv') ? verse(node) : pair(node, '.sec-en'));
        if (notes) rows.push(Object.assign(pair(notes, ':scope > *'), { notes: true }));
    }

    /* ---- Setting it ------------------------------------------------------------------------ */

    const on = (key) => { const box = document.getElementById('show-' + key); return !box || box.checked; };
    const shown = (el) => !!el && el.getClientRects().length > 0;
    // a page that is not open can still be found by the browser's own search, which then opens it
    const hide = (f) => f && f.setAttribute('hidden', 'until-found');
    const columns = (f) => Math.max(1, Math.round((f.scrollWidth + GAP) / (cw + GAP)));
    const copy = (el) => { copies.push(el); return el; };
    // what comes before the pages there are is put before them
    const put = (win, f) => win.insertBefore(f, edge && edge[+(win === winR)]);

    function flow(win, parts, cls = '') {
        const f = make('flow ' + cls);
        f.append(...parts.filter(Boolean));
        put(win, f);
        flows.push(f);
        return f;
    }

    // everything back where it was, so that it can be set again; what is waiting keeps a place
    // in the page, unseen, in its order
    function undo() {
        clearTimeout(later);
        for (const [el, twin] of cuts) twin.replaceWith(el);
        cuts = [];
        for (const r of rows) {
            for (const m of [...(r.moved || [])].reverse()) m.home.insertBefore(m.el, m.next);
            for (const el of [r.node, r.twin]) if (el) { el.style.minHeight = el.style.breakBefore = ''; el.classList.remove('runs', 'spilt'); }
        }
        if (front) {
            front.title.append(...front.words);
            store.append(...[front.picture, front.title].filter(Boolean));
        }
        for (const r of rows) {
            if (r.gloss) r.node.append(r.gloss);
            store.append(...[r.node].concat(r.sa, r.en, r.saNotes, r.enNotes).filter(Boolean));
            if (r.twin) r.twin.remove();
        }
        [...flows, ...copies].forEach((el) => el.remove());
        flows = [];
        copies = [];
        openings = view = [];
        waiting = [];
        earlier = [];
        work = edge = null;
        close();
    }

    /* A long chapter is set a little at a time, so that its first pages can be read while the rest
       is set. It begins with the piece that is asked for, which may be far into it, or its last.
       What follows comes next, and then what comes before, which is put before it when all of it
       is there. */
    const onward = () => openings === view && !!(work || waiting.length); // is there more after the last page there is?
    const prior = () => openings !== view || earlier.length > 0;          // …or before the first?
    const whole = () => !onward() && !prior();

    function pieces() {
        if (kind !== 'verses') return [rows];
        const all = [[]], bh = on('bh');
        let length = 0;
        for (const r of rows) {
            const last = all[all.length - 1], heading = last.length && !last[last.length - 1].node.matches('.bv');
            if (length > PIECE[+two.matches] && !heading) { all.push([]); length = 0; }
            all[all.length - 1].push(r);
            length += r.alone && !bh ? 0 : r.node.textContent.length - (r.gloss && !bh ? r.gloss.textContent.length : 0);
        }
        return all;
    }

    // `goal` is something in the text, or 'end'
    function start(goal) {
        undo();
        const win = two.matches ? winL : winR, pad = parseFloat(getComputedStyle(win).paddingLeft);
        cw = Math.floor(win.clientWidth - 2 * pad); // whole pixels, or the columns drift
        ch = Math.floor(win.clientHeight);
        stage.style.setProperty('--cw', cw + 'px');
        stage.style.setProperty('--ch', ch + 'px');
        size = innerWidth + 'x' + innerHeight;
        const all = pieces(), has = (piece) => piece.some((r) => r.node && r.node.contains(goal));
        const k = goal === 'end' ? all.length - 1 : goal ? Math.max(0, all.findIndex(has)) : 0;
        earlier = all.slice(0, k);
        waiting = all.slice(k);
        at = 0;
        later = setTimeout(rest, 60);
    }

    function* setting(piece) {
        const opens = front && piece[0] === rows[0] ? title() : [];
        if (!two.matches) single(piece, opens);
        else if (kind === 'gloss') yield* glossed(piece[0]);
        else if (kind === 'contents') contents(piece.map((r) => r.node), opens);
        else yield* facing(piece);
    }

    // sets what comes next, as far as the end of an opening, and says how many pages each one has
    function step() {
        const from = Math.max(0, openings.length - (open ? 1 : 0));
        if (open) for (const f of [open.l, open.r]) f.hidden = false; // it is filled further, and what is hidden has no size
        work = work || setting(waiting.shift());
        if (work.next().done) work = null;
        const more = work || waiting.length;
        if (!more) close();
        for (const o of openings.slice(from)) {
            o.cols = null;
            o.n = o.f ? Math.ceil(columns(o.f) / (o.run ? 2 : 1)) : Math.max(columns(o.l), columns(o.r));
            if (o.run && !o.r) twice(o);
            [o.f, o.l, o.r].forEach(hide);
        }
        if (more) return;
        if (openings !== view) {
            at += openings.reduce((n, o) => n + o.n, 0);
            openings = view = [...openings, ...view];
            edge = null;
        } else if (earlier.length) {
            edge = [winL.firstChild, winR.firstChild];
            openings = [];
            waiting = earlier;
            earlier = [];
        }
    }

    function rest() {
        if (whole()) return;
        if (!root.dataset.turn) step(); // a leaf that is turning is not held up
        if (whole()) paint(); else later = setTimeout(rest, 20);
    }

    const holds = (o, f) => !!f && (o.f === f || o.l === f || o.r === f);
    const there = (el) => { const f = el.closest('.flow'); return view.some((o) => holds(o, f)); };

    // what is asked for and is not set yet: the text is set again, from there
    function bring(el) {
        if (there(el)) return;
        start(el);
        const n = waiting.length; // (the end of a piece may go over to the next)
        while (onward() && !there(el) && waiting.length > n - 3) step();
    }

    function toStart() {
        if (prior()) start();
        at = 0;
    }

    function toEnd() {
        if (onward()) start('end');
        while (onward()) step();
        at = total() - 1;
    }

    // to the page before the first there is, while what comes before is not set
    function back() {
        const next = view.flatMap((o) => o.rows || [])[0], last = rows[rows.indexOf(next) - 1];
        if (!next || !last) { toStart(); return; }
        bring(last.node);
        while (onward() && !there(next.node)) step();
        show(next.node, true);
        const { o, page } = place(at);
        if (at && onPage(o, page)[0] === next) at--;
    }

    function layout() {
        const keep = spot, from = at, last = !onward() && at === total() - 1;
        let past = keep && show(keep, true) ? from - at : 0; // pages into a long passage
        undo();
        const kept = keep && main.contains(keep); // it may have been a copy
        if (last && from && (past > 0 || !kept)) {
            start();
            toEnd();
        } else if (kept) {
            show(keep, true);
            for (; past > 0; past--, at++) {
                while (onward() && at >= total() - 1) step();
                if (at >= total() - 1) break;
                const { o, page } = place(at + 1);
                if (!onPage(o, page).some((r) => r.node.contains(keep))) break;
            }
        } else {
            start();
            while (onward() && total() <= from) step();
            at = Math.min(from, total() - 1);
        }
        paint();
    }

    /* The picture on the left and the title on the right; where there is one page, the picture with
       the names, and the rest of the title at the head of the next. A part of a book has no picture:
       its title faces its contents. Returns what of the title goes before the text. */
    function title() {
        const { picture, title: whole, words } = front, page = (...parts) => { const el = copy(make('title-page')); el.append(...parts); return el; };
        if (!picture) return [two.matches ? page(whole) : whole];
        // the picture has the height that the words under it leave
        const fit = (p) => {
            const img = $('img', p);
            img.style.display = 'none';
            p.style.height = 'auto';
            const under = p.getBoundingClientRect().height;
            img.style.display = p.style.height = '';
            p.style.setProperty('--under', Math.ceil(under) + 14 + 'px');
        };
        if (two.matches) {
            const left = page(picture);
            openings.push({ l: flow(winL, [left]), r: flow(winR, [page(whole)]), head: true });
            fit(left);
            return [];
        }
        const names = copy(make('title')), more = copy(make('title')), name = (el) => el.matches('.title-sa, .over, h1');
        names.append(...words.filter(name));
        more.append(...words.filter((el) => !name(el)));
        const all = page(picture, names);
        openings.push({ f: flow(winR, [all]), head: true });
        fit(all);
        return [more];
    }

    // one page: each verse with everything under it, one after another
    function single(piece, opens) {
        const parts = kind === 'gloss' ? piece[0].sa.concat(piece[0].en, piece[0].enNotes, piece[0].saNotes) : piece.map((r) => r.node);
        const f = flow(winR, [...opens, ...parts], 'single');
        openings.push({ f, rows: kind === 'verses' ? piece : null });
        carry(f, piece, 1);
    }

    // one text over the pages one after another, left then right
    function run(parts, cls, piece) {
        const f = flow(winL, parts, cls);
        openings.push({ f, run: true, rows: piece });
        if (piece) carry(f, piece, 2);
    }

    // a short list of contents goes under the title; one that does not fill both pages ends on each
    // at the same height
    function contents(parts, opens) {
        const under = openings.length && $('.title-page', openings[0].r);
        if (under) {
            const list = copy(make('contents'));
            list.append(...parts);
            under.append(list);
            if (under.firstChild.offsetHeight + list.offsetHeight < 0.92 * ch) return;
            list.remove();
        }
        run([...opens, ...parts], 'contents');
        const { f } = openings[openings.length - 1];
        if (opens.length || columns(f) > 2) return;
        let lo = 0, hi = ch;
        while (hi - lo > 6) {
            const mid = (lo + hi) >> 1;
            f.style.height = mid + 'px';
            if (columns(f) > 2) lo = mid; else hi = mid;
        }
        f.style.height = hi + 'px';
    }

    // the last page of a piece is not left half empty: what begins at the head of a page near its
    // end goes over to the next piece
    function carry(f, piece, every) {
        if (!waiting.length) return;
        const home = f.getBoundingClientRect();
        for (let i = piece.length - 1; i > piece.length / 2; i--) {
            const box = piece[i].node.getClientRects()[0];
            if (!box || box.top - home.top > 4 || Math.round((box.left - home.left) / (cw + GAP)) % every) continue;
            const over = piece.splice(i);
            store.append(...over.map((r) => r.node));
            waiting[0].unshift(...over);
            return;
        }
    }

    // a text that runs across both pages needs its double for the right-hand one
    function twice(o) {
        o.r = copy(o.f.cloneNode(true));
        o.r.classList.add('double');
        o.r.setAttribute('aria-hidden', 'true');
        for (const el of $$('[id]', o.r)) el.removeAttribute('id');
        for (const el of $$('a', o.r)) el.tabIndex = -1;
        put(winR, o.r);
    }

    /* ---- Two pages: verses side by side, as many as fit, then the next opening --------------- */

    function begin() {
        open = { l: flow(winL, []), r: flow(winR, []), rows: [], parts: [], few: [] };
        openings.push(open);
        used = 0;
    }
    // a few lines have been set on the left alone (pour): if nothing has come on the page facing, they are divided
    function close() {
        const facing = open && open.r;
        if (facing && facing.isConnected) while (open.few.length && !$$('p, h1, h2', facing).some(shown)) open.few.shift()();
        open = null;
        used = 0;
    }

    function* facing(piece) {
        // with only one language chosen there is nothing to set side by side: it fills both pages
        const english = piece.some((r) => r.moved && r.moved.some((m) => m.el.matches('.bv-en') && on(m.el.dataset.show)));
        if (!english || !(on('sa') || on('iast') || $('#show-anvaya:checked'))) {
            close();
            run(piece.map((r) => r.node), 'single spread', piece);
            return;
        }
        // how tall each is, in the place it will have
        const L = copy(make('flow measure')), R = copy(make('flow measure'));
        for (const r of piece) {
            if (r.gloss) r.gloss.remove();
            for (const m of r.moved || []) r.twin.append(m.el);
            r.said = r.alone ? r.node : r.gloss && on('bh') ? r.gloss : null;
            r.long = false;
            if (r.alone) continue;
            r.l = r.said ? core('core-l', r.node) : r.node;
            r.r = r.said ? core('core-r', r.twin) : r.twin;
            L.append(r.l);
            R.append(r.r);
        }
        winL.append(L);
        winR.append(R);
        const tall = (...els) => Math.ceil(Math.max(...els.map((el) => el.getBoundingClientRect().height)));
        for (const r of piece) {
            r.h = r.alone ? 0 : tall(r.l, r.r);
            if (!r.said || r.h <= 0.7 * ch) continue;
            r.long = true; // too tall to have anything round it: what is said of it comes after
            L.append(r.node);
            R.append(r.twin);
            r.h = r.alone ? 0 : tall(r.node, r.twin);
        }
        // how much room it must have to begin on a page
        const least = (i) => {
            const r = piece[i], under = piece[i + 1];
            if (r.said && !r.long) return Math.min(ch, r.h + 0.12 * ch);
            return r.node.matches('.bv') || !under ? r.h : r.h + Math.min(0.4 * ch, least(i + 1));
        };
        const needs = piece.map((r, i) => least(i));
        for (const [i, r] of piece.entries()) {
            if (r.alone ? !on('bh') : !r.h) { store.append(r.node); continue; } // nothing of it is to be seen
            const room = ch - used, bare = open && open.rows.every((x) => !x.node.matches('.bv, .intro'));
            // what is taller than the room there is goes on to the next opening, unless that would
            // leave half of this one empty
            if (open && needs[i] > room && !(r.h > 0.5 * ch && room > 0.3 * ch || bare && room > 0.4 * ch)) { close(); yield; }
            if (r.said && !r.long) { yield* pour(r.said, r); continue; }
            yield* stand(r);
            if (r.said) yield* pour(r.said, r, true);
        }
        L.remove();
        R.remove();
    }

    const core = (cls, ...els) => { const c = copy(make('core ' + cls)); c.append(...els); return c; };

    function* stand(r) {
        if (!open) begin();
        const room = ch - used;
        open.rows.push(r);
        if (r.head) open.head = true;
        const pages = r.notes && !open.rows[1] ? [r.twin, r.node] : [r.node, r.twin]; // notes with nothing before them begin on the left
        open.l.append(pages[0]);
        open.r.append(pages[1]);
        if (r.h > room) {
            runs(r);
            const rest = spill(r);
            if (!rest) { level(); return; }
            close();
            yield;
            yield* pour(rest, r, true);
            rest.remove();
            return;
        }
        r.node.style.minHeight = r.twin.style.minHeight = r.h + 'px';
        used += r.h;
    }

    // a verse that runs on to another page begins on the same one as its English
    function runs(r) {
        r.node.classList.add('runs');
        const sides = [[r.node, open.l], [r.twin, open.r]].map(([el, f]) => {
            const home = f.getBoundingClientRect().left, col = (x) => Math.round((x.getClientRects()[0].left - home) / (cw + GAP));
            const text = $$('p:not(.bv-n), h1, li', el).find(shown);
            return { el, from: shown(el) ? col(el) : 0, text: text ? col(text) : 0 };
        });
        const col = Math.max(...sides.map((s) => s.text));
        for (const s of sides) if (s.from < col) s.el.style.breakBefore = 'column';
    }

    // when one side of a long passage has ended, what is left of the other is set on its own, over both
    // pages if it is long (pour), so that neither is empty: returns that. What is cut is a copy. (Verses under one passage of
    // English stay as they are: each of them can be linked to.)
    function spill(r) {
        const sides = [r.node, r.twin].map((el) => [el, el.closest('.flow')]), n = Math.min(...sides.map(([, f]) => columns(f)));
        const [side, f] = sides.find((s) => columns(s[1]) > n) || [], texts = side ? $$(':scope > :is(.bv-sa, .bv-en)', side) : [];
        if (texts.length !== 1 || $('.bv-part', side)) return null;
        const [text] = texts, here = copy(text.cloneNode(true));
        text.replaceWith(here);
        store.append(text);
        cuts.push([text, here]);
        const over = cut(here, f.getBoundingClientRect().left + n * (cw + GAP) - GAP / 2);
        if (!over) return null;
        const rest = text.cloneNode(false);
        rest.classList.add('spill');
        if (side.matches('.prose')) rest.classList.add('prose');
        rest.append(...over.childNodes);
        side.classList.add('spilt');
        return rest;
    }

    // after a verse that ran on to another page, the shorter of its two sides is filled out, so
    // that what comes next stands level under it
    function level() {
        const ends = [open.l, open.r].map((f) => {
            const last = [...f.children].filter(shown).pop(), home = f.getBoundingClientRect(), b = last && [...last.getClientRects()].pop();
            return { f, col: b ? Math.round((b.left - home.left) / (cw + GAP)) : 0, y: b ? b.bottom - home.top : 0 };
        });
        const col = Math.max(...ends.map((e) => e.col));
        used = Math.ceil(Math.max(...ends.map((e) => (e.col === col ? e.y : 0))));
        for (const e of ends) {
            const fill = (h, fresh) => { const pad = copy(make('pad')); pad.style.height = h + 'px'; if (fresh) pad.style.breakBefore = 'column'; e.f.append(pad); };
            if (e.col === col) { if (used - e.y >= 1) fill(used - e.y); continue; }
            for (let c = e.col + 1; c <= col; c++) fill(c === col ? used : 1, true);
        }
    }

    /* A commentary: round its verse on the left page, then round the English on the right, and on
       to the next opening until it ends, there as low on the one page as on the other. Copies of it
       are set, cut where each page ends; `text` itself waits in the store. */
    function* pour(text, r, bare) {
        let rest = text.cloneNode(true), l = !bare && r.l, rr = !bare && r.r, least = bare || !r.h ? 0 : r.h;
        while (rest) {
            if (!open) begin();
            if (!open.rows.includes(r)) open.rows.push(r);
            const room = ch - used, from = rest;
            const parts = [[open.l, l], [open.r, rr]].map(([f, verse]) => { const p = copy(make('part')); if (verse) p.append(verse); f.append(p); return p; });
            open.parts.push(...parts.map((el) => ({ r, el })));
            // sets what goes on both pages when they are this tall, and returns what does not
            const set = (h) => {
                let over = from.cloneNode(true);
                for (const p of parts) {
                    p.style.height = h + 'px';
                    for (const old of p.querySelectorAll(':scope > .said')) old.remove();
                    if (over) over = fill(p, over);
                }
                return over;
            };
            rest = set(room);
            if (rest && rest.textContent.length < 240) { // a few lines too many are not given pages of their own: all is set a little closer
                const closer = (yes) => { for (const p of parts) p.classList.toggle('snug', yes); return set(room); };
                rest = closer(true) && closer(false);
            }
            if (!rest) {
                const foot = (p) => { const range = document.createRange(); range.selectNodeContents(p); return Math.max(0, Math.ceil(range.getBoundingClientRect().bottom - p.getBoundingClientRect().top)); };
                const both = foot(parts[0]) + foot(parts[1]), few = both < (text.matches('.bv-sa') ? 0.5 : 0.1) * ch, tall = least;
                const divide = (to) => {
                    let h = Math.min(room, Math.max(tall, to));
                    while (set(h) && h < room) h = Math.min(room, h + 12);
                    h = Math.min(room, Math.max(tall, ...parts.map(foot)) + 14);
                    for (const p of parts) p.style.height = h + 'px';
                    return h;
                };
                // (a few lines stay together, on the left, and more of them where it is the Sanskrit)
                used += divide(few ? both : Math.ceil(both / 2));
                if (few) open.few.push(() => divide(Math.ceil(both / 2)));
            } else close();
            l = rr = null;
            least = 0;
            if (rest) yield;
        }
        store.append(text);
    }

    // sets a text in a part of a page as far as it goes, and returns the rest of it
    function fill(part, text) {
        const here = text.cloneNode(false), edge = part.getBoundingClientRect().left + cw + GAP / 2;
        here.classList.add('said');
        part.append(here);
        while (text.firstElementChild) {
            here.append(text.firstElementChild);
            if (part.scrollWidth <= cw + 2) continue;
            const over = cut(here, edge);
            if (!over) continue;
            text.prepend(over);
            break;
        }
        return text.firstElementChild ? text : null;
    }

    // takes out of a text what goes past the edge of its page, and returns it
    function cut(text, edge) {
        const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), range = document.createRange();
        for (let node; (node = walk.nextNode());) {
            if (!node.data.trim()) continue;
            range.selectNodeContents(node);
            const boxes = range.getClientRects();
            if (!boxes.length || boxes[boxes.length - 1].right < edge) continue;
            let lo = 0, hi = node.length - 1;
            while (lo < hi) { // the first letter past it
                const mid = (lo + hi) >> 1;
                range.setStart(node, mid);
                range.setEnd(node, mid + 1);
                const b = range.getClientRects()[0];
                if (b && b.left >= edge) hi = mid; else lo = mid + 1;
            }
            while (lo > 0 && !/\s/.test(node.data[lo - 1])) lo--;
            range.setStart(node, lo);
            range.setEnd(text, text.childNodes.length);
            const over = range.extractContents();
            for (const el of $$(':not(br)', text).reverse()) if (!el.textContent.trim()) el.remove();
            return over;
        }
        return null;
    }

    // The Gītā's verse with its commentaries: Sanskrit round the Sanskrit, English round the
    // English. Whatever is chosen, both pages are used, and the left is never the empty one.
    function* glossed(r) {
        const of = (key) => r[key].filter((el) => on(el.dataset.show)), [sa, en, saNotes, enNotes] = ['sa', 'en', 'saNotes', 'enNotes'].map(of);
        const texts = [...sa, ...en], notes = [...saNotes, ...enNotes];
        if (!notes.length) { // text by itself stands in the middle, both pages from the same line
            const sides = sa.length && en.length ? [sa, en] : [texts.slice(0, 1), texts.slice(1)];
            const pages = sides.map((els, i) => flow(i ? winR : winL, els, 'bare'));
            const tall = Math.max(...pages.map((f) => (f.lastChild ? f.lastChild.getBoundingClientRect().bottom - f.getBoundingClientRect().top : 0)));
            for (const f of pages) f.style.paddingTop = Math.max(0, Math.floor((ch - tall) * 0.4)) + 'px';
            openings.push({ l: pages[0], r: pages[1] });
            return;
        }
        // these are copies as well: they may be cut where a page ends
        store.append(...texts);
        const dup = (els) => els.map((el) => copy(el.cloneNode(true)));
        const left = sa.length ? core('core-l', ...dup(sa)) : null, right = en.length ? core('core-r', ...dup(en)) : null;
        const text = make('text-of-notes'), row = { node: text, l: left || right, r: left && right, h: 0 };
        if (saNotes.length && enNotes.length) {
            const l = flow(winL, [left, ...saNotes], 'glossed'), r = flow(winR, [right, ...enNotes], 'glossed'), sides = [l, r];
            openings.push({ l, r });
            // a few lines too many for the last page are not given one of their own: all is set a little closer
            const most = Math.max(...sides.map(columns)), low = (f) => { const b = [...f.lastChild.getClientRects()].pop(); return b ? b.bottom - f.getBoundingClientRect().top : 0; };
            if (most > 1 && Math.max(...sides.filter((f) => columns(f) === most).map(low)) < 0.16 * ch) {
                for (const f of sides) f.classList.add('snug');
                if (Math.max(...sides.map(columns)) === most) for (const f of sides) f.classList.remove('snug');
            }
            const n = Math.min(...sides.map(columns));
            const [f, rest] = columns(l) > n ? [l, saNotes] : [r, enNotes];
            if (columns(f) === n) return;
            // when the one has ended, the rest of the other runs over both pages; what is cut is a copy
            store.append(...rest);
            f.append(...rest.map((el) => el.cloneNode(true)));
            text.append(cut(f, f.getBoundingClientRect().left + n * (cw + GAP) - GAP / 2) || '');
            yield* pour(text, row, true);
            text.remove();
            return;
        }
        for (const el of notes) text.append(el.cloneNode(true));
        const L = flow(winL, [row.l], 'measure'), R = flow(winR, [row.r], 'measure');
        row.h = Math.max(...[row.l, row.r].map((el) => (el ? el.offsetHeight : 0)));
        yield* pour(text, row);
        text.remove();
        L.remove();
        R.remove();
    }

    /* ---- Where we are ------------------------------------------------------------------------- */

    const total = () => view.reduce((sum, o) => sum + o.n, 0);

    function place(i) {
        for (const o of view) {
            if (i < o.n) return { o, page: i };
            i -= o.n;
        }
        const last = view[view.length - 1];
        return { o: last, page: last.n - 1 };
    }

    // the first and the last column of its flow that a thing is in
    function reach(el, f) {
        const off = f.hidden;
        f.hidden = false; // (as the page loads, this may be when the browser moves the text to the verse in the address)
        const home = f.getBoundingClientRect(), boxes = [...el.getClientRects()].map((b) => Math.max(0, Math.floor((b.left - home.left + 1) / (cw + GAP))));
        if (off) hide(f);
        return boxes.length ? [boxes[0], boxes[boxes.length - 1]] : [0, 0];
    }

    /** Turns to the page a thing is on. Returns whether it is in the book. */
    function show(el, still) {
        if (!el || !main.contains(el)) return false;
        const far = !there(el); // then there is no page to turn from
        if (far) bring(el);
        const f = el.closest('.flow');
        let i = 0;
        for (const o of view) {
            if (holds(o, f)) {
                const [col] = reach(el, f);
                winL.scrollLeft = winR.scrollLeft = 0; // the browser may have moved the text to it already
                i += Math.min(o.n - 1, o.run ? col >> 1 : col);
                if (still || far) at = i; else if (i !== at) go(i);
                if (far && !still) paint();
                return true;
            }
            i += o.n;
        }
        return false;
    }

    // the rows that are on the open pages, whole or in part
    function onPage(o, page) {
        const list = o.rows || [];
        if (o.n === 1 && !o.f) return list;
        o.cols = o.cols || new Map(list.map((r) => {
            // the verse, its English, and what there is here of its commentary
            const all = [r.node, r.twin, ...(o.parts || []).filter((p) => p.r === r).map((p) => p.el)].filter(Boolean);
            const cols = all.map((el) => [el, el.closest('.flow')]).filter(([, f]) => holds(o, f)).flatMap(([el, f]) => reach(el, f));
            return [r, cols.length ? [Math.min(...cols), Math.max(...cols)] : [0, 0]];
        }));
        const from = o.run ? 2 * page : page, to = o.run ? from + 1 : page;
        return list.filter((r) => { const c = o.cols.get(r); return c && c[0] <= to && c[1] >= from; });
    }

    const verses = (o, page) => onPage(o, page).filter((r) => r.node.matches('.bv'));
    const idOf = (node) => node.id || ($('.bv-part', node) || node).id;
    const nagari = (s) => s.replace(/\d/g, (d) => String.fromCharCode(0x966 + +d));
    let lit = null, link = '', begun = false;
    let entries = []; // the rows of a list of contents, by which its pages are found again
    let named = ''; // the verse in the address, once it has been turned to

    function paint() {
        while (onward() && at >= total() - 1) step(); // the last opening there is may not be full yet
        const { o, page } = place(at);
        if (lit && lit !== o) [lit.f, lit.l, lit.r].forEach(hide);
        lit = o;
        const set = (f, col) => { if (f) { f.hidden = false; f.style.transform = col ? `translateX(${-col * (cw + GAP)}px)` : ''; } };
        set(o.f || o.l, o.run ? page * 2 : page);
        if (o.r) set(o.r, o.run ? page * 2 + 1 : page);

        const list = verses(o, page), marked = list.find((r) => $('.here', r.node) || r.node.matches('.here'));
        const verse = marked || list.find((r) => !o.cols || o.cols.get(r)[0] >= (o.run ? 2 * page : page)) || list[0];
        spot = marked ? marked.node : !at && !prior() ? null : verse ? verse.node : first(o, page);
        heads(o, page, list);
        tally(verse);
        remember(marked);
        if (at >= total() - 2 && !onward()) ahead(after);
        if (!at && !prior()) ahead(before);
    }

    // on a page with no verses, the first thing that begins there
    function first(o, page) {
        const f = o.l || o.f, col = o.run ? 2 * page : page;
        return $$('li, h2, .text, p', f).find((el) => shown(el) && reach(el, f)[0] >= col) || null;
    }

    // what is on the open pages: "विष्णुपुराणम् १.१.१–५" and "Viṣṇu Purāṇa 1.1.1–5"; nothing over a title
    function heads(o, page, list) {
        const name = article && !(o.head && !page) && !(o.rows && o.rows[0] && o.rows[0].head && !page) ? article.dataset : null;
        const ref = name && name.ref || '', digits = /\d$/.test(ref) || !ref;
        const numbers = list.map((r) => $('.bv-n', r.node).textContent.trim()).filter((n) => /^\d/.test(n));
        const span = numbers.length ? [numbers[0].split('–')[0], numbers[numbers.length - 1].split('–').pop()].filter((n, i, a) => !i || n !== a[0]).join('–') : '';
        const where = [ref, digits && span].filter(Boolean).join('.');
        runR.textContent = name ? `${name.book} ${where}`.trim() : '';
        runL.textContent = name ? `${name.sa} ${/^[\d.–]+$/.test(where) ? nagari(where) : ''}`.trim() : '';
        const unit = menu ? menu.closest('.jump').textContent.trim().split(/\s/)[0] : '';
        says.textContent = [span && unit && !menu.dataset.count ? unit + (span.includes('–') ? 's ' : ' ') + span.replace('–', ' to ') : '', whole() && `page ${at + 1} of ${total()}`].filter(Boolean).join(', ');
    }

    // how far through, once it is known how many pages there are; and the menu goes along
    function tally(verse) {
        const n = total(), read = whole() ? at / (n - 1) : rows.indexOf(verse) / (rows.length - 1); // (till then by the verse)
        count.textContent = whole() ? `${at + 1} / ${n}` : prior() ? '' : at + 1;
        stage.style.setProperty('--read', n < 2 ? 0.5 : Math.max(0, read) || 0);
        $('.turn.prev', stage).disabled = !at && !prior() && !before;
        $('.turn.next', stage).disabled = at === n - 1 && !onward() && !after;
        if (menu && verse && document.activeElement !== menu) menu.value = '#' + idOf($('.here', verse.node) || verse.node);
    }

    // the verse at the head of the page (in a list of contents the row) is kept for a refresh, or for
    // coming back; the address names a verse only while it is on the page
    function remember(marked) {
        if (!begun) return;
        const verses = kind === 'verses', row = entries.indexOf(spot), id = spot && verses ? idOf(spot) : row > 0 ? String(row) : '', gone = verses && !marked && named && location.hash === named;
        if (id === link && !gone) return;
        link = id;
        if (gone) { named = ''; for (const el of $$('.here', main)) el.classList.remove('here'); }
        try { history.replaceState({ spot: id }, '', gone ? location.pathname + location.search : undefined); } catch (e) { /* too many turns at once */ }
    }

    const asked = {};
    function ahead(link) {
        if (!link || asked[link.href]) return;
        asked[link.href] = true;
        const hint = make('', 'link');
        hint.rel = 'prefetch';
        hint.href = link.href;
        document.head.append(hint);
    }

    /* ---- Turning ------------------------------------------------------------------------------ */

    let laying = false; // a leaf that was let go is on its way back

    function turn(by) {
        if (laying) leaf.clear();
        const to = at + by, way = by > 0 ? 'next' : 'prev';
        dispatchEvent(new CustomEvent('bookturn'));
        if (to >= 0 && to < total()) { go(to); return; }
        if (to < 0 && prior()) { go(back, 'prev'); return; }
        const file = by > 0 ? after : before;
        if (!file) return;
        root.dataset.turn = way;
        if (window.leaf && !calm.matches) { leaf.clear(); leaf.keep(book, two.matches); }
        try { sessionStorage.turn = way; } catch (e) { /* it opens at its first page */ }
        location.href = file.href;
    }

    /** Turns to a page of this chapter: its number, or a function that goes there. With `held` it
        returns the leaf, to be moved by hand. */
    function go(to, way = to > at ? 'next' : 'prev', held = false) {
        const was = window.leaf && !calm.matches ? leaf.picture(book, two.matches) : null;
        if (to.call) to(); else at = to; // at once, so that a second press goes on from there
        paint();
        return was ? lift(way, was, held) : null;
    }
    function lift(way, was, held) {
        root.dataset.turn = way;
        return leaf.turn(book, way, was, leaf.picture(book, two.matches), () => { delete root.dataset.turn; }, held);
    }

    function furnish() {
        stage = make('stage');
        stage.innerHTML = '<button class="turn prev" type="button" aria-label="Page before"></button><div class="boards"><div class="pg pg-l"><p class="rh" lang="sa" aria-hidden="true"></p><div class="win"></div></div><div class="pg pg-r"><p class="rh" aria-hidden="true"></p><p class="fo" aria-hidden="true"></p><div class="win"></div></div></div><button class="turn next" type="button" aria-label="Page after"></button><p class="says visually-hidden" aria-live="polite"></p>';
        store = make('store');
        store.hidden = true;
        stage.append(store);
        main.append(stage);
        book = $('.boards', stage);
        [winL, winR] = $$('.win', stage);
        [runL, runR] = $$('.rh', stage);
        count = $('.fo', stage);
        says = $('.says', stage);
        $('.turn.prev', stage).addEventListener('click', () => turn(-1));
        $('.turn.next', stage).addEventListener('click', () => turn(1));
    }

    function listen() {
        document.addEventListener('keydown', (event) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const t = event.target;
            if (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.closest && t.closest('dialog, .show-form')) return;
            const k = event.key, press = /^(BUTTON|A|SUMMARY)$/.test(t.tagName);
            const by = k === 'ArrowRight' || k === 'PageDown' || k === ' ' && !press && !event.shiftKey ? 1 : k === 'ArrowLeft' || k === 'PageUp' || k === ' ' && !press ? -1 : 0;
            const first = k === 'Home' && (at || prior()), last = k === 'End' && (at < total() - 1 || onward());
            if (!by && !first && !last) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (by) turn(by); else go(first ? toStart : toEnd, first ? 'prev' : 'next');
        }, true);

        // a swipe, or a press on the outer edge of a page; under a finger the leaf goes where the
        // finger goes. A page made larger with two fingers is only moved about
        let from = null, held = null;
        const close = () => !window.visualViewport || visualViewport.scale < 1.05;
        stage.addEventListener('pointerdown', (e) => { if (!held) from = e.isPrimary && close() ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; });
        stage.addEventListener('pointermove', (e) => {
            if (!e.isPrimary || !from || e.pointerType === 'mouse' || calm.matches || !window.leaf) return;
            const dx = e.clientX - from.x, dy = e.clientY - from.y;
            if (!held) {
                if (Math.abs(dx) < 12 || Math.abs(dx) < 1.6 * Math.abs(dy) || String(getSelection())) return;
                const by = dx < 0 ? 1 : -1;
                if (at + by < 0 || at + by >= total()) return; // another chapter: when it is let go
                dispatchEvent(new CustomEvent('bookturn'));
                held = { by, x: e.clientX, now: e.clientX, last: 0, far: 0, when: 0, leaf: go(at + by, undefined, true) };
            }
            held.last = e.clientX - held.now;
            held.now = e.clientX;
            held.when = e.timeStamp;
            held.far = held.leaf.move((held.x - e.clientX) * held.by);
        });
        const letGo = (over) => {
            const h = held;
            held = from = null;
            if (over) { h.leaf.drop(true); return; }
            // laid back where it was: the page under it is the old one again once it is down
            laying = true;
            h.leaf.drop(false, () => { laying = false; at -= h.by; paint(); });
        };
        stage.addEventListener('pointercancel', () => { if (held) letGo(false); from = null; });
        stage.addEventListener('pointerup', (e) => {
            if (held) {
                if (e.timeStamp - held.when > 80) held.last = 0; // it was held still, not flicked
                letGo(held.last * held.by < 1 && (held.far > 0.35 || held.last * held.by < -1));
                return;
            }
            if (!from) return;
            const dx = e.clientX - from.x, dy = e.clientY - from.y, quick = Date.now() - from.t < 700;
            from = null;
            if (e.pointerType !== 'mouse' && quick && Math.abs(dx) > 40 && Math.abs(dx) > 1.6 * Math.abs(dy)) { turn(dx < 0 ? 1 : -1); return; }
            if (Math.abs(dx) + Math.abs(dy) > 8 || !quick || String(getSelection()) || e.target.closest('a, button')) return;
            const box = book.getBoundingClientRect(), edge = Math.max(44, box.width * 0.08);
            if (e.clientX > box.right - edge) turn(1);
            else if (e.clientX < box.left + edge) turn(-1);
        });

        // a wheel turns one page for one push; what is left of the push that opened this chapter
        // does not count
        let rest = Date.now();
        stage.addEventListener('wheel', (e) => {
            if (e.ctrlKey) return;
            const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = Date.now();
            if (Math.abs(d) < 12) return;
            if (now - rest > 260) turn(d > 0 ? 1 : -1);
            rest = now;
        }, { passive: true });

        // the browser moves the text itself to show a link that has the focus, or something it has
        // found: the page is turned to there instead
        for (const win of [winL, winR]) {
            win.addEventListener('scroll', () => {
                const by = Math.round(win.scrollLeft / (cw + GAP));
                win.scrollLeft = 0;
                if (!by || location.hash && (location.hash !== named || document.fonts.status === 'loading')) return; // (goTo or layout comes next)
                at = Math.max(0, Math.min(total() - 1, at + (place(at).o.run ? Math.floor((by + (win === winR ? 1 : 0)) / 2) : by)));
                paint();
            });
            win.addEventListener('beforematch', (e) => { show(e.target, true); paint(); });
            // a link on the right-hand page of a text that runs over both is really in the left one
            win.addEventListener('focusin', (e) => {
                for (const el of $$('.ring', winR)) el.classList.remove('ring');
                const { o } = place(at), i = o.run ? $$('a', o.f).indexOf(e.target) : -1;
                if (i >= 0) $$('a', o.r)[i].classList.add('ring');
            });
        }

        const form = $('.show-form');
        if (form) form.addEventListener('change', layout);
        addEventListener('hashchange', () => goTo(true));
        let wait;
        addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (!stage.hidden && size !== innerWidth + 'x' + innerHeight) layout(); }, 120); });
    }

    /* The leaves are heard as they turn, in every book, until the reader says otherwise: with a tick in
       the panel "Show" of any chapter, which is there only where leaves do turn. */
    function voice() {
        if (!window.leaf || calm.matches) return;
        const KEY = 'vamsha-sound', form = $('.show-form'), set = make('sounds', 'fieldset');
        set.innerHTML = '<label><input type="checkbox" id="page-sound" checked> Sound of the pages</label>';
        const box = $('input', set);
        // what was said last, on whichever page
        const heed = () => {
            try { box.checked = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* private mode: it is not remembered */ }
            leaf.sound(box.checked, !!root.dataset.turn);
        };
        box.addEventListener('change', (event) => {
            event.stopPropagation(); // it is not one of the texts, which are set again when they change
            try { localStorage.setItem(KEY, box.checked ? 'on' : 'off'); } catch (e) { /* as above */ }
            leaf.sound(box.checked);
        });
        heed();
        addEventListener('pageshow', (event) => { if (event.persisted) heed(); });
        addEventListener('storage', (event) => { if (event.key === KEY) heed(); });
        if (form) form.append(set);
    }

    const fragment = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } }; // (a % by itself cannot be read)

    // the verse named in the address, marked on both pages
    function goTo(move) {
        for (const el of $$('.here', main)) el.classList.remove('here');
        named = location.hash;
        const el = location.hash.length > 1 && document.getElementById(fragment());
        if (!el || !main.contains(el)) return;
        const r = rows.find((x) => x.node && x.node.contains(el));
        if (r && r.node.matches('.bv')) for (const x of [el, r.node === el && r.twin]) if (x) x.classList.add('here');
        show(el, !move);
        paint();
    }

    // on paper it is the plain page
    addEventListener('beforeprint', () => {
        undo();
        root.classList.remove('book', 'set');
        stage.hidden = true;
        (article || main).prepend(...store.childNodes);
    });
    addEventListener('afterprint', () => {
        stage.hidden = false;
        root.classList.add('book', 'set');
        layout();
    });

    furnish();
    read();
    entries = kind === 'contents' ? $$('li, h2', main) : [];
    const saved = history.state && history.state.spot, kept = saved && (entries[saved] || document.getElementById(saved));
    start();
    begun = true;
    if (location.hash) goTo(false);
    else if (root.dataset.turn === 'prev') toEnd();
    else if (kept) show(kept, true);
    paint();
    listen();
    root.classList.add('set');
    // turned to from another chapter, whose last page comes with it
    const was = root.dataset.turn && window.leaf && !calm.matches && leaf.kept(book, two.matches);
    voice();
    if (was) lift(root.dataset.turn, was); else delete root.dataset.turn;
    // the browser may keep the page to come back to: it is not being turned any more
    addEventListener('pageshow', (event) => { if (event.persisted) delete root.dataset.turn; });
    // if you go to the library from here, it puts the book back on its shelf (shelf.js)
    for (const type of ['pageswap', 'pagehide']) addEventListener(type, () => {
        try { sessionStorage.left = JSON.stringify({ from: location.href, cloth: root.style.getPropertyValue('--cloth'), when: Date.now() }); } catch (e) { /* then it is there already */ }
    });
    // the letters themselves, once they have loaded, move the lines (and some are only asked for by what is shown later)
    document.fonts.addEventListener('loadingdone', () => { if (!stage.hidden) layout(); });
    window.book = { show, through: () => { while (!whole()) step(); paint(); } }; // for the tests
})();
