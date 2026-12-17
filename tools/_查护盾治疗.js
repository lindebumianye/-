const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const BUD = { 1: 124, 2: 240, 3: 950, 4: 2850, 5: 9500, 6: 26000, 7: 72000, 8: 200000 };
// 各转初阶血量（HP_BASE 300，每转 1.2^3×1.6）
const HP = { 1: 300, 2: 480, 3: 995, 4: 3302, 5: 10954, 6: 26300, 7: 66000, 8: 165000 };

const sh = [], hl = [];
for (const nm in gu) {
  const g = gu[nm], z = g['转数'] || 0;
  if (!z || !BUD[z]) continue;
  for (const f of (g.effects || [])) {
    if (f.type === 'shield') sh.push({ nm, z, v: f.value || 0, 有伤害: (g.effects || []).some(x => x.type === 'damage') });
    if (f.type === 'heal') hl.push({ nm, z, v: f.value || 0, pct: false });
    if (f.type === 'heal_pct') hl.push({ nm, z, v: f.value || 0, pct: true });
  }
}
const grp = (arr, k) => {
  const m = {};
  for (const x of arr) (m[x[k]] = m[x[k]] || []).push(x);
  return m;
};
console.log('=== 护盾 ' + sh.length + ' 条 ===');
for (const z of [1, 2, 3, 4, 5, 6, 7, 8].filter(z => grp(sh, 'z')[z])) {
  const list = grp(sh, 'z')[z].sort((a, b) => a.v - b.v);
  const vs = list.map(x => x.v);
  console.log('  ' + z + '转（' + list.length + ' 条）盾值 ' + vs[0] + '~' + vs[vs.length - 1] +
    ' · 中位 ' + vs[Math.floor(vs.length / 2)] +
    ' · 预算×' + (vs[Math.floor(vs.length / 2)] / BUD[z]).toFixed(2) +
    ' · 血量×' + (vs[Math.floor(vs.length / 2)] / HP[z]).toFixed(2));
}
console.log('\n=== 治疗 ' + hl.length + ' 条 ===');
for (const z of [1, 2, 3, 4, 5].filter(z => grp(hl, 'z')[z])) {
  const list = grp(hl, 'z')[z].sort((a, b) => a.v - b.v);
  console.log('  ' + z + '转（' + list.length + ' 条）：' + list.map(x => x.nm + (x.pct ? '(%)' : '') + '=' + x.v).join('、'));
}
console.log('\n--- 明细（护盾，按转数×盾值）---');
const all = sh.sort((a, b) => a.z - b.z || a.v - b.v);
for (const x of all) console.log('  ' + x.z + '转 ' + String(x.v).padStart(6) + '  ' + x.nm + (x.有伤害 ? '（附伤害）' : ''));