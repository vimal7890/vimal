/* The pages of a book at every size: nothing is cut off or lies over anything else, and a verse is level with its English. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const errs = await watch(ctx);
    const p = await ctx.newPage();

    // whatever is chosen, a verse and its English start level, also after one that ran on
    for (const [f, w, h] of [['bhagavata/1/1', 1100, 700], ['upanisad/taittiriya/1', 1280, 680], ['gita/2/index', 1280, 760], ['texts/vishnu-purana/4-1', 1280, 720]]) {
        await p.setViewportSize({ width: w, height: h });
        await p.goto(V + f + '.html');
        await p.evaluate(() => { const b = document.getElementById('show-bh'); if (b && b.checked) b.click(); });
        for (const off of [[], ['iast'], ['iast', 'anvaya'], ['sa']]) {
            const bad = await p.evaluate((off) => {
                for (const k of ['sa', 'iast', 'anvaya']) { const b = document.getElementById(`show-${k}`); if (b && b.checked === off.includes(k)) b.click(); }
                window.book.through();
                const out = [], L = [...document.querySelectorAll('.pg-l .win > .flow')], R = [...document.querySelectorAll('.pg-r .win > .flow')];
                if (L.length !== R.length) return [`${L.length} left, ${R.length} right`];
                L.forEach((l, i) => {
                    const r = R[i], was = [l.hidden, r.hidden, l.style.transform, r.style.transform];
                    l.hidden = r.hidden = false; l.style.transform = r.style.transform = '';
                    const at = (el, F) => { const b = el.getClientRects()[0], o = F.getBoundingClientRect(); return b ? [Math.round((b.left - o.left) / (o.width + 40)), b.top - o.top] : [-1, 0]; };
                    const a = [...l.querySelectorAll('.bv')], b = [...r.querySelectorAll('.bv.twin')];
                    if (a.length !== b.length) out.push(`${a.length} verses, ${b.length} in English`);
                    a.forEach((v, k) => { if (!b[k]) return; const x = at(v, l), y = at(b[k], r); if (x[0] !== y[0] || Math.abs(x[1] - y[1]) > 4) out.push(`${v.id}: ${x} / ${y}`); });
                    if (was[0]) l.setAttribute('hidden', 'until-found'); if (was[1]) r.setAttribute('hidden', 'until-found');
                    l.style.transform = was[2]; r.style.transform = was[3];
                });
                return out;
            }, off);
            ok(`${f} at ${w}×${h} without ${off.join(', ') || 'nothing'}: every verse is level with its English`, !bad.length, bad.slice(0, 4).join(' | '));
        }
        await p.evaluate(() => localStorage.clear());
    }

    // every line is whole, on some page, at every size, and none is printed over another
    const pages = ['bhagavata/10/29', 'gita/18/66', 'gita/11/index', 'gita/index', 'upanisad/prasna/4', 'upanisad/mandukya/index', 'bhagavata/index', 'ramayana/5/1', 'rigveda/10/129', 'rigveda/1/index', 'harivamsha/2', 'texts/kama-sutra/2-8', 'texts/meghaduta/index', 'texts/manusmriti/1'];
    const jobs = [[1280, 800], [1000, 620], [390, 664], [320, 568], [820, 1180], [844, 390]].flatMap((size) => [false, true].map((all) => [size, all]));
    await Promise.all([0, 1, 2].map(async (k) => {
        for (const [[width, height], all] of jobs.filter((_, i) => i % 3 === k)) {
            const s = await browser.newPage({ viewport: { width, height } });
            await watch(s);
            const bad = [];
            for (const f of all ? ['gita/18/66', 'gita/11/index', 'upanisad/prasna/4'] : pages) {
                await s.goto(V + f + '.html');
                const cut = await s.evaluate((all) => {
                    if (all) {
                        const boxes = [...document.querySelectorAll('.show-form input:not(:disabled)')];
                        for (const b of boxes) b.checked = true;
                        if (boxes.length) { boxes[0].dispatchEvent(new Event('change', { bubbles: true })); window.book.through(); localStorage.clear(); }
                    }
                    const bad = [], range = document.createRange();
                    for (const f of document.querySelectorAll('.flow')) {
                        const hid = f.hidden, was = f.style.transform;
                        f.hidden = false; f.style.transform = '';
                        const F = f.getBoundingClientRect(), walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT), lines = [];
                        for (let t; (t = walk.nextNode());) {
                            if (!t.data.trim() || !t.parentElement.checkVisibility() || t.parentElement.closest('.visually-hidden')) continue;
                            range.selectNodeContents(t);
                            for (const b of range.getClientRects()) if (b.width >= 1) lines.push([b, t.data.trim().slice(0, 30)]);
                            for (const b of range.getClientRects()) {
                                const x = b.left - F.left, over = x - Math.floor((x + 1) / (F.width + 40)) * (F.width + 40) + b.width - F.width;
                                if (b.width >= 1 && (over > 3 || b.bottom > F.bottom + 3)) { bad.push(t.data.trim().slice(0, 40)); break; }
                            }
                        }
                        lines.sort((x, y) => x[0].top - y[0].top).forEach(([a, words], i) => {
                            for (let k = i + 1; k < lines.length && lines[k][0].top < a.bottom; k++) {
                                const [b, others] = lines[k], deep = Math.min(a.bottom, b.bottom) - b.top;
                                if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && deep > 0.6 * Math.min(a.height, b.height)) bad.push(`${others} over ${words}`);
                            }
                        });
                        if (hid) f.setAttribute('hidden', 'until-found');
                        f.style.transform = was;
                    }
                    const out = [...document.querySelectorAll('.bv[id], .bv-part, .toc li, .ch-head h1, .tnotes li')].filter((e) => !e.closest('.flow') && !e.closest('.visually-hidden'));
                    return bad.concat(out.length ? [`${out.length} left out, ${out[0].id || out[0].className || out[0].textContent.slice(0, 30)}`] : [], document.documentElement.scrollWidth > innerWidth ? ['scrolls sideways'] : []);
                }, all);
                if (cut.length) bad.push(`${f}: ${cut.slice(0, 3).join(' / ')}`);
            }
            ok(`at ${width}×${height}${all ? ', with everything shown' : ''}, no line is cut off or left out`, !bad.length, bad.slice(0, 5).join('\n        '));
            await s.close();
        }
    }));
    ok('no script errors', !errs.length, [...new Set(errs)].join(' / '));
});
