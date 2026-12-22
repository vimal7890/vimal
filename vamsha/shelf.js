/* The bookcase on the home page: brings forward the book you are pointing at, says on the
   brass plate what it is, fetches its first page early, and opens it when it is chosen. Every book is an ordinary link, so without
   this script they work all the same. */
(function () {
    'use strict';
    var shelf = document.querySelector('.shelf'), label = document.querySelector('.label');
    if (!shelf || !label) return;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var asked = {}, taken = null;
    var spineAt = function (event) { return event.target.closest && event.target.closest('.spine'); };

    function ready(spine) {
        if (asked[spine.href]) return;
        asked[spine.href] = true;
        var hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = spine.href;
        document.head.appendChild(hint);
        new Image().src = cover(spine);
    }

    function cover(spine) { return 'library/front-' + spine.dataset.id + '.webp'; }

    // with a pointer, and the wide bookcase, each book has a picture of itself drawn half
    // out; they are fetched when the page has nothing else to do
    var wide = window.matchMedia('(hover: hover) and (min-width: 1080.02px)'), out = {};
    function draw(spine) {
        var id = spine.dataset.id;
        if (out[id] || !wide.matches) return out[id];
        var img = out[id] = new Image();
        img.className = 'out';
        img.alt = '';
        img.src = 'library/out-' + id + '.webp';
        var at = spine.dataset.out.split(' ').map(parseFloat);
        img.style.cssText = 'top:' + at[0] + '%;left:' + at[3] + '%;width:' + (100 - at[1] - at[3]) + '%;height:' + (100 - at[0] - at[2]) + '%';
        shelf.parentNode.insertBefore(img, label);
        return img;
    }
    window.addEventListener('load', function () {
        (window.requestIdleCallback || setTimeout)(function () { shelf.querySelectorAll('.spine').forEach(draw); });
    });
    function forward(spine) {
        for (var id in out) out[id].classList.toggle('on', !!spine && wide.matches && id === spine.dataset.id);
    }

    function point(event) {
        var spine = spineAt(event);
        if (!spine) return;
        ready(spine);
        draw(spine);
        forward(spine);
        var name = document.createElement('b');
        name.textContent = spine.querySelector('.en').textContent;
        label.replaceChildren(name, spine.dataset.about);
    }
    shelf.addEventListener('pointerout', function (event) { if (spineAt(event)) forward(null); });
    shelf.addEventListener('focusout', function () { forward(null); });
    shelf.addEventListener('pointerover', point);
    shelf.addEventListener('focusin', point);
    shelf.addEventListener('pointerdown', point);

    shelf.addEventListener('click', function (event) {
        var spine = spineAt(event);
        if (!spine || taken || calm.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        taken = document.createElement('div');
        taken.className = 'taken';
        taken.setAttribute('aria-hidden', 'true');
        ['--cloth', '--ar'].forEach(function (k) { taken.style.setProperty(k, spine.style.getPropertyValue(k)); });
        var book = document.createElement('div'), front = document.createElement('div');
        book.className = 'taken-book';
        front.className = 'taken-cover';
        front.style.backgroundImage = 'url(' + cover(spine) + ')';
        book.appendChild(front);
        taken.appendChild(book);
        document.body.appendChild(taken);
        setTimeout(function () { location.href = spine.href; }, 720);
    });

    // back from the book, by the browser's own memory of this page: it is on its shelf again
    window.addEventListener('pageshow', function (event) {
        if (event.persisted && taken) { taken.remove(); taken = null; }
    });
})();
