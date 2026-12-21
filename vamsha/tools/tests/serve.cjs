/* A small static server that behaves like GitHub Pages where it matters to the tests:
 * byte ranges (needed to seek in audio) and /page for page.html. The tests start it
 * themselves; by hand: node vamsha/tools/tests/serve.cjs [PORT]. */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
const log = [];
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/__log') { res.end(JSON.stringify(log)); return; }
  if (p.endsWith('/')) p += 'index.html';
  let file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  const size = fs.statSync(file).size, type = types[path.extname(file)] || 'application/octet-stream';
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m) {
    const start = m[1] === '' ? Math.max(0, size - +m[2]) : +m[1];
    const end = m[1] !== '' && m[2] !== '' ? Math.min(+m[2], size - 1) : size - 1;
    if (path.extname(file) === '.mp3') log.push({ range: [start, end], size });
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    if (path.extname(file) === '.mp3') log.push({ range: null, size });
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  }
});

/** Starts it on a port of 127.0.0.1 (0: any free one) and gives back its address. */
exports.start = (port = 0) => new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, stop: () => server.close() })));
if (require.main === module) exports.start(+process.argv[2] || 8123).then((s) => console.log('serving', root, 'at', s.url));
