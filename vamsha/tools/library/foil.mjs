// draws the gold of every spine and cover, white on black, for the 3D scene to stamp
import { createRequire } from 'node:module';
import fs from 'node:fs';

const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH + '/playwright');
import { BOOKS } from '../../scripts/book.mjs';
const W = process.env.LIBRARY_WORK;
const F = `${W}/font/package/files/tiro-devanagari-sanskrit-`; // SIL Open Font License
const face = ['latin', 'latin-ext', 'devanagari'].map((s, i) => `@font-face{font-family:T;src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${s}-400-normal.woff2`).toString('base64')});unicode-range:${['U+0000-00FF,U+2018-201D', 'U+0100-02BA,U+1E00-1EFF', 'U+0900-097F,U+200C-200D,U+25CC'][i]}}`).join('');
const lotus = (w) => { const p = (a, s = 1, l = 46) => `<path d="M0 0C${-15 * s} ${-l * .35} ${-10 * s} ${-l * .8} 0 ${-l}C${10 * s} ${-l * .8} ${15 * s} ${-l * .35} 0 0Z" transform="rotate(${a})"/>`;
  return `<svg width="${w}" viewBox="-52 -52 104 66" fill="#000" stroke="#fff" stroke-width="3.2" stroke-linejoin="round">${p(-78, .8, 44)}${p(78, .8, 44)}${p(-52)}${p(52)}${p(-26)}${p(26)}${p(0, 1.1, 48)}<path d="M-34 6Q0 14 34 6" fill="none"/></svg>`; };
const chain = (n, s) => `<div style="display:flex;justify-content:center;gap:${s * .5}px">${'<i></i>'.repeat(n)}</div>`;
fs.mkdirSync(`${W}/foil`, { recursive: true });
const S = 8, info = [];
const b = await chromium.launch(), p = await b.newPage();
const shot = async (file, w, h, css, html) => { await p.setViewportSize({ width: Math.round(w), height: Math.round(h) }); await p.setContent(`<style>${face}*{margin:0;box-sizing:border-box}body{background:#000;color:#fff;font-family:T;width:${w}px;height:${h}px;position:relative;overflow:hidden}${css}</style>${html}`); await p.evaluate(() => document.fonts.ready); 
  await p.evaluate(() => { for (const e of document.querySelectorAll('[data-fit]')) { let s = 400; const [mw, mh] = e.dataset.fit.split(',').map(Number); e.style.fontSize = s + 'px'; const r = () => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); }; while (s > 20 && (r().width > mw || r().height > mh)) { s -= 2; e.style.fontSize = s + 'px'; } } });
  await p.screenshot({ path: file }); };
for (const k of BOOKS) {
  const id = k.at.replace('/', '-'), w = k.w * 1.16 * S, h = 320 * k.h / 100 * S, wide = k.w >= 74;
  const bands = wide ? [.07, .235, .4, .6, .765, .93] : [.085, .2, .8, .915]; // the raised bands
  const vis = w * .84;                                                      // what is seen of a rounded back
  const en = k.en.replace('Bhāgavata Purāṇa', 'Bhāgavata<br>Purāṇa'), sa = k.sa.replace('श्रीमद्भागवतपुराणम्', 'श्रीमद्भागवत<br>पुराणम्');
  const at = (a, c, inner) => `<div class="p" style="top:${a * h}px;height:${(c - a) * h}px">${inner}</div>`;
  const lines = bands.map((y) => [-1, 1].map((d) => `<div class="l" style="top:${y * h + d * 30 - 3}px"></div>`).join('')).join('') + [.02, .98].map((y) => `<div class="l" style="top:${y * h - 4}px;height:9px"></div>`).join('');
  const css = `.l{position:absolute;left:0;right:0;height:6px;background:#fff}.p{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.t{white-space:nowrap;text-align:center;line-height:1.18}.v{writing-mode:vertical-rl}i{width:14px;height:14px;border-radius:9px;background:#fff}`;
  const html = lines + (wide
    ? at(bands[0], bands[1], lotus(Math.min(vis * .5, 260))) + at(bands[1], bands[2], `<div class="t" data-fit="${vis * .92},${.165 * h - 110}">${sa}</div>`) + at(bands[2], bands[3], `<div class="t" data-fit="${vis * .94},${.2 * h - 150}">${en}</div>`) + at(bands[3], bands[4], lotus(Math.min(vis * .5, 260))) + at(bands[4], bands[5], lotus(Math.min(vis * .34, 180)))
    : at(bands[0], bands[1], lotus(vis * .62)) + `<div class="p" style="top:${bands[1] * h}px;height:${.6 * h}px;flex-direction:row-reverse;gap:${vis * .02}px"><div class="t v" data-fit="${vis * .44},${.6 * h - 130}">${sa}</div><div class="t v" data-fit="${vis * .5},${.6 * h - 130}">${en}</div></div>` + at(bands[2], bands[3], lotus(vis * .62)));
  await shot(`${W}/foil/${id}-spine.png`, w, h, css, html);
  const W = 1120, H = Math.round(W * 1.4);
  const corner = [0, 90, 180, 270].map((r, i) => `<div style="position:absolute;${['left:96px;top:96px', 'right:96px;top:96px', 'right:96px;bottom:96px', 'left:96px;bottom:96px'][i]};transform:rotate(${r - 45}deg);width:170px;display:flex">${lotus(170)}</div>`).join('');
  await shot(`${W}/foil/${id}-front.png`, W, H, `.f{position:absolute;border:solid #fff}.t{text-align:center;line-height:1.25;white-space:nowrap}`,
    `<div class="f" style="inset:46px;border-width:9px"></div><div class="f" style="inset:68px;border-width:3px"></div><div class="f" style="inset:250px 300px auto;border:0"></div>${corner}<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:54px"><div>${lotus(300)}</div><div class="t" data-fit="800,300">${sa}</div><div style="width:420px;height:4px;background:#fff"></div><div class="t" data-fit="720,220">${k.en.replace(' ', '<br>')}</div></div>`);
  info.push({ id, w: k.w * .00116, h: .32 * k.h / 100, cloth: k.cloth, bands });
}
fs.writeFileSync(`${W}/books.json`, JSON.stringify(info)); await b.close();
