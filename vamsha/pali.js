/* The Pāli reader, beyond what reader.js does for every text: sets the Pāli in
   Devanagari when that is asked for, and opens the commentary under the passage
   it explains (fetched from the page's -c.html). Without it the page reads as it
   is, with links to the commentary. */
(function () {
    var $ = function (s, el) { return (el || document).querySelector(s); };
    var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
    var box = function (id) { return document.getElementById('show-' + id); };

    /* ---- Pāli in Devanagari ---- */
    var CONS = { kh: 'ख', gh: 'घ', ch: 'छ', jh: 'झ', 'ṭh': 'ठ', 'ḍh': 'ढ', th: 'थ', dh: 'ध', ph: 'फ', bh: 'भ', 'ḷh': 'ळ्ह', k: 'क', g: 'ग', 'ṅ': 'ङ', c: 'च', j: 'ज', 'ñ': 'ञ', 'ṭ': 'ट', 'ḍ': 'ड', 'ṇ': 'ण', t: 'त', d: 'द', n: 'न', p: 'प', b: 'ब', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', s: 'स', h: 'ह', 'ḷ': 'ळ' };
    var VOW = { a: 'अ', 'ā': 'आ', i: 'इ', 'ī': 'ई', u: 'उ', 'ū': 'ऊ', e: 'ए', o: 'ओ' };
    var SIGN = { a: '', 'ā': 'ा', i: 'ि', 'ī': 'ी', u: 'ु', 'ū': 'ू', e: 'े', o: 'ो' };
    function deva(text) {
        var s = text.normalize('NFC').toLowerCase(), out = '', i = 0, two, c, v;
        while (i < s.length) {
            two = s.substr(i, 2);
            c = CONS[two] ? two : CONS[s[i]] ? s[i] : '';
            if (c) {
                i += c.length; v = s[i];
                if (v in SIGN) { out += CONS[c] + SIGN[v]; i++; } else out += CONS[c] + '्';
            } else if (VOW[s[i]]) out += VOW[s[i++]];
            else if (s[i] === 'ṃ' || s[i] === 'ṁ') { out += 'ं'; i++; }
            else if (/\d/.test(s[i])) out += '०१२३४५६७८९'[+s[i++]];
            else if (s[i] === '.' && s[i + 1] !== '.' && s[i - 1] !== '.') { out += '।'; i++; }
            else out += s[i++];
        }
        return out;
    }
    /* A copy of el with its words in Devanagari, its bold and line breaks kept. */
    function inDeva(el) {
        var copy = el.cloneNode(true), walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), n;
        while ((n = walk.nextNode())) n.nodeValue = deva(n.nodeValue);
        copy.lang = 'pi';
        copy.classList.add('pl-deva');
        return copy;
    }
    function setDeva(on, within) {
        document.body.classList.toggle('with-deva', on);
        if (on) $$('[lang="pi-Latn"]', within || $('.reader-main')).forEach(function (el) {
            if (el.closest('.verse-head, .ch-sub, .pl-unit h2') || el.dataset.deva) return;
            el.dataset.deva = '1';
            var made = inDeva(el), home = el.parentNode;
            // the Pāli's own box can be hidden without hiding this one
            if (home.classList.contains('pl-pi')) {
                var d = document.createElement('div');
                d.className = 'pl-dv'; d.appendChild(made); home.parentNode.insertBefore(d, home);
            } else home.insertBefore(made, el);
        });
    }

    /* ---- the commentary, under its passage ---- */
    var coms = null;
    function loadComs(url) {
        if (!coms) coms = fetch(url.split('#')[0]).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
            return new DOMParser().parseFromString(t, 'text/html');
        });
        return coms;
    }
    var links = $$('a.pl-c');
    function openCom(link) {
        if (link.panel) { link.panel.hidden = false; link.setAttribute('aria-expanded', 'true'); return Promise.resolve(); }
        return loadComs(link.getAttribute('href')).then(function (doc) {
            if (link.panel) { link.panel.hidden = false; return; }
            var first = doc.getElementById(link.hash.slice(1)), at = first.getAttribute('data-at');
            var panel = document.createElement('div');
            panel.className = 'pl-panel';
            for (var s = first; s && s.getAttribute('data-at') === at; s = s.nextElementSibling) {
                var part = document.importNode(s, true), ref = $('.pl-ref', part);
                part.removeAttribute('id');
                if (ref) ref.remove();
                panel.appendChild(part);
            }
            var host = link.closest('.bv') || link.closest('.pl-unit') || link.closest('.ch-sub');
            if (host.classList.contains('bv')) host.appendChild(panel); else host.parentNode.insertBefore(panel, host.nextSibling);
            link.panel = panel;
            link.setAttribute('aria-expanded', 'true');
            if (box('deva') && box('deva').checked) setDeva(true, panel);
        });
    }
    function closeCom(link) { if (link.panel) link.panel.hidden = true; link.setAttribute('aria-expanded', 'false'); }
    links.forEach(function (link) {
        link.setAttribute('role', 'button');
        link.setAttribute('aria-expanded', 'false');
        link.addEventListener('click', function (event) {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
            event.preventDefault();
            if (link.getAttribute('aria-expanded') === 'true') closeCom(link);
            else openCom(link).catch(function () { location.href = link.href; });
        });
        link.addEventListener('keydown', function (event) { if (event.key === ' ') { event.preventDefault(); link.click(); } });
    });
    function allComs(on) { links.forEach(on ? function (l) { openCom(l).catch(function () { /* offline: the links stay */ }); } : closeCom); }

    /* ---- what is shown: reader.js, which runs first, has ticked what was chosen before ---- */
    var form = $('.show-form');
    var apply = function (id) {
        if (id === 'show-deva') setDeva(box('deva').checked);
        if (id === 'show-com') allComs(box('com').checked);
    };
    ['deva', 'com'].forEach(function (id) { if (box(id) && box(id).checked) apply('show-' + id); });
    if (form) form.addEventListener('change', function (event) { apply(event.target.id); });
})();
