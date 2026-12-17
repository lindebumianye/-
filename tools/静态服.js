/* 极简静态服：node tools\静态服.js <目录> [端口]
 * 只为本地预览/截图用，不参与线上；目录内只放待看的 html 与图集。 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const dir = path.resolve(process.argv[2] || '.');
const port = parseInt(process.argv[3] || '8912', 10);
const MIME = { '.html': 'text/html;charset=utf-8', '.png': 'image/png', '.js': 'text/javascript;charset=utf-8', '.json': 'application/json' };

http.createServer((q, s) => {
  const rel = decodeURIComponent(q.url.split('?')[0]);
  const f = path.join(dir, rel === '/' ? 'index.html' : rel);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    s.writeHead(404); return s.end('not found');
  }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(s);
}).listen(port, () => console.log('serving ' + dir + ' on ' + port));