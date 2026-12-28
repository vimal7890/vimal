/* The Kali Yuga timer was taken off on 28 December 2026: its page is gone, and nothing leads to it. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const p = await browser.newPage(), led = [];
    await watch(p);
    ok('its page is gone', (await p.goto(V + 'kali-yuga.html')).status() === 404);
    for (const f of ['index.html', 'texts/index.html', 'family-trees.html', 'search.html', 'attributions.html', '404.html', 'people/krishna.html', 'gita/2/47.html', 'texts/vishnu-purana/4-24.html']) {
        await p.goto(V + f);
        if (await p.evaluate(() => !!document.querySelector('a[href*="kali-yuga"]'))) led.push(f);
    }
    ok('no kind of page leads to it', !led.length, led.join(', '));
    await p.goto(V + 'search.html?q=kali+yuga');
    await p.waitForFunction(() => document.querySelector('#results').textContent.trim() && !/Searching/.test(document.querySelector('#results').textContent), null, { timeout: 5000 });
    ok('nor does the search', await p.evaluate(() => !document.querySelector('#results a[href*="kali-yuga"]')));
});
