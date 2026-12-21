/* The family trees and the directory, on a wide screen and on phones. */
const { suite, sleep } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    for (const [w, h] of [[1280, 900], [390, 844], [320, 640]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        const errors = await watch(ctx);
        const page = await ctx.newPage();
        for (const f of ['index.html', 'works.html', 'family-trees.html', 'people.html', 'kali-yuga.html']) {
            await page.goto(V + f, { waitUntil: 'load' });
            const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
            ok(`${w}px ${f}: no sideways scroll of the page`, over <= 0, 'overflow ' + over);
        }
        await page.goto(V + 'family-trees.html', { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        // the root of the Kurus tree is centred in its frame
        const centred = await page.evaluate(() => { const s = document.querySelector('#tree-kurus .scroll'), c = document.querySelector('#t-kurus-shantanu'); const a = s.getBoundingClientRect(), b = c.getBoundingClientRect(); return Math.abs((b.left + b.width / 2) - (a.left + a.width / 2)); });
        if (w > 640) ok(`${w}px trees: Śantanu centred in the Kurus frame`, centred < 30, 'off by ' + Math.round(centred) + 'px');
        else {
            const o = await page.evaluate(() => [...document.querySelectorAll('.scroll')].map((s) => s.scrollWidth - s.clientWidth).reduce((a, b) => Math.max(a, b), 0));
            ok(`${w}px trees: as an outline, no tree needs sideways scrolling`, o <= 1, 'widest overflow ' + o);
        }
        // panel
        await page.locator('#t-kurus-arjuna').scrollIntoViewIfNeeded();
        await page.click('#t-kurus-arjuna');
        await page.waitForSelector('#who-panel:not([hidden]) .who', { timeout: 5000 }).catch(() => {});
        const pnl = await page.evaluate(() => { const p = document.getElementById('who-panel'); return { open: !p.hidden, h: (p.querySelector('h3') || {}).textContent, parents: (p.querySelector('dd') || {}).textContent, focus: document.activeElement === p.querySelector('.close'), url: location.href }; });
        ok(`${w}px trees: clicking Arjuna opens his details`, pnl.open && /Arjuna/.test(pnl.h) && /Kuntī by Indra; Pāṇḍu's son by law/.test(pnl.parents) && pnl.focus && !/people\.html/.test(pnl.url), JSON.stringify(pnl));
        // a link inside the panel to another person re-opens the panel
        await page.click('#who-panel a[data-p="subhadra"]');
        await sleep(400);
        const p2 = await page.evaluate(() => document.querySelector('#who-panel h3').textContent);
        ok(`${w}px trees: a name in the panel opens that person`, /Subhadrā/.test(p2), p2);
        // "in the trees" link inside the panel lights the card in the Yādavas tree
        await page.click('#who-panel a[href="#t-yadavas-subhadra"]');
        await sleep(900);
        const lit = await page.evaluate(() => { const c = document.getElementById('t-yadavas-subhadra'); const r = c.getBoundingClientRect(); return { lit: c.classList.contains('lit'), visible: r.top >= 0 && r.bottom <= innerHeight + 2 && r.left >= -2 && r.right <= innerWidth + 2 }; });
        ok(`${w}px trees: "In the trees" lights the card and brings it into view`, lit.lit && lit.visible, JSON.stringify(lit));
        await page.keyboard.press('Escape');
        ok(`${w}px trees: Escape closes the panel`, await page.evaluate(() => document.getElementById('who-panel').hidden));
        // finder
        await page.fill('#find-name', 'Karṇa');
        await page.press('#find-name', 'Enter');
        await sleep(900);
        const found = await page.evaluate(() => ({ hash: location.hash, lit: document.getElementById('t-kurus-karna').classList.contains('lit') }));
        ok(`${w}px trees: finding Karṇa lights his card`, found.hash === '#t-kurus-karna' && found.lit, JSON.stringify(found));
        await page.fill('#find-name', 'Bharata, son of Duṣyanta');
        await page.press('#find-name', 'Enter');
        await sleep(900);
        const anc = await page.evaluate(() => { const li = document.getElementById('l-kurus-bharata-k'); return { hash: location.hash, open: li.closest('details').open, lit: li.querySelector('.ln').classList.contains('lit') }; });
        ok(`${w}px trees: finding an ancestor opens the fold and lights the name`, anc.hash === '#l-kurus-bharata-k' && anc.open && anc.lit, JSON.stringify(anc));
        // zoom fit (desktop only; phones get the outline)
        if (w > 640) {
        await page.locator('#tree-kurus .tools').scrollIntoViewIfNeeded();
        await page.click('#tree-kurus [data-zoom="fit"]');
        const fit = await page.evaluate(() => { const s = document.querySelector('#tree-kurus .scroll'), t = document.querySelector('#tree-kurus .tree'); return { z: getComputedStyle(t).getPropertyValue('--zoom'), over: s.scrollWidth - s.clientWidth }; });
        ok(`${w}px trees: Fit shrinks the Kurus to the frame`, fit.over <= 2, JSON.stringify(fit));
        }
        // arriving with a hash from the who's who
        await page.goto(V + 'family-trees.html#c-kurus-draupadi', { waitUntil: 'load' });
        await sleep(900);
        ok(`${w}px trees: arriving at #c-kurus-draupadi lights her chip`, await page.evaluate(() => document.getElementById('c-kurus-draupadi').classList.contains('lit')));
        // who's who filter
        await page.goto(V + 'people.html', { waitUntil: 'load' });
        await page.fill('#filter', 'krsna');
        const shown = await page.evaluate(() => [...document.querySelectorAll('.who')].filter((e) => !e.hidden).map((e) => e.id));
        ok(`${w}px people: filtering "krsna" finds Kṛṣṇa (and Draupadī, also called Kṛṣṇā)`, shown.includes('p-krishna') && shown.length <= 4, shown.join(','));
        ok(`${w}px: no script errors`, errors.length === 0, errors.join(' / '));
        await ctx.close();
    }
});
