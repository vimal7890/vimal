/* The bookcase on the home page: says which book you are pointing at, fetches its first
   page early, and opens it when it is chosen. Every book is an ordinary link, so without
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
    }

    function point(event) {
        var spine = spineAt(event);
        if (!spine) return;
        ready(spine);
        var name = document.createElement('b');
        name.textContent = spine.querySelector('.en').textContent;
        label.replaceChildren(name, document.createElement('br'), spine.dataset.about);
    }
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
        taken.style.setProperty('--cloth', spine.style.getPropertyValue('--cloth'));
        var book = document.createElement('div'), cover = document.createElement('div');
        book.className = 'taken-book';
        cover.className = 'taken-cover';
        ['sa', 'en'].forEach(function (k) { cover.appendChild(spine.querySelector('.' + k).cloneNode(true)); });
        book.appendChild(cover);
        taken.appendChild(book);
        document.body.appendChild(taken);
        setTimeout(function () { location.href = spine.href; }, 720);
    });

    // back from the book, by the browser's own memory of this page: it is on its shelf again
    window.addEventListener('pageshow', function (event) {
        if (event.persisted && taken) { taken.remove(); taken = null; }
    });
})();
