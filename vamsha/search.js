/* Indology 101's search: the magnifying glass at the end of the menu on every page,
   which opens the search panel (so do / and Ctrl+K or ⌘K), and the results on
   search.html. The index (search.json, written by scripts/build.mjs) is fetched
   the first time it is needed. Names are found however they are spelt: with or
   without accents (Kṛṣṇa, Krsna), the usual English way (Krishna, Shiva,
   Bheeshma), typed in Devanagari, or, when nothing matches, one letter off.
   Reference shortcuts resolve verses such as "rv 3.62.10", "hv 1.1", "dhp 1" and
   "manusmriti 8.20"; "mn 10" and "sn 56.11" the texts of the Pāli canon. */
(function () {
    var script = document.currentScript;
    var base = new URL('.', script.src);
    var KINDS = { p: 'People', w: 'Works', t: 'Family trees', c: 'Bhagavad Gītā', v: 'Bhagavad Gītā', b: 'Bhāgavata Purāṇa', q: 'Ṛgveda', r: 'Rāmāyaṇa', h: 'Harivaṃśa', d: 'Dhammapada', u: 'Upaniṣads', x: 'Other texts', l: 'Pāli canon', g: 'Pages' };
    var KIND = { p: 'Person', w: 'Work', t: 'Family tree', c: 'Gītā chapter', v: 'Gītā verse', b: 'Bhāgavata', q: 'Ṛgveda hymn', r: 'Rāmāyaṇa', h: 'Harivaṃśa chapter', d: 'Dhammapada vagga', u: 'Upaniṣad', x: 'Text', l: 'Pāli canon', g: 'Page' };
    var ORDER = { p: 0, w: 1, t: 2, c: 3, v: 4, b: 5, q: 6, r: 7, h: 8, d: 9, u: 10, x: 11, l: 12, g: 13 };

    /* ---- reading names the forgiving way ---- */
    var EN = { 'ā': 'a', 'ī': 'i', 'ū': 'u', 'ṛ': 'ri', 'ṝ': 'ri', 'ḷ': 'li', 'ṅ': 'n', 'ñ': 'n', 'ṭ': 't', 'ḍ': 'd', 'ṇ': 'n', 'ś': 'sh', 'ṣ': 'sh', 'ṃ': 'n', 'ṁ': 'n', 'ḥ': 'h' };
    var bare = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var english = function (s) {
        return s.normalize('NFC').toLowerCase()
            .replace(/[āīūṛṝḷṅñṭḍṇśṣṃṁḥ]/g, function (c) { return EN[c]; })
            .replace(/c(?!h)/g, 'ch');
    };
    /* numbers stay, with the dot between them, so 2.47 finds that verse */
    var plain = function (s) {
        return s.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u')
            .replace(/w/g, 'v').replace(/x/g, 'ksh').replace(/[^a-z0-9.]+/g, ' ')
            .replace(/(^|\s)\.+/g, '$1').replace(/\.+(\s|$)/g, '$1').trim();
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
                        one: r[0] === 'x' && r[6] === 'one',
                        no: r[0] === 'l' ? r[6] : '',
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
        // in a phrase, words of one or two letters ("is", "of") are not looked for;
        // numbers always are
        var longer = words.filter(function (w) { return w.length >= 3 || /\d/.test(w); });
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
        // book.chapter.verse (12.2.33, or bhp 12.2.33) goes straight to that verse of the Bhāgavata
        var ref = /^(?:(?:srimad\s*)?bhagavat(?:a|am)?(?:\s*purana)?|bhp|sb)?\s*(\d{1,2})\.(\d{1,3})\.(\d{1,3})$/.exec(bare(raw).replace(/\s+/g, ' '));
        if (ref) {
            var name = 'Bhāgavata Purāṇa ' + (+ref[1]) + '.' + (+ref[2]);
            var chap = items.filter(function (it) { return it.kind === 'b' && it.name === name; })[0];
            if (chap) {
                var verse = {}; for (var k in chap) verse[k] = chap[k];
                verse.name = name + '.' + (+ref[3]);
                verse.url = chap.url + '#v' + (+ref[3]);
                hits = [{ it: verse, s: 200 }].concat(hits.filter(function (h) { return h.it !== chap; }));
            }
        }
        // ramayana 1.1.1 (or rm 1.1.1) goes straight to that verse of the Rāmāyaṇa
        var rref = /^(?:ramayana|valmiki\s+ramayana|rm)\s*(\d{1,2})\.(\d{1,3})\.(\d{1,3})$/.exec(bare(raw).replace(/\s+/g, ' '));
        if (rref) {
            var rname = 'Rāmāyaṇa ' + (+rref[1]) + '.' + (+rref[2]);
            var rsarga = items.filter(function (it) { return it.kind === 'r' && it.name === rname; })[0];
            if (rsarga) {
                var rverse = {}; for (var rk in rsarga) rverse[rk] = rsarga[rk];
                rverse.name = rname + '.' + (+rref[3]);
                rverse.url = rsarga.url + '#v' + (+rref[3]);
                hits = [{ it: rverse, s: 200 }].concat(hits.filter(function (h) { return h.it !== rsarga; }));
            }
        }
        // rigveda 3.62.10 (or rv 3.62.10) goes straight to that verse of the Ṛgveda
        var qref = /^(?:rigveda|rgveda|rv)\s*(\d{1,2})\.(\d{1,3})\.(\d{1,3})$/.exec(bare(raw).replace(/\s+/g, ' '));
        if (qref) {
            var qname = 'Ṛgveda ' + (+qref[1]) + '.' + (+qref[2]);
            var qsukta = items.filter(function (it) { return it.kind === 'q' && it.name === qname; })[0];
            if (qsukta) {
                var qverse = {}; for (var qk in qsukta) qverse[qk] = qsukta[qk];
                qverse.name = qname + '.' + (+qref[3]);
                qverse.url = qsukta.url + '#v' + (+qref[3]);
                qverse.desc = '';
                hits = [{ it: qverse, s: 200 }].concat(hits.filter(function (h) { return h.it !== qsukta; }));
            }
        }
        // harivamsha 1.1 (or hv 1.1) goes straight to the critical-edition verse
        var href = /^(?:harivamsha|harivamsa|hv)\s*(\d{1,3})\.(\d{1,3})$/.exec(bare(raw).replace(/\s+/g, ' '));
        if (href) {
            var hname = 'Harivaṃśa ' + (+href[1]);
            var hchapter = items.filter(function (it) { return it.kind === 'h' && it.name === hname; })[0];
            if (hchapter) {
                var hver = {}; for (var hk in hchapter) hver[hk] = hchapter[hk];
                hver.name = hname + '.' + (+href[2]);
                hver.url = hchapter.url + '#v' + (+href[2]);
                hits = [{ it: hver, s: 200 }].concat(hits.filter(function (h) { return h.it !== hchapter; }));
            }
        }
        // Dhammapada verse numbers are global across the 26 vaggas.
        var dref = /^(?:dhammapada|dhp)\s*(\d{1,3})$/.exec(bare(raw).replace(/\s+/g, ' '));
        if (dref) {
            var dnumber = +dref[1];
            var dvagga = items.filter(function (it) { return it.kind === 'd'; }).filter(function (it) {
                var range = /^Dhp\s+(\d+)-(\d+)$/i.exec(it.aka);
                return range && dnumber >= +range[1] && dnumber <= +range[2];
            })[0];
            if (dvagga) {
                var dverse = {}; for (var dk in dvagga) dverse[dk] = dvagga[dk];
                dverse.name = 'Dhammapada ' + dnumber;
                dverse.url = dvagga.url + '#v' + dnumber;
                hits = [{ it: dverse, s: 200 }].concat(hits.filter(function (h) { return h.it !== dvagga; }));
            }
        }
        // any other text by name and number: manusmriti 8.20, agni purana 12.3, vishnu purana 1.2.3
        var xref = /^(.*[^\d.\s])\s*(\d+(?:\.\d+)*)$/.exec(raw);
        if (xref) {
            var xname = plain(bare(/[\u0900-\u097f]/.test(xref[1]) ? iast(xref[1]) : xref[1])), nums = xref[2].split('.');
            var named = function (it, name) { return it.kind === 'x' && it.mainKeys.indexOf(name) !== -1; };
            var last = nums.pop(), whole = nums.length ? xname + ' ' + nums.join('.') : xname;
            var xch = items.filter(function (it) { return named(it, whole) && (nums.length || it.one); })[0];
            if (xch) {
                var xver = {}; for (var xk in xch) xver[xk] = xch[xk];
                xver.name = xch.name + (nums.length ? '.' : ' ') + last;
                xver.url = xch.url + '#v' + last;
                hits = [{ it: xver, s: 200 }].concat(hits.filter(function (h) { return h.it !== xch; }));
            }
        }
        // a text of the Pāli canon by its usual number: mn 10, sn 56.11, an 1.5 (in a range), bu vb pj 1
        var lref = /^([a-z]+(?: (?:vb|ap))?)\.? ?((?:(?:pj|ss|ay|np|pc|pd|sk|as) ?)?)([\d.]+)$/.exec(raw.replace(/\s+/g, ' '));
        if (lref) {
            var lno = lref[3].split('.'), lend = +lno.pop(), lhead = lref[1] + ' ' + lref[2].trim() + lno.map(function (n) { return n + '.'; }).join('');
            var ltext = items.filter(function (it) {
                if (it.kind !== 'l' || it.no.indexOf(lhead) !== 0) return false;
                var span = /^(\d+)(?:-(\d+))?$/.exec(it.no.slice(lhead.length));
                return span && lend >= +span[1] && lend <= +(span[2] || span[1]);
            })[0];
            if (ltext) hits = [{ it: ltext, s: 200 }].concat(hits.filter(function (h) { return h.it !== ltext; }));
        }
        if (!hits.length) return { hits: run(true), loose: true };
        return { hits: hits, loose: false };
    }
    var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

    /* ---- the search panel, opened from the magnifying glass ---- */
    var GLASS = '<svg class="icon-glass" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
    var opener = document.querySelector('.search-open');
    var dialog = null, input, list, active = -1;
    var row = function (it, i) {
        return '<li id="sd-opt-' + i + '" role="option" aria-selected="false"><a href="' + esc(it.url) + '" tabindex="-1">' +
            '<span class="r-top"><span class="r-name">' + esc(it.name) + '</span> ' +
            (it.sa ? '<span class="r-sa" lang="sa">' + esc(it.sa) + '</span> ' : '') +
            '<span class="r-kind">' + KIND[it.kind] + '</span></span> ' +
            (it.desc ? '<span class="r-desc">' + esc(it.desc) + '</span>' : '') + '</a></li>';
    };
    function mark(i) {
        active = i;
        [].forEach.call(list.children, function (li, k) { li.setAttribute('aria-selected', String(k === i)); });
        if (i >= 0 && list.children[i]) {
            input.setAttribute('aria-activedescendant', list.children[i].id);
            list.children[i].scrollIntoView({ block: 'nearest' });
        } else input.removeAttribute('aria-activedescendant');
    }
    function render() {
        var q = input.value.trim();
        if (!q) { list.hidden = true; list.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); mark(-1); return; }
        var r = search(q), shown = r.hits.slice(0, 8);
        var all = esc(new URL('search.html?q=' + encodeURIComponent(q), base).href);
        list.innerHTML = shown.map(function (h, i) { return row(h.it, i); }).join('') +
            '<li id="sd-opt-' + shown.length + '" role="option" aria-selected="false" class="r-all"><a href="' + all + '" tabindex="-1">' +
            (shown.length ? (r.loose ? 'No exact match; these are one letter off. ' : '') +
                (r.hits.length > shown.length ? 'All ' + r.hits.length + ' results for “' + esc(q) + '” →' : 'Open these on the search page →')
                : 'Nothing found for “' + esc(q) + '”') + '</a></li>';
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        mark(shown.length ? 0 : -1);
    }
    function build() {
        dialog = document.createElement('dialog');
        dialog.className = 'search-dialog';
        dialog.setAttribute('aria-label', 'Search');
        dialog.innerHTML =
            '<form class="search-bar" role="search" action="' + esc(new URL('search.html', base).href) + '">' + GLASS +
            '<label class="visually-hidden" for="sd-q">Search texts and people</label>' +
            '<input id="sd-q" name="q" type="search" placeholder="Search people, works and verses…" autocomplete="off" spellcheck="false" enterkeyhint="go"' +
            ' role="combobox" aria-autocomplete="list" aria-controls="sd-list" aria-expanded="false">' +
            '<button type="button" class="search-close" aria-label="Close search">Close</button></form>' +
            '<ul id="sd-list" class="search-list" role="listbox" aria-label="Results" hidden></ul>' +
            '<p class="search-keys"><kbd>↑</kbd> <kbd>↓</kbd> to choose · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close</p>';
        document.body.appendChild(dialog);
        input = dialog.querySelector('input');
        list = dialog.querySelector('.search-list');
        input.addEventListener('input', function () { load().then(render); });
        input.addEventListener('keydown', function (e) {
            var n = list.hidden ? 0 : list.children.length;
            if (e.key === 'ArrowDown' && n) { e.preventDefault(); mark((active + 1) % n); }
            else if (e.key === 'ArrowUp' && n) { e.preventDefault(); mark((active - 1 + n) % n); }
            else if (e.key === 'Enter' && active >= 0 && n) { e.preventDefault(); location.href = list.children[active].querySelector('a').href; }
            // one Escape closes the panel, even with text in the field
            else if (e.key === 'Escape') { e.preventDefault(); dialog.close(); }
        });
        list.addEventListener('mousemove', function (e) {
            var li = e.target.closest('li');
            if (li && li.parentNode === list) mark([].indexOf.call(list.children, li));
        });
        dialog.querySelector('.search-close').addEventListener('click', function () { dialog.close(); });
        // a click on the dimmed page around the panel closes it
        dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    }
    function openSearch() {
        if (!dialog) build();
        if (!dialog.open) dialog.showModal();
        input.focus();
        input.select();
        load();
    }
    if (opener) {
        opener.setAttribute('aria-haspopup', 'dialog');
        opener.addEventListener('click', function (e) {
            if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.HTMLDialogElement) return;
            e.preventDefault();
            openSearch();
        });
        document.addEventListener('keydown', function (e) {
            var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName));
            if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey && window.HTMLDialogElement) { e.preventDefault(); openSearch(); }
            else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && window.HTMLDialogElement) { e.preventDefault(); openSearch(); }
        });
    }

    /* ---- search.html: every result, grouped, as you type ---- */
    var page = document.getElementById('search-results');
    if (page) {
        var big = document.getElementById('search-q');
        var show = function (q) {
            if (!q.trim()) { page.innerHTML = ''; return; }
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
        };
        var update = function () {
            var q = big.value;
            var url = new URL(location.href);
            if (q.trim()) url.searchParams.set('q', q.trim()); else url.searchParams.delete('q');
            history.replaceState(null, '', url);
            load().then(function () { show(q); });
        };
        big.value = new URLSearchParams(location.search).get('q') || '';
        if (big.value.trim()) load().then(function () { show(big.value); });
        var timer = 0;
        big.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(update, 120); });
        big.form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); update(); });
    }
})();
