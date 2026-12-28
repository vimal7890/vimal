/* The turning of a leaf (leaf.js), with motion: by a key, by the edge, by a finger, and from one
   chapter to the next; and its sound. */
const { suite, leaf, sleep } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    await Promise.all([['two pages', 1280, 800, false], ['one page', 390, 844, true]].map(async ([name, width, height, touch]) => {
        const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference', hasTouch: touch, isMobile: touch });
        const errs = await watch(ctx);
        // how often a sound is played, and whether it is there to be played yet
        await ctx.addInitScript(() => {
            const { start } = AudioBufferSourceNode.prototype, { decodeAudioData } = BaseAudioContext.prototype;
            window.heard = 0;
            AudioBufferSourceNode.prototype.start = function (...a) { window.heard++; return start.apply(this, a); };
            BaseAudioContext.prototype.decodeAudioData = function (file, done, no) { return decodeAudioData.call(this, file, (sounds) => { done(sounds); window.decoded = true; }, no); };
        });
        const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
        const page = async () => (await leaf(p))[0];
        const down = () => p.waitForFunction(() => !document.querySelector('.turning') && !document.documentElement.dataset.turn, null, { timeout: 6000 }).then(() => true, () => false);
        // the letters of the page that is open, and of the leaf that is in the air
        const read = (s) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.textContent).join('').replace(/\s+/g, ''), s);

        await p.goto(V + 'texts/manusmriti/1.html');
        await p.keyboard.press('ArrowRight');
        const air = await p.evaluate(() => { const t = document.querySelector('.turning'); return t && { hidden: t.getAttribute('aria-hidden'), strips: t.querySelectorAll('.strip').length, words: t.textContent.length }; });
        ok(`${name}: the leaf is lifted, bent, with its words on it, and hidden from a reader of the screen`, air && air.hidden === 'true' && air.strips > 5 && air.words > 200, JSON.stringify(air));
        ok(`${name}: …and laid down`, await down() && await page() === 2);
        await p.keyboard.press('ArrowRight');
        await sleep(60);
        await p.keyboard.press('ArrowRight');
        ok(`${name}: two quick presses turn two`, await down() && await page() === 4, String(await page()));
        const box = await p.locator('.boards').boundingBox();
        await p.mouse.click(box.x + 12, box.y + box.height * 0.7);
        ok(`${name}: a press on the left edge turns back`, await down() && await page() === 3, String(await page()));

        if (touch) {
            const finger = async (from, to, ms, hold = 0) => {
                const y = box.y + box.height / 2, at = (x) => [{ x: box.x + box.width * x, y }];
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
                for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + (to - from) * i / 10) }); await sleep(ms / 10); }
                await sleep(hold);
                const held = await p.evaluate(() => !!document.querySelector('.turning'));
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                return held;
            };
            const before = await read('.flow:not([hidden])');
            ok('a leaf goes with the finger', await finger(0.8, 0.62, 200, 250));
            ok('…and is laid back if it is let go early', await down() && await page() === 3 && await read('.flow:not([hidden])') === before, String(await page()));
            await finger(0.85, 0.15, 400, 150);
            ok('…or turned, if it was taken over', await down() && await page() === 4, String(await page()));
            await finger(0.3, 0.55, 90);
            ok('a flick turns back', await down() && await page() === 3, String(await page()));
        }

        // the last leaf of a chapter has the first page of the next on its back
        await p.keyboard.press('End');
        await down();
        await p.keyboard.press('ArrowRight');
        await p.waitForURL(/manusmriti\/2\.html$/, { timeout: 5000 });
        ok(`${name}: the last leaf turns into the next chapter`, await down() && await page() === 1 && await p.evaluate(() => !!document.querySelector('.flow:not([hidden]) h1')));
        await p.keyboard.press('ArrowLeft');
        await p.waitForURL(/manusmriti\/1\.html$/, { timeout: 5000 });
        await down();
        const [n, of] = await leaf(p);
        ok(`${name}: …and back to the last page of the one before`, n === of && n > 3, `${n} / ${of}`);

        // each leaf is heard, unless that is turned off, and then it stays off
        const heard = () => p.evaluate(() => window.heard), there = () => p.waitForFunction(() => window.decoded, null, { timeout: 8000 }).catch(() => {}), listen = async (on) => { await p.click('.show summary'); await p.setChecked('#page-sound', on); await p.keyboard.press('Escape'); };
        await p.goto(V + 'harivamsha/3.html');
        ok(`${name}: the sound of the pages is on`, await p.evaluate(() => document.querySelector('#page-sound').checked) && await heard() === 0);
        await there();
        await p.keyboard.press('ArrowRight');
        await down();
        ok(`${name}: a leaf is heard once as it turns`, await page() === 2 && await heard() === 1, `${await page()}, ${await heard()}`);
        await listen(false);
        await p.keyboard.press('ArrowRight');
        ok(`${name}: …and not when that is turned off`, await down() && await page() === 3 && await heard() === 1, `${await page()}, ${await heard()}`);
        await p.goto(V + 'texts/manusmriti/2.html');
        await p.keyboard.press('ArrowRight');
        await down();
        ok(`${name}: …nor in the next book you open`, await heard() === 0 && !await p.evaluate(() => document.querySelector('#page-sound').checked));
        await listen(true);
        await there();
        await p.keyboard.press('ArrowRight');
        await down();
        ok(`${name}: …until it is turned on again`, await heard() === 1, String(await heard()));
        const other = await ctx.newPage(); // (in another tab)
        await other.goto(V + 'texts/manusmriti/2.html');
        await other.click('.show summary');
        await other.uncheck('#page-sound');
        await p.keyboard.press('ArrowRight');
        await down();
        ok(`${name}: …or off in another page that is open`, await heard() === 1 && !await p.evaluate(() => document.querySelector('#page-sound').checked), String(await heard()));
        ok(`${name}: no script errors`, !errs.length, errs.join(' / '));
        await ctx.close();
    }));
});
