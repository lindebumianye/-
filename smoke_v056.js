const fs = require('fs'), cp = require('child_process');
const z = cp.execFileSync('py', ['-3', '-X', 'utf8', '-c', 'pass']);  // noop
const E = require('E:/安卓工程/runtime/_release/engine_v056.js');
const W = E.WORLD;
console.log('rows/cols', W.rows, W.cols, '| 地点', Object.keys(W.PLACES).length);
const beach = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤'];
for (const k of beach) {
  const p = W.PLACES[k]; if (!p) { console.log('!! 缺', k); continue; }
  let n = 0;
  for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) if (E.tileWorld(r, c) === k) n++;
  console.log(k, p['r'], p['c'], n + '格', '| 遇怪', p['遇怪']['概率'], '|', p['遇怪']['状况'] || p['遇怪']['状态']);
}
console.log('羊家·鬼手山', !!W.PLACES['羊家·鬼手山'], '| 杨家', !!W.PLACES['杨家']);
console.log('翼家', W.PLACES['翼家']['r'], W.PLACES['翼家']['c']);
let river = 0, walk = 0, br = 0;
for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) {
  const t = E.tileWorld(r, c);
  if ((W.RIVER_NAMES || []).indexOf(t) >= 0) { river++; if (E.passableWorld(r, c)) walk++; }
  if (t === '桥') br++;
}
console.log('江格', river, '可走', walk, '桥', br, '渡口对', (W.FERRY_PAIRS || []).length);
console.log('explored 位图/出生点', JSON.stringify(W.REGIONS['白家寨'].birth));
// 客户端版本戳
const ch = fs.readFileSync('E:/安卓工程/runtime/_release/online/client.html', 'utf8');
const m1 = ch.match(/window\.QM_BUILD_ID\s*=\s*'([^']+)'/);
const m2 = ch.match(/window\.QM_HOTFIX_VERSION\s*=\s*'([^']+)'/);
console.log('线上 client.html 戳', m1 && m1[1], m2 && m2[1]);