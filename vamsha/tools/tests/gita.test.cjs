/* The Bhagavad Gītā: a chapter with its two translations, and a page for each verse with its commentaries. */
const { suite, choose } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const B = V + 'gita/';
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();
    const shown = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.flow [data-show]')].map((e) => [e.dataset.show, getComputedStyle(e).display !== 'none'])));
    const words = (key) => p.evaluate((k) => [...document.querySelectorAll(`[data-show="${k}"]`)].map((e) => e.textContent).join(' ').replace(/\s+/g, ' '), key);

    // a verse with its commentaries
    await p.goto(B + '2/47.html');
    let v = await shown();
    const first = ['sa', 'iast', 'anvaya', 'besant', 'sankara', 'sankara-en'];
    ok('at first: the verse, its transliteration and anvaya, Besant, and Śaṅkara in both languages', first.every((k) => v[k]) && Object.keys(v).every((k) => !v[k] || first.includes(k)), JSON.stringify(v));
    ok('the anvaya stands with the Sanskrit and gives its words their meanings', await p.evaluate(() => { const a = document.querySelector('.flow [data-show="anvaya"]'); return !!a.closest('.pg-l') && a.querySelectorAll('i').length > 8 && /karmaṇi/.test(a.textContent); }));
    await choose(p, 'ramanuja');
    await choose(p, 'besant', false);
    v = await shown();
    ok('ticking shows a commentary, unticking puts a translation away', v.ramanuja && !v.besant, JSON.stringify(v));
    await p.keyboard.press('End');
    await p.click('.turn.next');
    await p.waitForURL(/2\/48\.html$/);
    v = await shown();
    ok('…and the next verse remembers', v.ramanuja && !v.besant, JSON.stringify(v));
    await choose(p, 'besant');
    await choose(p, 'aruna');
    ok('Aruna follows Besant, and each is named', await p.evaluate(() => {
        const at = (k) => [...document.querySelectorAll('.flow h2')].findIndex((h) => h.id === 'h-' + k && getComputedStyle(h.closest('[data-show]')).display !== 'none');
        return at('besant') >= 0 && at('aruna') > at('besant');
    }));
    await choose(p, 'aruna', false);
    await choose(p, 'ramanuja', false);
    await p.selectOption('.jump select', '10.html');
    await p.waitForURL(/2\/10\.html$/);
    ok('the menu opens the verse that is chosen', true);
    await p.click('.crumbs a:last-of-type');
    await p.waitForURL(/2\/index\.html/);
    ok('the way up is the chapter', true);
    await p.goto(B + '18/78.html');
    ok('after the last verse there is nothing', await p.evaluate(() => { const end = !document.querySelector('.pager a[rel="next"]'); window.book.show(document.querySelector('.flow:last-child')); return end; }));

    // what each page says of its verse
    await p.goto(B + '13/2.html');
    const s132 = await words('sankara'), a132 = await words('aruna');
    await p.goto(B + '13/1.html');
    ok('chapter 13 is numbered with its extra verse: Śaṅkara on “idaṃ śarīram” is at 13.2, and nobody is made to comment on 13.1', /इदमिति/.test(s132) && await p.evaluate(() => { const i = document.querySelector('#show-sankara'); return i.disabled && !document.querySelector('.flow [data-show="sankara"]'); }), s132.slice(0, 80));
    ok('…Aruna’s numbers with it', /The Lord said.*this body/.test(a132) && !/Arjuna said/.test(a132), a132.slice(0, 120));
    await p.goto(B + '1/4.html');
    ok('a comment on several verses says so', /On verses 1\.4–6/.test(await words('sridhara')));
    await p.goto(B + '2/5.html');
    const s25 = await words('sankara-en');
    await p.goto(B + '2/10.html');
    ok('one on many verses is given at the last of them, and the others point there', /see 2\.10/.test(s25) && await p.evaluate(() => document.querySelectorAll('.flow [data-show="sankara-en"] .comm-en p').length >= 3), s25.slice(0, 100));
    await p.goto(B + '18/66.html');
    ok('Śaṅkara has as many paragraphs in English as in Sanskrit', await p.evaluate(async () => {
        const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html'), n = (k) => doc.querySelectorAll(`[data-show="${k}"] .comm p`).length;
        return n('sankara') > 3 && n('sankara') === n('sankara-en');
    }));
    // when the Sanskrit has ended, the rest of the English runs over both pages
    const pages = await p.evaluate(async () => {
        window.book.through();
        const n = +document.querySelector('.fo').textContent.split(' / ')[1], empty = [];
        const text = (els) => [...[...els].map((e) => e.textContent).join('').replace(/\s+/g, '')].sort().join(''); // (all left pages come before the right ones)
        for (let i = 1; i <= n; i++) {
            const sides = [...document.querySelectorAll('.win')].map((w) => [...w.querySelectorAll('.flow:not([hidden]) :is(p, h2)')].some((e) => [...e.getClientRects()].some((b) => b.left >= w.getBoundingClientRect().left - 2 && b.right <= w.getBoundingClientRect().right + 2 && b.height)));
            if (sides.includes(false)) empty.push(i);
            if (i < n) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await new Promise((r) => setTimeout(r, 30)); }
        }
        const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
        return { n, empty, all: ['sankara', 'sankara-en'].every((k) => text(doc.querySelectorAll(`[data-show="${k}"]`)) === text(document.querySelectorAll(`.flow [data-show="${k}"]`))) };
    });
    ok('no page of a long commentary is empty, and no word of it is lost', pages.n > 5 && !pages.empty.length && pages.all, JSON.stringify(pages));
    // both translations are long here: none of either is lost when the window changes
    await p.goto(B + '14/25.html');
    await choose(p, 'aruna');
    const both = [];
    for (const width of [1400, 1180, 1300]) {
        await p.setViewportSize({ width, height: 900 });
        await p.waitForTimeout(400);
        both.push(await p.evaluate(async () => {
            window.book.through();
            const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html'), text = (els) => [...[...els].map((e) => e.textContent).join('').replace(/\s+/g, '')].sort().join('');
            return ['besant', 'aruna'].every((k) => { const a = text(doc.querySelectorAll(`[data-show="${k}"]`)); return a.length > 100 && a === text(document.querySelectorAll(`.flow [data-show="${k}"]`)); });
        }));
    }
    await p.setViewportSize({ width: 1400, height: 900 });
    await choose(p, 'aruna', false);
    ok('no word of a translation is lost when the window changes', both.every(Boolean), both.join());
    await p.goto(B + 'introductions.html');
    ok('Śaṅkara’s and Rāmānuja’s introductions are there with their English', await p.evaluate(() => { const v = [...document.querySelectorAll('.flow .bv:not(.twin)')]; return v.length > 8 && v.every((x) => T.twin(x).querySelector('.bv-en').textContent.trim()); }));

    // the chapter
    await p.goto(B + '2/index.html');
    const c = await p.evaluate(() => {
        const v = [...document.querySelectorAll('.flow .bv:not(.twin)')];
        return { verses: v.length, whole: v.every((x) => x.querySelector('.sloka') && x.querySelector('.anvaya') && T.twin(x).querySelector('.bv-en').textContent.trim()), to: v.every((x) => x.querySelector('.bv-n a').getAttribute('href') === x.id.slice(1) + '.html') };
    });
    ok('chapter 2 has its 72 verses, and each number leads to the verse with its commentaries', c.verses === 72 && c.whole && c.to, JSON.stringify(c));
    await choose(p, 'aruna');
    ok('with both translations shown, each verse says whose is whose', await p.evaluate(() => {
        const says = (el) => getComputedStyle([...el.children].find((x) => !x.matches('.speaker') && getComputedStyle(x).display !== 'none'), '::before').content.replace(/"/g, '');
        const t = T.twin(document.getElementById('v47')), en = [...t.querySelectorAll('.bv-en')].map(says);
        return en.join() === 'Besant,Aruna';
    }));
    // Aruna's sentences may run over several verses: his words stand beside each, or the verse says where they are
    const his = await p.evaluate(async (B) => {
        const bare = [], led = []; let n = 0;
        for (let c = 1; c <= 18; c++) for (const v of new DOMParser().parseFromString(await (await fetch(`${B}${c}/index.html`)).text(), 'text/html').querySelectorAll('.bv')) {
            const en = v.querySelector('[data-show="aruna"]'), to = en?.querySelector('.range')?.textContent || '', id = `${c}.${v.id.slice(1)}`; n++;
            if (!en?.textContent.trim()) bare.push(id);
            else if (/^With/.test(to)) led.push(`${id} ${to}`);
        }
        return { n, bare, led };
    }, B);
    ok('Aruna translates all 701 verses, and none stands without its English', his.n === 701 && !his.bare.length && his.led.join() === '2.43 With 2.42,5.9 With 5.8,8.9 With 8.8,10.5 With 10.4,10.13 With 10.12', JSON.stringify(his));
    await choose(p, 'besant', false);
    ok('…and alone he begins level with the verse', await p.evaluate(() => {
        const t = T.twin(document.getElementById('v3')), top = (e) => e.getBoundingClientRect().top;
        return top(t) > 0 && Math.abs(top(t.querySelector('.aruna p')) - top(t.querySelector('.bv-n'))) < 3;
    }));
    await choose(p, 'besant');
    await choose(p, 'aruna', false);

    // the notes on the text of a commentary go with it
    await p.goto(B + '12/12.html');
    ok('a note on the text stands under the commentary it is about', await p.evaluate(() => { const n = document.querySelector('.flow #notes-sankara'); return !!n && n.closest('[data-show]').dataset.show === 'sankara-en' && /ranked below knowledge/.test(n.textContent); }));
    await p.goto(B + '8/28.html#notes-sridhara');
    ok('a link to one shows its commentary, this once', await p.evaluate(() => { const n = document.querySelector('.flow #notes-sridhara'); return !!n && getComputedStyle(n.closest('[data-show]')).display !== 'none' && !n.closest('.flow').hidden; }));
    await p.goto(B + '8/27.html');
    ok('…and does not change what is remembered', await p.evaluate(() => !document.querySelector('#show-sridhara-en').checked));
    ok('no script errors', !errs.length, [...new Set(errs)].join(' / '));

    // on a phone the verse, its English and the commentary follow each other
    const small = await browser.newContext({ viewport: { width: 390, height: 844 } }), q = await small.newPage();
    const more = await watch(small);
    await q.goto(B + '2/47.html');
    ok('on a phone the verse comes first, then its English, then Śaṅkara, in English and in Sanskrit, with nothing to scroll sideways', await q.evaluate(() => {
        const all = [...document.querySelectorAll('.flow [data-show]')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.show), at = (k) => all.indexOf(k);
        return at('sa') === 0 && at('besant') > at('sa') && at('sankara-en') > at('besant') && at('sankara') > at('sankara-en') && document.documentElement.scrollWidth <= innerWidth;
    }));
    ok('…and no script errors', !more.length, more.join(' / '));
});
