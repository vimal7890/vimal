/* Search: the panel (the glass in the menu, / or Ctrl+K) and search.html. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'index.html');
    ok('the menu ends in a glass, not a box', await p.evaluate(() => !!document.querySelector('.menu .search-open svg') && !document.querySelector('.menu input')));
    await p.click('.search-open');
    ok('the glass opens the panel, with the cursor in its field', await p.evaluate(() => document.querySelector('dialog.search-dialog').open && document.activeElement.id === 'sd-q'));
    ok('until something is typed, the panel lists nothing', await p.evaluate(() => document.querySelector('#sd-list').hidden));
    const rows = async (q) => {
        await p.fill('#sd-q', q);
        await p.waitForFunction(() => !document.querySelector('#sd-list').hidden, null, { timeout: 5000 });
        return p.evaluate(() => [...document.querySelectorAll('#sd-list li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()));
    };
    let s = await rows('krishna'); ok('“krishna” finds Kṛṣṇa first', /^Kṛṣṇa .*Person/.test(s[0]), s.slice(0, 3).join(' | '));
    ok('the first result is chosen already', await p.evaluate(() => document.querySelector('#sd-list li').getAttribute('aria-selected') === 'true' && document.querySelector('#sd-q').getAttribute('aria-activedescendant') === 'sd-opt-0'));
    s = await rows('Bheeshma'); ok('“Bheeshma” finds Bhīṣma', s.some((x) => /^Bhīṣma/.test(x)), s[0]);
    s = await rows('अर्जुन'); ok('Devanagari “अर्जुन” finds Arjuna', s.some((x) => /^Arjuna/.test(x)), s[0]);
    s = await rows('dharmakshetre'); ok('a Sanskrit word in English spelling finds Gītā 1.1', s.some((x) => /^Bhagavad Gītā 1\.1 /.test(x)), s[0]);
    s = await rows('thy business is with the action'); ok('words of Besant\'s translation find 2.47', s.some((x) => /Gītā 2\.47/.test(x)), s[0]);
    s = await rows('2.47'); ok('a number finds its verse', /^Bhagavad Gītā 2\.47 /.test(s[0]), s[0]);
    s = await rows('gita 2.47'); ok('“gita 2.47” finds that verse first', /^Bhagavad Gītā 2\.47 /.test(s[0]), s.map((x) => x.slice(0, 40)).join(' | '));
    s = await rows('chapter 18'); ok('“chapter 18” finds the chapter', /chapter 18/.test(s[0]), s[0]);
    s = await rows('manusmriti 8.20'); ok('“manusmriti 8.20” finds that verse', /^Manusmṛti 8\.20/.test(s[0]), s[0]);
    s = await rows('arthashastra'); ok('“arthashastra” finds the Arthaśāstra', /Arthaśāstra/.test(s[0]), s[0]);
    s = await rows('upanishad'); ok('“upanishad” finds the Upaniṣads', /Upaniṣad/.test(s[0]), s.slice(0, 2).join(' | '));
    s = await rows('Krihsna'); ok('a typo is forgiven, and says so', s.some((x) => /^Kṛṣṇa/.test(x)) && /one letter off/.test(s.slice(-1)[0]), s.slice(-1)[0]);
    s = await rows('kurus'); ok('a tree is found', s.some((x) => /Family tree: The Kurus/.test(x)), s.slice(0, 3).join(' | '));
    s = await rows('zzqqxx'); ok('nothing found says so', /Nothing found/.test(s[0]), s[0]);
    await p.keyboard.press('Escape');
    ok('Escape closes the panel and gives focus back to the glass', await p.evaluate(() => !document.querySelector('dialog.search-dialog').open && document.activeElement.classList.contains('search-open')));
    await p.keyboard.press('/');
    ok('/ opens it again', await p.evaluate(() => document.querySelector('dialog.search-dialog').open));
    await p.mouse.click(10, 880);
    ok('a click on the page around it closes it', await p.evaluate(() => !document.querySelector('dialog.search-dialog').open));
    await p.keyboard.press('Control+k');
    ok('Ctrl+K opens it', await p.evaluate(() => document.querySelector('dialog.search-dialog').open));
    await p.fill('#sd-q', 'krishna'); await p.waitForTimeout(150);
    await p.keyboard.press('Enter');
    await p.waitForURL(/people\/krishna\.html$/);
    ok('Enter opens the chosen result', /people\/krishna\.html$/.test(p.url()));
    await p.click('.search-open'); await p.fill('#sd-q', 'krishna'); await p.waitForTimeout(150);
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
    await p.waitForURL((u) => !/krishna\.html$/.test(String(u)));
    ok('arrow down and Enter open the second', /people\/draupadi\.html$/.test(p.url()), p.url());
    await p.goto(V + 'gita/2/47.html');
    await p.click('.search-open'); await p.fill('#sd-q', 'arjuna'); await p.waitForFunction(() => !document.querySelector('#sd-list').hidden);
    const href = await p.evaluate(() => document.querySelector('#sd-list a').href);
    ok('from a verse page, results lead to the right place', href === V + 'people/arjuna.html', href);
    await p.click('#sd-list .r-all a'); await p.waitForURL(/search\.html\?q=arjuna/);
    await p.waitForSelector('.r-group');
    const groups = await p.evaluate(() => [...document.querySelectorAll('.r-group h2')].map((h) => h.textContent));
    ok('the last row opens the results page, grouped', groups.length >= 2 && /People/.test(groups[0]), groups.join(' | '));
    await p.fill('#search-q', 'sita'); await p.waitForTimeout(500);
    ok('the results page updates as you type, and its address with it', /q=sita$/.test(p.url()) && await p.evaluate(() => /sita/.test(document.querySelector('.search-results .count').textContent)), p.url());
    ok('the results page has no box around its field', await p.evaluate(() => getComputedStyle(document.querySelector('#search-q')).borderTopWidth === '0px'));
    ok('no script errors', errs.length === 0, errs.join(' / '));
    for (const [w, url] of [[390, 'index.html'], [320, 'gita/2/47.html'], [390, 'kali-yuga.html']]) {
        const small = await browser.newPage({ viewport: { width: w, height: 800 } });
        await watch(small);
        await small.goto(V + url);
        const r = await small.evaluate(() => {
            const g = document.querySelector('.search-open').getBoundingClientRect(), n = document.querySelector('.brand').getBoundingClientRect(), m = document.querySelector('.menu a').getBoundingClientRect();
            const lang = document.querySelector('.lang'); const l = lang && lang.getBoundingClientRect();
            return { fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth, aboveMenu: !m.height || g.bottom <= m.top + 2, right: innerWidth - g.right < 20, clearOfName: g.left >= n.right, clearOfLang: !l || g.top >= l.bottom };
        });
        ok(`on a ${w}px phone (${url}) the glass sits top right, clear of the rest, with no sideways scroll`, r.fits && r.aboveMenu && r.right && r.clearOfName && r.clearOfLang, JSON.stringify(r));
        await small.close();
    }
});
