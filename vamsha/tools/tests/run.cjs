/* Runs the browser tests against the working tree:
 *
 *   node vamsha/tools/tests/run.cjs            every suite
 *   node vamsha/tools/tests/run.cjs gita trees only these (<name>.test.cjs)
 *
 * It needs Playwright and its Chromium (npm install --no-save playwright, then
 * npx playwright install chromium); the site itself needs neither. VERBOSE=1 lists the
 * passed checks too; BASE=https://vimal.my tests the live site instead. */
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const all = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.cjs')).map((f) => f.replace('.test.cjs', ''));
const names = process.argv.slice(2);
const unknown = names.filter((n) => !all.includes(n));
if (unknown.length) { console.error(`no such suite: ${unknown.join(', ')} (there are ${all.join(', ')})`); process.exit(2); }
const bad = [];
for (const name of names.length ? names : all) {
    console.log(name);
    const r = spawnSync(process.execPath, [path.join(__dirname, `${name}.test.cjs`)], { stdio: 'inherit', timeout: 300000 });
    if (r.status !== 0) { bad.push(name); if (r.error) console.log(`  ${r.error.message}`); }
}
console.log(bad.length ? `\nFailed: ${bad.join(', ')}` : '\nAll suites passed.');
process.exit(bad.length ? 1 : 0);
