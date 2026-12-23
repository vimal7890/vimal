/* The family trees: a chart where there is room for one and an outline where there is not, and the
   panel that says who someone is. */
const { suite, sleep } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const size = async ([w, h]) => {
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        const errors = await watch(ctx);
        const p = await ctx.newPage();
        await p.goto(V + 'family-trees.html');
        await p.evaluate(() => document.fonts.ready);
        await sleep(100);
        const t = await p.evaluate(() => {
            const s = [...document.querySelectorAll('.scroll')], letters = [...document.querySelectorAll('.tree .card')].map((c) => c.getBoundingClientRect().height);
            return { charts: s.filter((x) => x.classList.contains('chart')).length, over: Math.max(...s.map((x) => x.scrollWidth - x.clientWidth)), wide: document.documentElement.scrollWidth - innerWidth, least: Math.round(Math.min(...letters)) };
        });
        ok(`${w}px: every tree fits, ${w > 700 ? 'most of them as charts' : 'as an outline'}`, t.over <= 1 && t.wide <= 0 && (w > 700 ? t.charts >= 4 : !t.charts) && t.least >= 24, JSON.stringify(t));

        // who someone is
        await p.click('.tree a.card[data-p="arjuna"]');
        await p.waitForSelector('#who:not([hidden]) h2', { timeout: 5000 }).catch(() => {});
        const who = await p.evaluate(() => { const w = document.getElementById('who'), b = w.getBoundingClientRect(), n = document.querySelector('.lit').getBoundingClientRect(); return { name: w.querySelector('h2').textContent, parents: w.querySelector('dd').textContent, focus: document.activeElement === w.querySelector('.close'), inside: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1, clear: n.right <= b.left || n.left >= b.right || n.bottom <= b.top || n.top >= b.bottom, seen: n.top >= 0 && n.bottom <= innerHeight }; });
        ok(`${w}px: choosing Arjuna says who he is, beside his name`, /^Arjuna/.test(who.name) && /Kuntī by Indra; Pāṇḍu’s son by law/.test(who.parents) && who.focus && who.inside && who.clear && who.seen, JSON.stringify(who));
        await p.click('#who a[data-p="subhadra"]');
        await p.waitForFunction(() => /^Subhadrā/.test(document.querySelector('#who h2').textContent), null, { timeout: 2000 }).catch(() => {});
        ok(`${w}px: a name in it opens that person`, await p.evaluate(() => /^Subhadrā/.test(document.querySelector('#who h2').textContent)));
        await p.click('#who a[href="#t-yadavas-subhadra"]');
        await sleep(300);
        const lit = await p.evaluate(() => { const c = document.getElementById('t-yadavas-subhadra'), r = c.getBoundingClientRect(); return { lit: c.classList.contains('lit') || !!c.querySelector('.lit'), seen: r.top >= 0 && r.bottom <= innerHeight + 2 && r.left >= -2 && r.right <= innerWidth + 2 }; });
        ok(`${w}px: the name of a tree shows them there`, lit.lit && lit.seen, JSON.stringify(lit));
        await p.keyboard.press('Escape');
        ok(`${w}px: Escape closes it`, await p.evaluate(() => document.getElementById('who').hidden));

        // coming from a person's page: to a card, to the name of a wife, to an ancestor in a folded line
        for (const id of ['t-kurus-bhishma', 'c-pandavas-subhadra', 'l-kurus-bharata-k']) {
            await p.goto(`${V}family-trees.html?${id}#${id}`);
            await sleep(250);
            const at = await p.evaluate((id) => { const el = document.getElementById(id), fold = el.closest('details'), r = el.getBoundingClientRect(); return { lit: el.classList.contains('lit') || !!el.querySelector('.lit'), open: !fold || fold.open, seen: r.top >= 0 && r.bottom <= innerHeight }; }, id);
            ok(`${w}px: a link to ${id} lights the name up`, at.lit && at.open && at.seen, JSON.stringify(at));
        }
        ok(`${w}px: no script errors`, !errors.length, errors.join(' / '));
        await ctx.close();
    };
    await Promise.all([[1440, 900], [1024, 768], [390, 844], [320, 640]].map(size));

    // every link from the pages of people into the trees has a name to go to
    const p = await browser.newPage();
    await watch(p);
    await p.goto(V + 'family-trees.html');
    const dead = await p.evaluate(async () => {
        const who = await (await fetch('who.json')).json(), dead = new Set();
        for (const html of Object.values(who)) for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!document.getElementById(id)) dead.add(id);
        return [...dead];
    });
    ok('every place in the trees that is named in someone’s panel exists', !dead.length, dead.join());

    // without its script every name is a link
    const bare = await browser.newContext({ javaScriptEnabled: false }), b = await bare.newPage();
    await b.goto(V + 'family-trees.html');
    await b.click('.tree a.card[data-p="arjuna"]');
    await b.waitForURL(/people\/arjuna\.html$/);
    ok('without a script a name is a link to the person’s page', true);
});
