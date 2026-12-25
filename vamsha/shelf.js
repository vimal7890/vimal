/* The bookcase on the home page: brings forward the book you are pointing at, says on the brass
   plate under it what it is, fetches its first page early, takes it down to the table and opens it
   when it is chosen, and puts it back when you come from it. Every book is an ordinary link, so
   without this script they work all the same. */
(() => {
    'use strict';
    const shelves = document.querySelector('.case');
    if (!shelves) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(hover: hover) and (min-width: 1080.02px)');
    const asked = new Set(), out = {}, plates = {};
    let moving = null; // the book that is between its shelf and the table
    for (const p of shelves.querySelectorAll('.plate.on-desk')) plates[p.dataset.group] = { el: p, name: p.textContent };
    // which of the three bookcases is on the page, and the pictures of a book in it
    const which = () => (matchMedia('(max-width: 600px)').matches ? 'phone' : matchMedia('(max-width: 1080px)').matches ? 'tablet' : 'desk');
    const cover = (spine) => `library/front-${spine.dataset.id}.webp`, part = (what, spine) => `library/${what}-${which()}-${spine.dataset.id}.webp`;
    const at = (what, spine) => (new RegExp(`${which()}:([^;]+)`).exec(spine.dataset[what] || '') || [])[1];
    // lays something over the bookcase, where the page says: top, right, bottom and left, as an inset
    const lay = (el, cls, place) => {
        const [top, right, bottom, left] = place.split(' ').map(parseFloat);
        el.className = cls;
        el.style.cssText = `top:${top}%;left:${left}%;width:${100 - right - left}%;height:${100 - top - bottom}%`;
        shelves.append(el);
        return el;
    };

    function ready(spine) {
        if (asked.has(spine)) return;
        asked.add(spine);
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = spine.href;
        document.head.append(hint);
        if (calm.matches) return;
        for (const src of [cover(spine), part('gap', spine), at('over', spine) && part('over', spine)]) if (src) new Image().src = src;
    }

    // with a pointer, and the wide bookcase, each book has a picture of itself drawn half out;
    // they are fetched when the page has nothing else to do
    function draw(spine) {
        const { id, out: place } = spine.dataset;
        if (out[id] || !wide.matches) return;
        const img = out[id] = new Image();
        img.alt = '';
        img.src = `library/out-${id}.webp`;
        lay(img, 'out', place);
    }
    const drawAll = () => (window.requestIdleCallback || setTimeout)(() => { if (!moving) shelves.querySelectorAll('.spine').forEach(draw); });
    addEventListener('load', drawAll);

    function point(event) {
        const spine = event.target.closest('.spine');
        for (const id in out) out[id].classList.toggle('on', !!spine && wide.matches && id === spine.dataset.id);
        for (const group in plates) {
            const { el, name } = plates[group], says = !!spine && spine.dataset.group === group;
            el.textContent = says ? spine.dataset.about : name;
            el.classList.toggle('says', says);
        }
        if (!spine) return;
        ready(spine);
        draw(spine);
        if (out[spine.dataset.id]) out[spine.dataset.id].classList.toggle('on', wide.matches);
    }
    for (const type of ['pointerover', 'focusin', 'pointerdown']) shelves.addEventListener(type, point);
    shelves.addEventListener('pointerleave', point);
    shelves.addEventListener('focusout', (event) => { if (!shelves.contains(event.relatedTarget)) point(event.relatedTarget ? { target: event.relatedTarget } : { target: shelves }); });

    /* ---- Between the shelf and the table ---------------------------------------------------
       One movement, played forwards when a book is put back and backwards when it is taken. It lies
       open on the table, just where its page has it; it is closed; it is carried to the front
       of its place, turning its back to you, and lying down if it lies in a pile; and it is pushed in.
       Meanwhile the bookcase has a picture of the empty place, and what stands on the book in a pile
       has come down by its thickness, to be lifted again as it goes in. */

    const ALL = 1420, SHUT = 0.33, GO = 0.25, FRONT = 0.75; // how long it takes; and when it is shut, is lifted, and is before its place
    const FADE = 130; // and the time that the text of the page takes to fade, before it is closed

    // all as if nothing had happened
    const clear = (table) => { table.remove(); shelves.querySelectorAll('.gap, .over').forEach((e) => e.remove()); };

    /** Makes the book and its movement. `table` is the page with the book lying open (`lying` in scripts/book.mjs). */
    function between(spine, table, delay = 0) {
        const id = spine.dataset.id, box = (el) => el.getBoundingClientRect(), place = box(spine), flat = place.width > place.height;
        const make = (cls, home, css = '') => { const el = document.createElement('i'); el.className = cls; el.style.cssText = css; home.append(el); return el; };
        const paper = box(table.querySelector('.pg-r')), ar = +spine.style.getPropertyValue('--ar');
        // the size it is made in is that of the closed book on the table
        const h = Math.round(Math.min(paper.height * 0.66, innerWidth * 0.62 / ar)), w = Math.round(h * ar), [long, thick] = flat ? [place.width, place.height] : [place.height, place.width];
        const s = long / h, t = thick / s, EDGE = 5;

        const shade = make('tome-shade', table, `width:${w}px;height:${h}px`), tome = make('tome', table, `width:${w}px;height:${h}px;margin-top:${-h / 2}px`), turn = make('tome-turn', tome), inner = make('tome-in', turn);
        make('tome-paper', make('tome-board', inner));
        const front = make('tome-front', inner), back = make('tome-back', inner, `width:${t}px;left:${-t}px`);
        make('tome-paper', make('tome-lining', front));
        make('tome-cover', front, `background-image:url(${cover(spine)})`);

        // the empty place, and what stands on the book; both, and the book's back, are cut from the picture of the bookcase
        const strip = [...shelves.querySelectorAll('.strip img')].find((i) => { const b = box(i), y = place.top + place.height / 2; return b.top <= y && b.bottom > y; }), from = box(strip);
        const gap = lay(new Image(), 'gap', at('gap', spine)), over = at('over', spine) && lay(document.createElement('i'), 'over', at('over', spine));
        gap.alt = '';
        gap.src = part('gap', spine);
        const label = make('', back, flat ? `width:${h}px;height:${t}px;left:${(t - h) / 2}px;top:${(h - t) / 2}px;transform:rotate(90deg)` : 'inset:0');
        const cut = (el, b, k) => { el.style.backgroundImage = `url("${strip.currentSrc}")`; el.style.backgroundSize = `${from.width * k}px ${from.height * k}px`; el.style.backgroundPosition = `${(from.left - b.left) * k}px ${(from.top - b.top) * k}px`; };
        const outline = over && new Image(), stands = over && box(over);
        if (over) { outline.src = part('over', spine); over.style.webkitMaskImage = over.style.maskImage = `url(${outline.src})`; }
        const dress = () => { if (!strip.currentSrc) return; cut(label, place, 1 / s); if (over) cut(over, stands, 1); };
        dress();

        // where it is in each part of the way: the middle of its left edge, which is the fold of the open book, and its size
        const mid = [place.left + place.width / 2, place.top + place.height / 2], on = [innerWidth / 2, paper.top + paper.height / 2];
        const pose = (x, y, k) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`, turned = (roll, by) => `perspective(1800px) rotateZ(${roll}deg) rotateY(${by}deg)`;
        const facing = (k) => (flat ? pose(mid[0], mid[1] - t * k / 2, k) : pose(mid[0] + t * k / 2, mid[1], k));
        const lies = pose(on[0] - w / 2, on[1], 1);
        const open = `translate(${(paper.left - on[0] + w / 2).toFixed(1)}px,${(paper.top + paper.height / 2 - on[1]).toFixed(1)}px) scale(${(paper.width / (w - EDGE)).toFixed(4)},${(paper.height / (h - 2 * EDGE)).toFixed(4)})`;
        const cast = (x, y, kx, ky, o) => ({ transform: `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px) scale(${kx.toFixed(4)},${ky.toFixed(4)})`, opacity: o });
        const near = 1.17, [bx, by] = flat ? [h * s / w, t * s / h] : [t * s / w, s];

        const moves = [
            [inner, [{ transform: open, easing: 'cubic-bezier(.5,0,.25,1)' }, { transform: 'none', offset: SHUT }, { transform: 'none' }]],
            [front, [{ transform: 'rotateY(-180deg)', easing: 'cubic-bezier(.45,0,.4,1)' }, { transform: 'rotateY(0deg)', visibility: 'visible', offset: SHUT }, { transform: 'rotateY(0deg)', visibility: 'visible', offset: FRONT + 0.01 }, { transform: 'rotateY(0deg)', visibility: 'hidden', offset: FRONT + 0.02 }, { transform: 'rotateY(0deg)', visibility: 'hidden' }]],
            [tome, [{ transform: lies }, { transform: lies, offset: GO, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: facing(s * near), offset: FRONT, easing: 'cubic-bezier(.45,0,.6,1)' }, { transform: facing(s) }]],
            [turn, [{ transform: turned(0, 0) }, { transform: turned(0, 0), offset: GO + 0.03, easing: 'cubic-bezier(.45,0,.5,1)' }, { transform: turned(flat ? -90 : 0, 90), offset: FRONT + 0.02 }, { transform: turned(flat ? -90 : 0, 90) }]],
            [shade, [{ ...cast(...on, 1.2, 1, 0) }, { ...cast(on[0], on[1] + h * 0.05, 1, 1, 0.8), offset: SHUT, easing: 'cubic-bezier(.5,0,.3,1)' }, { ...cast(mid[0] + 6, mid[1] + 16, bx * near, by * near, 0.85), offset: FRONT, easing: 'cubic-bezier(.45,0,.6,1)' }, { ...cast(...mid, bx, by, 0) }]],
            [table.querySelector('.table'), [{ opacity: 1 }, { opacity: 1, offset: GO + 0.02 }, { opacity: 0, visibility: 'hidden', offset: 0.5 }, { opacity: 0, visibility: 'hidden' }]],
            [gap, [{ opacity: 1 }, { opacity: 1, offset: 0.93 }, { opacity: 0 }]],
        ];
        if (over) moves.push([over, [{ transform: `translateY(${place.height}px)` }, { transform: `translateY(${place.height}px)`, offset: 0.64, easing: 'ease-in-out' }, { transform: 'none', offset: 0.8 }, { transform: 'none' }]]);
        const plays = moves.map(([el, frames]) => { const a = el.animate(frames, { delay, duration: ALL, fill: 'both' }); a.pause(); return a; });
        table.querySelector('.boards').style.visibility = 'hidden'; // this is the book now
        return {
            spine, plays,
            /** When all that is to be seen of it is there. */
            seen: () => Promise.all([strip, gap, outline].filter(Boolean).map((i) => { i.loading = 'eager'; return i.decode(); })).then(dress),
            set: (time) => { for (const a of plays) a.currentTime = time; },
            play: (rate) => { for (const a of plays) { a.playbackRate = rate; a.play(); } },
            clear: () => { for (const a of plays) a.cancel(); clear(table); },
        };
    }

    shelves.addEventListener('click', (event) => {
        const spine = event.target.closest('.spine');
        if (!spine || moving || !window.lying || calm.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const table = lying.lay(spine.style.getPropertyValue('--cloth')), go = () => { location.href = spine.href; };
        try {
            const me = moving = between(spine, table);
            me.taken = true;
            // from where it is: half out already, if you point at it
            me.set(ALL * (out[spine.dataset.id] && out[spine.dataset.id].classList.contains('on') ? 0.88 : 0.97));
            for (const id in out) out[id].classList.remove('on');
            me.plays[2].onfinish = () => { me.open = true; go(); };
            // (its empty place must be there before it goes, but it does not wait long for that)
            const start = () => { if (moving === me) me.play(-2.1); };
            Promise.race([me.seen(), new Promise((r) => setTimeout(r, 120))]).then(start, start);
        } catch (e) { moving = null; clear(table); go(); }
    });

    // you may think better of it while it comes, and choose another, or a link in the bar; and when it lies
    // open, and its page does not come, a press anywhere or Escape leaves it
    const leave = () => { const me = moving; if (me.done) return me.done(); moving = null; me.clear(); };
    addEventListener('click', (event) => {
        if (!moving || !moving.taken) return;
        const link = event.target.closest('a');
        if (moving.open || link && link !== moving.spine) leave();
        else { event.preventDefault(); event.stopPropagation(); } // (as in a double click)
    }, true);
    addEventListener('keydown', (event) => { if (event.key === 'Escape' && moving && moving.taken) leave(); }, true);

    const auto = () => { history.scrollRestoration = 'auto'; };
    addEventListener('pagehide', auto);

    async function putBack(table) {
        const spine = [...shelves.querySelectorAll('.spine')].find((a) => table.from.startsWith(a.href.replace(/index\.html$/, '')));
        if (!spine) return table.remove();
        // its shelf comes into view, if it is not (and the browser does not scroll there by itself meanwhile)
        history.scrollRestoration = 'manual';
        const p = spine.getBoundingClientRect(), bar = 46;
        if (p.top < bar || p.bottom > innerHeight - 12) scrollBy({ top: p.top + p.height / 2 - innerHeight * 0.5, behavior: 'instant' });
        const me = moving = between(spine, table, FADE), done = () => {
            if (moving !== me) return;
            moving = null;
            me.clear();
            drawAll();
            for (const type of ends) removeEventListener(type, stop, true);
            if (document.readyState === 'complete') auto(); else addEventListener('load', () => setTimeout(auto), { once: true });
        };
        // it ends at once if you do anything: with the click, not the press before it, or a tap would go on to open the
        // book that lay under the table. (A phone also calls it a resize when its address bar comes or goes.)
        const across = innerWidth, stop = (event) => { if (event.type !== 'resize' || innerWidth !== across) done(); }, ends = ['click', 'keydown', 'wheel', 'touchmove', 'resize'];
        for (const type of ends) addEventListener(type, stop, { capture: true, passive: true });
        me.play(1);
        me.plays[2].onfinish = me.done = done;
        // it waits on the table, closed, until its place can be seen
        const wait = setTimeout(() => { for (const a of me.plays) a.pause(); }, FADE + ALL * GO);
        const late = new Promise((r) => setTimeout(r, 2500, 'late'));
        const ok = await Promise.race([me.seen().then(() => 'here', () => 'late'), late]);
        clearTimeout(wait);
        if (moving !== me) return;
        if (ok === 'late') { done(); return; }
        for (const a of me.plays) if (a.playState === 'paused') a.play();
    }

    if (!window.lying) return; // (the page may be an older one than this, or its own script not allowed)
    lying.known = true;
    const back = (table) => putBack(table).catch(() => { clear(table); auto(); });
    if (lying.now && lying.now.isConnected) back(lying.now);
    // when the browser has kept this page and goes back to it, the book that was taken from it is still on the table
    addEventListener('pageshow', (event) => {
        if (!event.persisted) return;
        const was = moving, since = Date.now() - 1200;
        if (was) leave();
        // (in a frame's time it has the size of the window again, if that was changed meanwhile)
        requestAnimationFrame(() => {
            const table = lying(since) || was && !calm.matches && lying.lay(was.spine.style.getPropertyValue('--cloth'), was.spine.href);
            if (table) back(table);
        });
    });
})();
