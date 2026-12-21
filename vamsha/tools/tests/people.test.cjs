/* The pages of people, and the ways to them: the trees, search. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'people/arjuna.html');
    const info = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.infobox dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
    ok('Arjuna\'s infobox: parents, marriages, children, brothers and sisters', /Kuntī/.test(info.Parents) && /Draupadī/.test(info.Married) && /Abhimanyu/.test(info.Children) && /Yudhiṣṭhira/.test(info['Brothers and sisters']), JSON.stringify(info).slice(0, 300));
    await p.goto(V + 'people/krishna.html');
    await p.click('.infobox a[href$="vasudeva.html"]'); await p.waitForURL(/people\/vasudeva\.html$/);
    ok('a relative in the infobox opens theirs', /vasudeva\.html$/.test(p.url()));
    await p.goto(V + 'family-trees.html');
    await p.click('#t-kurus-bhishma'); await p.waitForSelector('#who-panel:not([hidden])', { timeout: 5000 }).catch(() => {});
    const more = await p.evaluate(() => { const a = [...document.querySelectorAll('#who-panel a')].find((x) => /Open their page/.test(x.textContent)); return a && a.getAttribute('href'); });
    ok('in the trees, the panel links to the person\'s page', more === 'people/bhishma.html', String(more));
    const panel = await p.evaluate(() => ({ dts: [...document.querySelectorAll('#who-panel dt')].map((x) => x.textContent), hrefs: [...document.querySelectorAll('#who-panel a')].map((a) => a.getAttribute('href')) }));
    ok('and has the family and the sources, its links leading from here', ['Parents', 'Sources'].every((x) => panel.dts.includes(x)) && panel.hrefs.some((h) => /^people\//.test(h)) && !panel.hrefs.some((h) => /^\.\.|family-trees\.html/.test(h)), JSON.stringify(panel).slice(0, 300));
    await p.goto(V + 'index.html');
    await p.click('.search-open'); await p.fill('#sd-q', 'bhishma'); await p.waitForFunction(() => !document.querySelector('#sd-list').hidden);
    const href = await p.evaluate(() => document.querySelector('#sd-list a').href);
    ok('search results open the person\'s page', /people\/bhishma\.html$/.test(href), href);
    const phone = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await watch(phone);
    const q = await phone.newPage();
    await q.goto(V + 'people/draupadi.html');
    ok('on a phone the person page fits', await q.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    ok('no script errors', errs.length === 0, errs.join(' / '));
});
