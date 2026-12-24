/* The home page: the bookcase, in its three pictures, and taking a book from it. */
const fs = require('fs'), path = require('path');
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const { BOOKS, GROUPS } = await import('../../scripts/book.mjs');
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'index.html');
    const spines = await p.evaluate(() => [...document.querySelectorAll('.spine')].map((a) => a.getAttribute('href')));
    ok('every book stands on the shelf once', spines.length === BOOKS.length && new Set(spines).size === BOOKS.length, `${spines.length} of ${BOOKS.length}`);
    ok('…and has a first page', process.env.BASE || spines.every((h) => fs.existsSync(path.join(__dirname, '../..', h))));
    ok('each shelf has its name on a plate', await p.evaluate((n) => { const l = [...document.querySelectorAll('.plate.on-desk')]; return new Set(l.map((x) => x.textContent)).size === n; }, GROUPS.length));

    await p.hover('.spine[href="ramayana/index.html"]');
    ok('pointing at a book says on the plate what it is', /Vālmīki/.test(await p.locator('.plate.says').textContent()));
    ok('…has its first page fetched', await p.evaluate(() => !!document.querySelector('link[rel="prefetch"][href$="ramayana/index.html"]')));
    ok('…and brings it forward', await p.waitForFunction(() => { const i = document.querySelector('.out.on'); return i && i.complete && i.naturalWidth && /ramayana/.test(i.src); }, null, { timeout: 8000 }).then(() => true, () => false));

    // the picture is one of three, and in each the links lie over the books and can be pressed
    for (const [w, h, name] of [[1440, 900, 'desk'], [1920, 960, 'desk'], [1100, 700, 'desk'], [1024, 768, 'tablet'], [844, 390, 'tablet'], [768, 1024, 'tablet'], [390, 844, 'phone'], [320, 640, 'phone']]) {
        await p.setViewportSize({ width: w, height: h });
        await p.goto(V + 'index.html');
        const c = await p.evaluate(() => {
            const s = document.querySelector('.case').getBoundingClientRect(), a = [...document.querySelectorAll('.spine')], box = a.map((e) => e.getBoundingClientRect());
            return { src: document.querySelector('.strip img').currentSrc, wide: document.documentElement.scrollWidth - innerWidth, thin: Math.round(Math.min(...box.map((b) => b.width))),
                inside: box.every((b) => b.left >= 0 && b.right <= innerWidth && b.top >= s.top && b.bottom <= s.bottom + 1), edges: s.left <= 0 && s.right >= innerWidth,
                missed: a.filter((e) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !(hit && e.contains(hit)); }).map((e) => e.dataset.id) };
        });
        ok(`${w}×${h}: the ${name} bookcase from edge to edge, with every book under its link`, c.src.includes(`/${name}-`) && c.wide <= 0 && c.thin >= 24 && c.inside && c.edges && !c.missed.length, JSON.stringify(c));
    }

    // with motion, the book comes to you
    const moving = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
    const more = await watch(moving);
    const q = await moving.newPage();
    await q.goto(V + 'index.html');
    await q.click('.spine[href="gita/index.html"]');
    ok('a book that is chosen is taken down', await q.evaluate(() => !!document.querySelector('.taken-cover')));
    await q.waitForURL(/gita\/index\.html$/, { timeout: 8000 });
    ok('…and opens', await q.evaluate(() => !!document.querySelector('.stage .title-page h1')));
    await q.goBack();
    ok('going back finds it on its shelf', await q.evaluate(() => !document.querySelector('.taken') && !!document.querySelector('.spine')));

    // without scripts the books are links
    const bare = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
    const b = await bare.newPage();
    await b.goto(V + 'index.html');
    await b.click('.spine[href="gita/index.html"]');
    await b.waitForURL(/gita\/index\.html$/, { timeout: 8000 });
    ok('without its script each book is still a link', true);
    ok('no script errors', !errs.length && !more.length, [...errs, ...more].join(' / '));
});
