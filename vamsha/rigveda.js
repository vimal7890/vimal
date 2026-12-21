/* Remembers the Ṛgveda reading choices and fills the maṇḍala, sūkta and verse
   menus. Without it, every Sanskrit and transliteration line remains visible. */
(function () {
    var KEY = 'vamsha-rigveda-show';
    var form = document.querySelector('.show-form');
    if (form) {
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]'));
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved) boxes.forEach(function (box) { if (box.id in saved) box.checked = !!saved[box.id]; });
        form.addEventListener('change', function () {
            var state = {};
            boxes.forEach(function (box) { state[box.id] = box.checked; });
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        var details = form.closest('details');
        if (details && window.matchMedia('(min-width: 900px)').matches) details.open = true;
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var mandalas = jump.getAttribute('data-mandalas').split(',').map(Number);
        var mandala = +jump.getAttribute('data-mandala'), sukta = +jump.getAttribute('data-sukta');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (item) { return item.split(':'); });
        var mSel = jump.querySelector('select[name="m"]');
        var sSel = jump.querySelector('select[name="s"]');
        var vSel = jump.querySelector('select[name="v"]');
        mandalas.forEach(function (count, index) {
            mSel.add(new Option(String(index + 1), String(index + 1), false, index + 1 === mandala));
        });
        for (var n = 1; n <= mandalas[mandala - 1]; n++) sSel.add(new Option(String(n), String(n), false, n === sukta));
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (verse) { vSel.add(new Option(verse[1], verse[0])); });
        mSel.addEventListener('change', function () { location.href = '../' + mSel.value + '/1.html'; });
        sSel.addEventListener('change', function () { location.href = sSel.value + '.html'; });
        vSel.addEventListener('change', function () { if (vSel.value) location.hash = vSel.value; });
        jump.hidden = false;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var target = event.target;
        if (target && (target.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON|AUDIO)$/.test(target.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"], .pager a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
