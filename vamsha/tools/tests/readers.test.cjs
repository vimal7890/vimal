/* Every book, from its title page to its last chapter, on a wide screen and on a phone; then what
   is particular to some of them: the anvaya, what is chosen, the notes, the numbers. */
const fs = require('fs'), path = require('path');
const { suite, choose, share } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const { BOOKS } = await import('../../scripts/book.mjs');
    const data = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../data', f), 'utf8'));
    const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const errs = await watch(wide), more = await watch(phone);

    // what is set on the pages is all that is in the file, each verse with its English
    const whole = async () => {
        const all = (s, r = document) => [...r.querySelectorAll(s)], text = (l) => l.map((e) => e.textContent).join('').replace(/\s+/g, '');
        const file = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
        const two = document.querySelector('.pg-l').getClientRects().length > 0, wrong = [];
        for (const s of ['.sloka', '.iast', '.anvaya', '.bv-en', '.bv-sa .speaker', '.bv-en .speaker', '.ch-head h1', '.toc li']) {
            const a = text(all('main ' + s, file)), b = text(T.read(s));
            if (a !== b) wrong.push(`${s}: ${b.length} letters of ${a.length}`);
        }
        const verses = all('.flow .bv:not(.twin)'), twins = all('.flow .bv.twin');
        const bare = (two ? twins : verses).filter((v) => !v.querySelector('.bv-en:not(:empty)')).length;
        if (two && twins.length !== verses.length) wrong.push(`${verses.length} verses, ${twins.length} facing`);
        if (bare > verses.length * 0.05 + 1) wrong.push(`${bare} of ${verses.length} without English`);
        if (document.documentElement.scrollWidth > innerWidth) wrong.push('scrolls sideways');
        return wrong;
    };
    const chapters = (p) => p.evaluate(() => [...document.querySelectorAll('.toc a')].map((a) => a.href));
    for (const [where, ctx] of [['on a wide screen', wide], ['on a phone', phone]]) {
        const bad = [];
        let seen = 0;
        await share(ctx, BOOKS, async (p, b) => {
            const open = async (url) => {
                await p.goto(url);
                seen++;
                const wrong = await p.evaluate(whole);
                if (wrong.length) bad.push(`${url.replace(V, '')}: ${wrong.join(', ')}`);
            };
            await open(`${V}${b.at}/index.html`);
            const t = await p.evaluate(() => {
                const of = (s) => (document.querySelector('.flow ' + s) || { textContent: '' }).textContent, img = document.querySelector('.frontis img');
                return { name: of('h1'), sa: of('.title-sa'), facts: of('.facts'), by: of('.by a'), picture: !!img && img.complete && img.naturalWidth > 0 };
            });
            if (!t.name || !t.sa || !/\d/.test(t.facts) || !t.by || !t.picture) bad.push(`${b.at}: ${JSON.stringify(t)}`);
            // the first chapter and the last, through the books of a work that has them
            const top = await chapters(p);
            for (const end of [0, -1]) {
                let url = top.at(end);
                while (url && !url.includes('#')) {
                    await open(url);
                    url = (await chapters(p)).at(end);
                }
            }
        });
        ok(`all ${BOOKS.length} books open whole ${where}, every verse with its English`, !bad.length && seen > BOOKS.length * 2, `${seen} pages\n        ${bad.slice(0, 8).join('\n        ')}`);
    }

    // the anvaya, where a work has it
    const p = await wide.newPage();
    await p.goto(V + 'attributions.html');
    const count = (files) => p.evaluate(async ([V, files]) => {
        const out = [];
        for (const f of files) {
            const doc = new DOMParser().parseFromString(await (await fetch(`${V}${f}.html`)).text(), 'text/html'), verses = [...doc.querySelectorAll('.bv')];
            out.push({ f, verses: verses.length, anvaya: verses.filter((v) => v.querySelector('.anvaya')).length, words: doc.querySelectorAll('.anvaya').length, ids: verses.map((v) => v.id) });
        }
        return out;
    }, [V, files]);
    const some = await count(['bhagavata/1/1', 'bhagavata/2/10', 'bhagavata/3/33', 'bhagavata/4/29', 'bhagavata/5/26', 'bhagavata/6/19', 'bhagavata/7/10', 'bhagavata/8/7', 'bhagavata/9/24', 'bhagavata/10/87', 'bhagavata/11/31', 'bhagavata/12/13',
        'upanisad/isa/index', 'upanisad/katha/1', 'upanisad/prasna/4', 'upanisad/taittiriya/2', 'upanisad/chandogya/6', 'upanisad/brhadaranyaka/4', 'upanisad/svetasvatara/6']);
    const lacking = some.filter((x) => !x.verses || x.verses !== x.anvaya).map((x) => x.f);
    ok('every verse of the Bhāgavata and every passage of the Upaniṣads has its anvaya', !lacking.length, lacking.join());
    ok('a number that is given twice has a place of its own', some[3].ids.includes('v46') && some[3].ids.includes('v46-2'));
    const kama = data('texts/kama-sutra.json').chapters, left = data('texts/catalogue.json').works.find((x) => x.key === 'kama-sutra').noAnvaya;
    const has = await count(kama.map((c) => `texts/kama-sutra/${c.id}`));
    const wrong = kama.filter((c, i) => {
        const ids = c.verses.map((v) => v.id), out = (left[c.id] || []).flatMap(([a, b]) => ids.slice(ids.indexOf(a), ids.indexOf(b) + 1));
        return has[i].words !== ids.length - out.length;
    });
    ok('…and so has the Kāma Sūtra, but for the sūtras left out by choice', !wrong.length && has.reduce((n, x) => n + x.words, 0) === 1424, wrong.map((c) => c.id).join());

    // verses that are what they should be, with their English
    for (const [f, id, sa, en] of [
        ['bhagavata/12/2', 'v33', /यस्मिन्कृष्णो/, /Kali Yuga/], ['rigveda/10/90', 'v1', /^स॒हस्र/, /^A thousand heads/], ['ramayana/5/1', 'v1', /^ततो रावणनीतायाः/, /Hanumān/], ['harivamsha/2', 'v1', /./, /./],
        ['texts/manusmriti/1', 'v1', /^मनुमेकाग्रमासीन/, /Manu/], ['texts/yoga-sutra/1', 'v1', /^अथ योगानुशासनम्/, /yoga/i], ['texts/meghaduta/index', 'v1', /^कश्चित्कान्ता/, /^On Rāma’s shady peak/],
    ]) {
        await p.goto(`${V}${f}.html#${id}`);
        const v = await p.evaluate((id) => {
            const v = document.getElementById(id);
            return { sa: v.querySelector('.sloka').textContent.trim(), en: T.twin(v).querySelector('.bv-en').textContent.trim(), marked: v.classList.contains('here') };
        }, id);
        ok(`${f}, ${id} is there with its English, and marked`, sa.test(v.sa) && en.test(v.en) && v.marked, JSON.stringify(v).slice(0, 240));
    }

    // what is shown is chosen under Show, and remembered
    await p.goto(V + 'bhagavata/12/2.html');
    ok('the choices are closed until pressed', await p.evaluate(() => !document.querySelector('details.show').open));
    const shown = (s) => p.evaluate((s) => [...document.querySelectorAll('.flow ' + s)].some((e) => getComputedStyle(e).display !== 'none'), s);
    await choose(p, 'iast', false);
    await choose(p, 'en', false);
    ok('what is unticked is put away', !await shown('.iast') && !await shown('.bv-en') && await shown('.sloka'));
    await p.goto(V + 'bhagavata/12/3.html');
    ok('…and stays away in the next chapter', !await shown('.iast') && !await shown('.bv-en') && await p.evaluate(() => !document.querySelector('#show-en').checked));
    await choose(p, 'iast');
    await choose(p, 'en');
    ok('…until it is ticked again', await shown('.iast') && await shown('.bv-en'));
    const ticks = await p.evaluate(() => {
        const boxes = [...document.querySelectorAll('.show-form input:not(:disabled)')];
        for (const b of boxes) if (b.checked) b.click();
        const last = boxes.filter((b) => b.checked).length;
        for (const b of boxes) if (!b.checked) b.click();
        return last;
    });
    ok('the last one cannot be unticked: there is always a text on the page', ticks === 1, String(ticks));
    await p.goto(V + 'upanisad/isa/index.html');
    ok('Śaṅkara’s commentary on the Upaniṣads is shown at first', await p.evaluate(() => document.querySelector('#show-bh').checked && !!document.querySelector('.said')));

    // the menu of verses; passages whose English is one for several verses
    const turned = (id) => p.waitForFunction((id) => { const el = document.getElementById(id); return el && el.closest('.flow') && !el.closest('.flow').hidden; }, id, { timeout: 2500 }).then(() => true, () => false);
    await p.goto(V + 'texts/vishnu-purana/5-2.html');
    ok('verses that share their English stand together, and each is in the menu', await p.evaluate(() => {
        const v = document.getElementById('v17').closest('.bv'), menu = [...document.querySelectorAll('.jump option')].map((x) => x.value);
        return v.querySelectorAll('.bv-part').length > 1 && !!T.twin(v).querySelector('.bv-en') && ['#v15', '#v17', '#v18'].every((x) => menu.includes(x));
    }));
    await p.selectOption('.jump select', '#v18');
    ok('…from which it is found', await turned('v18') && await p.evaluate(() => document.getElementById('v18').classList.contains('here')));

    // the notes on the text
    await p.goto(V + 'bhagavata/1/3.html');
    const notes = await p.evaluate(() => {
        const refs = [...document.querySelectorAll('.nref')];
        return { refs: refs.length, notes: document.querySelectorAll('.flow li[id^="note-"]').length, dead: refs.filter((a) => !document.querySelector(a.getAttribute('href'))).length };
    });
    ok('each “note” has its note at the end of the chapter', notes.refs === 2 && notes.notes === 2 && !notes.dead, JSON.stringify(notes));
    await p.evaluate(() => { const a = document.querySelector('.nref'); window.book.show(a); a.click(); });
    ok('…and turns to it', await turned('note-v9'), p.url());

    ok('no script errors', !errs.length && !more.length, [...new Set([...errs, ...more])].slice(0, 6).join(' / '));
});
