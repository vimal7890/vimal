/* The Rāmāyaṇa reader: remembers what is shown, opens the choices on wide
   screens, fills the kāṇḍa, sarga and verse menus, and steps from sarga to
   sarga with the arrow keys. Without it the page still reads, with every text
   shown. */
(function () {
    var KEY = 'vamsha-ramayana-show';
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
        var kandas = jump.getAttribute('data-kandas').split(',').map(Number);
        var kanda = +jump.getAttribute('data-kanda'), sarga = +jump.getAttribute('data-sarga');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (s) { return s.split(':'); });
        var kSel = jump.querySelector('select[name="k"]'), sSel = jump.querySelector('select[name="s"]'), vSel = jump.querySelector('select[name="v"]');
        kandas.forEach(function (n, i) { kSel.add(new Option(String(i + 1), String(i + 1), false, i + 1 === kanda)); });
        for (var s = 1; s <= kandas[kanda - 1]; s++) sSel.add(new Option(String(s), String(s), false, s === sarga));
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (p) { vSel.add(new Option(p[1], p[0])); });
        kSel.addEventListener('change', function () { location.href = '../' + kSel.value + '/1.html'; });
        sSel.addEventListener('change', function () { location.href = sSel.value + '.html'; });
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
