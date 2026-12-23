/* The Kali Yuga page: the count, its three languages and their numerals, four widths. */
const { suite } = require('./lib.cjs');

suite(async ({ browser, ok, watch, V }) => {
    const at = async (width) => {
        const ctx = await browser.newContext({ viewport: { width, height: 800 } });
        const errors = await watch(ctx);
        const page = await ctx.newPage();
        await page.goto(V + 'kali-yuga.html');
        await page.evaluate(() => document.fonts.ready);
        const state = () => page.evaluate(() => {
            const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], text = (v) => $(`[data-v="${v}"]`).textContent.trim();
            return {
                lang: $('#kali').dataset.lang, pressed: all('.lang button').map((b) => b.getAttribute('aria-pressed')).join(),
                years: text('years'), days: text('days'), hours: text('hours'), minutes: text('minutes'), seconds: text('seconds'), share: all('[data-v="share"]').map((e) => e.textContent).join('|'),
                spoken: $('#kali-spoken').textContent, seen: [...new Set(all('#kali [data-l]').filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.l))].join(),
                wide: document.documentElement.scrollWidth - innerWidth, cut: $('.years .num').scrollWidth > $('#kali-timer').clientWidth, stored: localStorage.getItem('kali-yuga-lang'),
            };
        });
        let s = await state();
        ok(`${width}: starts in English`, s.lang === 'en' && s.pressed === 'true,false,false' && s.seen === 'en' && s.stored === null && /\d/.test(s.spoken), JSON.stringify(s));
        ok(`${width}: with English numerals`, /^\d{3},\d{3}$/.test(s.years) && /^\d{1,3}$/.test(s.days) && /^\d\d$/.test(s.hours) && /^\d\d$/.test(s.minutes) && /^\d\d$/.test(s.seconds) && s.wide <= 0, JSON.stringify(s));
        // it counts on the second; a busy machine may be late to it, so wait for the change, not for a set time
        const ticks = await page.waitForFunction((b) => document.querySelector('[data-v="seconds"]').textContent.trim() !== b, s.seconds, { timeout: 10000 }).then(() => true, () => false);
        ok(`${width}: the seconds go`, ticks);
        for (const [lang, name, pressed, d] of [['sa', 'Sanskrit', 'false,true,false', '०-९'], ['ta', 'Tamil', 'false,false,true', '௦-௯']]) {
            await page.click(`.lang button[data-set="${lang}"]`);
            s = await state();
            const years = new RegExp(`^(?:[${d}]{3},[${d}]{3}|[${d}],[${d}]{2},[${d}]{3})$`);
            ok(`${width}: ${name}, in its own numerals`, s.lang === lang && s.pressed === pressed && s.seen === lang && s.stored === lang && years.test(s.years) && new RegExp(`^[${d}]{2}$`).test(s.seconds) && new RegExp(`^[${d}.]+(\\|[${d}.]+){2}$`).test(s.share), JSON.stringify(s));
            ok(`${width}: …which fits`, s.wide <= 0 && !s.cut);
        }
        await page.reload();
        s = await state();
        ok(`${width}: the choice is remembered`, s.lang === 'ta' && s.seen === 'ta');
        await page.goto(V + 'kali-yuga.html?lang=sa');
        s = await state();
        ok(`${width}: ?lang=sa opens it in Sanskrit, and leaves the choice alone`, s.lang === 'sa' && s.stored === 'ta');
        ok(`${width}: no script errors`, !errors.length, errors.join(' / '));
        await ctx.close();
    };
    await Promise.all([320, 390, 768, 1280].map(at));

    const p = await browser.newPage();
    await watch(p);
    await p.goto(V + 'kali-yuga.html');
    await p.click('cite[data-l="en"] a');
    await p.waitForURL(/bhagavata\/12\/2\.html#v33$/);
    ok('its verse leads to Bhāgavata 12.2.33', await p.evaluate(() => document.getElementById('v33').classList.contains('here')));
});
