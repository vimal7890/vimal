/* The home page: the bookcase, in its three pictures, and a book taken from it and put back. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { suite, sleep } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const { BOOKS, GROUPS } = await import('../../scripts/book.mjs');
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'index.html');
    const spines = await p.evaluate(() => [...document.querySelectorAll('.spine')].map((a) => a.getAttribute('href')));
    ok('every book stands on the shelf once', spines.length === BOOKS.length && new Set(spines).size === BOOKS.length, `${spines.length} of ${BOOKS.length}`);
    ok('…and has a first page', process.env.BASE || spines.every((h) => fs.existsSync(path.join(__dirname, '../..', h))));
    ok('…and a picture of its empty place in each of the three', process.env.BASE || spines.length * 3 === await p.evaluate(() => [...document.querySelectorAll('.spine')].flatMap((a) => ['gap', 'over'].flatMap((k) => (a.dataset[k] || '').split(';').filter(Boolean).map((x) => `${k}-${x.split(':')[0]}-${a.dataset.id}.webp`)))).then((l) => (l.every((f) => fs.existsSync(path.join(__dirname, '../../library', f))) ? l.filter((f) => f.startsWith('gap')).length : 0)));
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
            return { src: document.querySelector('.strip img').currentSrc, wide: document.documentElement.scrollWidth - innerWidth, thin: Math.round(Math.min(...box.flatMap((b) => [b.width, b.height]))), lying: box.filter((b) => b.width > b.height).length,
                inside: box.every((b) => b.left >= 0 && b.right <= innerWidth && b.top >= s.top && b.bottom <= s.bottom + 1), edges: s.left <= 0 && s.right >= innerWidth,
                missed: a.filter((e) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !(hit && e.contains(hit)); }).map((e) => e.dataset.id) };
        });
        ok(`${w}×${h}: the ${name} bookcase from edge to edge, with every book under its link`, c.src.includes(`/${name}-`) && c.wide <= 0 && c.thin >= 24 && c.lying > 8 && c.lying < 24 && c.inside && c.edges && !c.missed.length, JSON.stringify(c));
    }

    // with motion, a book comes to you from its place, and goes back there
    const more = [], rect = (q, sel) => q.evaluate((sel) => { const e = document.querySelector(sel), b = e && e.getBoundingClientRect(); return b && [b.left, b.top, b.width, b.height].map(Math.round).join(' '); }, sel);
    const back = (q) => q.waitForFunction(() => !document.querySelector('.taken, .gap, .over'), null, { timeout: 6000 }).then(() => true, () => false);
    await Promise.all([['desk', 1280, 800, false], ['phone', 390, 844, true]].flatMap((c) => [[...c, 'gita', 'standing'], [...c, 'texts/brahmabindu-upanishad', 'lying']]).map(async ([c, width, height, touch, home, how]) => {
        const ctx = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, reducedMotion: 'no-preference' }), q = await ctx.newPage(), spine = `.spine[href="${home}/index.html"]`, is = `${c}, a ${how} book`;
        more.push(await watch(ctx));
        await q.goto(V + 'index.html');
        await q.click(spine);
        ok(`${is}: chosen, it leaves its place${how === 'lying' ? ', and what lay on it comes down' : ''}`, await q.waitForFunction((n) => document.querySelector('.tome-cover') && document.querySelectorAll('.gap, .over').length === n, how === 'lying' ? 2 : 1, { timeout: 5000 }).then(() => true, () => false));
        await q.waitForURL(`**/${home}/index.html`, { timeout: 8000 });
        ok(`${is}: …and opens`, await q.evaluate(() => !!document.querySelector('.stage .title-page h1')));
        const lay = await rect(q, '.stage .pg-r');
        await q.goBack();
        ok(`${is}: going back puts it in again`, await q.evaluate(() => document.querySelectorAll('.taken').length === 1 && !!document.querySelector('.tome')) && await back(q));
        await q.goto(V + home + '/index.html');
        await q.keyboard.press('End');
        await q.click('.brand');
        await q.waitForSelector('.tome', { state: 'attached' });
        ok(`${is}: so does the library's name, from where it lay open`, await rect(q, '.taken .pg-r') === lay, `${await rect(q, '.taken .pg-r')} for ${lay}`);
        ok(`${is}: …to where it can be seen`, await q.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }, spine) && await back(q));
        await ctx.close();
    }));
    const moving = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' }), q = await moving.newPage();
    more.push(await watch(moving));
    await q.goto(V + 'gita/2/index.html');
    await q.click('.brand');
    await q.waitForSelector('.tome', { state: 'attached' });
    await q.mouse.click(4, 400);
    ok('a press ends it at once', await q.evaluate(() => !document.querySelector('.taken, .gap, .over')));
    await q.route('**/ramayana/index.html', async (r) => { await sleep(1500); await r.fallback(); }); // (even if its page is slow)
    await q.click('.spine[href="gita/index.html"]', { noWaitAfter: true });
    await q.waitForSelector('.tome', { state: 'attached' });
    await q.click('.spine[href="ramayana/index.html"]', { noWaitAfter: true, force: true });
    await q.waitForURL(/(ramayana|gita)\/index\.html$/, { timeout: 8000 });
    ok('another book, chosen while one is coming, comes instead', /ramayana/.test(q.url()), q.url());
    await q.goto(V + 'gita/2/index.html');
    await q.goto(V + 'family-trees.html');
    await q.click('.brand');
    await q.waitForURL('**/index.html');
    ok('from any other page there is no book to put back', await q.evaluate(() => !document.querySelector('.taken') && !sessionStorage.left));
    await p.goto(V + 'gita/2/index.html');
    await p.click('.brand');
    await p.waitForURL('**/index.html');
    ok('with less motion it stands there already', await p.evaluate(() => !document.querySelector('.taken')));

    // a finger on the table ends it too, and does not open the book that lay hidden under it
    const hand = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' }), t = await hand.newPage();
    more.push(await watch(hand));
    await t.goto(V + 'gita/index.html');
    await t.tap('.brand');
    // (once the page has come in, and slowly, so that it is still there for the finger)
    const under = await (await t.waitForFunction(() => {
        const all = document.getAnimations();
        if (!document.querySelector('.tome') || all.some((a) => /transition/.test(a.effect.pseudoElement))) return null;
        for (const a of all) a.playbackRate = 0.02;
        return [...document.querySelectorAll('.spine')].map((a) => a.getBoundingClientRect()).filter((b) => b.top > 100 && b.bottom < innerHeight).map((b) => [b.left + b.width / 2, b.top + b.height / 2])[1];
    })).jsonValue();
    await t.touchscreen.tap(...under);
    await sleep(500);
    ok('a tap on the table ends it and opens nothing', await t.evaluate(() => /vamsha\/index\.html$/.test(location.pathname) && !document.querySelector('.taken, .gap, .over')), t.url());

    // a browser may keep the pages it leaves, as Safari and Chrome do and this one does not by itself
    const keeps = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] });
    const k = await (await keeps.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' })).newPage(), went = [];
    more.push(await watch(k));
    await k.goto(V + 'index.html');
    await k.evaluate(() => { window.kept = true; });
    await k.click('.spine[href="gita/index.html"]');
    await k.waitForURL('**/gita/index.html');
    for (const by of [-1, 1, -1]) {
        await sleep(400);
        await k.evaluate((n) => { setTimeout(() => history.go(n)); }, by);
        await k.waitForURL(by < 0 ? /vamsha\/index\.html$/ : /gita\/index\.html$/, { waitUntil: 'commit' });
        if (by < 0) went.push(await k.waitForFunction(() => window.kept && document.querySelector('.taken .tome'), null, { timeout: 3000 }).then(() => back(k), () => false));
    }
    ok('where the browser has kept the bookcase, going back puts the book in each time', went.length === 2 && went.every(Boolean), went.join());
    await keeps.close();

    // without scripts the books are links
    const bare = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
    const b = await bare.newPage();
    await b.goto(V + 'index.html');
    await b.click('.spine[href="gita/index.html"]');
    await b.waitForURL(/gita\/index\.html$/, { timeout: 8000 });
    ok('without its script each book is still a link', true);
    ok('no script errors', !errs.length && !more.flat().length, [...errs, ...more.flat()].join(' / '));
});
