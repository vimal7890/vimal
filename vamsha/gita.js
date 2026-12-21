/* The Gītā reader: remembers which texts are shown, opens the choices on wide
   screens, fills the chapter and verse menus, and steps with the arrow keys.
   Without it the page still reads, with the default texts shown. */
(function () {
    var KEY = 'vamsha-gita-show-v2';
    var form = document.querySelector('.show-form');
    if (form) {
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]'));
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved) boxes.forEach(function (b) { if (!b.disabled && b.id in saved) b.checked = !!saved[b.id]; });
        form.addEventListener('change', function () {
            var state = {};
            try { state = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { state = {}; }
            boxes.forEach(function (b) { if (!b.disabled) state[b.id] = b.checked; });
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
        if (details && window.matchMedia('(min-width: 900px)').matches) details.open = true;
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var counts = jump.getAttribute('data-counts').split(',').map(Number);
        var here = +jump.getAttribute('data-chapter');
        var verse = +jump.getAttribute('data-verse');
        var cSel = jump.querySelector('select[name="c"]');
        var vSel = jump.querySelector('select[name="v"]');
        counts.forEach(function (n, i) { cSel.add(new Option(String(i + 1), String(i + 1), false, i + 1 === here)); });
        for (var v = 1; v <= counts[here - 1]; v++) vSel.add(new Option(String(v), String(v), false, v === verse));
        cSel.addEventListener('change', function () { location.href = '../' + cSel.value + '/1.html'; });
        vSel.addEventListener('change', function () { location.href = vSel.value + '.html'; });
        jump.hidden = false;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var t = event.target;
        if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(t.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"], .pager a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
