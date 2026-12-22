/* The Upaniṣads: the anvaya under each passage, and what is shown and remembered. */
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    for (const f of ['isa/index', 'katha/1', 'prasna/4', 'taittiriya/2', 'chandogya/6', 'brhadaranyaka/4', 'svetasvatara/6']) {
        await p.goto(V + `upanisad/${f}.html`);
        const n = await p.evaluate(() => [document.querySelectorAll('.bv[id]').length, [...document.querySelectorAll('.bv[id]')].filter((v) => v.twin.querySelector('.bv-anvaya .anvaya')).length]);
        ok(`${f}: every passage has its anvaya`, n[0] > 0 && n[0] === n[1], n.join(' / '));
    }
    const shown = () => p.evaluate(() => Object.fromEntries(['sa', 'iast', 'en', 'anvaya', 'bh'].map((k) => { const e = document.querySelector(`[data-show="${k}"]`); return [k, !!e && getComputedStyle(e).display !== 'none']; })));
    await p.goto(V + 'upanisad/isa/index.html');
    let s = await shown();
    ok('at first everything is shown, the commentary too', s.sa && s.iast && s.en && s.anvaya && s.bh, JSON.stringify(s));
    await choose(p, 'anvaya', false); await p.goto(V + 'upanisad/katha/1.html');
    s = await shown();
    ok('unticking the anvaya is remembered on the next page', s.sa && !s.anvaya, JSON.stringify(s));
    ok('no script errors', errs.length === 0, errs.join(' / '));
    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await watch(m);
    for (const f of ['isa/index', 'brhadaranyaka/1', 'chandogya/6']) {
        await m.goto(V + `upanisad/${f}.html`);
        ok(`${f} does not scroll sideways on a phone`, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
});
