/* The family trees page: zooming each tree, the details panel, finding a
   person, and lighting up a person someone has linked to. Without this
   script the page still works: every name is a link to the person's page. */
(function () {
    var panel = document.getElementById('who-panel');
    var body = panel.querySelector('.who-body');
    var closeButton = panel.querySelector('.close');
    var opener = null;
    var pages = {};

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

    /* ---- The panel: the name, note, family, works and sources, from the person's page ---- */
    function load(id) {
        if (!pages[id]) {
            pages[id] = fetch('people/' + id + '.html').then(function (response) {
                if (!response.ok) throw new Error(response.status);
                return response.text();
            }).then(function (text) {
                return new DOMParser().parseFromString(text, 'text/html');
            });
        }
        return pages[id];
    }
    function entry(doc) {
        var who = document.createElement('article');
        who.className = 'who';
        var add = function (tag, from, cls) {
            if (!from) return;
            var el = document.createElement(tag);
            if (cls) el.className = cls;
            el.innerHTML = from.innerHTML;
            who.appendChild(el);
        };
        add('h3', doc.querySelector('.person-head h1'));
        add('p', doc.querySelector('.person-head .aka'), 'aka');
        add('p', doc.querySelector('.person-main .lead'));
        var list = document.createElement('dl');
        var facts = doc.querySelector('.infobox dl');
        if (facts) list.innerHTML = facts.innerHTML;
        [['Works', 'works-h'], ['Sources', 'src-h']].forEach(function (part) {
            var items = doc.querySelectorAll('[aria-labelledby="' + part[1] + '"] li');
            if (!items.length) return;
            var dt = document.createElement('dt'), dd = document.createElement('dd');
            dt.textContent = part[0];
            dd.innerHTML = [].map.call(items, function (li) { return li.innerHTML; }).join(', ');
            list.appendChild(dt);
            list.appendChild(dd);
        });
        who.appendChild(list);
        // The person's page is one folder down; links into the trees stay on this page.
        [].forEach.call(who.querySelectorAll('a[href^="../"]'), function (a) {
            a.setAttribute('href', a.getAttribute('href').replace(/^\.\.\/(family-trees\.html(?=#))?/, ''));
        });
        return who;
    }
    function show(id, from) {
        load(id).then(function (doc) {
            body.innerHTML = '';
            body.appendChild(entry(doc));
            var more = document.createElement('p');
            more.className = 'see';
            more.innerHTML = '<a href="people/' + id + '.html">Open their page</a>';
            body.appendChild(more);
            opener = from || opener;
            panel.hidden = false;
            panel.scrollTop = 0;
            closeButton.focus();
        }).catch(function () {
            location.href = 'people/' + id + '.html';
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
