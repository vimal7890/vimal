/* Remembers the Harivaṃśa reading choices and fills the chapter and verse
   menus. Without it, every Sanskrit and transliteration line remains visible. */
(function () {
    var KEY = 'vamsha-harivamsha-show';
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
        var count = +jump.getAttribute('data-chapters');
        var chapter = +jump.getAttribute('data-chapter');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (item) { return item.split(':'); });
        var cSel = jump.querySelector('select[name="chapter"]');
        var vSel = jump.querySelector('select[name="verse"]');
        for (var c = 1; c <= count; c++) cSel.add(new Option(String(c), String(c), false, c === chapter));
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (verse) { vSel.add(new Option(verse[1], verse[0])); });
        cSel.addEventListener('change', function () { location.href = cSel.value + '.html'; });
        vSel.addEventListener('change', function () { if (vSel.value) location.hash = vSel.value; });
        jump.hidden = false;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var target = event.target;
        if (target && (target.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON|AUDIO)$/.test(target.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
