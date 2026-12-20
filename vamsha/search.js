/* Vaṃśa's search: the box at the end of the menu on every page, and the results
   on search.html. The index (search.json, written by scripts/build.mjs) is fetched
   the first time it is needed. Names are found however they are spelt: with or
   without accents (Kṛṣṇa, Krsna), the usual English way (Krishna, Shiva,
   Bheeshma), typed in Devanagari, or, when nothing matches, one letter off. */
(function () {
    var script = document.currentScript;
    var base = new URL('.', script.src);
    var KINDS = { p: 'People', w: 'Works', t: 'Family trees', c: 'Bhagavad Gītā', v: 'Bhagavad Gītā', g: 'Pages' };
    var ORDER = { p: 0, w: 1, t: 2, c: 3, v: 4, g: 5 };

    /* ---- reading names the forgiving way ---- */
    var EN = { 'ā': 'a', 'ī': 'i', 'ū': 'u', 'ṛ': 'ri', 'ṝ': 'ri', 'ḷ': 'li', 'ṅ': 'n', 'ñ': 'n', 'ṭ': 't', 'ḍ': 'd', 'ṇ': 'n', 'ś': 'sh', 'ṣ': 'sh', 'ṃ': 'n', 'ṁ': 'n', 'ḥ': 'h' };
    var bare = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var english = function (s) {
        return s.normalize('NFC').toLowerCase()
            .replace(/[āīūṛṝḷṅñṭḍṇśṣṃṁḥ]/g, function (c) { return EN[c]; })
            .replace(/c(?!h)/g, 'ch');
    };
    var plain = function (s) {
        return s.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u')
            .replace(/w/g, 'v').replace(/x/g, 'ksh').replace(/[^a-z]+/g, ' ').trim();
    };
    /* Devanagari typed in the box is read as IAST, so अर्जुन finds Arjuna */
    var CONS = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ṅ', 'च': 'c', 'छ': 'ch', 'ज': 'j', 'झ': 'jh', 'ञ': 'ñ', 'ट': 'ṭ', 'ठ': 'ṭh', 'ड': 'ḍ', 'ढ': 'ḍh', 'ण': 'ṇ', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'ś', 'ष': 'ṣ', 'स': 's', 'ह': 'h', 'ळ': 'ḻ' };
    var VOW = { 'अ': 'a', 'आ': 'ā', 'इ': 'i', 'ई': 'ī', 'उ': 'u', 'ऊ': 'ū', 'ऋ': 'ṛ', 'ॠ': 'ṝ', 'ऌ': 'ḷ', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au' };
    var SIGN = { 'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' };
    function iast(s) {
        var out = '', i, ch, next;
        for (i = 0; i < s.length; i++) {
            ch = s[i];
            if (CONS[ch]) {
                out += CONS[ch]; next = s[i + 1];
                if (next === '्') i++;
                else if (SIGN[next]) { out += SIGN[next]; i++; }
                else out += 'a';
            } else if (VOW[ch]) out += VOW[ch];
            else if (ch === 'ं') out += 'ṃ';
            else if (ch === 'ः') out += 'ḥ';
            else out += ch;
        }
        return out;
    }
    /* Is q within one letter (wrong, missing, extra, or two swapped) of part of text? */
    function near(q, text) {
        var m = q.length, i, j, a = [], b = [], c = [], t;
        for (j = 0; j <= m; j++) b[j] = j;
        for (i = 1; i <= text.length; i++) {
            c[0] = 0;
            for (j = 1; j <= m; j++) {
                c[j] = Math.min(b[j] + 1, c[j - 1] + 1, b[j - 1] + (text[i - 1] === q[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && text[i - 1] === q[j - 2] && text[i - 2] === q[j - 1]) c[j] = Math.min(c[j], a[j - 2] + 1);
            }
            if (c[m] <= 1) return true;
            t = a; a = b; b = c; c = t;
        }
        return false;
    }

    /* ---- the index ---- */
    var items = null, loading = null;
    function load() {
        if (!loading) {
            loading = fetch(new URL('search.json', base)).then(function (r) { return r.json(); }).then(function (data) {
                items = data.rows.map(function (r) {
                    var names = r[1] + ' ' + r[3];
                    return {
                        kind: r[0], name: r[1], sa: r[2], aka: r[3], desc: r[4], url: new URL(r[5], base).href,
                        mainKeys: [plain(bare(r[1])), plain(english(r[1]))],
                        nameKeys: [plain(bare(names)), plain(english(names))],
                        textKeys: [plain(bare(r[4] + ' ' + r[6])), plain(english(r[6]))],
                        raw: (r[2] + ' ' + r[1]).toLowerCase(),
                        rawAka: r[3].toLowerCase()
                    };
                });
                return items;
            });
        }
        return loading;
    }
    /* Every word must match. The main name beats another name; a name that starts
       with the word beats one that contains it, which beats a word in a description
       or verse. When nothing matches at all, names one letter off are offered. */
    function search(query) {
        var raw = query.trim().toLowerCase();
        if (!raw) return { hits: [], loose: false };
        var q = plain(bare(/[\u0900-\u097f]/.test(raw) ? iast(raw) : raw));
        var words = q ? q.split(' ') : [];
        // in a phrase, words of one or two letters ("is", "of") are not looked for
        var longer = words.filter(function (w) { return w.length >= 3; });
        if (longer.length) words = longer;
        function score(it, fuzzy) {
            if (it.raw.indexOf(raw) !== -1) return 100;
            if (it.rawAka && it.rawAka.indexOf(raw) !== -1) return 92;
            if (!words.length) return 0;
            var worst = 100;
            for (var w = 0; w < words.length; w++) {
                var word = words[w], s = 0;
                if (fuzzy) s = word.length >= 4 && (near(word, it.nameKeys[0]) || near(word, it.nameKeys[1])) ? 30 : 0;
                else if (it.mainKeys.some(function (k) { return (' ' + k).indexOf(' ' + word) !== -1; })) s = 95;
                else if (it.nameKeys.some(function (k) { return (' ' + k).indexOf(' ' + word) !== -1; })) s = 90;
                else if (it.nameKeys.some(function (k) { return k.indexOf(word) !== -1; })) s = 70;
                else if (word.length >= 3 && it.textKeys.some(function (k) { return k.indexOf(word) !== -1; })) s = 40;
                if (!s) return 0;
                worst = Math.min(worst, s);
            }
            return worst;
        }
        function run(fuzzy) {
            var hits = [];
            items.forEach(function (it) { var s = score(it, fuzzy); if (s) hits.push({ it: it, s: s }); });
            hits.sort(function (a, b) { return b.s - a.s || ORDER[a.it.kind] - ORDER[b.it.kind] || a.it.name.localeCompare(b.it.name, undefined, { numeric: true }); });
            return hits;
        }
        var hits = run(false);
        if (!hits.length) return { hits: run(true), loose: true };
        return { hits: hits, loose: false };
    }
    var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

    /* ---- the box in the menu: suggestions as you type ---- */
    var form = document.querySelector('.site-search');
    if (form) {
        var input = form.querySelector('input');
        var list = document.createElement('ul');
        list.className = 'site-results';
        list.id = 'site-results';
        list.setAttribute('role', 'listbox');
        list.setAttribute('aria-label', 'Suggestions');
        list.hidden = true;
        form.appendChild(list);
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-controls', 'site-results');
        input.setAttribute('aria-expanded', 'false');
        var active = -1, shown = [];
        var close = function () { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
        var mark = function (i) {
            active = i;
            [].forEach.call(list.children, function (li, k) { li.setAttribute('aria-selected', String(k === i)); });
            if (i >= 0 && list.children[i]) input.setAttribute('aria-activedescendant', list.children[i].id);
        };
        var render = function () {
            var r = search(input.value);
            shown = r.hits.slice(0, 8);
            list.innerHTML = '';
            if (!input.value.trim()) { close(); return; }
            shown.forEach(function (h, i) {
                var li = document.createElement('li');
                li.id = 'site-opt-' + i;
                li.setAttribute('role', 'option');
                li.innerHTML = '<a href="' + esc(h.it.url) + '"><span class="r-kind">' + KINDS[h.it.kind] + '</span> <span class="r-name">' + esc(h.it.name) + '</span>' +
                    (h.it.sa ? ' <span class="r-sa" lang="sa">' + esc(h.it.sa) + '</span>' : '') + '</a>';
                list.appendChild(li);
            });
            var more = document.createElement('li');
            more.id = 'site-opt-' + shown.length;
            more.setAttribute('role', 'option');
            more.className = 'r-all';
            more.innerHTML = '<a href="' + esc(new URL('search.html?q=' + encodeURIComponent(input.value.trim()), base).href) + '">' +
                (shown.length ? (r.loose ? 'No exact match; these are one letter off. ' : '') + 'All results for “' + esc(input.value.trim()) + '”' : 'Nothing found for “' + esc(input.value.trim()) + '”') + '</a>';
            list.appendChild(more);
            list.hidden = false;
            input.setAttribute('aria-expanded', 'true');
            mark(-1);
        };
        input.addEventListener('focus', function () { load(); });
        input.addEventListener('input', function () { load().then(render); });
        input.addEventListener('keydown', function (e) {
            if (list.hidden) return;
            var n = list.children.length;
            if (e.key === 'ArrowDown') { e.preventDefault(); mark((active + 1) % n); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); mark((active - 1 + n) % n); }
            else if (e.key === 'Escape') { close(); }
            else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = list.children[active].querySelector('a').href; }
        });
        document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
    }

    /* ---- search.html: every result, grouped ---- */
    var page = document.getElementById('search-results');
    if (page) {
        var q = new URLSearchParams(location.search).get('q') || '';
        var big = document.getElementById('search-q');
        big.value = q;
        if (form) form.querySelector('input').value = q;
        if (q.trim()) {
            load().then(function () {
                var r = search(q);
                if (!r.hits.length) { page.innerHTML = '<p class="none">Nothing found for “' + esc(q) + '”.</p>'; return; }
                var groups = {};
                r.hits.forEach(function (h) { var k = KINDS[h.it.kind]; (groups[k] = groups[k] || []).push(h.it); });
                var html = r.loose ? '<p class="none">No exact match; these are one letter off.</p>' : '';
                html += '<p class="count">' + r.hits.length + ' result' + (r.hits.length === 1 ? '' : 's') + ' for “' + esc(q) + '”</p>';
                Object.keys(groups).forEach(function (k) {
                    var g = groups[k];
                    html += '<section class="r-group"><h2>' + k + ' <span class="r-n">' + g.length + '</span></h2><ol>' + g.slice(0, 200).map(function (it) {
                        return '<li><a href="' + esc(it.url) + '">' + esc(it.name) + '</a>' + (it.sa ? ' <span class="r-sa" lang="sa">' + esc(it.sa) + '</span>' : '') +
                            (it.aka ? ' <span class="r-aka">also ' + esc(it.aka) + '</span>' : '') + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + '</li>';
                    }).join('') + '</ol></section>';
                });
                page.innerHTML = html;
            });
        }
    }
})();
