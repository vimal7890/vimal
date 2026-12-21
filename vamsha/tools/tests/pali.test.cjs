/* The Pāli Canon: its books, a discourse with its commentary, the choices and search. */
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'pali/index.html');
    const books = await p.evaluate(() => new Set([...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href')).filter((h) => /^([a-z-]+|\.\.\/dhammapada)\/index\.html$/.test(h))).size);
    ok('the canon lists its 36 books', books === 36, String(books));
    for (const [book, n] of [['dn', 34], ['mn', 152], ['snp', 73], ['ja', 547]]) {
        await p.goto(V + `pali/${book}/index.html`);
        const links = await p.evaluate(() => new Set([...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href')).filter((h) => !/^\.\.|-c\.html|intro/.test(h))).size);
        ok(`the contents of ${book} lead to all ${n}`, links >= n, String(links));
    }

    await p.goto(V + 'pali/mn/mn10.html');
    const shown = (s) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().height > 0; }, s);
    ok('MN 10 is the discourse on mindfulness, in both languages', await p.evaluate(() => { const t = document.querySelector('main').textContent; return /ekāyano ayaṃ, bhikkhave, maggo/i.test(t) && /mindfulness/i.test(t); }));
    ok('no gap is left after a dash', await p.evaluate(() => !/[a-zāīūṃ]— [a-zāīū]/i.test([...document.querySelectorAll('.bv .iast')].map((e) => e.textContent).join(' '))));
    await p.click('a.pl-c >> nth=1');
    await p.waitForSelector('.pl-panel');
    ok('its commentary opens under the passage', await p.evaluate(() => document.querySelector('.pl-panel').textContent.length > 100 && document.querySelectorAll('a.pl-c')[1].getAttribute('aria-expanded') === 'true'));
    await choose(p, 'deva');
    ok('the Pāli can be shown in Devanagari', await p.evaluate(() => /भिक्खवे/.test(document.querySelector('.reader-main').textContent)));
    await choose(p, 'en', false); await p.reload();
    ok('the choice is remembered', !(await shown('.bv .bv-en')) && await p.isChecked('#show-deva'));
    await choose(p, 'en'); await choose(p, 'deva', false);
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press('ArrowRight'); await p.waitForURL(/mn11\.html/);
    ok('the right arrow goes to the next discourse', true);
    await p.goto(V + 'pali/snp/snp1.8.html'); await choose(p, 'com');
    await p.waitForSelector('.pl-panel');
    ok('“Commentary” in the choices opens all of it', await p.evaluate(() => document.querySelectorAll('.pl-panel').length === document.querySelectorAll('a.pl-c').length));
    await choose(p, 'com', false);
    ok('and closes it again', !(await shown('.pl-panel')));
    await p.goto(V + 'pali/sn/sn56.11-20.html');
    await p.selectOption('.jump select', { label: '56.12' });
    ok('the menu goes to a discourse on the page', /#56\.12$/.test(p.url()), p.url());
    await p.goto(V + 'pali/mn/mn10-c.html');
    ok('the commentary has a page of its own', await p.evaluate(() => /ekāyano/i.test(document.querySelector('main').textContent)));

    await p.click('.search-open');
    const find = async (q) => {
        await p.fill('#sd-q', q);
        await p.waitForFunction((q) => !document.querySelector('#sd-list').hidden && document.querySelector('#sd-q').value === q, q);
        await p.waitForTimeout(250);
        return p.evaluate(() => { const a = document.querySelector('#sd-list a'); return a ? a.getAttribute('href') : ''; });
    };
    for (const [q, want] of [['mn 10', /pali\/mn\/mn10\.html/], ['sn 56.11', /pali\/sn\/sn56\.11/], ['an 1.5', /pali\/an\/an1\.1-10/], ['bu vb pj 1', /pali\/bu-vb\//], ['satipatthana', /pali\//]]) {
        const h = await find(q);
        ok(`“${q}” finds its page`, want.test(h), h);
        if (/^http|^\.|^pali/.test(h)) {
            const r = await p.evaluate(async (u) => (await fetch(u)).status, new URL(h, p.url()).href);
            ok(`and the page is there (${q})`, r === 200, h);
        }
    }
    ok('no script errors', errs.length === 0, errs.join(' / '));

    const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
    for (const f of ['index', 'sn/index', 'mn/mn10', 'mn/mn10-c', 'snp/snp1.8', 'ja/index', 'kv/index', 'patthana/index', 'bu-vb/index', 'mil/index']) {
        const r = await m.goto(V + `pali/${f}.html`);
        ok(`${f} opens on a phone and does not scroll sideways`, r.status() === 200 && await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
});
