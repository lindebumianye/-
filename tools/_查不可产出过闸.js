// 45 只「可产出=false」的原型里，有多少按最优料能过闸（即：核查口径里算「可炼」但服务端不会出）
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/自创蛊_运行时.json'), 'utf8').replace(/^\uFEFF/, ''));
const MATS = C.材料, P = C.原型;
const norm = e => String(e == null ? '' : e).replace(/道$/, '');
const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
let pass = 0; const names = [];
for (const name of Object.keys(P).filter(n => P[n]['可产出'] === false)) {
  const p = P[name];
  const need = (p['必需元素'] || []).map(norm).filter(e => e && e !== '通用');
  const sc = m => need.reduce((a, e) => a + Number((m.E || {})[e] || 0), 0);
  let cand = all.map(m => ({ m, s: sc(m) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || Number(b.m.T) - Number(a.m.T));
  if (cand.length < 3) cand = all.map(m => ({ m, s: 0 }));
  const top = cand.slice(0, 8).map(x => x.m['名称']);
  let ok = false;
  for (let i = 0; i < top.length && !ok; i++) for (let j = i + 1; j < top.length && !ok; j++) for (let k = j + 1; k < top.length && !ok; k++) {
    const items = [top[i], top[j], top[k]].map(n => ({ 名称: n, 数量: 1 }));
    const r = G.refineVectorCheck(items, p, MATS, {}, { random: () => 0.5 });
    if (r['可自由合炼']) ok = true;
  }
  if (ok) { pass++; names.push(name); }
}
console.log('不可产出原型 45 只，其中按料能过闸的：' + pass);
console.log(names.join('、'));