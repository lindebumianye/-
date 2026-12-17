const fs = require('fs');
const big = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
console.log('大地图 keys:', Object.keys(big).slice(0, 20));
console.log('meta keys:', big.meta ? Object.keys(big.meta) : null);
let g = big.grid || big.rows || big.map;
console.log('grid?', !!g, Array.isArray(g), g && g.length, g && g[0] && g[0].length);
if (big.meta) {
  const m = big.meta;
  for (const k of Object.keys(m)) {
    if (/商家城|铁家|羊家|第8批|第10|桥|渡口|rev|版本/.test(k)) console.log('meta.' + k + ':', JSON.stringify(m[k]).slice(0, 300));
  }
}
// engine
const E = require('E:/安卓工程/engine.js'); const W = E.WORLD;
console.log('engine grid rows/cols', W.rows, W.cols, 'meta?', !!W.meta, W.meta ? Object.keys(W.meta).slice(0, 12) : '');
if (g && g.length) {
  let diff = 0; const rows = Math.min(g.length, W.rows);
  for (let r = 0; r < rows; r++) { const a = g[r] || [], b = W.grid[r] || []; const cols = Math.max(a.length, b.length); for (let c = 0; c < cols; c++) if (a[c] !== b[c]) diff++; }
  console.log('grid diff vs engine (first rows):', diff, 'sizes', g.length + 'x' + g[0].length);
}
// 建南疆地图 script path & 大地图 generator references
const cc = fs.readFileSync('E:/安卓工程/契约/check_contract.py', 'utf8').split('\n');
console.log('--- contract 680-700');
for (let i = 679; i < 700; i++) console.log((i + 1) + ': ' + cc[i].slice(0, 200));