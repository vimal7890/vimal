/* The Rāmāyaṇa and the Harivaṃśa: M. N. Dutt's English beside the verses it translates,
   several verses together where a sentence of his covers them, and every verse still its own target. */
const { suite, choose } = require('./lib.cjs');
const fs = require('fs');
const path = require('path');
const data = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../data', f), 'utf8'));

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    const texts = [
        ['ramayana/5/1', data('ramayana/text-5.json').sargas[0].verses.map((v) => v.id), data('ramayana/en-5.json').sargas['1'], /Ravana/, /Dutt/],
        ['ramayana/1/1', data('ramayana/text-1.json').sargas[0].verses.map((v) => v.id), data('ramayana/en-1.json').sargas['1'], /Valmiki/, /Dutt/],
        ['harivamsha/2', data('harivamsha/text-2.json').items.filter((x) => x.type === 'verse').map((v) => v.id), data('harivamsha/en.json').chapters['2'], /./, /Dutt/],
    ];
    for (const [f, ids, en, begins, by] of texts) {
        await p.goto(V + `${f}.html`);
        const r = await p.evaluate(() => ({ ids: [...document.querySelectorAll('.bv[id^="v"], .bv-part')].map((x) => x.id), en: [...document.querySelectorAll('.bv-en')].map((x) => x.textContent.trim()), menu: document.querySelector('.jump select').length, credit: document.querySelector('.bhp-credits').textContent }));
        ok(`${f}: every verse is there once, in order`, r.ids.join() === ids.join(), `${r.ids.length} of ${ids.length}`);
        ok(`${f}: every passage of English is there`, r.en.length === en.length && begins.test(r.en[0]) && r.en.every(Boolean), `${r.en.length} of ${en.length}`);
        ok(`${f}: the verse menu has every verse, and the translator is named`, r.menu === ids.length + 1 && by.test(r.credit), String(r.menu));
    }
    // a verse inside a longer passage
    await p.goto(V + 'ramayana/5/1.html');
    const shared = await p.evaluate(() => document.querySelectorAll('.bv-part')[1].id);
    await p.selectOption('.jump select', shared);
    ok('the menu goes to a verse that shares its English', await p.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return location.hash === '#' + id && r.top >= 0 && r.top < innerHeight; }, shared), shared);
    ok('and its English is beside it', await p.evaluate((id) => !!document.getElementById(id).closest('.bv').twin.querySelector('.bv-en p').textContent, shared));
    await choose(p, 'en', false);
    ok('the English can be hidden', await p.evaluate(() => getComputedStyle(document.querySelector('.bv-en')).display === 'none'));
    await choose(p, 'en');
    ok('no script errors', errs.length === 0, errs.join(' / '));
    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await watch(m);
    for (const f of ['ramayana/5/1', 'harivamsha/2']) {
        await m.goto(V + `${f}.html`);
        ok(`${f} does not scroll sideways on a phone`, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
});
