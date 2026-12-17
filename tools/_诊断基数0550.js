// 诊断：可合炼集合 vs 基数校验集合；以及运行时加权下匹配 <0.85 的配方
const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true);
const POOL = Object.assign({}, MATS, GUS);

const canRef = [], hasFit = [];
for (const id of Object.keys(RECS).sort()) {
  const r = RECS[id];
  if (r['可合炼']) canRef.push(id);
  if (r['基数校验']) hasFit.push(id);
}
console.log('可合炼 ' + canRef.length + ' / 带基数校验 ' + hasFit.length);
console.log('可合炼但无基数校验：' + canRef.filter(i => !RECS[i]['基数校验']).join('、'));
console.log('有基数校验但不可合炼：' + hasFit.filter(i => !RECS[i]['可合炼']).join('、'));

function items(r) {
  const arr = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) arr.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => arr.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => {
    let need = parseInt(cd['数量'] || 1, 10);
    for (const e of EYES) if (MATS[e][cd['类别']] === true && need > 0) { arr.push({ 名称: e, 数量: 1 }); need--; }
  });
  return arr;
}
const low = [];
for (const id of hasFit) {
  const r = RECS[id], it = items(r), tp = PROTOS[r['输出蛊虫']];
  const V = A.calcPoolVector(it, POOL);
  if (!V || !tp) { low.push({ id, 名: r['配方名'], 说明: '无向量/无原型' }); continue; }
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const gate = A.elementGate(V, tp);
  const eff = A.effectiveMatch(raw, gate);
  if (eff < 0.85) low.push({ id, 名: r['配方名'], eff: +eff.toFixed(4), raw: +raw.toFixed(4), 污: +gate['污染度'].toFixed(3), V: { E: V.E, F: V.F, M: V.M, R: V.R, S: V.S }, P: { E: tp.E, F: tp.F, M: tp.M, R: tp.R, S: tp.S } });
}
console.log('运行时口径下 <0.85 的：' + low.length);
low.forEach(x => console.log(JSON.stringify(x)));