/* What every suite here shares. A suite is suite(async ({ browser, ok, watch, V }) => …):
 *   V      the address of /vamsha/ (from BASE, or a server of its own)
 *   ok     ok(name, condition, detail): one check; a failed one prints its detail
 *   watch  watch(page or context): keeps requests on this machine and collects script errors
 *   In the page, T.twin(verse) is a verse's part on the right-hand page (its English), or the
 *   verse itself where there is one page. T.read(selector) are the things on the pages of the book in
 *   the order they are read: what is left of a long passage opens its two pages, the left one first.
 * The process ends with 1 if a check failed or the suite broke off. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { start } = require('./serve.cjs');

/** Ticks (or unticks) a text under "Show", which is closed until pressed. */
exports.choose = async (page, id, on = true) => {
    if (!await page.evaluate(() => document.querySelector('details.show').open)) await page.click('.show summary');
    await page.setChecked(`#show-${id}`, on);
    await page.keyboard.press('Escape');
};

/** In a book, turns to the page something is on, as choosing it in the verse menu does. */
exports.turnTo = (page, selector) => page.evaluate((s) => window.book.show(document.querySelector(s)), selector);

/** Which page is open, and of how many: [2, 15]. */
exports.leaf = (page) => page.evaluate(() => { window.book.through(); return document.querySelector('.fo').textContent.split(' / ').map(Number); });

/** No book here has a commentary set round its passages (`gloss` in reader.mjs) at present. This makes a page that
 *  has: the second chapter of the Gītā with Śaṅkara's, as a book that is all on one page. Returns its address. */
exports.glossed = async (page, V) => {
    const { workPages, esc, curly } = await import('../../scripts/reader.mjs'), { asBooks } = await import('../../scripts/book.mjs');
    const gita = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/gita', f), 'utf8'));
    const said = gita('sankara.json'), english = gita('besant.json'), paras = (t) => t.split(/\n\n+/), file = 'gita/glossed.html';
    // verses that he comments on together are one passage here; the first, 2.1–10, is too tall to have it round it
    const items = [];
    for (const { v, sa } of gita('verses.json').chapters[1].verses) {
        const by = said[`2.${v}`], en = english[`2.${v}`] ? esc(curly(english[`2.${v}`].text)) : '', last = items[items.length - 1];
        if (by && by.from < v) Object.assign(last, { n: `${by.from}–${v}`, l: [...last.l, ...sa], en: `${last.en} ${en}` });
        else items.push({ id: `v${v}`, n: String(v), l: sa, en, gloss: by && paras(by.text) });
    }
    const work = {
        at: 'gita', key: 'test', source: 'gita', layers: ['sa', 'iast', 'bh', 'en'], chapter: ['chapter', 'Adhyāya'], credit: { sa: 'GRETIL', en: 'Annie Besant' },
        divisions: [{ chapters: [{ n: 2, ref: '2', file, title: 'With its commentary', intro: paras(gita('intros.json').sankara), items }] }],
    };
    const html = asBooks(workPages(work, { seoLines: () => [], headerLines: (f, current, bar) => ['<header class="top">', bar, '</header>'] }))[file];
    await page.route(`${V}${file}*`, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    return V + file;
};

exports.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Does `work(item)` for every item, a few at a time, each worker with a page of its own. */
exports.share = async (context, items, work, workers = 3) => {
    const list = [...items];
    await Promise.all(Array.from({ length: workers }, async () => {
        const page = await context.newPage();
        for (let item; (item = list.shift()) !== undefined;) await work(page, item);
        await page.close();
    }));
};

exports.suite = async (run, launch = {}) => {
    const server = process.env.BASE ? null : await start();
    const BASE = process.env.BASE || server.url;
    let passed = 0, failed = 0;
    const ok = (name, cond, detail = '') => {
        if (cond) { passed++; if (process.env.VERBOSE) console.log(`  ok    ${name}`); return; }
        failed++;
        console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ''}`);
    };
    const watch = async (target) => {
        const errors = [];
        await target.route((url) => url.origin !== new URL(BASE).origin, (r) => r.abort());
        const listen = (page) => {
            page.on('pageerror', (e) => errors.push(e.message));
            page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push(`${m.text()} ${m.location().url}`); });
        };
        if (target.pages) target.on('page', listen); else listen(target);
        return errors;
    };
    let browser;
    try {
        browser = await chromium.launch(launch);
        // with less motion the pages of a book change at once; book.test.cjs turns them
        for (const make of ['newContext', 'newPage']) {
            const real = browser[make].bind(browser);
            browser[make] = async (options) => {
                const made = await real({ reducedMotion: 'reduce', ...options });
                await made.addInitScript(() => {
                    window.T = {
                        twin: (v) => { const n = v.querySelector('.bv-n').textContent; return [...document.querySelectorAll('.bv.twin')].find((t) => t.querySelector('.bv-n')?.textContent === n) || v; },
                        read: (s) => [...document.querySelectorAll('.flow ' + s)].filter((e) => !e.closest('.double')).map((e, i) => {
                            const f = e.closest('.flow'), rest = !!e.closest('.spill');
                            return { e, at: [[...f.parentNode.children].indexOf(f), +!rest, +(rest && !!e.closest('.pg-r')), i] };
                        }).sort((a, b) => a.at.map((n, k) => n - b.at[k]).find((d) => d) || 0).map((x) => x.e),
                    };
                });
                // a long chapter is set piece by piece after it opens: the tests wait for all of it (page.open does not)
                const whole = (page) => {
                    if (page.open) return page; // newPage goes by newContext
                    page.open = page.goto.bind(page);
                    page.goto = async (...args) => { const r = await page.open(...args); await page.evaluate(() => { if (window.book) window.book.through(); }); return r; };
                    return page;
                };
                if (make === 'newPage') return whole(made);
                const page = made.newPage.bind(made);
                made.newPage = async () => whole(await page());
                return made;
            };
        }
        await run({ browser, ok, watch, BASE, V: `${BASE}/vamsha/` });
    } catch (e) {
        failed++;
        console.log(`  BROKE OFF  ${e.stack || e}`);
    } finally {
        if (browser) await browser.close();
        if (server) server.stop();
    }
    console.log(`  ${passed} passed, ${failed} failed`);
    process.exitCode = failed ? 1 : 0;
};
