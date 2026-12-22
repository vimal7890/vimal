/* Every reader's page of text: remembers what is shown, closes that menu when
   you press elsewhere, fills the verse menu, and steps to the page before or
   after with the arrow keys. Without it the page still reads, with the default
   texts shown. */
(function () {
    var form = document.querySelector('.show-form');
    if (form) {
        // each reader keeps its own choice, under the key on its form
        var KEY = form.getAttribute('data-key');
        var read = function () {
            try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; }
        };
        // a text this page does not have is disabled, and is left out of what is remembered
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]:not(:disabled)'));
        var saved = read();
        boxes.forEach(function (b) { if (b.id in saved) b.checked = !!saved[b.id]; });
        form.addEventListener('change', function () {
            var state = read();
            boxes.forEach(function (b) { state[b.id] = b.checked; });
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        // a link to something in a text that is not shown (the notes, from Attributions) shows it, this once
        var reveal = function () {
            var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
            var text = target && target.closest('[data-show]');
            var box = text && document.getElementById('show-' + text.getAttribute('data-show'));
            if (box && !box.checked && !box.disabled) { box.checked = true; target.scrollIntoView(); }
        };
        window.addEventListener('hashchange', reveal);
        reveal();
        var details = form.closest('details');
        document.addEventListener('click', function (event) {
            if (details.open && !details.contains(event.target)) details.open = false;
        });
        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape' || !details.open) return;
            details.open = false;
            details.querySelector('summary').focus();
        });
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var select = jump.querySelector('select');
        var count = +jump.getAttribute('data-count');
        if (count) {
            // a page for each verse (the Gītā): 1 to the last of the chapter
            var here = +jump.getAttribute('data-verse');
            for (var v = 1; v <= count; v++) select.add(new Option(String(v), String(v), false, v === here));
            select.addEventListener('change', function () { location.href = select.value + '.html'; });
        } else if (!jump.hasAttribute('data-verses')) {
            // no list given: the verses on the page, by the number each one shows
            select.add(new Option('–', '', true, true));
            [].forEach.call(document.querySelectorAll('.bv[id], .bv-part'), function (v) { select.add(new Option(v.dataset.n || v.querySelector('.bv-n').textContent, v.id)); });
            select.addEventListener('change', function () { if (select.value) location.hash = select.value; });
        } else {
            // every verse on this page: "anchor:number anchor:number …"
            var seen = {};
            select.add(new Option('–', '', true, true));
            jump.getAttribute('data-verses').split(' ').forEach(function (item) {
                var at = item.indexOf(':'), number = item.slice(at + 1);
                // a number the source gives twice is listed twice, the second marked
                select.add(new Option(seen[number] ? number + ' (again)' : number, item.slice(0, at)));
                seen[number] = true;
            });
            select.addEventListener('change', function () { if (select.value) location.hash = select.value; });
        }
        jump.hidden = false;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var t = event.target;
        if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON|AUDIO)$/.test(t.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"], .pager a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
