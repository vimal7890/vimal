/* The Dhammapada: its pages, its choices and its place in search. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'dhammapada/index.html');
    ok('the index lists 26 chapters', await p.locator('.chapter-list li').count() === 26);
    let n = 0, en = 0, an = 0;
    for (let i = 1; i <= 26; i++) {
        await p.goto(V + `dhammapada/${i}.html`);
        n += await p.locator('.bverses .bv[id^="v"]').count();
        en += await p.evaluate(() => [...document.querySelectorAll('.bverses .bv[id^="v"] .bv-en p')].filter((x) => x.textContent.trim()).length);
        an += await p.locator('.bverses .bv[id^="v"] .bv-anvaya .anvaya').count();
    }
    ok('423 verses, each with its English and its anvaya', n === 423 && en === 423 && an === 423, `${n} / ${en} / ${an}`);
    await p.goto(V + 'dhammapada/1.html#v5');
    ok('verse 5 is the one on hatred, in Pāli and English', await p.evaluate(() => /na hi verena/i.test(document.querySelector('#v5 .iast').textContent) && /hatred|enmity/i.test(document.querySelector('#v5 .bv-en').textContent)));
    await p.uncheck('#show-en'); await p.reload();
    ok('what is unticked stays hidden after a reload', await p.evaluate(() => getComputedStyle(document.querySelector('#v5 .bv-en')).display === 'none'));
    await p.check('#show-en'); await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press('ArrowRight'); await p.waitForURL(/dhammapada\/2\.html/);
    ok('the right arrow goes to the next chapter', true);
    await p.click('.search-open'); await p.fill('#sd-q', 'dhp 183');
    await p.waitForFunction(() => !document.querySelector('#sd-list').hidden);
    const href = await p.evaluate(() => document.querySelector('#sd-list a').href);
    ok('“dhp 183” finds its verse', href === V + 'dhammapada/14.html#v183', href);
    ok('no script errors', errs.length === 0, errs.join(' / '));
    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    for (const f of ['index', '1', '14', '26']) {
        await m.goto(V + `dhammapada/${f}.html`);
        if (f !== 'index') ok(`${f}: the arrows keep clear of the heading`, await m.evaluate(() => {
            const r = document.createRange(); r.selectNodeContents(document.querySelector('.verse-head h1'));
            const h = r.getBoundingClientRect();
            return [...document.querySelectorAll('.verse-head a')].every((a) => { const b = a.getBoundingClientRect(); return b.right <= h.left || b.left >= h.right || b.bottom <= h.top || b.top >= h.bottom; });
        }));
        ok(`${f} does not scroll sideways on a phone`, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
});
