/* A text set as a book (book.js) and the turning of its leaves (leaf.js). */
const { suite, choose, glossed, leaf, share, sleep, turnTo } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    let n;

    // turning the pages, without motion
    await p.goto(V + 'texts/kama-sutra/1-4.html');
    n = await leaf(p);
    ok('a chapter opens at its first page', n[0] === 1 && n[1] > 3, n.join());
    ok('the Sanskrit is on the left and the English on the right, level with it', await p.evaluate(() => { const v = document.getElementById('v1'), a = v.querySelector('.sloka').getBoundingClientRect(), b = T.twin(v).querySelector('.bv-en').getBoundingClientRect(); return a.right < b.left && Math.abs(a.top - b.top) < 14; }));
    ok('the anvaya is with the Sanskrit', await p.evaluate(() => { const v = document.getElementById('v1'), a = v.querySelector('.anvaya').getBoundingClientRect(), e = T.twin(v).querySelector('.bv-en').getBoundingClientRect(); return a.top >= v.querySelector('.iast').getBoundingClientRect().bottom - 1 && a.right < e.left; }));
    await p.keyboard.press('ArrowRight'); await p.keyboard.press(' ');
    ok('the arrow and the space bar turn the page', (await leaf(p))[0] === 3);
    ok('the heads of the pages say where you are', await p.evaluate(() => { const [l, r] = [...document.querySelectorAll('.rh')].map((x) => x.textContent); return /^कामसूत्रम् १\.४\.[०-९]+(–[०-९]+)?$/.test(l) && /^Kāma Sūtra 1\.4\.\d+(–\d+)?$/.test(r); }));
    await p.click('.turn.prev');
    ok('the edge turns it back', (await leaf(p))[0] === 2);
    await sleep(300); // (at first a wheel is what is left of the push that opened the chapter)
    await p.mouse.move(400, 400); await p.mouse.wheel(0, 120);
    ok('a wheel turns one', await p.waitForFunction(() => /^3 /.test(document.querySelector('.fo').textContent), null, { timeout: 2000 }).then(() => true, () => false));
    await p.selectOption('.jump select', '#v20');
    ok('the verse menu turns to the verse, marked on both pages', await p.waitForFunction(() => { const v = document.getElementById('v20'), t = T.twin(v); return v.classList.contains('here') && t.classList.contains('here') && !v.closest('.flow').hidden && !t.closest('.flow').hidden; }, null, { timeout: 2000 }).then(() => true, () => false));
    await p.keyboard.press('ArrowRight');
    const address = await p.evaluate(() => location.href);
    ok('…and the address lets go of it once it is turned away', !/#/.test(address), address);
    n = await leaf(p);
    await p.reload();
    ok('a refresh keeps the page', (await leaf(p))[0] === n[0]);

    // one page, and two again
    await p.goto(V + 'texts/kama-sutra/1-4.html#v20');
    await p.setViewportSize({ width: 390, height: 760 });
    ok('made narrow, there is one page, at the same place, with the English under its Sanskrit', await p.waitForFunction(() => { const v = document.getElementById('v20'), b = v.getClientRects()[0]; return !document.querySelector('.pg-l').getClientRects().length && b && b.left >= 0 && b.left < 390 && !!v.querySelector('.bv-sa + .bv-en'); }, null, { timeout: 3000 }).then(() => true, () => false));
    await p.setViewportSize({ width: 1280, height: 800 });
    ok('…and widened, two again', await p.waitForFunction(() => { const v = document.getElementById('v20'); return document.querySelector('.pg-l').getClientRects().length > 0 && T.twin(v) !== v && !v.closest('.flow').hidden; }, null, { timeout: 3000 }).then(() => true, () => false));

    // a book is turned through from its picture to its end, by one key, and back
    await share(ctx, [['rigveda/index', 'rigveda/1/index', 1], ['rigveda/2/index', 'rigveda/2/1', 1], ['rigveda/1/191', 'rigveda/2/index', 1], ['rigveda/2/index', 'rigveda/1/191', -1], ['gita/index', 'gita/1/index', 1], ['gita/2/48', 'gita/2/49', 1], ['gita/2/48', 'gita/2/47', -1], ['texts/manusmriti/index', 'texts/manusmriti/1', 1], ['texts/vishnu-purana/1-22', 'texts/vishnu-purana/2-1', 1]], async (s, [from, to, by]) => {
        const key = by > 0 ? 'ArrowRight' : 'ArrowLeft';
        await s.goto(V + from + '.html');
        if (!/index$/.test(from)) await s.keyboard.press(by > 0 ? 'End' : 'Home');
        for (let i = 0; s.url().endsWith(from + '.html') && i < 12; i++) { await s.keyboard.press(key).catch(() => {}); await s.waitForLoadState().catch(() => {}); await sleep(60); }
        await s.waitForURL('**/' + to + '.html', { timeout: 3000 }).catch(() => {});
        const at = await leaf(s);
        ok(`${by > 0 ? 'after' : 'before'} ${from} comes ${to}`, s.url().endsWith(to + '.html') && (by > 0 ? at[0] === 1 : at[0] === at[1]), `${s.url()} ${at}`);
    });
    await p.goto(V + 'texts/kaivalya-upanishad/index.html');
    ok('before the picture there is nothing', await p.evaluate(() => document.querySelector('.turn.prev').disabled));
    await p.goto(V + 'rigveda/1/1.html'); await p.click('.crumbs a');
    ok('the way up from a chapter is to the contents', await p.waitForFunction(() => /rigveda\/index\.html#contents$/.test(location.href) && document.querySelector('.set .flow:not([hidden]) #contents'), null, { timeout: 3000 }).then(() => true, () => false), p.url());

    // the commentaries
    await p.goto(V + 'gita/18/66.html');
    const gloss = () => p.evaluate(() => {
        const core = [...document.querySelectorAll('.core-l')].find((e) => e.getClientRects().length), c = core.getBoundingClientRect();
        const l = [...core.parentNode.querySelectorAll(':scope > :is(.said, .text) p')].filter((e) => !e.closest('.core-l')).flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; });
        return { beside: l.some((b) => b.right <= c.left + 2 && b.top < c.bottom), under: l.some((b) => b.top >= c.bottom - 4 && b.right > c.left + 20) };
    });
    let g = await gloss();
    ok('a commentary stands beside the verse and runs on beneath it', g.beside && g.under, JSON.stringify(g));
    ok('…its English on the page facing', await p.evaluate(() => !!document.querySelector('.pg-r [data-show="sankara-en"]') && !!document.querySelector('.pg-r .core-r [data-show="besant"]')));
    const page = await glossed(p, V);
    await p.goto(page);
    ok('a commentary in the shared reader is shown at first', await p.evaluate(() => document.querySelector('#show-bh').checked && !!document.querySelector('.said')));
    await turnTo(p, '#v16');
    g = await gloss();
    ok('…and set round its passage', g.beside && g.under, JSON.stringify(g));
    const letters = () => p.evaluate(async () => { // [on the pages, in the file]
        window.book.through();
        const file = new DOMParser().parseFromString(await (await fetch(location.pathname)).text(), 'text/html');
        const text = (els) => els.map((e) => e.textContent).join('').replace(/\s+/g, '');
        const set = text([...document.querySelectorAll('.said:not(.spill)')].map((e) => { const c = e.cloneNode(true); c.querySelectorAll('.core').forEach((k) => k.remove()); return c; })), whole = text([...file.querySelectorAll('.bv-bh, .intro')]);
        return [set.length, whole.length];
    });
    let lost = await letters();
    ok('…with not a letter of it lost', lost[0] > 5000 && lost[0] === lost[1], lost.join(' of '));
    await p.open(page + '?end');
    await p.keyboard.press('End');
    lost = await letters();
    ok('…nor when the chapter is opened at its end', lost[0] > 5000 && lost[0] === lost[1], lost.join(' of '));
    const many = (await leaf(p))[1];
    await choose(p, 'bh', false);
    ok('…and it can be put away', (await leaf(p))[1] < many && await p.evaluate(() => !document.querySelector('.said:not(.spill)')));
    await choose(p, 'en', false);
    ok('with the Sanskrit alone, it fills both pages', await p.evaluate(() => { window.book.show(document.getElementById('v1')); return document.querySelectorAll('.pg-r .flow.double:not([hidden]) .sloka').length > 0; }));
    await p.evaluate(() => localStorage.clear());

    // a passage longer than its page: when its English has ended, the rest of it runs over both pages
    await p.goto(V + 'texts/baudhayana-dharmasutra/2-5.html');
    const long = () => p.evaluate(async () => {
        const letters = (els) => [...els].map((e) => e.textContent).join('').replace(/\s+/g, '');
        const file = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
        const wins = [...document.querySelectorAll('.win')], press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        const empty = (win) => { const b = win.getBoundingClientRect(); return ![...win.querySelectorAll('.flow:not([hidden]) :is(p, h1, h2)')].some((e) => [...e.getClientRects()].some((r) => r.width && r.right > b.left + 9 && r.left < b.right - 9)); };
        window.book.through();
        press('Home');
        let blank = 0;
        for (let last = ''; ;) {
            const now = document.querySelector('.fo').textContent, [at, n] = now.split(' / ').map(Number);
            if (now === last) break;
            if (at > 1 && wins.some(empty)) blank++;
            if (at === n) break;
            last = now;
            press('ArrowRight');
        }
        return { spilt: document.querySelectorAll('.flow .spilt').length, blank, same: letters(T.read('.bv-sa')) === letters(file.querySelectorAll('.bv > .bv-sa')) };
    });
    let t = await long();
    ok('a passage longer than a page leaves no page empty, and not a letter is lost', t.spilt > 5 && !t.blank && t.same, JSON.stringify(t));
    await choose(p, 'iast', false);
    await choose(p, 'iast');
    t = await long();
    ok('…nor when something else has been shown and it is set again', t.spilt > 5 && !t.blank && t.same, JSON.stringify(t));
    await p.evaluate(() => localStorage.clear());
    await p.goto(page);
    t = await long();
    ok('…nor where there are commentaries, long and short', !t.blank && t.same, JSON.stringify(t));
    await p.goto(V + 'texts/vishnu-purana/4-12.html');
    t = await long();
    ok('…nor where a few lines are left alone on the last page', !t.blank && t.same, JSON.stringify(t));

    // a long chapter is set a little at a time, from the place that is asked for; whatever comes
    // first, nothing of it is missed
    await Promise.all([390, 1280].map(async (width) => {
        const s = await browser.newPage({ viewport: { width, height: 700 } });
        const more = await watch(s), long = V + 'texts/manusmriti/8.html';
        // is all that is in the file on the pages, once it is all set, and in its order?
        const complete = () => s.evaluate(async () => {
            window.book.through();
            const file = new DOMParser().parseFromString(await (await fetch(location.pathname)).text(), 'text/html');
            const text = (list) => [...list].map((e) => e.textContent).join('').replace(/\s+/g, '');
            const same = (what) => text(file.querySelectorAll(what)) === text(T.read(what));
            return same('.sloka') && same('.bv-sa') && same('.bv-en');
        });
        // what is open: the number at the head of the page, and some words of it
        const open = () => s.evaluate(() => {
            const w = [...document.querySelectorAll('.win')].find((x) => x.getClientRects().length).getBoundingClientRect();
            const at = (x, y) => { const r = document.caretRangeFromPoint(w.left + w.width * x, w.top + y); return r.startContainer.textContent.slice(r.startOffset, r.startOffset + 30); };
            return { verse: [...document.querySelectorAll('.rh')].pop().textContent.replace(/.* /, ''), words: [at(0.1, 24), at(0.5, 24), at(0.2, 130)].join(' | ') };
        });
        await s.open(long);
        ok(`at ${width}px a long chapter opens at once`, await s.evaluate(() => !!document.querySelector('.flow:not([hidden]) h1')));
        ok('…and the rest follows', await complete());
        await s.open(long + '?end');
        await s.keyboard.press('End');
        let now = await open();
        ok('…its last page can be had at once', /^8\.(\d+–)?420$/.test(now.verse), JSON.stringify(now));
        const seen = [now];
        for (let i = 0; i < 9; i++) { await s.keyboard.press('ArrowLeft'); seen.push(await open()); }
        const last = seen.map((x) => +/\d+$/.exec(x.verse)[0]);
        ok('…and the pages before it, one by one', new Set(seen.map((x) => x.words)).size === seen.length && last.every((n, i) => !i || n <= last[i - 1]), JSON.stringify(seen));
        ok('…with nothing missed', await complete());
        await s.open(long + '?to#v210');
        ok('…or a verse in the middle of it', await s.evaluate(() => { const v = document.getElementById('v210'); return v.classList.contains('here') && !v.closest('.flow').hidden; }), JSON.stringify(await open()));
        const words = (await open()).words;
        ok('…with nothing missed, and the page stays', await complete() && (await open()).words === words);
        ok('…without script errors', !more.length, more.join(' / '));
        await s.close();
    }));

    // the letters may come after the book is set, as on a first visit, and move the lines: it is set again,
    // and the browser, which goes to the verse in the address itself as the page loads, does not lead it astray
    const late = async (address, then) => {
        const c = await browser.newContext({ viewport: { width: 390, height: 700 } }), more = await watch(c), s = await c.newPage();
        await c.route('**/*.woff2', async (r) => { await sleep(120); await r.continue().catch(() => {}); });
        await s.open(V + address);
        const settled = async () => { await s.evaluate(async () => { await document.fonts.ready; for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }); await sleep(80); };
        await settled();
        const got = await then(s, settled);
        await c.close();
        return { ...got, errors: more };
    };
    for (const [file, id] of [['texts/raghuvamsha/16.html', 'v80'], ['texts/yajnavalkya-smriti/1.html', 'v185'], ['texts/samkhya-karika/index.html', 'v66']]) {
        const l = await late(`${file}#${id}`, (s) => s.evaluate((id) => {
            const v = document.getElementById(id), w = v.closest('.win').getBoundingClientRect();
            return { marked: v.classList.contains('here'), open: !v.closest('.flow').hidden && [...v.getClientRects()].some((b) => b.left >= w.left && b.right <= w.right + 1), address: location.hash };
        }, id));
        ok(`${file} is open at the verse that was asked for, also when its letters come late`, l.marked && l.open && l.address === '#' + id && !l.errors.length, JSON.stringify(l));
    }
    const l = await late('texts/gheranda-samhita/5.html', async (s, settled) => {
        const pages = () => leaf(s).then(([, n]) => n), again = () => s.evaluate(() => { document.querySelector('.show-form').dispatchEvent(new Event('change', { bubbles: true })); });
        for (const layer of ['iast', 'anvaya']) await choose(s, layer, false);
        await s.reload();
        await settled();
        const before = await s.evaluate(() => [...document.fonts].find((f) => f.style === 'italic').status);
        await choose(s, 'iast');
        await settled();
        const n = await pages();
        await again();
        return { before, n, right: await pages() };
    });
    ok('…and its pages are counted anew when letters are first wanted by what is shown later', l.before === 'unloaded' && l.n === l.right && !l.errors.length, JSON.stringify(l));

    // back from a chapter, the contents are open where they were left
    await p.goto(V + 'rigveda/1/index.html');
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
    n = await leaf(p);
    await p.evaluate(() => { const b = document.querySelector('.pg-l').getBoundingClientRect(); [...document.querySelectorAll('.flow .toc a')].find((a) => [...a.getClientRects()].some((r) => r.left > b.left && r.right < b.right)).click(); });
    await p.waitForURL(/rigveda\/1\/\d+\.html/);
    await p.goBack();
    t = await leaf(p);
    ok('back from a chapter, the contents are open at the same page', n[0] === 4 && t[0] === 4, `${n} / ${t}`);

    // a damaged address opens the chapter all the same
    await p.goto(V + 'rigveda/1/2.html#%');
    ok('an address with a damaged end opens the chapter at its first page', (await leaf(p))[0] === 1);

    // on paper it is the plain page, whole; then it is a book again
    await p.goto(V + 'texts/manusmriti/1.html');
    const paper = await p.evaluate(async () => {
        const text = (r) => [...r.querySelectorAll('.bv')].map((e) => e.textContent).join('').replace(/\s+/g, '');
        const file = text(new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html'));
        dispatchEvent(new Event('beforeprint'));
        const plain = !document.documentElement.classList.contains('book') && !document.querySelector('.flow') && text(document.querySelector('.reader-main')) === file;
        dispatchEvent(new Event('afterprint'));
        window.book.through();
        return { plain, book: document.documentElement.classList.contains('book') && document.querySelectorAll('.flow .bv:not(.twin)').length > 50 };
    });
    ok('for the printer it is the plain page, and afterwards a book again', paper.plain && paper.book, JSON.stringify(paper));

    // if book.js cannot be had, or there are no scripts at all, the page is the plain one, whole
    for (const javaScriptEnabled of [true, false]) {
        const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled }), bare = await c.newPage();
        await bare.route(/(book|leaf)\.js$/, (r) => r.abort());
        await bare.goto(V + 'texts/manusmriti/1.html');
        const box = await bare.locator('.reader-main').boundingBox();
        ok(javaScriptEnabled ? 'without book.js there is the plain page, whole' : '…and so there is without any script', box.height > 2000 && await bare.locator('.pager a[rel="next"]').isVisible(), String(box.height));
        if (!javaScriptEnabled) {
            await bare.goto(V + 'texts/markandeya-purana/1.html'); // it begins with passages that have a word for a number
            const odd = await bare.evaluate(() => [...document.querySelectorAll('.bv')].filter((v) => { const [n, a, b] = ['.bv-n a', '.bv-sa', '.bv-en'].map((s) => v.querySelector(s).getBoundingClientRect()); return Math.abs(a.top - b.top) > 1 || a.right > b.left || n.right > a.left && n.bottom > a.top + 8; }).map((v) => v.id));
            ok('…with every verse beside its English, and its number clear of both', !odd.length, odd.slice(0, 5).join());
        }
        await c.close();
    }
    ok('no script errors', !errs.length, [...new Set(errs)].join(' / '));
});
