const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];
const POOL = Object.assign({}, MATS, GUS);
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true);
const ids = ['B01', 'B03', 'HL022', 'HL023', 'HL074', 'HL090', 'HL094', 'HL118', 'HL139'];
function buildItems(r) {
  const arr = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) arr.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => arr.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => { let n = parseInt(cd['数量'] || 1, 10); for (const e of EYES) if (MATS[e][cd['类别']] === true && n > 0) { arr.push({ 名称: e, 数量: 1 }); n--; } });
  return arr;
}
for (const id of ids) {
  const r = RECS[id], it = buildItems(r), tp = PROTOS[r['输出蛊虫']], V = A.calcPoolVector(it, POOL);
  console.log('=== ' + id + ' ' + r['配方名'] + ' → ' + r['输出蛊虫'] + '(T' + tp.T + ' 流派 ' + tp['流派'] + ')');
  console.log('  目标：主=' + tp['主元素'] + '@' + tp['主元素值'] + ' 必需=' + JSON.stringify(tp['必需元素']) + ' F/M/R/S=' + [tp.F, tp.M, tp.R, tp.S].join('/'));
  console.log('  投料：主=' + V['主元素'] + '@' + V['主元素值'] + ' E=' + JSON.stringify(V.E) + ' F/M/R/S=' + [V.F, V.M, V.R, V.S].join('/'));
  console.log('  明细：' + it.map(x => { const m = POOL[x['名称']] || {}; return x['名称'] + '×' + x['数量'] + '(' + (m.__kind === '蛊' ? '蛊' : '料') + ' T' + m.T + ' ' + (m['主元素'] || '?') + ' ' + JSON.stringify(m.E) + ')'; }).join('  '));
}