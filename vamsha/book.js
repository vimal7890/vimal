/* Sets a page of a reader as a book: facing pages, the Sanskrit on the left and the
   English on the right, turned with the arrow keys, a swipe or a press at the edge. A
   screen too narrow for two pages shows one, with the English under the Sanskrit. A
   commentary is set round its verse in smaller type, as in a glossed Bible or the Talmud.

   The text is the page's own, moved, never copied, except where one text runs across both
   pages. It comes after the page's other scripts, so that the choice of what to show is
   made before the text is measured. Columns do the paging: a "flow" is a text in columns the size of a page, and a
   page is a window on one of its columns. An "opening" is what two pages show at once.
   The build puts this script on the pages of the books (scripts/book.mjs); without it
   they are plain pages. */
(function () {
    'use strict';
    var root = document.documentElement;
    if (!root.classList.contains('book')) return;
    var $ = function (s, el) { return (el || document).querySelector(s); };
    var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
    var make = function (cls, tag) { var el = document.createElement(tag || 'div'); el.className = cls; return el; };
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var two = window.matchMedia('(min-width: 860px) and (min-height: 440px)');
    var main, stage, store, winL, winR, book, runL, runR, folL, folR, count;
    var rows = [], flows = [], openings = [], cores = [], split = [], at = 0, size = '', spot = null;
    var before, after, kind, front = null;

    /* ---- the text, taken apart into rows ---------------------------------------
       A row is what must stand side by side: {l, r} for the two pages, and the order
       its parts follow one another in where there is only one page. */
    function row(node, r, extra) { rows.push(Object.assign({ node: node, r: r || null }, extra)); }

    function verse(bv) {
        var r = make('bv bv-r'), n = $('.bv-n', bv), body = $('.bv-body', bv);
        r.moved = [];
        // a long passage may run from page to page; a short one stays whole (book.css)
        var text = $('.sloka', bv);
        bv.classList.toggle('long', !!text && (text.textContent.length > 240 || $$('br', text).length > 6));
        // the anvaya goes with the Sanskrit, before the English
        var anvaya = $('.bv-anvaya', bv), first = $('.bv-body > .bv-en', bv);
        if (anvaya && first) first.parentNode.insertBefore(anvaya, first);
        // the English goes to the right-hand page; `home` is where each part of it came from
        $$('.bv-body > .bv-en, [data-show="bh-en"]', bv).forEach(function (el) {
            if (el) r.moved.push({ el: el, home: el.parentNode, next: el.nextSibling });
        });
        var a = n && $('a', n);
        if (a) {
            // 1.1.18 is verse 18 here: the running head says which chapter
            var full = a.textContent, last = full.split('.').pop();
            a.dataset.n = /^\d/.test(last) ? last : full;
            if (last !== full && a.dataset.n === last) {
                a.title = full;
                a.textContent = last;
            }
            var num = make('bv-n', 'p');
            num.textContent = a.dataset.n;
            num.setAttribute('aria-hidden', 'true');
            if (r.moved.length) r.appendChild(num);
        }
        r.appendChild(make('bv-side'));
        bv.twin = r;
        r.twin = bv;
        return { r: r, gloss: $('[data-show="bh"]', bv), body: body };
    }

    function read() {
        var article = $('.reader-main'), picture = $('.frontis', main);
        // the book opens on a picture and its title
        if (picture) front = { picture: picture, words: $$('h1, .lede, .up-facts, .ch-sub, .ch-notes', main) };
        if (!article) { // a table of contents
            kind = 'contents';
            var title = front ? null : make('title-page');
            if (title) {
                $$('h1, .lede, .up-facts, .rm-facts', main).forEach(function (el) { title.appendChild(el); });
                rows.push({ node: title });
            }
            [].slice.call(main.children).forEach(function (el) {
                if (el !== title && !el.matches('.crumbs, .reader-bar, .pager, .stage') && !(front && (el === picture || front.words.indexOf(el) >= 0))) rows.push({ node: el });
            });
            return;
        }
        var texts = $('.texts', article);
        if (texts) { // a verse of the Gītā, with its commentaries
            kind = 'gloss';
            var by = function (s) { return $$(s, article); };
            rows.push({
                node: null,
                sa: by('.verse, .text[data-show="anvaya"]'),
                en: by('.text:is([data-show="besant"], [data-show="aruna"])'),
                saNotes: by('.text:has(> .comm[lang="sa"]), .text[data-show]:has(> .none):not([data-show$="-en"])'),
                enNotes: by('.text[data-show$="-en"]')
            });
            return;
        }
        kind = 'verses';
        var head = make('ch-head'), sub = make('ch-head ch-head-r');
        if (!front) {
            head.appendChild($('h1', article));
            $$('.ch-sub, .ch-notes, .hv-prelude', article).forEach(function (el) { sub.appendChild(el); });
            row(head, sub);
        }
        $$('.up-intro', article).forEach(function (el) { rows.push({ node: el, alone: true }); });
        [].slice.call($('.bverses', article).children).forEach(function (el) {
            if (el.classList.contains('bv')) { var v = verse(el); row(el, v.r, { gloss: v.gloss }); }
            else row(el, null);
        });
        row($('.bhp-credits', article) || make('none'), $('.tnotes', article));
    }

    /* ---- laying it out --------------------------------------------------------- */
    // a page that is not open can still be found by the browser's own search, which then opens it
    var hide = function (f) { if (f) f.setAttribute('hidden', 'until-found'); };
    var shown = function (el) { return !!el && el.getClientRects().length > 0; };

    function flow(parts, cls) {
        var f = make('flow' + (cls ? ' ' + cls : ''));
        parts.forEach(function (p) { if (p) f.appendChild(p); });
        flows.push(f);
        return f;
    }

    // put everything back where it was, so that it can be laid out again
    function undo() {
        rows.forEach(function (r) {
            if (r.r && r.r.moved) r.r.moved.forEach(function (m) { m.home.insertBefore(m.el, m.next); });
            if (r.gloss && r.node) r.node.appendChild(r.gloss);
        });
        cores.forEach(function (c) { c.remove(); });
        split.forEach(function (p) { p.normalize(); });
        cores = [];
        split = [];
        rows.forEach(function (r) { [r.node, r.r].forEach(function (el) { if (el) el.style.minHeight = ''; }); });
        // what is waiting to be laid out keeps a place in the page, unseen, in its order
        if (front) [front.picture].concat(front.words).forEach(function (el) { store.appendChild(el); });
        rows.forEach(function (r) { [r.node, r.r].concat(r.sa, r.en, r.saNotes, r.enNotes).forEach(function (el) { if (el) store.appendChild(el); }); });
        flows.forEach(function (f) { f.remove(); });
        flows = [];
        openings = [];
        clearTimeout(later);
        waiting = [];
    }

    // A long chapter is laid out a piece at a time, so that its first pages can be read while the
    // rest is set. A piece ends where a section does, if one ends soon enough.
    var waiting = [], later = 0, PIECE = 24000;
    var on = function (key) { var box = document.getElementById('show-' + key); return !box || box.checked; };
    function pieces() {
        if (kind !== 'verses') return [rows];
        var bh = on('bh'), all = [], piece = [], length = 0;
        var sizes = rows.map(function (r) { return r.alone && !bh ? 0 : r.node.textContent.length - (r.gloss && !bh ? r.gloss.textContent.length : 0); });
        if (sizes.reduce(function (a, b) { return a + b; }, 0) < 1.6 * PIECE) return [rows];
        rows.forEach(function (r, i) {
            var starts = r.node.matches('h2'), under = i && rows[i - 1].node.matches('h2, h3');
            if ((starts && length > PIECE) || (!under && length > 1.6 * PIECE)) { all.push(piece); piece = []; length = 0; }
            piece.push(r);
            length += sizes[i];
        });
        all.push(piece);
        return all;
    }

    // lays out the next piece, and says how many pages each of its openings has
    function next() {
        var from = openings.length, piece = waiting.shift(), opens = front && !from;
        if (opens) frontis();
        if (!two.matches) single(piece, opens ? front.words.slice(1) : []);
        else if (kind === 'gloss') glossed(piece[0]);
        else if (kind === 'contents') openings.push(run(flow(piece.map(function (r) { return r.node; }), 'contents')));
        else facing(piece);
        var fresh = openings.slice(from);
        fresh.forEach(function (o) {
            o.n = o.single ? columns(o.f) : o.run ? Math.ceil(columns(o.f) / 2) : Math.max(columns(o.l), columns(o.r));
        });
        fresh.forEach(function (o) { // a text across both pages needs its double for the right-hand one
            if (!o.run) return;
            o.r = o.f.cloneNode(true);
            o.r.classList.add('double');
            o.r.setAttribute('aria-hidden', 'true');
            $$('[id]', o.r).forEach(function (el) { el.removeAttribute('id'); });
            $$('a, summary', o.r).forEach(function (el) { el.tabIndex = -1; });
            winR.appendChild(o.r);
            flows.push(o.r);
        });
        fresh.forEach(function (o) { [o.f, o.l, o.r].forEach(hide); });
    }
    function rest() {
        if (!waiting.length) return;
        next();
        tally();
        later = setTimeout(rest, 20);
    }
    // all of it, or as far as something that is asked for
    function through(el) {
        if (!waiting.length) return;
        while (waiting.length && !(el && el.closest('.flow'))) next();
        tally();
    }

    var cw, ch, gap; // a page's text: its width, its height, and what lies between two columns
    var columns = function (f) { return Math.max(1, Math.round((f.scrollWidth + gap) / (cw + gap))); };

    // one text running over the pages one after another, left then right
    function run(f, info) {
        winL.appendChild(f);
        return Object.assign({ f: f, run: true }, info);
    }

    // the verse stands at the head of the right-hand page too: found by where the second column begins
    function placeRight(f, core) {
        var left = f.getBoundingClientRect().left + cw + gap / 2;
        var walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT), node, range = document.createRange();
        while ((node = walk.nextNode())) {
            if (!node.data.trim() || (node.parentNode.closest && node.parentNode.closest('.core'))) continue;
            range.selectNodeContents(node);
            var boxes = range.getClientRects();
            if (!boxes.length || boxes[boxes.length - 1].right < left) continue;
            var lo = 0, hi = node.data.length - 1;
            while (lo < hi) { // the first letter past the edge of the first page
                var mid = (lo + hi) >> 1;
                range.setStart(node, mid);
                range.setEnd(node, mid + 1);
                var b = range.getClientRects()[0];
                if (b && b.left >= left) hi = mid; else lo = mid + 1;
            }
            while (lo > 0 && !/\s/.test(node.data[lo - 1])) lo--;
            var rest = lo ? node.splitText(lo) : node;
            split.push(rest.parentNode);
            rest.parentNode.insertBefore(core, rest);
            return;
        }
        core.classList.add('brk'); // the commentary ends on the first page
        f.appendChild(core);
    }

    function layout() {
        var keep = spot;
        undo();
        waiting = pieces();
        var pair = two.matches;
        stage.classList.toggle('two', pair);
        // whole pixels, or the columns drift
        var win = pair ? winL : winR;
        cw = Math.floor(win.clientWidth);
        ch = Math.floor(win.clientHeight);
        gap = 40;
        stage.style.setProperty('--cw', cw + 'px');
        stage.style.setProperty('--ch', ch + 'px');
        size = window.innerWidth + 'x' + window.innerHeight;

        next();
        if (keep) show(keep, true); else at = Math.min(at, total() - 1);
        paint();
        if (waiting.length) later = setTimeout(rest, 60);
    }

    // the picture on the left and the title on the right, or the one over the other
    function frontis() {
        var page = function (parts) {
            var el = make('title-page front');
            parts.forEach(function (p) { el.appendChild(p); });
            return flow([el]);
        };
        if (!two.matches) {
            var f = page([front.picture, front.words[0]]);
            winR.appendChild(f);
            openings.push({ f: f, single: true, rows: [] });
            return;
        }
        var l = page([front.picture]), r = page(front.words);
        winL.appendChild(l);
        winR.appendChild(r);
        openings.push({ l: l, r: r, rows: [] });
    }

    // one page: each verse with everything under it, one after another
    function single(piece, parts) {
        piece.forEach(function (r) {
            if (kind === 'gloss') { parts = parts.concat(r.sa, r.en, r.enNotes, r.saNotes); return; }
            parts.push(r.node);
            if (r.r && !r.r.moved) parts.push(r.r);
        });
        var f = flow(parts, 'single');
        winR.appendChild(f);
        openings.push({ f: f, single: true, rows: kind === 'verses' ? piece : null });
    }

    function newCore(cls) { var c = make('core ' + cls); cores.push(c); return c; }

    // The Gītā's verse with a commentary round it: Sanskrit round the Sanskrit, English round the
    // English. Whatever is chosen, both pages are used, and the left is never the empty one.
    function glossed(r) {
        var all = r.sa.concat(r.en, r.saNotes, r.enNotes), probe = flow(all);
        winL.appendChild(probe);
        var there = all.filter(shown), of = function (els) { return els.filter(function (el) { return there.indexOf(el) >= 0; }); };
        var sa = of(r.sa), en = of(r.en), saNotes = of(r.saNotes), enNotes = of(r.enNotes);
        probe.remove();
        var texts = sa.concat(en), notes = saNotes.concat(enNotes);
        var core = function (els, cls) { var c = newCore(cls); els.forEach(function (el) { c.appendChild(el); }); return c; };
        var pages = function (l, r, cls) {
            var L = flow(l, cls || 'glossed'), R = flow(r, cls || 'glossed');
            winL.appendChild(L);
            winR.appendChild(R);
            openings.push({ l: L, r: R });
            return [L, R];
        };
        var level = function (l, r) { // text by itself stands in the middle, both pages from the same line
            var two = pages(l.length ? [core(l, 'core-l')] : [], r.length ? [core(r, 'core-r')] : [], 'bare');
            var tall = Math.max.apply(null, two.map(function (f) { return f.firstChild ? f.firstChild.offsetHeight : 0; }));
            two.forEach(function (f) { f.style.paddingTop = Math.max(0, Math.floor((ch - tall) * 0.4)) + 'px'; });
        };
        var beside = function (l, r) { // the one opposite the other, if there is room for that
            var two = pages(l, r);
            if (columns(two[0]) < 2 && columns(two[1]) < 2) return true;
            openings.pop();
            two.forEach(function (f) { f.remove(); });
            flows = flows.filter(function (f) { return two.indexOf(f) < 0; });
            return false;
        };
        if (!notes.length) {
            if (sa.length && en.length) level(sa, en); else level(texts.slice(0, 1), texts.slice(1));
        } else if (saNotes.length && enNotes.length) {
            pages((sa.length ? [core(sa, 'core-l')] : []).concat(saNotes), (en.length ? [core(en, 'core-r')] : []).concat(enNotes));
        } else if (!texts.length) {
            openings.push(run(flow(notes, 'glossed')));
        } else if (!sa.length || !en.length) {
            // one text and one commentary: a page for each, or the commentary round it and on
            if (!beside([core(texts, 'core-l whole')], notes)) openings.push(run(flow([core(texts, 'core-l')].concat(notes), 'glossed')));
        } else if (!(saNotes.length ? beside([core(sa, 'core-l')].concat(notes), [core(en, 'core-r whole')]) : beside([core(sa, 'core-l whole')], [core(en, 'core-r')].concat(notes)))) {
            var right = core(en, 'core-r'), f = flow([core(sa, 'core-l')].concat(notes), 'glossed');
            openings.push(run(f));
            placeRight(f, right);
        }
        // the texts not shown keep a place, for when they are
        var o = openings[openings.length - 1];
        all.forEach(function (el) { if (there.indexOf(el) < 0) (o.f || o.l).appendChild(el); });
    }

    // verses side by side: as many as fit on both pages, then the next opening
    function facing(rows) {
        // with only one language chosen there is nothing to set side by side: it fills both pages
        var beside = (on('sa') || on('iast') || $('#show-anvaya:checked')) && rows.some(function (r) { return r.r && r.r.moved && r.r.moved.some(function (m) { return on(m.el.dataset.show); }); });
        if (!beside) {
            var all = [];
            rows.forEach(function (r) { all.push(r.node); if (r.r && !r.r.moved) all.push(r.r); });
            openings.push(run(flow(all, 'single spread'), { rows: rows }));
            return;
        }
        rows.forEach(function (r) {
            if (r.r && r.r.moved) r.r.moved.forEach(function (m) { r.r.lastChild.appendChild(m.el); });
        });
        var L = flow(rows.map(function (r) { return r.node; }), 'measure'), R = flow(rows.map(function (r) { return r.r; }), 'measure');
        winL.appendChild(L);
        winR.appendChild(R);
        var sizes = rows.map(function (r) {
            return { l: r.node.offsetHeight - (shown(r.gloss) ? r.gloss.offsetHeight : 0), r: r.r ? r.r.offsetHeight : 0, gloss: shown(r.gloss), none: !r.node.offsetHeight && !(r.r && r.r.offsetHeight) };
        });
        L.remove(); R.remove();
        flows = flows.filter(function (f) { return f !== L && f !== R; });
        var group = null, used = 0, open = null;
        // what the group has so far, put on its two pages
        var put = function () {
            if (!open) {
                open = { l: flow([]), r: flow([]), n: 0 };
                winL.appendChild(open.l);
                winR.appendChild(open.r);
            }
            group.slice(open.n).forEach(function (r) { open.l.appendChild(r.node); if (r.r) open.r.appendChild(r.r); });
            open.n = group.length;
        };
        var close = function () {
            if (!group) return;
            put();
            openings.push({ l: open.l, r: open.r, rows: group });
            group = open = null;
            used = 0;
        };
        // After a verse that ran on to another page: the shorter of its two sides is filled out,
        // so that what comes next stands level under it.
        var level = function () {
            put();
            var ends = [open.l, open.r].map(function (f) {
                var last = [].filter.call(f.children, shown).pop(), home = f.getBoundingClientRect(), b = last && [].slice.call(last.getClientRects()).pop();
                return { f: f, col: b ? Math.round((b.left - home.left) / (cw + gap)) : 0, y: b ? b.bottom - home.top : 0 };
            });
            var col = Math.max(ends[0].col, ends[1].col);
            used = Math.ceil(Math.max.apply(null, ends.map(function (e) { return e.col === col ? e.y : 0; })));
            ends.forEach(function (e) {
                var fill = function (h, fresh) {
                    var pad = make('pad');
                    pad.style.height = h + 'px';
                    if (fresh) pad.style.breakBefore = 'column';
                    e.f.appendChild(pad);
                };
                if (e.col === col) { if (used - e.y >= 1) fill(used - e.y); return; }
                for (var c = e.col + 1; c <= col; c++) fill(c === col ? used : 1, true);
            });
        };
        // the chapter's title does not stand on a page by itself: what comes first goes under it
        var heading = function () {
            if (!group || !group[0].node.matches('.ch-head') || !group.every(function (r, i) { return !i || sizes[i].none; })) return null;
            var top = group[0];
            group = null;
            return top;
        };
        rows.forEach(function (r, i) {
            var s = sizes[i], h = Math.max(s.l, s.r);
            r.none = s.none;
            if (r.alone) { // an introduction in one language
                if (s.none) { (group = group || []).push(r); return; }
                var top = heading();
                close();
                openings.push(run(flow(top ? [top.node, top.r, r.node] : [r.node], 'prose'), { rows: [r] }));
                return;
            }
            if (s.gloss && h > 0.55 * ch) { // too long to be set round: the two pages of it, then the commentary by itself
                var gloss = flow([r.gloss], 'glossed');
                stand(r, i, s, h);
                close();
                openings.push(run(gloss, { rows: [r] }));
                return;
            }
            if (s.gloss) { // the verse, with its commentary round it on both pages
                // a heading alone at the foot of the last opening goes with it
                var lead = group && group.length && group[group.length - 1].node.matches('h2, h3') ? group.pop() : null;
                if (group && !group.length) group = null;
                var title = heading();
                close();
                var l = newCore('core-l'), rr = newCore('core-r');
                if (lead) l.appendChild(lead.node);
                var f = flow([title && title.node, l, r.gloss], 'glossed');
                if (title) rr.appendChild(title.r);
                l.appendChild(r.node);
                rr.appendChild(r.r);
                openings.push(run(f, { rows: lead ? [lead, r] : [r] }));
                placeRight(f, rr);
                return;
            }
            stand(r, i, s, h);
        });
        close();

        function stand(r, i, s, h) {
            var room = ch - used;
            // a heading does not stand at the foot of a page, away from its verse
            var need = r.node.matches('h2, h3') && sizes[i + 1] ? h + Math.min(ch * 0.4, Math.max(sizes[i + 1].l, sizes[i + 1].r)) : h;
            // nor is a title or a heading left with a page to itself: what is too tall for the rest runs on
            var bare = group && group.every(function (g) { return g.node.matches('.ch-head, h2, h3') || g.none; });
            if (group && need > room && !(h > ch * 0.5 && room > ch * 0.3 || bare && room > ch * 0.4)) { close(); room = ch; }
            (group = group || []).push(r);
            if (h > room) { level(); return; } // it runs on
            r.node.style.minHeight = h + 'px';
            if (!r.r) { r.r = make('blank'); }
            r.r.style.minHeight = h + 'px';
            used += h;
        }
    }

    /* ---- where we are ---------------------------------------------------------- */
    var total = function () { return openings.reduce(function (sum, o) { return sum + o.n; }, 0); };
    function place(i) {
        for (var k = 0; k < openings.length; k++) {
            if (i < openings[k].n) return { o: openings[k], page: i };
            i -= openings[k].n;
        }
        var last = openings[openings.length - 1];
        return { o: last, page: last.n - 1 };
    }

    // which column of its flow a thing is in
    function column(el, f) {
        var off = f.hidden;
        f.hidden = false;
        var box = el.getClientRects()[0], home = f.getBoundingClientRect();
        if (off) hide(f);
        return box ? Math.max(0, Math.floor((box.left - home.left + 1) / (cw + gap))) : 0;
    }

    /** Turns to the page a thing is on. Returns whether it is in the book. */
    function show(el, still) {
        if (el && main.contains(el)) through(el);
        var f = el && el.closest('.flow');
        if (!f) return false;
        var i = 0;
        for (var k = 0; k < openings.length; k++) {
            var o = openings[k];
            if (o.f === f || o.l === f || o.r === f) {
                i += Math.min(o.n - 1, o.run ? column(el, f) >> 1 : column(el, f));
                if (still) at = i; else if (i !== at) go(i);
                return true;
            }
            i += o.n;
        }
        return false;
    }

    // the first thing on the page
    function first() {
        var p = place(at), f = p.o.l || p.o.f, page = p.o.run ? p.page * 2 : p.page;
        var marks = $$('.bv[id], .bv-part, h2, li, .comm > p', f);
        for (var i = 0; i < marks.length; i++) if (shown(marks[i]) && column(marks[i], f) >= page) return marks[i];
        return null;
    }

    function verseNumbers(o, page) {
        if (kind !== 'verses') return '';
        var list = o.rows ? o.rows.map(function (r) { return r.node; }) : $$('.bv[id], .bv:has(.bv-part)', o.f);
        if (o.n > 1 || o.single) {
            var f = o.f || o.l, here = o.run ? [page * 2, page * 2 + 1] : [page, page];
            o.cols = o.cols || new Map(list.map(function (el) { return [el, f.contains(el) ? column(el, f) : 0]; }));
            var on = list.filter(function (el) { var c = o.cols.get(el); return c >= here[0] && c <= here[1]; });
            // in the middle of a long verse, it is that verse
            if (!on.length) on = list.filter(function (el) { return o.cols.get(el) < here[0]; }).slice(-1);
            list = on;
        }
        spot = list.filter(function (el) { return el.classList.contains('here'); })[0] || list[0] || null;
        var names = list.map(function (el) { var a = $('.bv-n a', el); return a ? a.dataset.n || a.textContent : ''; }).filter(Boolean);
        if (!names.length) return '';
        var a = names[0].split('–')[0], b = names[names.length - 1].split('–').pop();
        return a === b ? a : a + '–' + b;
    }

    var lit = null;
    function paint() {
        var p = place(at), o = p.o, n = total();
        if (lit && lit !== o) [lit.f, lit.l, lit.r].forEach(hide);
        lit = o;
        var step = cw + gap;
        var set = function (f, col) { if (f) { f.hidden = false; f.style.transform = col ? 'translateX(' + -col * step + 'px)' : ''; } };
        if (o.single) set(o.f, p.page);
        else if (o.run) { set(o.f, p.page * 2); set(o.r, p.page * 2 + 1); }
        else { set(o.l, p.page); set(o.r, p.page); }
        spot = null; // what is here, to come back to when the pages change size
        var verses = verseNumbers(o, p.page);
        if (!spot && at) spot = first();
        runR.textContent = verses ? (/–/.test(verses) ? 'verses ' : 'verse ') + verses : '';
        if (waiting.length && at >= n - 1) { through(); n = total(); }
        folL.textContent = 2 * at + 1;
        folR.textContent = two.matches ? 2 * at + 2 : '';
        tally();
        if (at >= n - 2) fetchAhead(after);
        if (!at) fetchAhead(before);
    }

    // how far through, once it is known how many pages there are
    function tally() {
        var n = total(), whole = !waiting.length;
        count.textContent = whole ? (at + 1) + ' / ' + n : at + 1;
        stage.style.setProperty('--read', whole && n > 1 ? at / (n - 1) : whole ? 0.5 : 0);
        $('.turn.prev', stage).disabled = !at && !before;
        $('.turn.next', stage).disabled = whole && at === n - 1 && !after;
    }

    var asked = {};
    function fetchAhead(link) {
        if (!link || asked[link.href]) return;
        asked[link.href] = true;
        var hint = make('', 'link');
        hint.rel = 'prefetch';
        hint.href = link.href;
        document.head.appendChild(hint);
    }

    var laying = false; // a leaf that was let go is on its way back
    function turn(by) {
        if (laying) leaf.clear();
        var to = at + by, way = by > 0 ? 'next' : 'prev';
        window.dispatchEvent(new CustomEvent('bookturn'));
        if (to >= total()) through();
        if (to < 0 || to >= total()) {
            var link = by > 0 ? after : before;
            if (!link) return;
            root.dataset.turn = way;
            if (window.leaf && !calm.matches) { leaf.clear(); leaf.keep(book, two.matches); }
            try { sessionStorage.turn = way; } catch (e) { /* it opens at its first page */ }
            location.href = link.href;
            return;
        }
        go(to);
    }

    /** Turns to a page of this chapter. With `held` it returns the leaf, to be moved by hand. */
    function go(to, held) {
        var way = to > at ? 'next' : 'prev', was = window.leaf && !calm.matches ? leaf.picture(book, two.matches) : null;
        at = to; // at once, so that a second press goes on from there
        paint();
        return was ? lift(way, was, held) : null;
    }
    function lift(way, was, held) {
        root.dataset.turn = way;
        return leaf.turn(book, way, was, leaf.picture(book, two.matches), function () { delete root.dataset.turn; }, held);
    }

    /* ---- the furniture ---------------------------------------------------------- */
    function furnish() {
        main = $('main');
        // the build says what comes before and after in the book (a verse of the Gītā has its own links)
        before = $('head link[rel="prev"]') || $('.verse-head a[rel="prev"]');
        after = $('head link[rel="next"]') || $('.verse-head a[rel="next"]');
        var bar = $('.reader-bar'), crumbs = $('.crumbs');
        if (!bar) {
            bar = make('reader-bar');
            if (crumbs) bar.appendChild(crumbs);
            bar.appendChild(make('reader-tools'));
            main.insertBefore(bar, main.firstChild);
        }

        stage = make('stage');
        stage.innerHTML = '<button class="turn prev" type="button" aria-label="Page before"></button><div class="boards"><div class="pg pg-l"><p class="rh"></p><div class="win"></div><p class="fo"></p></div><div class="pg pg-r"><p class="rh"></p><div class="win"></div><p class="fo"></p></div></div><button class="turn next" type="button" aria-label="Page after"></button><p class="leaf" aria-live="polite"></p>';
        store = make('store');
        store.hidden = true;
        stage.appendChild(store);
        main.appendChild(stage);
        book = $('.boards', stage);
        winL = $('.pg-l .win', stage);
        winR = $('.pg-r .win', stage);
        runL = $('.pg-l .rh', stage);
        runR = $('.pg-r .rh', stage);
        folL = $('.pg-l .fo', stage);
        folR = $('.pg-r .fo', stage);
        count = $('.leaf', stage);
        var h1 = $('h1', main), name = h1 && h1.cloneNode(true);
        if (name) $$('[lang="sa"]', name).forEach(function (el) { el.remove(); });
        runL.textContent = name ? name.textContent.trim().replace(/\s+/g, ' ') : '';

        $('.turn.prev', stage).addEventListener('click', function () { turn(-1); });
        $('.turn.next', stage).addEventListener('click', function () { turn(1); });
    }

    function listenTo() {
        document.addEventListener('keydown', function (event) {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            var t = event.target;
            if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.closest && t.closest('dialog, .show-form'))) return;
            var k = event.key, press = t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName);
            var by = k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !press && !event.shiftKey) ? 1 : k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && !press) ? -1 : 0;
            if (k === 'Home') by = -at;
            if (k === 'End') { through(); by = total() - 1 - at; }
            if (!by) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            turn(by);
        }, true);

        // a swipe, or a press on the outer edge of a page
        var from = null, held = null;
        stage.addEventListener('pointerdown', function (e) { if (!held) from = e.isPrimary ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; });
        // under a finger the leaf goes where the finger goes
        stage.addEventListener('pointermove', function (e) {
            if (!e.isPrimary || !from || e.pointerType === 'mouse' || calm.matches || !window.leaf) return;
            var dx = e.clientX - from.x, dy = e.clientY - from.y;
            if (!held) {
                if (Math.abs(dx) < 12 || Math.abs(dx) < 1.6 * Math.abs(dy) || String(window.getSelection())) return;
                var by = dx < 0 ? 1 : -1;
                if (at + by >= total()) through();
                if (at + by < 0 || at + by >= total()) return; // another chapter: when it is let go
                window.dispatchEvent(new CustomEvent('bookturn'));
                held = { by: by, x: e.clientX, now: e.clientX, last: 0, far: 0, when: 0, leaf: go(at + by, true) };
            }
            held.last = e.clientX - held.now;
            held.now = e.clientX;
            held.when = e.timeStamp;
            held.far = held.leaf.move((held.x - e.clientX) * held.by);
        });
        var letGo = function (on) {
            var h = held;
            held = from = null;
            if (on) { h.leaf.drop(true); return; }
            // laid back where it was: the page under it is the old one again once it is down
            laying = true;
            h.leaf.drop(false, function () { laying = false; at -= h.by; paint(); });
        };
        stage.addEventListener('pointercancel', function () { if (held) letGo(false); from = null; });
        stage.addEventListener('pointerup', function (e) {
            if (held && e.timeStamp - held.when > 80) held.last = 0; // it was held still, not flicked
            if (held) { letGo(held.last * held.by < 1 && (held.far > 0.35 || held.last * held.by < -1)); return; }
            if (!from) return;
            var dx = e.clientX - from.x, dy = e.clientY - from.y, quick = Date.now() - from.t < 700;
            from = null;
            if (e.pointerType !== 'mouse' && quick && Math.abs(dx) > 40 && Math.abs(dx) > 1.6 * Math.abs(dy)) { turn(dx < 0 ? 1 : -1); return; }
            if (Math.abs(dx) + Math.abs(dy) > 8 || !quick || String(window.getSelection()) || e.target.closest('a, button, summary')) return;
            var box = book.getBoundingClientRect(), edge = Math.max(44, box.width * 0.08);
            if (e.clientX > box.right - edge) turn(1);
            else if (e.clientX < box.left + edge) turn(-1);
        });
        // the browser moves the text itself to show a link that has the focus, or something it has found
        [winL, winR].forEach(function (win) {
            win.addEventListener('scroll', function () {
                var by = Math.round(win.scrollLeft / (cw + gap));
                win.scrollLeft = 0;
                if (by) { at = Math.max(0, Math.min(total() - 1, at + (place(at).o.run ? Math.ceil(by / 2) : by))); paint(); }
            });
            win.addEventListener('beforematch', function (e) { show(e.target, true); paint(); });
        });
        // a wheel turns one page for one push
        var rest = 0;
        stage.addEventListener('wheel', function (e) {
            if (e.ctrlKey) return;
            var d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = Date.now();
            if (Math.abs(d) < 12) return;
            if (now - rest > 260) turn(d > 0 ? 1 : -1);
            rest = now;
        }, { passive: true });

        var form = $('.show-form');
        if (form) form.addEventListener('change', function () { layout(); });
        main.addEventListener('toggle', function (e) { if (e.target.closest && e.target.closest('.flow')) layout(); }, true);
        window.addEventListener('hashchange', function () { goTo(true); });
        var wait;
        var again = function () { if (size !== window.innerWidth + 'x' + window.innerHeight) layout(); };
        window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(again, 120); });
    }

    // the verse named in the address, marked on both pages
    function goTo(move) {
        $$('.here', main).forEach(function (el) { el.classList.remove('here'); });
        var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
        if (!el) return;
        through(el);
        if (!el.closest('.flow')) return;
        var bv = el.closest('.bv') || el;
        el.classList.add('here');
        if (bv.twin && bv === el) bv.twin.classList.add('here');
        show(el, !move);
        if (!move) paint();
        spot = bv; // the verse asked for, even if it is not the first on its page
    }

    furnish();
    read();
    layout();
    if (root.dataset.turn === 'prev' && !location.hash) { through(); at = total() - 1; }
    paint();
    goTo(false);
    listenTo();
    root.classList.add('set');
    // turned to from another chapter, whose last page comes with it
    var was = root.dataset.turn && window.leaf && !calm.matches && leaf.kept(book, two.matches);
    if (was) lift(root.dataset.turn, was); else delete root.dataset.turn;
    // the browser may keep the page to come back to: it is not being turned any more
    window.addEventListener('pageshow', function (event) { if (event.persisted) delete root.dataset.turn; });
    // letters of another width, once they have loaded, move the lines
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(layout);
    window.book = { show: show, through: through };
})();
