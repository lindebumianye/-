const fs = require('fs');
function has(path, pat, ctx = 120, max = 8) {
  if (!fs.existsSync(path)) { console.log('missing ' + path); return; }
  const s = fs.readFileSync(path, 'utf8'); const L = s.split('\n'); let n = 0;
  console.log('=== ' + path + ' (' + L.length + ' lines)');
  L.forEach((line, i) => { if (new RegExp(pat).test(line) && n < max) { console.log((i + 1) + ': ' + line.slice(0, 240)); n++; } });
}
has('E:/安卓工程/契约/UI定稿契约_v1.txt', '重锚|map meta|桥|渡口', 120, 20);
has('E:/安卓工程/契约/check_contract.py', 'engine 镜像同源|两份 engine.js 同源|四份|ROAD_NAMES|surfaceOf|ferry', 120, 20);
// engine copies
function walk(dir, out = []) { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const p = dir + '/' + f.name; if (f.isDirectory()) { if (!/node_modules|\.git|\.gradle|build/.test(f.name)) walk(p, out); } else if (f.name === 'engine.js') out.push(p); } return out; }
const copies = walk('E:/安卓工程');
for (const p of copies) {
  const s = fs.readFileSync(p, 'utf8');
  const i = s.indexOf('WORLD = {'); const seg = s.slice(i, i + 300);
  const m = /rows:\s*(\d+),\s*cols:\s*(\d+)/.exec(s.slice(i, i + 1000));
  console.log('ENGINE', p, 'bytes=' + s.length, 'rows/cols=' + (m ? m[1] + 'x' + m[2] : '?'), 'has 桥@ROAD=' + /ROAD_NAMES = new Set\(\[[^\]]*'桥'/.test(s), 'ferryOf=' + /ferryOf\(r, c\)/.test(s));
}
const E = require('E:/安卓工程/engine.js');
console.log('E.ferryOf', typeof E.ferryOf, 'E.ferryTarget', typeof E.ferryTarget, 'W.FERRY_FEE', E.WORLD.FERRY_FEE, 'CD', E.WORLD.FERRY_CD);
console.log('ferryOf impl:', String(E.ferryOf || '').slice(0, 350));