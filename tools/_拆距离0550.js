const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];
const POOL = Object.assign({}, MATS, GUS);
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true);
function buildItems(r) {
  const arr = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) arr.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => arr.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => { let n = parseInt(cd['数量'] || 1, 10); for (const e of EYES) if (MATS[e][cd['类别']] === true && n > 0) { arr.push({ 名称: e, 数量: 1 }); n--; } });
  return arr;
}
for (const id of ['B02', 'B03', 'HL016', 'HL122']) {
  const r = RECS[id], it = buildItems(r), tp = PROTOS[r['输出蛊虫']];
  const V = A.calcPoolVector(it, POOL);
  console.log('=== ' + id + ' ' + r['配方名'] + ' → ' + tp['名称']);
  console.log(' V：E=' + JSON.stringify(V.E) + ' 主=' + V['主元素'] + '@' + V['主元素值'] + ' F/M/T/R/S=' + [V.F, V.M, V.T, V.R, V.S].join('/'));
  console.log(' P：E=' + JSON.stringify(tp.E) + ' 主=' + tp['主元素'] + '@' + tp['主元素值'] + ' F/M/T/R/S=' + [tp.F, tp.M, tp.T, tp.R, tp.S].join('/') + ' 必需=' + JSON.stringify(tp['必需元素']));
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX, gate = A.elementGate(V, tp);
  console.log(' 距离=' + A.vectorDistance(V, tp).toFixed(4) + ' raw=' + raw.toFixed(4) + ' 污染=' + gate['污染度'] + ' 缺=' + JSON.stringify(gate['缺失元素']) + ' eff=' + A.effectiveMatch(raw, gate).toFixed(4));
  const used = V.used.filter(u => u.kind === '蛊');
  console.log(' 蛊投料权：' + JSON.stringify(used.map(u => [u['名称'], u.T, +u.w.toFixed(2)])));
}