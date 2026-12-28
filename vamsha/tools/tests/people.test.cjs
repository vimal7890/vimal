/* The pages of people, and the plain pages round the books: none is broken, each has the same bar. */
const fs = require('fs'), path = require('path');
const { suite, share } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'people/arjuna.html');
    const facts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.facts dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
    ok('Arjuna: his parents, marriages, children, brothers and sisters', /Kuntī/.test(facts.Parents) && /Draupadī/.test(facts.Married) && /Abhimanyu/.test(facts.Children) && /Yudhiṣṭhira/.test(facts['Brothers and sisters']), JSON.stringify(facts).slice(0, 300));
    ok('…a picture and a life with its sources', await p.evaluate(() => { const i = document.querySelector('.portrait img'); return i.complete && i.naturalWidth > 0 && !!document.querySelector('.portrait figcaption a') && document.querySelectorAll('.life .src').length > 0; }));
    await p.click('.facts a[href$="kunti.html"]');
    await p.waitForURL(/people\/kunti\.html$/);
    ok('a relative opens their page', true);
    await p.goto(V + 'people/vyasa.html');
    ok('Vyāsa’s page leads to a work of his that is on the shelf, and only names one that is not', await p.evaluate(() => { const dd = [...document.querySelectorAll('.facts dt')].find((x) => x.textContent === 'Texts').nextElementSibling, to = [...dd.querySelectorAll('a')].map((a) => a.getAttribute('href')); return to.join() === '../texts/brahma-sutra/index.html' && /^Mahābhārata/.test(dd.textContent); }));
    await p.goto(V + 'people/devaki.html');
    ok('…and so is a source', await p.evaluate(() => { const dd = [...document.querySelectorAll('.facts dt')].find((x) => x.textContent === 'Sources').nextElementSibling; return dd.textContent === 'Bhāgavata Purāṇa 10.3' && !dd.querySelector('a'); }));

    // every plain page and every person, on a wide screen and on a phone
    const here = path.join(__dirname, '../..'), people = fs.readdirSync(path.join(here, 'people')).filter((f) => f.endsWith('.html')).map((f) => `people/${f}`);
    const pages = ['texts/index.html', 'family-trees.html', 'kali-yuga.html', 'search.html', 'attributions.html', '404.html', ...people];
    for (const [width, height] of [[1280, 900], [390, 844], [320, 640]]) {
        const c = await browser.newContext({ viewport: { width, height } }), more = await watch(c), bad = [];
        await share(c, pages, async (page, f) => {
            await page.goto(V + f);
            const wrong = await page.evaluate(() => {
                const $$ = (s) => [...document.querySelectorAll(s)], out = [];
                if (document.documentElement.scrollWidth > innerWidth) out.push('scrolls sideways');
                if ($$('h1').length !== 1) out.push(`${$$('h1').length} titles`);
                if ($$('header.top .brand').length !== 1 || $$('header.top .menu a').length !== 3 || $$('header.top .glass').length !== 1) out.push('another bar');
                if (new Set($$('header.top .menu a').map((a) => Math.round(a.getBoundingClientRect().top))).size !== 1) out.push('the menu is on two lines');
                const cut = $$('main h1, main h2, main p, main dd, main li, main figcaption').find((e) => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); });
                if (cut) out.push(`cut off: ${cut.textContent.trim().slice(0, 40)}`);
                return out;
            });
            if (wrong.length) bad.push(`${f}: ${wrong.join(', ')}`);
        });
        ok(`at ${width}px all ${pages.length} pages outside the books fit, with one title and the same bar`, !bad.length, bad.slice(0, 6).join('\n        '));
        ok('…without script errors', !more.length, [...new Set(more)].slice(0, 4).join(' / '));
        await c.close();
    }

    // All Texts lists every book that is on the shelf, once
    const { BOOKS } = await import('../../scripts/book.mjs');
    await p.goto(V + 'texts/index.html');
    const listed = await p.evaluate(() => [...document.querySelectorAll('main .toc a')].map((a) => a.href));
    ok('All Texts lists the books of the bookcase, each once', BOOKS.every((b) => listed.filter((h) => h === `${V}${b.at}/index.html`).length === 1) && listed.length === BOOKS.length, `${listed.length} of ${BOOKS.length}`);
    await p.click('main .toc a[href$="manusmriti/index.html"]');
    await p.waitForURL(/manusmriti\/index\.html$/);
    ok('…and opens them', true);
    ok('no script errors', !errs.length, errs.join(' / '));
});
