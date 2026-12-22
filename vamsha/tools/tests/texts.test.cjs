/* The other texts: All Texts, a work in chapters, a work on one page, the
   choices, the menus and their place in search. */
const fs = require('fs');
const path = require('path');
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const { works } = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/texts/catalogue.json'), 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'texts/index.html');
    const cards = await p.locator('.chapter-list li').count();
    ok('All Texts lists every work and the six readers', cards === works.length + 6, String(cards));
    ok('the menu fits on one line at 1280', await p.evaluate(() => new Set([...document.querySelectorAll('.menu > ul > li')].map((l) => Math.round(l.getBoundingClientRect().bottom / 20))).size === 1));

    // every work opens, with as many verses or chapters as its data has
    let bad = [];
    for (const w of works) {
        const { chapters } = JSON.parse(fs.readFileSync(path.join(__dirname, `../../data/texts/${w.key}.json`), 'utf8'));
        await p.goto(V + `texts/${w.key}/index.html`);
        const n = await p.locator(chapters.length > 1 ? '.verse-list li' : '.bv[id], .bv-part').count();
        if (n !== (chapters.length > 1 ? chapters.length : chapters[0].verses.length)) bad.push(`${w.key} ${n}`);
    }
    ok(`all ${works.length} works open whole`, !bad.length, bad.join(', '));

    // English, where a work has it: beside every verse, with whose it is
    for (const [f, begins, by] of [['yoga-sutra/1', /^Now the exposition of yoga/, 'Woods'], ['brahma-sutra/2-2', /^Not that which is inferred/, 'Thibaut'], ['ashtavakra-gita/1', /^How is one to acquire knowledge/, 'Richards'], ['atharvaveda-paippalada/1-1', /^Let the goddesses/, 'Zehnder'], ['samkhya-sutra/1', /./, 'Ballantyne'], ['nyaya-sutra/1-1', /./, 'Vidyābhūṣaṇa'], ['vaisheshika-sutra/1-1', /./, 'Gough'], ['gaudapada-karika/1', /./, 'Dvivedi'], ['gheranda-samhita/1', /./, 'Vasu'], ['narada-pancharatra/1-3', /./, 'Vijnanananda'], ['manusmriti/1', /./, 'Bühler'], ['vishnu-smriti/2', /./, 'Jolly'], ['gautama-dharmasutra/1', /./, 'Bühler'], ['baudhayana-dharmasutra/1-1', /./, 'Bühler'], ['parashara-smriti/2', /./, 'Bhattacharyya'], ['yajnavalkya-smriti/2', /./, 'Mandlik'], ['surya-siddhanta/1', /^To him whose shape is inconceivable/, 'Burgess'], ['markandeya-purana/81', /^Sūrya’s son Sāvarṇi/, 'Pargiter'], ['narada-smriti/v4', /^Where a man wishes to resume/, 'Jolly'], ['arthashastra/1-3', /^The three Vedas/, 'Shamasastry'], ['brahmabindu-upanishad/index', /./, 'Mahadeva Sastri'], ['kaivalya-upanishad/index', /./, 'Mahadeva Sastri'], ['nadabindu-upanishad/index', /./, 'Aiyar'], ['nirukta/1', /./, 'Sarup'], ['devi-gita/1', /./, 'Vijnanananda'], ['agni-purana/1', /./, 'Dutt'], ['garuda-purana/1-1', /./, 'Dutt'], ['meghaduta/index', /^On Rama’s shady peak where hermits roam,\nMid streams/, 'Ryder'], ['kumarasambhava/1', /./, 'Griffith'], ['mimamsa-sutra/1-1', /./, 'Jha'], ['vivekachudamani/index', /./, 'Madhavananda'], ['raghuvamsha/16', /./, 'Kale'], ['kiratarjuniya/1', /./, 'Kale'], ['ritusamhara/1', /./, 'Kale'], ['matsya-purana/25', /./, 'Taluqdar'], ['kama-sutra/1-4', /^Having thus acquired learning/, 'Burton']]) {
        await p.goto(V + `texts/${f}.html`);
        const r = await p.evaluate(() => [document.querySelectorAll('.bv').length, document.querySelectorAll('.bv .bv-en').length, document.querySelector('.bv .bv-en').innerText, document.querySelector('.bhp-credits').innerText]);
        ok(`${f} is in English, by ${by}`, r[0] === r[1] && begins.test(r[2]) && r[3].includes(by), r.slice(0, 3).join(' / '));
    }

    // the Kāma Sūtra's anvaya: on every sūtra but those left out by choice, and the page says which
    {
        const w = works.find((x) => x.key === 'kama-sutra'), { chapters } = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/texts/kama-sutra.json'), 'utf8'));
        const wrong = [];
        let n = 0;
        for (const c of chapters) {
            const ids = c.verses.map((v) => v.id), out = (w.noAnvaya[c.id] || []).flatMap(([a, b]) => ids.slice(ids.indexOf(a), ids.indexOf(b) + 1));
            await p.goto(V + `texts/kama-sutra/${c.id}.html`);
            const r = await p.evaluate(() => [document.querySelectorAll('.bv-anvaya').length, document.querySelector('.bhp-credits').innerText]);
            n += r[0];
            if (r[0] !== ids.length - out.length || (r[0] > 0) !== r[1].includes('Anvaya (the words') || (out.length > 0) !== r[1].includes(w.noAnvayaWhy)) wrong.push(`${c.id} ${r[0]}`);
        }
        ok('the Kāma Sūtra has its anvaya, but for the sūtras left out by choice', !wrong.length && n === 1424, `${n} ${wrong.join(', ')}`);
        await p.goto(V + 'texts/kama-sutra/2-8.html');
        ok('a sūtra left out has no anvaya, and the page names it', await p.evaluate(() => !document.querySelector('#v11 .bv-anvaya') && /By choice, 2\.8\.11 to 2\.8\.12 and 2\.8\.14 have none/.test(document.querySelector('.bhp-credits').innerText)));
    }

    // the two hymns whose English covers only part of the page
    for (const [f, n, last] of [['shiva-mahimna-stava/index', 35, /^With him who reads this hymn\n/], ['saundarya-lahari/index', 41, /^Oh Mother-Father/]]) {
        await p.goto(V + `texts/${f}.html`);
        const r = await p.evaluate(() => [[...document.querySelectorAll('.bv .bv-en')].map(e => e.innerText), document.querySelector('.bhp-credits').innerText]);
        ok(`${f} has Avalon’s English for ${n} verses`, r[0].length === n && last.test(r[0][n - 1]) && r[1].includes('Avalon'), `${r[0].length} / ${r[0][n - 1]}`);
    }

    await p.goto(V + 'texts/manusmriti/1.html');
    ok('Manu 1.1 is there in both scripts', await p.evaluate(() => /^manum ekāgram/.test(document.querySelector('#v1 .iast').textContent) && /^मनुमेकाग्रमासीनम/.test(document.querySelector('#v1 .sloka').textContent)));
    ok('the verse menu has every verse', await p.evaluate(() => document.querySelector('.jump select').length === document.querySelectorAll('.bv').length + 1));
    await choose(p, 'iast', false); await p.reload();
    ok('what is unticked stays hidden after a reload', await p.evaluate(() => getComputedStyle(document.querySelector('#v1 .iast')).display === 'none'));
    await choose(p, 'iast');
    await p.click('.crumbs a:last-child'); await p.waitForURL(/manusmriti\/index\.html/);
    ok('the way up from a chapter is the work, with its 12 chapters', await p.locator('.verse-list li').count() === 12);
    await p.click('.verse-list a[href="8.html"]'); await p.waitForURL(/manusmriti\/8\.html/);
    await p.selectOption('.jump select', 'v20');
    ok('the menu goes to a verse', /8\.html#v20$/.test(p.url()), p.url());
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press('ArrowRight'); await p.waitForURL(/manusmriti\/9\.html/);
    ok('the right arrow goes to the next chapter', true);
    await p.goto(V + 'texts/raghuvamsha/2.html');
    const rv = await p.evaluate(() => ({ v: document.getElementById('v27').innerText, to: document.querySelector('.bhp-credits a[href$="corrections.html"]')?.getAttribute('href') }));
    ok('the Raghuvaṃśa has the lines put right from print, and says so', /duṣpradharṣā/.test(rv.v) && /not assailable even in thought/.test(rv.v) && !!rv.to, JSON.stringify(rv).slice(0, 300));
    await p.goto(V + 'texts/raghuvamsha/corrections.html');
    ok('each correction is listed by its verse', await p.evaluate(() => { const li = [...document.querySelectorAll('.fixes li')]; return li.length > 500 && li.every((x) => x.querySelector('a[href*="#v"]') && x.querySelector('del') && x.querySelector('ins')); }));
    await p.goto(V + 'texts/vishnu-purana/5-2.html');
    const vp = await p.evaluate(() => { const part = document.getElementById('v15'), run = part.closest('.bv'); return { parts: run.querySelectorAll('.bv-part').length, en: run.querySelectorAll('.bv-en').length, credit: document.querySelector('.bhp-credits').innerText, menu: [...document.querySelectorAll('.jump option')].map((o) => o.value) }; });
    ok('a passage of English over several verses stands beside all of them, each still in the menu', vp.parts === 8 && vp.en === 1 && /Dutt/.test(vp.credit) && ['v13', 'v15', 'v18'].every((x) => vp.menu.includes(x)), JSON.stringify(vp).slice(0, 300));
    await p.goto(V + 'texts/vishnu-purana/2-1.html');
    ok('the first chapter of a second book follows the last of the first', await p.evaluate(() => /^← 1\.\d+$/.test(document.querySelector('.pager a[rel="prev"]').textContent) && document.querySelector('.pager a[rel="next"]').textContent === '2.2 →'));

    for (const [q, to] of [['yoga sutra 1.2', 'texts/yoga-sutra/1.html#v2'], ['agni purana 12.3', 'texts/agni-purana/12.html#v3'], ['vishnu purana 1.2.3', 'texts/vishnu-purana/1-2.html#v3'], ['samkhya karika 5', 'texts/samkhya-karika/index.html#v5']]) {
        await p.goto(V + 'texts/index.html');
        await p.click('.search-open'); await p.fill('#sd-q', q);
        await p.waitForFunction(() => !document.querySelector('#sd-list').hidden);
        const href = await p.evaluate(() => document.querySelector('#sd-list a').href);
        ok(`“${q}” finds its verse`, href === V + to, href);
    }
    ok('no script errors', errs.length === 0, errs.join(' / '));

    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    bad = [];
    for (const w of works) {
        for (const f of ['index', JSON.parse(fs.readFileSync(path.join(__dirname, `../../data/texts/${w.key}.json`), 'utf8')).chapters[1]?.id]) {
            if (!f) continue;
            await m.goto(V + `texts/${w.key}/${f}.html`);
            if (await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bad.push(`${w.key}/${f}`);
        }
    }
    ok('nothing scrolls sideways on a phone', !bad.length, bad.join(', '));
});
