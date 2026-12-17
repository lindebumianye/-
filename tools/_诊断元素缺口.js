// 诊断：按「元素 × 最高材料转数」找缺口——哪些元素的材料撑不起对应转数的蛊
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const C = rd('server/自创蛊_运行时.json');
const norm = e => String(e == null ? '' : e).replace(/道$/, '');

const stats = {};
const touch = e => (stats[e] = stats[e] || { mats: 0, maxT: 0, byT: {}, needAt: {} });
for (const m of Object.values(C['材料'])) {
  for (const el of Object.keys(m.E || {})) {
    const e = norm(el); touch(e);
    stats[e].mats++;
    const t = Number(m.T) || 1;
    stats[e].byT[t] = (stats[e].byT[t] || 0) + 1;
    stats[e].maxT = Math.max(stats[e].maxT, t);
  }
}
for (const [name, p] of Object.entries(C['原型'])) {
  const T = Number(p.T) || 1;
  for (const el of (p['必需元素'] || []).map(norm)) {
    if (!el || el === '通用') continue;
    touch(el);
    stats[el].needAt[T] = (stats[el].needAt[T] || 0) + 1;
  }
}

const rows = Object.entries(stats)
  .filter(([e]) => Object.keys(stats[e].needAt).length)
  .map(([e, v]) => ({ e, ...v, topNeed: Math.max(...Object.keys(v.needAt).map(Number)) }))
  .sort((a, b) => a.maxT - b.maxT || b.topNeed - a.topNeed);

console.log('元素 | 材料数 | 材料最高T | 原型最高需求T | 需补'); 
const gaps = [];
for (const r of rows) {
  const gap = r.maxT < r.topNeed ? '缺 T' + (r.maxT + 1) + '↓' + r.topNeed : (r.mats < 3 ? '料少' : '');
  if (gap) gaps.push([r.e, r.maxT, r.topNeed, r.mats]);
  console.log('  ' + r.e.padEnd(4) + ' | ' + String(r.mats).padStart(3) + ' | T' + r.maxT + ' | T' + r.topNeed + ' | ' + gap);
}
console.log('\n需要补的元素（元素, 现有最高T, 需求最高T, 现有条数）:');
console.log(gaps.map(g => g.join('/')).join('  '));