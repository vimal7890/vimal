/* Every page of a text: remembers what is shown, closes that panel when you leave it, fills the
   verse menu, and goes to the page before or after with the arrow keys. In a book, book.js takes
   the menu and the keys over. Without this script the page still reads, with the usual texts shown. */
(function () {
    'use strict';
    var form = document.querySelector('.show-form');
    if (form) {
        // each reader keeps its own choice, under the key on its form
        var KEY = form.dataset.key, details = form.closest('details');
        var read = function () {
            try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; }
        };
        // a text this page does not have is disabled, and is left out of what is remembered
        var boxes = [].slice.call(form.querySelectorAll('input:not(:disabled)'));
        var saved = read();
        boxes.forEach(function (b) { if (b.id in saved) b.checked = !!saved[b.id]; });
        // no-iast, no-en…: site.css leaves them out
        var mark = function () { boxes.forEach(function (b) { document.documentElement.classList.toggle('no-' + b.id.slice(5), !b.checked); }); };
        mark();
        form.addEventListener('change', function (event) {
            if (!boxes.some(function (b) { return b.checked; })) event.target.checked = true; // something is always shown
            mark();
            var state = read();
            boxes.forEach(function (b) { state[b.id] = b.checked; });
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        // a link to something in a text that is not shown shows it, this once
        var reveal = function () {
            var id = '';
            try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* a % by itself cannot be read */ }
            var target = id && document.getElementById(id);
            var text = target && target.closest('[data-show]');
            var box = text && document.getElementById('show-' + text.dataset.show);
            if (box && !box.checked && !box.disabled) { box.checked = true; mark(); target.scrollIntoView(); }
        };
        window.addEventListener('hashchange', reveal);
        reveal();
        var shut = function (event) { if (details.open && !details.contains(event.target)) details.open = false; };
        document.addEventListener('pointerdown', shut);
        document.addEventListener('focusin', shut);
        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape' || !details.open) return;
            details.open = false;
            details.querySelector('summary').focus();
        });
    }

    var jump = document.querySelector('.jump'), select = jump && jump.querySelector('select');
    if (select) {
        var count = +select.dataset.count;
        if (count) { // a page for each verse (the Gītā's commentaries)
            for (var v = 1; v <= count; v++) select.add(new Option(v, v + '.html', false, v === +select.dataset.verse));
        } else { // the verses on this page, by the number each one shows
            [].forEach.call(document.querySelectorAll('.bv[id], .bv-part'), function (el) {
                select.add(new Option((el.dataset.n || el.querySelector('.bv-n').textContent).trim().split('.').pop(), '#' + el.id));
            });
        }
        // the arrow keys only move along the list: Enter, or leaving it, goes there
        var typing = false, was = select.selectedIndex;
        var go = function () {
            typing = false;
            if (select.selectedIndex === was) return;
            was = select.selectedIndex;
            location.href = select.value;
        };
        select.addEventListener('focus', function () { was = select.selectedIndex; });
        select.addEventListener('keydown', function (event) { if (event.key === 'Enter' && typing) { event.preventDefault(); go(); } else typing = !/^(Tab|Shift|Escape)$/.test(event.key); });
        select.addEventListener('pointerdown', function () { typing = false; was = select.selectedIndex; });
        select.addEventListener('change', function () { if (!typing) go(); });
        select.addEventListener('blur', function () { if (typing) go(); });
        jump.hidden = select.length < 2;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var t = event.target;
        if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.closest && t.closest('dialog'))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.pager a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
