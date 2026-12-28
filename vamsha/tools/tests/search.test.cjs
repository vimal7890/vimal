/* Search: the panel (the glass in the bar, / or Ctrl+K) and search.html. */
const { suite, sleep } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    await p.goto(V + 'family-trees.html');
    await p.click('.glass');
    ok('the glass opens the panel, with the cursor in its field and nothing listed yet', await p.evaluate(() => document.querySelector('dialog.search').open && document.activeElement.matches('dialog .field') && !document.querySelector('dialog .found').textContent.trim()));
    // what a search finds, as [text, address]
    const find = async (q) => {
        await p.fill('dialog .field', q);
        await p.waitForFunction(() => /Nothing found|\S/.test(document.querySelector('dialog .found').textContent) && !/Searching/.test(document.querySelector('dialog .found').textContent), null, { timeout: 5000 });
        return p.evaluate((V) => [...document.querySelectorAll('dialog .found a:not(.more)')].map((a) => [a.textContent.replace(/\s+/g, ' ').trim(), a.href.replace(V, '')]), V);
    };
    // each of these is the first thing found
    for (const [q, name, to] of [
        ['krishna', /^Kṛṣṇa/, 'people/krishna.html'], ['Bheeshma', /^Bhīṣma/, 'people/bhishma.html'], ['अर्जुन', /^Arjuna/, 'people/arjuna.html'], ['Krsna', /^Kṛṣṇa/, 'people/krishna.html'],
        ['arthashastra', /^Arthaśāstra/, 'texts/arthashastra/index.html'], ['raghuvansh', /^Raghuvaṃśa/, 'texts/raghuvamsha/index.html'], ['devi bhagavata', /^Devī Gītā/, 'texts/devi-gita/index.html'], ['the kurus', /^The Kurus/, 'family-trees.html#tree-kurus'],
        ['2.47', /^Bhagavad Gītā 2\.47/, 'gita/2/47.html'], ['gita 2.47', /^Bhagavad Gītā 2\.47/, 'gita/2/47.html'], ['10.129.1', /^Ṛgveda 10\.129\.1/, 'rigveda/10/129.html#v1'], ['vishnu purana 5.13', /5\.13/, 'texts/vishnu-purana/5-13.html'],
        ['rv 3.62.10', /^Ṛgveda 3\.62\.10/, 'rigveda/3/62.html#v10'], ['manusmriti 8.20', /^Manusmṛti 8\.20/, 'texts/manusmriti/8.html#v20'], ['yoga sutra 1.2', /1\.2/, 'texts/yoga-sutra/1.html#v2'],
        ['vishnu purana 1.2.3', /1\.2\.3/, 'texts/vishnu-purana/1-2.html#v3'], ['samkhya karika 5', /5/, 'texts/samkhya-karika/index.html#v5'], ['vishnu purana book 1 chapter 5', /1\.5/, 'texts/vishnu-purana/1-5.html'], ['kaushitaki 6.8.7', /6\.8\.7/, 'texts/kaushitaki-brahmana/6.html#v8-7'],
    ]) {
        const r = await find(q);
        ok(`“${q}” finds ${to}`, r.length > 0 && name.test(r[0][0]) && r[0][1] === to, r.slice(0, 3).join(' | '));
    }
    let r = await find('thy business is with the action');
    ok('words of a translation find their verse', r.some((x) => x[1] === 'gita/2/47.html'), r.slice(0, 3).join(' | '));
    r = await find('dharmakshetre');
    ok('…and so do words of the Sanskrit in English spelling', r.some((x) => x[1] === 'gita/1/1.html'), r.slice(0, 3).join(' | '));
    r = await find('Krihsna');
    ok('a letter that is wrong is forgiven, and it says so', r.some((x) => x[1] === 'people/krishna.html') && await p.evaluate(() => /these are close/.test(document.querySelector('dialog .found').textContent)), r.slice(0, 3).join(' | '));
    for (const q of ['mahabharata 1.95', 'bhagavata 10.33', 'devi bhagavata 1.5']) {
        r = await find(q);
        ok(`“${q}”, a place in a book that is not here, is not looked for in another`, !r.length, r.slice(0, 3).join(' | '));
    }
    await find('zzqqxx');
    ok('nothing found says so', await p.evaluate(() => /Nothing found/.test(document.querySelector('dialog .found').textContent)));

    const t0 = Date.now();
    r = await find('1'.repeat(60) + 'x');
    ok('a long run of digits is answered as soon as anything else', !r.length && Date.now() - t0 < 2000, `${Date.now() - t0} ms, ${r.length} found`);

    // the keyboard
    const open = () => p.evaluate(() => document.querySelector('dialog.search').open);
    await p.keyboard.press('Escape');
    ok('Escape closes it, and the glass has the focus again', !await open() && await p.evaluate(() => document.activeElement.matches('.glass')));
    await p.keyboard.press('/');
    ok('/ opens it', await open());
    await p.mouse.click(12, 880);
    ok('a press on the page round it closes it', !await open());
    await p.keyboard.press('Control+k');
    ok('Ctrl+K opens it', await open());
    await find('krishna');
    const [, second] = await p.evaluate(() => [...document.querySelectorAll('dialog .found a')].map((a) => a.href));
    ok('the first result is chosen already', await p.evaluate(() => document.querySelector('dialog .found a').getAttribute('aria-selected') === 'true' && document.querySelector('dialog .field').getAttribute('aria-activedescendant') === 'found-0'));
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await p.waitForURL(second);
    ok('arrow and Enter open the second', true);

    // from inside a book, and on to the page of results
    await p.goto(V + 'gita/2/47.html');
    await p.click('.glass');
    r = await find('arjuna');
    ok('from inside a book the links lead to the right place', r[0][1] === 'people/arjuna.html', r[0].join(' '));
    await p.click('dialog .more');
    await p.waitForURL(/search\.html\?q=arjuna/);
    await p.waitForSelector('#results h2');
    const groups = await p.evaluate(() => [...document.querySelectorAll('#results h2')].map((h) => h.textContent));
    ok('the last row opens the page of results, in groups', groups.length >= 2 && groups[0] === 'People', groups.join(' | '));
    await p.fill('.search-page .field', 'sita');
    await p.waitForFunction(() => /q=sita$/.test(location.href) && document.querySelector('#results a[href$="people/sita.html"]'), null, { timeout: 3000 }).catch(() => {});
    ok('it follows what is typed, and so does its address', /q=sita$/.test(p.url()) && await p.evaluate(() => /people\/sita\.html$/.test(document.querySelector('#results a').href)), p.url());
    ok('no script errors', !errs.length, errs.join(' / '));

    for (const [width, url] of [[390, 'index.html'], [320, 'family-trees.html'], [320, 'gita/2/47.html'], [390, 'attributions.html']]) {
        const s = await browser.newPage({ viewport: { width, height: 800 } });
        await watch(s);
        await s.goto(V + url);
        const g = await s.evaluate(() => {
            const g = document.querySelector('.glass').getBoundingClientRect(), n = document.querySelector('.brand').getBoundingClientRect();
            return { size: Math.min(g.width, g.height), right: innerWidth - g.right, clear: g.left >= n.right, wide: document.documentElement.scrollWidth - innerWidth };
        });
        await s.click('.glass');
        await sleep(100);
        const d = await s.evaluate(() => { const b = document.querySelector('dialog.search').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.width > 280; });
        ok(`at ${width}px on ${url} the glass is at the right, large enough to press, and the panel fits`, g.size >= 40 && g.right >= 0 && g.right < 16 && g.clear && g.wide <= 0 && d, JSON.stringify(g));
        await s.close();
    }
});
