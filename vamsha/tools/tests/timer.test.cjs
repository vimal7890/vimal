/* The Kali Yuga Tracker: the count, its three languages and their numerals, four widths. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    for (const width of [320, 390, 768, 1280]) {
        const ctx = await browser.newContext({ viewport: { width, height: 800 } });
        const errors = await watch(ctx);
        const page = await ctx.newPage();
        await page.goto(V + 'kali-yuga.html', { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const state = () => page.evaluate(() => {
            const q = (s) => document.querySelector(s);
            const txt = (s) => q(s).textContent;
            const visible = [...document.querySelectorAll('#kali [data-l]')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getAttribute('data-l'));
            return {
                lang: q('#kali').dataset.lang,
                pressed: [...document.querySelectorAll('.lang button')].map((b) => b.getAttribute('aria-pressed')).join(','),
                years: txt('[data-v="years"]'), days: txt('[data-v="days"]'), hours: txt('[data-v="hours"]'), minutes: txt('[data-v="minutes"]'), seconds: txt('[data-v="seconds"]'),
                gone: [...document.querySelectorAll('[data-v="gone"]')].map((e) => e.textContent).join('|'),
                share: [...document.querySelectorAll('[data-v="share"]')].map((e) => e.textContent).join('|'),
                spoken: txt('#kali-spoken'),
                visibleLangs: [...new Set(visible)].join(','),
                overflowX: document.documentElement.scrollWidth - window.innerWidth,
                stored: localStorage.getItem('kali-yuga-lang'),
                yearsWidth: Math.round(q('.years .num').getBoundingClientRect().width), yearsScroll: q('.years .num').scrollWidth, timerWidth: q('#kali-timer').clientWidth,
                langBox: JSON.stringify(q('.lang').getBoundingClientRect().toJSON(), (k, v) => typeof v === 'number' ? Math.round(v) : v),
                nameTop: Math.round(q('.brand').getBoundingClientRect().top),
            };
        });
        let s = await state();
        ok(`${width}: starts in English`, s.lang === 'en' && s.pressed === 'true,false,false' && s.visibleLangs === 'en' && s.stored === null, JSON.stringify(s));
        ok(`${width}: english digits`, /^\d{3},\d{3}$/.test(s.years) && /^\d{1,3}$/.test(s.days) && /^\d\d$/.test(s.hours + '') && /^\d\d$/.test(s.seconds));
        ok(`${width}: no sideways scroll (en)`, s.overflowX <= 0, 'overflow ' + s.overflowX);
        const before = s.seconds;
        // it ticks on the second; a busy machine may be late to it, so wait for the change, not for a set time
        await page.waitForFunction((b) => document.querySelector('[data-v="seconds"]').textContent.trim() !== b, before, { timeout: 10000 }).catch(() => {});
        s = await state();
        ok(`${width}: seconds tick`, s.seconds !== before, before + ' -> ' + s.seconds);
        await page.click('.lang button[data-set="sa"]'); s = await state();
        ok(`${width}: Sanskrit`, s.lang === 'sa' && s.pressed === 'false,true,false' && s.visibleLangs === 'sa' && s.stored === 'sa' && /^[०-९],[०-९]{2},[०-९]{3}$/.test(s.years) && /^[०-९]{2}$/.test(s.seconds) && /^[०-९.]+(\|[०-९.]+){2}$/.test(s.share), JSON.stringify(s));
        ok(`${width}: no sideways scroll (sa)`, s.overflowX <= 0 && s.yearsScroll <= s.timerWidth, `overflow ${s.overflowX}, years ${s.yearsScroll}/${s.timerWidth}`);
        await page.click('.lang button[data-set="ta"]'); s = await state();
        ok(`${width}: Tamil`, s.lang === 'ta' && s.pressed === 'false,false,true' && s.visibleLangs === 'ta' && s.stored === 'ta' && /^[௦-௯],[௦-௯]{2},[௦-௯]{3}$/.test(s.years) && /^[௦-௯]{2}$/.test(s.seconds), JSON.stringify(s));
        ok(`${width}: no sideways scroll (ta)`, s.overflowX <= 0 && s.yearsScroll <= s.timerWidth, `overflow ${s.overflowX}, years ${s.yearsScroll}/${s.timerWidth}`);
        await page.reload({ waitUntil: 'load' }); s = await state();
        ok(`${width}: choice remembered after reload`, s.lang === 'ta' && s.visibleLangs === 'ta');
        await page.goto(V + 'kali-yuga.html?lang=sa', { waitUntil: 'load' }); s = await state();
        ok(`${width}: ?lang=sa wins without overwriting the saved choice`, s.lang === 'sa' && s.stored === 'ta');
        const lb = JSON.parse(s.langBox);
        ok(`${width}: switcher sits top right, clear of the name`, lb.right <= width && lb.right >= width - 30 && lb.bottom <= s.nameTop + 2, `switcher ${lb.left}-${lb.right} x ${lb.top}-${lb.bottom}, name top ${s.nameTop}`);
        ok(`${width}: no script errors`, errors.length === 0, errors.join(' / '));
        await ctx.close();
    }
});
