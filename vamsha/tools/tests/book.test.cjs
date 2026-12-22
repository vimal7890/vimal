/* The visual library (scripts/book.mjs): the bookcase on the home page, and book.js, which
   sets the readers' pages as books. */
const fs = require('fs'), path = require('path');
const { suite, choose, sleep, turnTo } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    const leaf = () => p.evaluate(() => document.querySelector('.leaf').textContent.split(' / ').map(Number));

    // the bookcase
    await p.goto(V + 'index.html');
    const spines = await p.evaluate(() => [...document.querySelectorAll('.spine')].map((a) => [a.getAttribute('href'), a.textContent]));
    ok('fourteen books stand on the shelf', spines.length === 14, String(spines.length));
    ok('…and each has a first page', spines.every(([h]) => fs.existsSync(path.join(__dirname, '../..', h))));
    await p.hover('.spine[href="ramayana/index.html"]');
    ok('pointing at one says what it is', /Rāmāyaṇa.*Vālmīki/.test(await p.locator('.label').textContent()));
    ok('…and has its first page fetched', await p.evaluate(() => !!document.querySelector('link[rel="prefetch"][href$="ramayana/index.html"]')));
    ok('…and brings it forward', await p.waitForFunction(() => { const i = document.querySelector('.out.on'); return i && i.complete && i.naturalWidth && /ramayana/.test(i.src); }, null, { timeout: 5000 }).then(() => true, () => false));
    // the picture is one of three, and in each the links lie over the books and can be pressed
    for (const [w, h, name] of [[1440, 900, 'desk'], [1100, 700, 'desk'], [820, 1100, 'tablet'], [390, 844, 'phone'], [320, 640, 'phone']]) {
        await p.setViewportSize({ width: w, height: h });
        await p.goto(V + 'index.html');
        await p.waitForFunction(() => { const i = document.querySelector('.scene'); return i.complete && i.naturalWidth; });
        const c = await p.evaluate(() => {
            const s = document.querySelector('.scene').getBoundingClientRect(), a = [...document.querySelectorAll('.spine')], l = document.querySelector('.label');
            const box = a.map((e) => e.getBoundingClientRect());
            return { src: document.querySelector('.scene').currentSrc, wide: document.documentElement.scrollWidth - innerWidth, thin: Math.min(...box.map((b) => b.width)),
                inside: box.every((b) => b.left >= s.left && b.right <= s.right && b.top >= s.top && b.bottom <= s.bottom),
                hit: a.filter((e) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) !== e; }).length,
                spill: l.scrollHeight - l.clientHeight };
        });
        ok(`${w}px: the ${name} bookcase, with every book under its link`, c.src.includes(`/${name}-`) && c.wide <= 0 && c.thin >= 24 && c.inside && !c.hit && c.spill <= 0, JSON.stringify(c));
    }
    await p.setViewportSize({ width: 1100, height: 700 });
    const long = await p.evaluate(() => { const l = document.querySelector('.label'), over = []; for (const s of document.querySelectorAll('.spine')) { s.dispatchEvent(new Event('pointerover', { bubbles: true })); if (l.scrollHeight > l.clientHeight) over.push(s.dataset.id); } return over; });
    ok('every book\'s description fits on the brass plate', !long.length, long.join());
    await p.setViewportSize({ width: 1280, height: 800 });
    const moving = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
    errs.push(...await watch(moving));
    const q = await moving.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await q.goto(V + 'index.html');
    await q.click('.spine[href="gita/index.html"]');
    ok('a book that is chosen opens', await q.evaluate(() => !!document.querySelector('.taken-cover')));
    await q.waitForURL(/gita\/index\.html$/, { timeout: 5000 });
    ok('…at its title page, with the contents facing it', await q.evaluate(() => !!document.querySelector('.pg-l .title-page h1') && document.querySelectorAll('.pg-r .chapter-list li').length === 18));
    await q.goBack();
    ok('going back finds it on the shelf', await q.evaluate(() => !document.querySelector('.taken') && !!document.querySelector('.spine')));

    // turning the pages, moving
    await q.goto(V + 'bhagavata/1/1.html');
    for (let i = 0; i < 3; i++) await q.keyboard.press('ArrowRight');
    await q.waitForFunction(() => !document.documentElement.dataset.turn, null, { timeout: 8000 }).catch(() => {});
    ok('three quick presses turn three leaves', await q.evaluate(() => /^4 \//.test(document.querySelector('.leaf').textContent) && !document.documentElement.dataset.turn), await q.locator('.leaf').textContent());

    ok('…and nothing is left in the air', await q.evaluate(() => !document.querySelector('.turning')));

    { // a leaf in the air: the old page on its front, the new one on its back, and the text under it
    await q.evaluate(() => { const t = leaf.turn; leaf.turn = (...a) => { leaf.turn = t; return (window.held = t(...a.slice(0, 5), true)); }; });
    const onPages = () => q.evaluate(() => Object.values(leaf.picture(document.querySelector('.boards'), true)).map((pic) => pic.words.map((w) => w[0]).join(' ')));
    const old = await onPages();
    await q.keyboard.press('ArrowRight');
    await q.evaluate(() => held.move(500));
    const fresh = await onPages();
    const printed = await q.evaluate(() => [...document.querySelectorAll('.strip')].reduce((o, s) => { [...s.children].forEach((f, k) => f.querySelectorAll('span').forEach((w) => o[k].add(w.textContent))); return o; }, [new Set(), new Set()]).map((s) => [...s].join(' ')));
    const all = (text, on) => text.split(' ').every((w) => on.includes(w));
    ok('a leaf carries the page before on its front and the page after on its back', old[1] !== fresh[1] && all(old[1], printed[0]) && all(fresh[0], printed[1]), JSON.stringify([old[1].slice(0, 60), printed[0].slice(0, 60)]));
    ok('…and is bent, not flat', await q.evaluate(() => new Set([...document.querySelectorAll('.strip')].map((s) => s.style.transform.match(/rotateY\((.*?)deg/)[1])).size > 5));
    ok('…with what it covers hidden from a screen reader', await q.evaluate(() => document.querySelector('.turning').getAttribute('aria-hidden') === 'true'));
    await q.evaluate(() => held.drop(true));
    await q.waitForFunction(() => !document.querySelector('.turning') && !document.documentElement.dataset.turn);
    // from one chapter to the next it is the same leaf
    await q.goto(V + 'bhagavata/1/2.html');
    await q.keyboard.press('ArrowLeft');
    await q.waitForURL(/1\/1\.html/);
    ok('the leaf goes on turning into another chapter', await q.waitForFunction(() => { const f = document.querySelector('.turning'); return f && /1\.2/.test(f.textContent); }, null, { timeout: 3000, polling: 5 }).then(() => true, () => false));
    await q.waitForFunction(() => !document.querySelector('.turning'));

    // under a finger
    const phone = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' });
    errs.push(...await watch(phone));
    const t = await phone.newPage(), touch = await phone.newCDPSession(t);
    t.on('pageerror', (e) => errs.push(e.message));
    await t.goto(V + 'bhagavata/1/1.html');
    const finger = (type, x) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 300 }] : [] });
    const drag = async (from, to) => { await finger('touchStart', from); for (let i = 1; i <= 8; i++) { await finger('touchMove', from + (to - from) * i / 8); await sleep(16); } };
    const page = () => t.evaluate(() => +document.querySelector('.leaf').textContent.split(' / ')[0]);
    const down = () => t.waitForFunction(() => !document.querySelector('.turning'));
    await drag(350, 290);
    const a1 = await t.evaluate(() => document.querySelector('.strip:last-child').getBoundingClientRect().right);
    await finger('touchMove', 200); await sleep(40);
    const a2 = await t.evaluate(() => document.querySelector('.strip:last-child').getBoundingClientRect().right);
    ok('a leaf follows the finger', a2 < a1 - 50, `${a1} ${a2}`);
    await finger('touchEnd'); await down();
    ok('…and let go of, it turns', await page() === 2, String(await page()));
    await drag(350, 300); await sleep(150); await finger('touchEnd'); await down();
    ok('…or lies down again, if it was hardly lifted', await page() === 2 && await t.evaluate(() => /^2 /.test(document.querySelector('.leaf').textContent)), String(await page()));
    await drag(60, 250); await finger('touchEnd'); await down();
    ok('…and the other way it turns back', await page() === 1, String(await page()));
    await phone.close();

    }

    // …and without the movement
    await p.goto(V + 'bhagavata/1/1.html');
    let n = await leaf();
    ok('a chapter opens at its first page', n[0] === 1 && n[1] > 3, n.join());
    ok('the Sanskrit is on the left and the English on the right, level with it', await p.evaluate(() => { const v = document.getElementById('v1'), a = v.querySelector('.sloka').getBoundingClientRect(), b = v.twin.querySelector('.bv-en').getBoundingClientRect(); return a.right < b.left && Math.abs(a.top - b.top) < 12; }));
    await p.keyboard.press('ArrowRight'); await p.keyboard.press(' ');
    ok('the arrow and the space bar turn the page', (await leaf())[0] === 3);
    await p.click('.turn.prev');
    ok('the edge turns it back', (await leaf())[0] === 2);
    await p.mouse.move(400, 400); await p.mouse.wheel(0, 120);
    await p.waitForFunction(() => /^3 /.test(document.querySelector('.leaf').textContent));
    ok('a wheel turns one', true);
    await p.selectOption('.jump select', 'v20');
    await p.waitForFunction(() => document.getElementById('v20').classList.contains('here'));
    ok('the verse menu turns to the verse, lit on both pages', await p.evaluate(() => { const v = document.getElementById('v20'); return !v.closest('.flow').hidden && v.twin.classList.contains('here') && !v.twin.closest('.flow').hidden; }));
    const before = await leaf();
    await p.setViewportSize({ width: 390, height: 760 });
    await p.waitForFunction((b) => document.querySelector('.leaf').textContent !== b, before.join(' / '));
    await sleep(100); // the text is moved in the frame after
    const narrow = await p.evaluate(() => ({ left: !!document.querySelector('.pg-l').getClientRects().length, at: document.querySelector('.leaf').textContent, v20: [...document.getElementById('v20').getClientRects()].map((b) => Math.round(b.left)) }));
    ok('made narrow, there is one page, at the same place', !narrow.left && narrow.v20.some((x) => x >= 0 && x < 390), `${before.join(' / ')} ${JSON.stringify(narrow)}`);
    ok('…with the English under its Sanskrit', await p.evaluate(() => [...document.querySelectorAll('.bv[id]')].every((v) => v.querySelector('.bv-body > .bv-en') && v.querySelector('.bv-anvaya'))));
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.waitForFunction(() => document.querySelector('.pg-l').getClientRects().length > 0 && document.getElementById('v1').twin.querySelector('.bv-en'));
    ok('…and widened, two again', true);
    await p.keyboard.press('Home'); await p.keyboard.press('ArrowLeft');
    ok('nothing comes before the first page of the first chapter', /1\/1\.html/.test(p.url()) && await p.evaluate(() => document.querySelector('.turn.prev').disabled));
    await p.goto(V + 'bhagavata/1/2.html'); await p.keyboard.press('ArrowLeft'); await p.waitForURL(/1\/1\.html/);
    n = await leaf();
    ok('turned back to, a chapter is open at its last page', n[0] === n[1], n.join());
    await p.goto(V + 'bhagavata/1/1.html'); await p.focus('.nref');
    await p.waitForFunction(() => { const r = document.querySelector('.nref').getBoundingClientRect(); return !document.querySelector('.nref').closest('.flow').hidden && r.left > 0 && r.left < innerWidth; }, null, { timeout: 3000 }).catch(() => {});

    // the commentaries
    await p.goto(V + 'gita/2/47.html');
    const gloss = () => p.evaluate(() => { const c = document.querySelector('.core-l').getBoundingClientRect(), x = [...document.querySelectorAll('.flow:not([hidden]) .comm[lang="sa"] p, .flow:not([hidden]) .bv-bh p[lang="sa"]')].filter((e) => e.getClientRects().length)[0], r = document.createRange(); r.selectNodeContents(x); const l = [...r.getClientRects()]; return { beside: l.some((b) => b.right <= c.left + 2 && b.top < c.bottom), under: l.some((b) => b.top >= c.bottom - 4 && b.right > c.left + 20) }; });
    let g = await gloss();
    ok('a commentary stands beside the verse and runs on beneath it', g.beside && g.under, JSON.stringify(g));
    ok('…its English on the page facing', await p.evaluate(() => !!document.querySelector('.pg-r [data-show="sankara-en"]') && !!document.querySelector('.pg-r .core-r [data-show="besant"]')));
    await p.goto(V + 'upanisad/isa/index.html');
    ok('an Upaniṣad opens with its title over Śaṅkara\'s introduction', await p.evaluate(() => { const f = document.querySelector('.pg-l .flow:not([hidden])'); return !!f.querySelector('h1') && !!f.querySelector('.up-intro p[lang="sa"]'); }));
    await choose(p, 'bh', false);
    const plain = await leaf(), words = () => p.evaluate(() => [...document.querySelectorAll('.bv-bh')].map((e) => { const c = e.cloneNode(true); c.querySelectorAll('.core').forEach((k) => k.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }).join('|'));
    const was = await words();
    await choose(p, 'bh');
    await turnTo(p, '#v1');
    g = await gloss();
    ok('Śaṅkara on an Upaniṣad is set round its passage', g.beside && g.under && (await leaf())[1] > plain[1], JSON.stringify(g));
    ok('…with not a word of him lost', await p.evaluate(() => document.querySelectorAll('.flow:not(.double) .bv-bh').length === document.querySelectorAll('.bv[id]:not(.double *)').length));
    await choose(p, 'bh', false);
    ok('…and put away again, the pages are as they were', (await leaf())[1] === plain[1] && (await words()) === was);
    await choose(p, 'en', false); await choose(p, 'anvaya', false);
    ok('with the Sanskrit alone, it fills both pages', await p.evaluate(() => document.querySelectorAll('.flow.double').length > 0 && document.querySelectorAll('.pg-r .flow:not([hidden]) .sloka').length > 0));
    await choose(p, 'en'); await choose(p, 'anvaya');

    // every line is whole, on some page, in every reader and at every size
    const pages = ['bhagavata/10/29', 'gita/18/66', 'gita/11/index', 'gita/index', 'upanisad/brhadaranyaka/4', 'upanisad/mandukya/index', 'ramayana/5/1', 'rigveda/10/129', 'rigveda/1/index', 'harivamsha/2', 'harivamsha/index'];
    await Promise.all([[1280, 800], [1000, 620], [390, 664], [320, 568], [820, 1180], [844, 390]].map(async ([width, height]) => {
        const s = await browser.newPage({ viewport: { width, height } });
        await watch(s);
        for (const all of [false, true]) for (const f of pages) {
            await s.goto(V + f + '.html');
            if (all) await s.evaluate(() => { document.querySelectorAll('.show-form input:not(:disabled)').forEach((i) => { i.checked = true; }); const form = document.querySelector('.show-form'); if (form) form.dispatchEvent(new Event('change')); window.book.through(); });
            const cut = await s.evaluate(() => {
                const bad = [], range = document.createRange();
                for (const f of document.querySelectorAll('.flow')) {
                    const hid = f.hidden, was = f.style.transform;
                    f.hidden = false; f.style.transform = '';
                    const F = f.getBoundingClientRect(), walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
                    for (let t; (t = walk.nextNode());) {
                        if (!t.data.trim() || !t.parentElement.checkVisibility()) continue;
                        range.selectNodeContents(t);
                        for (const b of range.getClientRects()) {
                            const x = b.left - F.left, over = x - Math.floor((x + 1) / (F.width + 40)) * (F.width + 40) + b.width - F.width;
                            if (b.width >= 1 && (over > 3 || b.bottom > F.bottom + 3)) { bad.push(t.data.trim().slice(0, 40)); break; }
                        }
                    }
                    if (hid) f.setAttribute('hidden', 'until-found');
                    f.style.transform = was;
                }
                const left = [...document.querySelectorAll('.reader-main > *')].filter((e) => !e.matches('.pager, .bverses, .texts, .verse-head') && e.textContent.trim() && !e.closest('.flow'));
                return bad.concat(left.map((e) => `left out: ${e.className}`), document.documentElement.scrollWidth > innerWidth ? ['scrolls sideways'] : []);
            });
            ok(`${f} at ${width}×${height}${all ? ', everything shown' : ''}: no line is cut off or left out`, !cut.length, cut.slice(0, 3).join(' / '));
        }
        await s.close();
    }));

    // a long chapter can be read before all of it is set, and nothing of it is missed
    for (const width of [390, 1280]) {
        const s = await browser.newPage({ viewport: { width, height: 700 } });
        await watch(s);
        await s.goto(V + 'upanisad/brhadaranyaka/4.html');
        const whole = await s.evaluate(() => ({ leaf: document.querySelector('.leaf').textContent, ids: [...document.querySelectorAll('.flow .bv[id]')].map((v) => v.id).join() }));
        if (width > 860) {
            const early = await s.evaluate(() => [...document.querySelectorAll('.flow:not(.double) .core-r')].filter((c) => {
                const f = c.closest('.flow'), hid = f.hidden; f.hidden = false;
                const F = f.getBoundingClientRect(), b = c.getClientRects()[0], col = Math.floor((b.left - F.left + 1) / (F.width + 40));
                if (hid) f.setAttribute('hidden', 'until-found');
                return col !== 1 || b.top - F.top > 2;
            }).map((c) => c.textContent.trim().slice(0, 40)));
            ok('every verse with its commentary round it has its English at the head of the right-hand page', !early.length, `${early.length}: ${early.slice(0, 3).join(' / ')}`);
        }
        await s.open(V + 'upanisad/brhadaranyaka/4.html?again');
        ok(`at ${width}px a long chapter opens at once`, await s.evaluate(() => !!document.querySelector('.flow:not([hidden]) h1')));
        await s.keyboard.press('ArrowRight');
        await s.waitForFunction(() => / \/ /.test(document.querySelector('.leaf').textContent), null, { timeout: 8000 });
        const later = await s.evaluate(() => ({ leaf: document.querySelector('.leaf').textContent, ids: [...document.querySelectorAll('.flow .bv[id]')].map((v) => v.id).join(), store: document.querySelector('.store').childElementCount }));
        ok('…and the rest follows, every passage in its order', later.ids === whole.ids && later.leaf === whole.leaf.replace(/^1 /, '2 '), `${whole.leaf} / ${later.leaf}`);
        await s.open(V + 'upanisad/brhadaranyaka/4.html?end');
        await s.keyboard.press('End');
        ok('…and its last page can be had at once', await s.evaluate(() => { const [a, b] = document.querySelector('.leaf').textContent.split(' / '); return a === b; }));
        const last = whole.ids.split(',').pop();
        await s.open(V + `upanisad/brhadaranyaka/4.html?to#${last}`);
        ok('…or a verse near its end', await s.evaluate((id) => { const v = document.getElementById(id); return v.classList.contains('here') && !v.closest('.flow').hidden; }, last), last);
        await s.close();
    }

    // a phone: swiping
    const phone = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
    errs.push(...await watch(phone));
    const m = await phone.newPage();
    await m.goto(V + 'gita/2/index.html');
    const cdp = await phone.newCDPSession(m);
    const swipe = async (from, to) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y: 300 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: (from + to) / 2, y: 302 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to, y: 303 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await m.waitForTimeout(100);
        return m.evaluate(() => parseInt(document.querySelector('.leaf').textContent, 10));
    };
    ok('a swipe turns the page', await swipe(320, 80) === 2);
    ok('…and back', await swipe(80, 320) === 1);
    ok('the letters are of a size to read', await m.evaluate(() => ['.sloka', '.iast', '.bv-en p', '.anvaya'].every((s) => parseFloat(getComputedStyle(document.querySelector(`.bv ${s}`)).fontSize) >= 15)));

    // without its script the page is the plain one, whole
    const bare = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await watch(bare);
    await bare.route(/book\.js$/, (r) => r.abort());
    await bare.goto(V + 'bhagavata/1/1.html');
    ok('if book.js cannot be had, the plain page is there', await bare.evaluate(() => !document.documentElement.classList.contains('book') && document.querySelector('.reader-main').offsetHeight > 2000 && getComputedStyle(document.body).overflow !== 'hidden'));
    ok('no script errors', errs.length === 0, [...new Set(errs)].join(' / '));
});
