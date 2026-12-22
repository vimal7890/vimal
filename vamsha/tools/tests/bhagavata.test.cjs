/* The Bhāgavata Purāṇa reader: its text, menus, keys, choices and the links into it. */
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'bhagavata/index.html');
    ok('the index lists twelve books', await p.evaluate(() => document.querySelectorAll('.bhp-books:not(.double *) li').length === 12));
    ok('the menu has the Bhāgavata, marked current', await p.evaluate(() => { const a = [...document.querySelectorAll('.menu a')].find((x) => /Bhāgavata/.test(x.textContent)); return a && a.getAttribute('aria-current') === 'page'; }));
    await p.goto(V + 'bhagavata/12/2.html#v33');
    const v = await p.evaluate(() => { const s = document.getElementById('v33'); return s && { sa: s.querySelector('.sloka').textContent, ia: s.querySelector('.iast').textContent, en: (s.twin.querySelector('.bv-en') || {}).textContent || '' }; });
    ok('12.2.33 is there, in Devanagari and transliteration', v && /यस्मिन्कृष्णो/.test(v.sa) && /॥ ३३ ॥/.test(v.sa) && /kali-yugam/.test(v.ia), JSON.stringify(v).slice(0, 160));
    ok('12.2.33 has its English', v && /Kali Yuga/.test(v.en), v && v.en.slice(0, 100));
    ok('the verse linked to is lit', await p.evaluate(() => getComputedStyle(document.getElementById('v33')).backgroundColor !== 'rgba(0, 0, 0, 0)'));
    ok('the chapter plays Manda Kulkarni\'s recording of 12.2', await p.evaluate(() => /Shrimad-Bhagawat-Samhita-sanskrit\/13skandha12\/BH-samhita-12-02\.mp3$/.test(document.querySelector('.listen audio').src)));
    ok('a speaker line is shown', await p.evaluate(() => /श्रीशुक उवाच/.test(document.getElementById('v1').textContent) && /Śuka said:/.test(document.getElementById('v1').twin.textContent)));
    // the anvaya, in every book
    for (const f of ['1/1', '2/10', '3/33', '4/29', '5/26', '6/19', '7/10', '8/7', '9/24', '10/87', '11/31', '12/13']) {
        await p.goto(V + `bhagavata/${f}.html`);
        const n = await p.evaluate(() => [document.querySelectorAll('.bv[id]').length, [...document.querySelectorAll('.bv[id]')].filter((v) => { const e = v.twin.querySelector('.bv-anvaya'); return e && e.querySelectorAll('.aw').length && getComputedStyle(e).display !== 'none'; }).length]);
        ok(`${f}: every verse has its anvaya, shown`, n[0] > 0 && n[0] === n[1], n.join(' / '));
    }
    await p.goto(V + 'bhagavata/12/2.html#v33');
    ok('12.2.33 has its anvaya, word by word', await p.evaluate(() => document.querySelector('#v33').twin.querySelectorAll('.bv-anvaya .aw').length > 5));
    // what to show
    await choose(p, 'en', false);
    ok('unticking English hides it', await p.evaluate(() => getComputedStyle(document.querySelector('.bv-en')).display === 'none'));
    await p.reload();
    ok('the choice is remembered', await p.evaluate(() => !document.querySelector('#show-en').checked && getComputedStyle(document.querySelector('.bv-en')).display === 'none'));
    await choose(p, 'en');
    // moving about: the verse menu, the pages before and after at the end of the text, and the way up
    const verses = await p.evaluate(() => ({ n: document.querySelector('.jump select').options.length, shown: !document.querySelector('.jump').hidden }));
    ok('the verse menu is filled', verses.n === 45 && verses.shown, JSON.stringify(verses));
    await p.selectOption('.jump select', 'v20');
    ok('choosing a verse goes to it', /#v20$/.test(p.url()), p.url());
    ok('the next chapter is linked once, and the last page turns to it', await p.evaluate(() => { const a = document.querySelectorAll('a[rel="next"]'); return a.length === 1; }));
    await p.keyboard.press('End'); await p.click('.turn.next');
    await p.waitForURL(/bhagavata\/12\/3\.html/);
    ok('…and opens it', /12\/3\.html/.test(p.url()));
    await p.click('.crumbs a:last-child');
    await p.waitForURL(/bhagavata\/12\/index\.html/);
    ok('the way up opens the book, with its chapters', await p.evaluate(() => document.querySelectorAll('.verse-list:not(.double *) li').length === 13));
    await p.goto(V + 'bhagavata/1/1.html');
    await p.keyboard.press('End'); await p.keyboard.press('ArrowRight'); await p.waitForURL(/bhagavata\/1\/2\.html/);
    ok('the right arrow turns from the last page to the next chapter', /1\/2\.html/.test(p.url()));
    await p.goto(V + 'bhagavata/2/10.html'); await p.keyboard.press('End'); await p.keyboard.press('ArrowRight'); await p.waitForURL(/bhagavata\/3\/1\.html/);
    ok('…and on into the next book', /3\/1\.html/.test(p.url()));
    await p.goto(V + 'bhagavata/4/29.html');
    ok('a number GRETIL gives twice keeps both verses, with their own anchors', await p.evaluate(() => !!document.getElementById('v46') && !!document.getElementById('v46-2') && /two verses 46/.test(document.querySelector('.ch-notes').textContent)));
    // Notes on the text (data/bhagavata/notes.json)
    const about = await p.evaluate(async (base) => {
        const doc = new DOMParser().parseFromString(await (await fetch(base + 'attributions.html')).text(), 'text/html');
        const d = [...doc.querySelectorAll('.notes-index')].find((x) => /Bhāgavata/.test(x.textContent));
        return d && { n: +d.querySelector('summary').textContent.match(/\d+/)[0], first: d.querySelector('a').getAttribute('href') };
    }, V);
    ok('Attributions lists the chapters with notes on the text', about && about.n > 100, JSON.stringify(about));
    await p.goto(V + about.first);
    const tn = await p.evaluate(() => { const refs = [...document.querySelectorAll('.nref')]; return { refs: refs.length, items: document.querySelectorAll('#notes li').length, dead: refs.filter((a) => !document.querySelector(a.getAttribute('href'))).length }; });
    ok('a chapter\'s notes stand at its foot, and each verse\'s “note” link leads to one', tn.refs > 0 && tn.items >= tn.refs && tn.dead === 0, JSON.stringify(tn));
    // links into the reader
    await p.goto(V + 'kali-yuga.html');
    ok('the Kali Yuga Tracker\'s verse links to 12.2.33', await p.evaluate(() => document.querySelector('cite[data-l="en"] a').getAttribute('href') === 'bhagavata/12/2.html#v33'));
    await p.goto(V + 'people/krishna.html');
    ok('a person\'s Bhāgavata sources link to the chapter', await p.evaluate(() => [...document.querySelectorAll('a')].some((a) => a.getAttribute('href') === '../bhagavata/10/3.html')));
    await p.goto(V + 'people/shuka.html');
    ok('Śuka\'s page links to the Bhāgavata, which he told', await p.evaluate(() => document.querySelector('section[aria-labelledby="works-h"] a').getAttribute('href') === '../bhagavata/index.html'));
    // search
    await p.goto(V + 'index.html');
    await p.click('.search-open'); await p.fill('#sd-q', '12.2.33'); await p.waitForFunction(() => !document.querySelector('#sd-list').hidden);
    const first = await p.evaluate(() => document.querySelector('#sd-list a').href);
    ok('searching 12.2.33 offers that verse first', first === V + 'bhagavata/12/2.html#v33', first);
    await p.fill('#sd-q', 'bhagavata 10.33'); await p.waitForTimeout(200);
    const ch = await p.evaluate(() => document.querySelector('#sd-list a').href);
    ok('searching “bhagavata 10.33” finds the chapter', ch === V + 'bhagavata/10/33.html', ch);
    ok('no script errors', errs.length === 0, errs.join(' / '));
    for (const [w, url] of [[390, 'bhagavata/12/2.html'], [320, 'bhagavata/10/33.html'], [320, 'bhagavata/5/24.html'], [320, 'bhagavata/2/7.html'], [320, 'bhagavata/3/9.html'], [320, 'bhagavata/10/87.html'], [390, 'bhagavata/index.html']]) {
        const s = await browser.newPage({ viewport: { width: w, height: 800 } });
        await watch(s);
        await s.goto(V + url);
        ok(`no sideways scroll at ${w}px on ${url}`, await s.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
        await s.close();
    }
});
