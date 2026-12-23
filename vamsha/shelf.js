/* The bookcase on the home page: brings forward the book you are pointing at, says on the brass
   plate under it what it is, fetches its first page early, and opens it when it is chosen. Every
   book is an ordinary link, so without this script they work all the same. */
(() => {
    'use strict';
    const shelves = document.querySelector('.case');
    if (!shelves) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(hover: hover) and (min-width: 1080.02px)');
    const asked = new Set(), out = {}, plates = {};
    let taken = null;
    for (const p of shelves.querySelectorAll('.plate.on-desk')) plates[p.dataset.group] = { el: p, name: p.textContent };
    const cover = (spine) => `library/front-${spine.dataset.id}.webp`;

    function ready(spine) {
        if (asked.has(spine)) return;
        asked.add(spine);
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = spine.href;
        document.head.append(hint);
        new Image().src = cover(spine);
    }

    // with a pointer, and the wide bookcase, each book has a picture of itself drawn half out;
    // they are fetched when the page has nothing else to do
    function draw(spine) {
        const { id, out: place } = spine.dataset;
        if (out[id] || !wide.matches) return;
        const img = out[id] = new Image();
        img.className = 'out';
        img.alt = '';
        img.src = `library/out-${id}.webp`;
        const [top, right, bottom, left] = place.split(' ').map(parseFloat);
        img.style.cssText = `top:${top}%;left:${left}%;width:${100 - right - left}%;height:${100 - top - bottom}%`;
        shelves.append(img);
    }
    addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => shelves.querySelectorAll('.spine').forEach(draw)));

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

    shelves.addEventListener('click', (event) => {
        const spine = event.target.closest('.spine');
        if (!spine || taken || calm.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        taken = document.createElement('div');
        taken.className = 'taken';
        taken.setAttribute('aria-hidden', 'true');
        taken.style.cssText = `--cloth:${spine.style.getPropertyValue('--cloth')};--ar:${spine.style.getPropertyValue('--ar')}`;
        taken.innerHTML = `<div class="taken-book"><div class="taken-cover" style="background-image:url(${cover(spine)})"></div></div>`;
        document.body.append(taken);
        setTimeout(() => { location.href = spine.href; }, 720);
    });

    // back from the book, by the browser's own memory of this page: it is on its shelf again
    addEventListener('pageshow', (event) => { if (event.persisted && taken) { taken.remove(); taken = null; } });
})();
