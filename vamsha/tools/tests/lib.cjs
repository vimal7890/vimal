/* What every suite here shares. A suite is suite(async ({ browser, ok, watch, V }) => …):
 *   V      the address of /vamsha/ (from BASE, which run.cjs sets)
 *   ok     ok(name, condition, detail): one check; a failed one prints its detail
 *   In a book (book.js) with two pages a verse's English and anvaya are on the right-hand
 *   page, in the verse's `twin`: (v.twin || v).querySelector('.bv-en').
 *   watch  watch(page or context): keeps requests on this machine and collects script errors
 * The process ends with 1 if a check failed or the suite broke off. */
const { chromium } = require('playwright');
const { start } = require('./serve.cjs');

/** Ticks (or unticks) a text in a reader's "Choose what to show", which is closed until pressed. */
exports.choose = async (page, id, on = true) => {
    if (!await page.evaluate(() => document.querySelector('details.show').open)) await page.click('.show summary');
    await page.setChecked(`#show-${id}`, on);
    await page.keyboard.press('Escape');
};

/** In a book (book.js), turns to the page something is on, as choosing it in the verse menu does. */
exports.turnTo = (page, selector) => page.evaluate((s) => window.book.show(document.querySelector(s)), selector);

exports.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
        // the font's CDN and the Internet Archive's recordings are left out: the tests must not hang on them
        await target.route((url) => url.origin !== new URL(BASE).origin, (r) => r.abort());
        const listen = (page) => {
            page.on('pageerror', (e) => errors.push(e.message));
            page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push(m.text()); });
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
