const P = 'E:/安卓工程/runtime/_release/engine_merged.js';
const E = require(P);
const W = E.WORLD || (E.default && E.default.WORLD);
console.log('exports keys', Object.keys(E).slice(0, 40).join(','));
if (!W) { console.log('NO WORLD'); process.exit(1); }
console.log('rows/cols', W.rows, W.cols);
const places = Object.keys(W.PLACES || {});
console.log('地点数', places.length);
const cats = {};
for (const k of places) { const c = W.PLACES[k]['类别'] || '?'; cats[c] = (cats[c] || 0) + 1; }
console.log('类别分布', JSON.stringify(cats));
const beach = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤'];
console.log('江滩齐否', beach.every(k => W.PLACES[k]) ? 'OK 9/9' : '缺 ' + beach.filter(k => !W.PLACES[k]));
for (const k of beach) { const p = W.PLACES[k]; console.log('  ', k, p['r'], p['c'], p['类别']); }
console.log('羊家·鬼手山', JSON.stringify(W.PLACES['羊家·鬼手山']));
console.log('杨家存在?', !!W.PLACES['杨家']);
console.log('翼家', JSON.stringify(W.PLACES['翼家']));
console.log('鬼手山单独存在?', !!W.PLACES['鬼手山']);
// 江格统计
const rn = W.RIVER_NAMES || [];
const cnt = {};
let river = 0, riverWalk = 0, bridge = 0, wade = 0;
for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) {
  const t = E.tileWorld(r, c);
  if (rn.indexOf(t) >= 0) { cnt[t] = (cnt[t] || 0) + 1; river++; if (E.passableWorld(r, c)) riverWalk++; }
  if (t === W.BRIDGE || t === '桥') bridge++;
  if (t === W.WADE || t === '浅滩') wade++;
}
console.log('江格', river, JSON.stringify(cnt), '可走', riverWalk, '桥', bridge, '浅滩', wade);
console.log('FERRY pairs', (W.FERRY_PAIRS || []).length);
console.log('REGIONS', Object.keys(W.REGIONS || {}).length);
console.log('GATE 有羊家·鬼手山?', !!(E.GATE_RULES_FULL && E.GATE_RULES_FULL['羊家·鬼手山']));
console.log('GATE 有杨家?', !!(E.GATE_RULES_FULL && E.GATE_RULES_FULL['杨家']));
console.log('GATE 键数', E.GATE_RULES_FULL ? Object.keys(E.GATE_RULES_FULL).filter(k => k !== 'meta').length : -1);
console.log('核心格数', (W.CORE_CELLS||[]).length);
// 江滩是否可进入且有 57 格
for (const k of beach) {
  let n = 0;
  for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) if (E.tileWorld(r, c) === k) n++;
  console.log('  格数', k, n);
}