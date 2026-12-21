/* The Upaniṣads reader: remembers what is shown, opens the choices on wide
   screens, fills the Upaniṣad, part and passage menus, and steps from part to
   part with the arrow keys. Without it the page still reads, with everything
   but the commentary shown. */
(function () {
    var KEY = 'vamsha-upanisad-show';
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
        // data-ups: "key:parts:name,…"; an Upaniṣad of one part is read on its index page
        var ups = jump.getAttribute('data-ups').split(',').map(function (s) { var p = s.split(':'); return { key: p[0], parts: +p[1], name: p.slice(2).join(':') }; });
        var cur = jump.getAttribute('data-up'), part = +jump.getAttribute('data-part');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (s) { var i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; });
        var uSel = jump.querySelector('select[name="u"]'), pSel = jump.querySelector('select[name="p"]'), vSel = jump.querySelector('select[name="v"]');
        var here = null;
        ups.forEach(function (u) { if (u.key === cur) here = u; uSel.add(new Option(u.name, u.key, false, u.key === cur)); });
        if (pSel && here) for (var n = 1; n <= here.parts; n++) pSel.add(new Option(String(n), String(n), false, n === part));
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (p) { vSel.add(new Option(p[1], p[0])); });
        uSel.addEventListener('change', function () { location.href = '../' + uSel.value + '/index.html'; });
        if (pSel) pSel.addEventListener('change', function () { location.href = pSel.value + '.html'; });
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
