/* The family trees. Each is written as an outline; where it has room to be drawn as a chart, it is.
   Pressing a name opens a panel that says who it is (who.json, written by scripts/build.mjs), and
   a link to a person lights up their name. Without this script every name is a plain link. */
(() => {
    'use strict';
    const panel = document.getElementById('who'), body = panel.querySelector('.who-body'), close = panel.querySelector('.close');
    let who = null, opener = null;

    /* ---- A chart, if the tree fits without being made much smaller ---- */
    const trees = [...document.querySelectorAll('.scroll')];
    let width = 0;
    function draw() {
        if (width === innerWidth) return;
        width = innerWidth;
        for (const scroll of trees) {
            const tree = scroll.querySelector('.tree');
            scroll.classList.add('chart');
            scroll.style.setProperty('--zoom', 1);
            const room = scroll.clientWidth / tree.getBoundingClientRect().width;
            scroll.classList.toggle('chart', room >= 0.85);
            scroll.style.setProperty('--zoom', Math.min(1, Math.floor(room * 100) / 100));
        }
    }
    draw();
    addEventListener('resize', draw);
    // the letters themselves, once they have loaded, move the names: back to the one that was asked for
    let moved = false;
    for (const e of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(e, () => { moved = true; }, { once: true, passive: true });
    if (document.fonts) document.fonts.ready.then(() => { width = 0; draw(); if (!moved) fromHash(); });

    /* ---- Lighting up a name ---- */
    function light(el) {
        for (const old of document.querySelectorAll('.lit')) old.classList.remove('lit');
        const name = el && (el.matches('a, .card, .chip') ? el : el.querySelector('.ln, .card') || el);
        if (name) name.classList.add('lit');
        return name;
    }
    function fromHash() {
        let id = '';
        try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* a % by itself cannot be read */ }
        const el = /^[tlc]-/.test(id) && document.getElementById(id);
        if (!el) return;
        const fold = el.closest('details');
        if (fold) fold.open = true;
        light(el).scrollIntoView({ block: 'center', inline: 'center' });
    }
    addEventListener('hashchange', fromHash);
    fromHash();

    /* ---- Who someone is ---- */
    const load = () => (who ||= fetch('who.json').then((r) => { if (!r.ok) throw r.status; return r.json(); }).catch((e) => { who = null; throw e; }));

    function show(id, link) {
        load().then((all) => {
            const inside = panel.contains(link), here = inside ? document.querySelector(`.tree [data-p="${id}"], .line [data-p="${id}"]`) : link;
            body.innerHTML = all[id];
            if (!inside) opener = link;
            const small = matchMedia('(max-width: 640px)').matches, name = light(here && here.closest('details:not([open])') ? null : here), box = name && name.getBoundingClientRect();
            // the panel comes from the side away from the name, and on a phone the name is moved
            // to the part of the screen that is left
            if (box && !small) panel.classList.toggle('left', box.left + box.width / 2 > innerWidth / 2);
            panel.hidden = false;
            panel.scrollTop = 0;
            if (box && small) scrollBy({ top: box.top - innerHeight * 0.16 });
            else if (box && (box.top < 0 || box.bottom > innerHeight)) name.scrollIntoView({ block: 'center' });
            close.focus({ preventScroll: true });
        }).catch(() => { location.href = link.href; });
    }
    function hide() {
        panel.hidden = true;
        light(null);
        if (opener) opener.focus({ preventScroll: true });
    }
    close.addEventListener('click', hide);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) hide(); });
    document.addEventListener('pointerover', (e) => { if (e.target.closest('a[data-p]')) load().catch(() => {}); });
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[data-p]');
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        show(link.dataset.p, link);
    });
})();
