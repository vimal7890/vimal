/* The Bhāgavata reader: remembers what is shown, opens the choices on wide
   screens, fills the book, chapter and verse menus, and steps from chapter to
   chapter with the arrow keys. Without it the page still reads, with every text
   shown. */
(function () {
    var KEY = 'vamsha-bhagavata-show';
    var form = document.querySelector('.show-form');
    if (form) {
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]'));
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved) boxes.forEach(function (b) { if (b.id in saved) b.checked = !!saved[b.id]; });
        form.addEventListener('change', function () {
            var state = {};
            boxes.forEach(function (b) { state[b.id] = b.checked; });
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        var details = form.closest('details');
        if (details && window.matchMedia('(min-width: 900px)').matches) details.open = true;
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var books = jump.getAttribute('data-books').split(',').map(Number);
        var book = +jump.getAttribute('data-book'), chapter = +jump.getAttribute('data-chapter');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (s) { return s.split(':'); });
        var bSel = jump.querySelector('select[name="b"]'), cSel = jump.querySelector('select[name="c"]'), vSel = jump.querySelector('select[name="v"]');
        books.forEach(function (n, i) { bSel.add(new Option(String(i + 1), String(i + 1), false, i + 1 === book)); });
        for (var c = 1; c <= books[book - 1]; c++) cSel.add(new Option(String(c), String(c), false, c === chapter));
        var seen = {};
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (p) {
            // a number GRETIL gives twice is listed twice, the second marked
            var label = seen[p[1]] ? p[1] + ' (again)' : p[1];
            seen[p[1]] = 1;
            vSel.add(new Option(label, p[0]));
        });
        bSel.addEventListener('change', function () { location.href = '../' + bSel.value + '/1.html'; });
        cSel.addEventListener('change', function () { location.href = cSel.value + '.html'; });
        vSel.addEventListener('change', function () { if (vSel.value) location.hash = vSel.value; });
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
