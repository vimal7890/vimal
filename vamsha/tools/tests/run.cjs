/* Runs the browser tests against the working tree:
 *
 *   node vamsha/tools/tests/run.cjs            every suite, three at a time
 *   node vamsha/tools/tests/run.cjs gita trees only these (<name>.test.cjs)
 *
 * It needs Playwright and its Chromium (npm install --no-save playwright, then
 * npx playwright install chromium); the site itself needs neither. VERBOSE=1 lists the
 * passed checks too; BASE=https://vimal.my tests the live site instead. */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const all = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.cjs')).map((f) => f.replace('.test.cjs', ''));
const names = process.argv.slice(2);
const unknown = names.filter((n) => !all.includes(n));
if (unknown.length) { console.error(`no such suite: ${unknown.join(', ')} (there are ${all.join(', ')})`); process.exit(2); }
const left = names.length ? names : all, bad = [];
const one = (name) => new Promise((done) => {
    let says = '';
    const run = spawn(process.execPath, [path.join(__dirname, `${name}.test.cjs`)], { timeout: 240000 });
    for (const from of [run.stdout, run.stderr]) from.on('data', (d) => { says += d; });
    run.on('close', (code) => { if (code !== 0) bad.push(name); console.log(`${name}\n${says}${code === null ? '  took too long\n' : ''}`.trimEnd()); done(); });
});
const next = async () => { for (let name; (name = left.shift());) await one(name); };
Promise.all([next(), next(), next()]).then(() => {
    console.log(bad.length ? `\nFailed: ${bad.join(', ')}` : '\nAll suites passed.');
    process.exit(bad.length ? 1 : 0);
});
