/* follow.js: the text lit in time with its recording, on the Bhāgavata's timed chapters.
 * The recording itself is not fetched: each test gives the page a silent one as long. */
const fs = require('fs'), path = require('path');
const { suite, turnTo } = require('./lib.cjs');

const data = path.join(__dirname, '../../data/bhagavata/sync');
const sync = (part) => JSON.parse(fs.readFileSync(path.join(data, `${part}.json`), 'utf8'));

/* A silent WAV, 8 bits at 4000 Hz, which can be sought in. */
const silence = (seconds) => {
    const n = Math.ceil(seconds * 4000), b = Buffer.alloc(44 + n, 128);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(4000, 24); b.writeUInt32LE(4000, 28);
    b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
    return b;
};

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const errs = await watch(ctx);
    const files = {};
    await ctx.route('https://archive.org/download/**', (route) => {
        const body = files[route.request().url()];
        if (!body) return route.abort();
        const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || '');
        if (!range) return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body });
        const from = +range[1], to = range[2] ? +range[2] : body.length - 1;
        return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${body.length}` }, body: body.subarray(from, to + 1) });
    });
    const open = async (part) => {
        const t = sync(part);
        for (const p of t.parts || [t]) files[p.src] = silence(p.duration);
        await p.goto(V + `bhagavata/${part.replace('.', '/')}.html`);
        return t;
    };
    const p = await ctx.newPage();
    const state = (i = 0) => p.evaluate((n) => { const a = document.querySelectorAll('audio[data-sync]')[n]; const v = document.querySelector('.bv.playing'); return { t: a.currentTime, paused: a.paused, muted: a.muted, verse: v && v.id, on: [...document.querySelectorAll('.sloka .chant-word.on')].map((w) => +w.dataset.from) }; }, i);
    const playing = (i = 0) => p.waitForFunction((n) => { const a = document.querySelectorAll('audio[data-sync]')[n]; return !a.paused && !a.muted && a.currentTime > 0 && !!document.querySelector('.bv.playing'); }, i, { timeout: 15000 });

    const t = await open('1.4');
    ok('a word is marked for every time, in both scripts', await p.evaluate(() => [...document.querySelectorAll('.bv[data-times]')].every((v) => ['sa', 'iast'].every((k) => { const w = [...v.querySelectorAll(`[data-show="${k}"] .chant-word`)]; return +w[w.length - 1].dataset.to === JSON.parse(v.dataset.times).length - 1; }))));
    await turnTo(p, '#v3');
    ok('the recordings are folded away at first', await p.evaluate(() => !document.querySelector('details.listen').open));
    await p.click('#v3 .iast .chant-word[data-from="2"]');
    await playing();
    let s = await state();
    ok('a word plays from its own time', s.t >= t.words.v3[2] - 0.05 && s.t < t.words.v3[2] + 3, `${s.t} for ${t.words.v3[2]}`);
    ok('…with its verse and the word lit', s.verse === 'v3' && s.on.length === 1 && s.on[0] >= 2, JSON.stringify(s));
    ok('…on both pages, and with a word to pause it', await p.evaluate(() => document.getElementById('v3').twin.classList.contains('playing') && !document.querySelector('.stop').hidden));
    await p.evaluate((end) => { document.querySelector('audio[data-sync]').currentTime = end; }, t.verses.v3[1] - 0.4);
    await p.waitForFunction(() => document.querySelector('audio[data-sync]').paused, null, { timeout: 10000 });
    s = await state();
    ok('it pauses at the end of the verse', Math.abs(s.t - t.verses.v3[1]) < 0.3 && !s.verse, JSON.stringify(s));
    await turnTo(p, '#v5'); await p.click('#v5 .bv-n a');
    await playing();
    ok('a verse\'s number plays from the verse', (await state()).verse === 'v5');
    await p.evaluate((end) => { document.querySelector('audio[data-sync]').currentTime = end; }, t.verses.v5[1] - 0.3);
    await p.waitForFunction(() => { const v = document.querySelector('.bv.playing'); return v && v.id === 'v6'; }, null, { timeout: 15000 }).catch(() => {});
    ok('…and goes on into the next', (await state()).verse === 'v6', JSON.stringify(await state()));
    await p.evaluate((at) => { document.querySelector('audio[data-sync]').currentTime = at; }, t.verses.v20[0] + 0.2);
    await p.waitForFunction(() => { return document.getElementById('v20').classList.contains('playing') && !document.getElementById('v20').closest('.flow').hidden; }, null, { timeout: 8000 }).catch(() => {});
    ok('the pages turn to the verse being chanted', await p.evaluate(() => { const v = document.getElementById('v20'), r = v.getBoundingClientRect(); return !v.closest('.flow').hidden && r.top >= 0 && r.top < innerHeight && r.left >= 0 && r.left < innerWidth; }));
    await p.keyboard.press('Home');
    await p.evaluate((at) => { document.querySelector('audio[data-sync]').currentTime = at; }, t.verses.v25[0] + 0.2);
    await p.waitForFunction(() => document.getElementById('v25').classList.contains('playing'), null, { timeout: 8000 });
    ok('…but not once the reader has turned them', await p.evaluate(() => !!document.getElementById('v25').closest('.flow').hidden));

    const two = await open('2.4');
    await turnTo(p, '#v3'); await p.click('#v3 .sloka .chant-word'); await playing(0);
    await turnTo(p, '#v23'); await p.click('#v23 .sloka .chant-word'); await playing(1);
    const [a, b] = [await state(0), await state(1)];
    ok('a recording in two files plays the one with the verse, and only that', a.paused && !b.paused && b.t >= two.verses.v23[0] - 0.05 && b.t < two.verses.v23[1], JSON.stringify([a, b]));

    await open('9.5');
    ok('a verse the reader leaves out has no times, and the page says so', await p.evaluate(() => !document.getElementById('v28').hasAttribute('data-times') && !document.querySelector('#v28 .chant-word') && /Verse 28 is not chanted/.test(document.querySelector('.listen').textContent)));
    // where Dr. Sharma's recording is wanting, Mrs. Kulkarni's is the one followed
    const one = await open('12.2');
    ok('a chapter with one recording has one player, and it is the one followed', await p.evaluate(() => document.querySelectorAll('.listen audio').length === 1 && !!document.querySelector('.listen audio[data-sync]')));
    ok('…credited to its own reader and licence, not the other\'s', await p.evaluate(() => { const t = document.querySelector('.listen').textContent; return /Manda Kulkarni/.test(t) && /CC BY-NC-ND 3\.0/.test(t) && !/Sharma|Public Domain/.test(t); }));
    ok('…played whole, from the file as published', await p.evaluate(() => document.querySelector('.listen audio').currentSrc || document.querySelector('.listen audio').src || document.querySelector('.listen audio source').src) === one.src);
    await turnTo(p, '#v33'); await p.click('#v33 .sloka .chant-word'); await playing();
    s = await state();
    ok('…and a word plays from its own time', s.verse === 'v33' && s.t >= one.words.v33[0] - 0.05 && s.t < one.verses.v33[1], JSON.stringify(s));
    await open('3.16');
    ok('a recording that stops early says where, and only what it has is timed', await p.evaluate(() => /The recording stops after verse 20\./.test(document.querySelector('.listen').textContent) && document.getElementById('v20').hasAttribute('data-times') && !document.getElementById('v21').hasAttribute('data-times')));
    ok('no script errors', errs.length === 0, errs.join(' / '));
    for (const url of ['1/4', '2/4', '10/89', '12/2']) {
        const q = await browser.newPage({ viewport: { width: 320, height: 800 } });
        await watch(q); await q.goto(V + `bhagavata/${url}.html`);
        await q.evaluate(() => { document.querySelector('details.listen').open = true; });
        ok(`no sideways scroll at 320px on ${url}, the recordings open`, await q.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
        await q.close();
    }
});
