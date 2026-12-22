/* The Ṛgveda: Griffith's English beside every verse, whose it is, and finding a verse. */
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    for (const [f, verses] of [['1/1', 9], ['1/65', 10], ['8/100', 12], ['10/90', 16], ['10/191', 4]]) {
        await p.goto(V + `rigveda/${f}.html`);
        const n = await p.evaluate(() => [document.querySelectorAll('.bv[id]').length, [...document.querySelectorAll('.bv .bv-en p')].filter((x) => x.textContent.trim().length > 10).length]);
        ok(`${f}: every verse is in English`, n[0] === verses && n[1] === verses, n.join(' / '));
    }
    await p.goto(V + 'rigveda/10/90.html');
    ok('the English stands beside its own verse', await p.evaluate(() => { const en = (v) => document.querySelector(v).twin.querySelector('.bv-en').textContent.trim(); return /^A thousand heads hath Purusha/.test(en('#v1')) && /Rājanya/.test(en('#v12')); }));
    ok('and beside it on a wide screen', await p.evaluate(() => { const a = document.querySelector('#v1 .bv-sa').getBoundingClientRect(), b = document.querySelector('#v1').twin.querySelector('.bv-en').getBoundingClientRect(); return b.left >= a.right - 2 && Math.abs(a.top - b.top) < 12; }));
    ok('Griffith and VedaWeb are credited', /Griffith/.test(await p.locator('.bhp-credits').textContent()) && /VedaWeb/.test(await p.locator('.bhp-credits').textContent()));
    await p.goto(V + 'rigveda/1/179.html');
    ok('verses translated for the site are marked as such', /verses 3, 4.*translated for this site by Claude/.test(await p.locator('.bhp-credits').textContent()));
    await choose(p, 'en', false); await p.goto(V + 'rigveda/3/62.html#v10');
    ok('the English can be hidden, and stays hidden', await p.evaluate(() => getComputedStyle(document.querySelector('#v10 .bv-en')).display === 'none'));
    await choose(p, 'en');
    await p.goto(V + 'search.html?q=rv%203.62.10');
    await p.waitForSelector('main a[href*="rigveda/3/62.html#v10"]');
    ok('rv 3.62.10 is found', true);
    ok('no script errors', errs.length === 0, errs.join(' / '));
    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await watch(m);
    await m.goto(V + 'rigveda/1/1.html');
    ok('it does not scroll sideways on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
