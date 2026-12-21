/* The Tracker's verse, chanted: the word that is lit, and playing from any word. */
const fs = require('fs'), path = require('path');
const { suite, sleep } = require('./lib.cjs');

const html = fs.readFileSync(path.join(__dirname, '../../kali-yuga.html'), 'utf8');
const num = (name) => +new RegExp('var ' + name + ' = ([\\d.]+);').exec(html)[1];
const STARTS = JSON.parse(/var STARTS = (\[[^\]]+\]);/.exec(html)[1]), VERSE_ENDS = num('VERSE_ENDS'), LEAD = num('LEAD');
const SRC = /<audio id="kali-chant"[^>]* src="([^"]+)"/.exec(html)[1];
const S = (i) => STARTS[i - 1], REST = +(STARTS[0] - LEAD).toFixed(2);

suite(async ({ browser, ok, watch, BASE, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errors = await watch(ctx);
    const page = await ctx.newPage();
    const st = () => page.evaluate(() => {
        const a = document.getElementById('kali-chant'), v = document.getElementById('kali-verse');
        const on = (sel) => [...v.querySelectorAll(sel + ' .w.on')].map((w) => w.textContent).join('+');
        return { t: +a.currentTime.toFixed(2), paused: a.paused, muted: a.muted, ready: a.readyState, playing: v.classList.contains('playing'), pressed: document.getElementById('kali-hear').getAttribute('aria-pressed'),
            deva: on('.shloka'), iast: on('.sounded[lang="sa-Latn"]'), taml: on('.sounded[lang="sa-Taml"]'), requested: performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.mp3')).length };
    });
    await page.goto(V + 'kali-yuga.html', { waitUntil: 'load' });
    let s = await st();
    ok('nothing is fetched or playing before a press', s.paused && s.ready === 0 && s.requested === 0 && !s.playing && s.pressed === 'false', JSON.stringify(s));
    ok('the words are marked pressable', await page.evaluate(() => document.getElementById('kali-verse').classList.contains('hears') && getComputedStyle(document.querySelector('#kali-verse .w')).cursor === 'pointer'));

    // 1. Listen from the top, sampling as it goes, to the end of the verse
    await page.click('#kali-hear');
    const t0 = Date.now(); const seen = []; let first = null;
    while (Date.now() - t0 < 16000) {
        s = await st();
        if (!s.paused && !s.muted && first === null) first = s;
        seen.push(s);
        if (first && s.paused) break;
        await sleep(60);
    }
    const audible = seen.filter((x) => !x.paused && !x.muted);
    const ts = audible.map((x) => x.t);
    ok('Listen starts at the first word', first && first.t >= REST - 0.05 && first.t <= S(1) + 0.6 && first.playing && first.pressed === 'true', JSON.stringify(first));
    ok('only the verse is ever audible', Math.min(...ts) >= REST - 0.05 && Math.max(...ts) <= VERSE_ENDS + 0.35, `audible from ${Math.min(...ts)} to ${Math.max(...ts)}`);
    ok('it stops by itself at the end and rewinds', s.paused && Math.abs(s.t - REST) < 0.1 && !s.playing && s.pressed === 'false' && s.deva === '' && s.iast === '', JSON.stringify(s));
    // the word lit at each moment follows the timings
    const IAST = ['yasmin', 'kṛṣṇo', 'divaṁ', 'yātas', 'tasminn', 'eva', 'tadāhani', 'pratipannaṁ', 'kali-yugam', 'iti', 'prāhuḥ', 'purā-vidaḥ'];
    const order = []; for (const x of audible) if (x.iast && order[order.length - 1] !== x.iast) order.push(x.iast);
    ok('each of the twelve words lights in turn', order.join(' ') === IAST.join(' '), order.join(' '));
    let wrong = 0; for (const x of audible) { let n = 12; while (n > 0 && x.t < STARTS[n - 1]) n--; if (n > 0 && x.iast !== IAST[n - 1] && Math.min(...STARTS.map((v) => Math.abs(v - x.t))) > 0.08) wrong++; }
    ok('the lit word matches the clock throughout', wrong === 0, `${wrong} of ${audible.length} samples off`);
    const joined = audible.filter((x) => x.t > S(4) + 0.06 && x.t < S(7) - 0.06).every((x) => x.deva === 'यातस्तस्मिन्नेव');
    ok('a written word that joins three stays lit through all three', joined);

    // 2. Press single words
    for (const [sel, label, expect] of [['.sounded[lang="sa-Latn"] .w[data-w="8"]', 'pratipannaṁ', S(8)], ['.sounded[lang="sa-Latn"] .w[data-w="6"]', 'eva', S(6)], ['.shloka .w[data-w="9"]', 'कलियुगमिति', S(9)], ['.sounded[lang="sa-Latn"] .w[data-w="12"]', 'purā-vidaḥ', S(12)]]) {
        await page.click(sel); await sleep(350); s = await st();
        ok(`pressing ${label} plays from that word`, !s.paused && !s.muted && s.t >= expect - 0.06 && s.t <= expect + 0.75, `t=${s.t}, lit: ${s.iast}`);
    }
    await sleep(2200); s = await st();
    ok('playing from the last word still ends with the verse', s.paused && Math.abs(s.t - REST) < 0.1, JSON.stringify(s));

    // 3. Pause and resume with the button
    await page.click('#kali-hear'); await sleep(2500); await page.click('#kali-hear'); await sleep(200); s = await st(); const held = s.t;
    ok('the button pauses mid-verse', s.paused && held > S(1) + 1.2 && held < S(1) + 3.6 && s.pressed === 'false', JSON.stringify(s));
    await page.click('#kali-hear'); await sleep(500); s = await st();
    ok('and resumes from the same place', !s.paused && s.t >= held && s.t <= held + 0.9, `held ${held}, now ${s.t}`);
    await page.click('#kali-hear'); await sleep(150);

    // 4. Keyboard: arrows on the button step through the words
    await page.focus('#kali-hear');
    await page.keyboard.press('ArrowRight'); await sleep(300); s = await st(); const k1 = s;
    await page.keyboard.press('ArrowLeft'); await sleep(300); const k2 = await st();
    ok('right and left arrows step a word forward and back', !k1.paused && !k2.paused && k2.t < k1.t, `after right: ${k1.t} (${k1.iast}); after left: ${k2.t} (${k2.iast})`);
    await page.keyboard.press('Enter'); await sleep(200); s = await st();
    ok('Enter on the button pauses', s.paused);

    // 5. Tamil and Sanskrit views
    await page.click('.lang button[data-set="ta"]'); await page.click('.sounded[lang="sa-Taml"] .w[data-w="5"]'); await sleep(350); s = await st();
    ok('Tamil view: pressing தஸ்மின்னேவ plays from tasminn and it stays lit through eva', !s.paused && s.t >= S(5) - 0.1 && s.t <= S(5) + 0.75 && s.taml === 'தஸ்மின்னேவ', JSON.stringify(s));
    ok('Tamil view shows the Tamil button and credit', await page.evaluate(() => getComputedStyle(document.querySelector('#kali-hear [data-l="ta"]')).display !== 'none' && getComputedStyle(document.querySelector('#kali-hear [data-l="en"]')).display === 'none' && getComputedStyle(document.querySelector('.chanted[data-l="ta"]')).display !== 'none'));
    await page.click('.lang button[data-set="sa"]'); await page.click('.shloka .w[data-w="11"]'); await sleep(350); s = await st();
    ok('Sanskrit view: pressing प्राहुः plays from that word', !s.paused && s.t >= S(11) - 0.1 && s.t <= S(11) + 0.75 && s.deva === 'प्राहुः', JSON.stringify(s));
    await sleep(2600);
    ok('no script errors', errors.length === 0, errors.join(' / '));
    let reqs = []; try { reqs = await (await ctx.request.get(`${BASE}/__log`)).json(); } catch (e) { /* only the local server keeps a log */ }
    const fetched = await page.evaluate(() => [...new Set(performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.mp3')).map((r) => new URL(r.name).pathname))]);
    ok('only the clip named in the page is fetched', fetched.length === 1 && fetched[0] === new URL(SRC, V + 'kali-yuga.html').pathname, fetched.join(', '));
}, { args: ['--autoplay-policy=user-gesture-required'] });
