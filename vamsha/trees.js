/* The family trees page: zooming each tree, the details panel, finding a
   person, and lighting up a person someone has linked to. Without this
   script the page still works: every name is a link to the who's who. */
(function () {
    var panel = document.getElementById('who-panel');
    var body = panel.querySelector('.who-body');
    var closeButton = panel.querySelector('.close');
    var opener = null;
    var people = null;

    /* ---- Zoom: the tools under each tree, and centring on its root ---- */
    [].forEach.call(document.querySelectorAll('.family'), function (family) {
        var tools = family.querySelector('.tools');
        var scroll = family.querySelector('.scroll');
        var tree = family.querySelector('.tree');
        var zoom = 1;
        function set(value) {
            zoom = Math.max(0.05, Math.min(1.6, value));
            tree.style.setProperty('--zoom', zoom.toFixed(3));
        }
        function centre() {
            var root = tree.querySelector('.top > li > .card');
            if (!root) return;
            var r = root.getBoundingClientRect(), s = scroll.getBoundingClientRect();
            scroll.scrollLeft += (r.left + r.width / 2) - (s.left + s.width / 2);
        }
        tools.hidden = false;
        tools.addEventListener('click', function (event) {
            var button = event.target.closest('button');
            if (!button) return;
            var kind = button.getAttribute('data-zoom');
            if (kind === 'in') set(zoom * 1.25);
            else if (kind === 'out') set(zoom / 1.25);
            else {
                // Text does not shrink in exact proportion, so measure twice.
                set(1);
                set(Math.min(1, (scroll.clientWidth - 8) / tree.scrollWidth));
                if (scroll.scrollWidth > scroll.clientWidth) set(zoom * (scroll.clientWidth - 8) / scroll.scrollWidth);
            }
            centre();
        });
        centre();
    });

    /* ---- The panel: a person's entry, borrowed from the who's who ---- */
    function load() {
        if (!people) {
            people = fetch('people.html').then(function (response) {
                if (!response.ok) throw new Error(response.status);
                return response.text();
            }).then(function (text) {
                return new DOMParser().parseFromString(text, 'text/html');
            });
        }
        return people;
    }
    function show(id, from) {
        load().then(function (doc) {
            var entry = doc.getElementById('p-' + id);
            if (!entry) throw new Error('missing');
            var copy = document.importNode(entry, true);
            copy.removeAttribute('id');
            // Links into the trees stay on this page.
            [].forEach.call(copy.querySelectorAll('a[href^="family-trees.html#"]'), function (a) {
                a.setAttribute('href', a.getAttribute('href').replace('family-trees.html', ''));
            });
            body.innerHTML = '';
            body.appendChild(copy);
            var more = document.createElement('p');
            more.className = 'see';
            more.innerHTML = '<a href="people.html#p-' + id + '">Open in the who\u2019s who</a>';
            body.appendChild(more);
            opener = from || opener;
            panel.hidden = false;
            panel.scrollTop = 0;
            closeButton.focus();
        }).catch(function () {
            location.href = 'people.html#p-' + id;
        });
    }
    function hide() {
        panel.hidden = true;
        if (opener && document.contains(opener)) opener.focus();
    }
    closeButton.addEventListener('click', hide);
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !panel.hidden) hide();
    });
    document.addEventListener('click', function (event) {
        var link = event.target.closest('a[data-p]');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        if (!link.closest('.tree') && !link.closest('.panel')) return;
        event.preventDefault();
        show(link.getAttribute('data-p'), link.closest('.panel') ? opener : link);
    });

    /* ---- Lighting up a person in a tree ---- */
    function light(target) {
        if (!target) return;
        var fold = target.closest('details');
        if (fold) fold.open = true;
        var lit = document.querySelectorAll('.lit');
        [].forEach.call(lit, function (el) { el.classList.remove('lit'); });
        var mark = target.matches('.card, .chip') ? target : target.querySelector('.ln') || target;
        mark.classList.add('lit');
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        setTimeout(function () { mark.classList.remove('lit'); }, 4000);
    }
    function fromHash() {
        var id = decodeURIComponent(location.hash.slice(1));
        if (/^[tcl]-/.test(id)) light(document.getElementById(id));
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();

    /* ---- Finding a person ---- */
    var form = document.querySelector('.find');
    var input = document.getElementById('find-name');
    var options = [].slice.call(document.querySelectorAll('#names option'));
    if (form && input && options.length) {
        form.hidden = false;
        var go = function () {
            var value = input.value.trim().toLowerCase();
            var match = options.filter(function (o) { return o.value.toLowerCase() === value; })[0] ||
                options.filter(function (o) { return o.value.toLowerCase().indexOf(value) === 0; })[0];
            if (!value || !match) return;
            var anchor = match.getAttribute('data-t');
            history.replaceState(null, '', '#' + anchor);
            light(document.getElementById(anchor));
        };
        form.addEventListener('submit', function (event) { event.preventDefault(); go(); });
        input.addEventListener('change', go);
    }
})();
