/* The reader for the texts without one of their own: remembers what is shown,
   opens the choices on wide screens, fills the chapter and verse menus, and
   steps from chapter to chapter with the arrow keys. Without it the page still
   reads, with every text shown. */
(function () {
    var KEY = 'vamsha-texts-show';
    var form = document.querySelector('.show-form');
    if (form) {
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]'));
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved) boxes.forEach(function (b) { if (b.id in saved) b.checked = !!saved[b.id]; });
        form.addEventListener('change', function () {
            // a page without English keeps what was chosen for it elsewhere
            var state = saved || {};
            boxes.forEach(function (b) { state[b.id] = b.checked; });
            saved = state;
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        var details = form.closest('details');
        if (details && window.matchMedia('(min-width: 900px)').matches) details.open = true;
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var cSel = jump.querySelector('select[name="c"]'), vSel = jump.querySelector('select[name="v"]');
        if (cSel) {
            // data-chapters: "1-1~24|2-1~30" is 1.1 to 1.24, then 2.1 to 2.30; "m1=Mātṛkā 1" is one chapter
            var here = jump.getAttribute('data-here');
            jump.getAttribute('data-chapters').split('|').forEach(function (run) {
                var add = function (id, label) { cSel.add(new Option(label, id, false, id === here)); };
                var m = /^((?:\d+-)*)(\d+)~(\d+)$/.exec(run);
                if (!m) { var i = run.indexOf('='); add(run.slice(0, i), run.slice(i + 1)); return; }
                for (var n = +m[2]; n <= +m[3]; n++) add(m[1] + n, (m[1] + n).replace(/-/g, '.'));
            });
            cSel.addEventListener('change', function () { location.href = cSel.value + '.html'; });
        }
        vSel.add(new Option('–', '', true, true));
        [].forEach.call(document.querySelectorAll('.bv'), function (v) { vSel.add(new Option(v.querySelector('.bv-n').textContent, v.id)); });
        vSel.addEventListener('change', function () { if (vSel.value) location.hash = vSel.value; });
        jump.hidden = false;
    }

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var t = event.target;
        if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON|AUDIO)$/.test(t.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
