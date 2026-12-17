// v0.5.50 实炼仿真（口径对齐服务端）：mats = 材料表(501)，gus = 投料视图(595)
const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];

const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true).sort();
console.log('兽王眼标记数：' + EYES.length + ' → ' + EYES.join('、'));
const EYE_EL = {};
EYES.forEach(e => { EYE_EL[e] = (MATS[e]['主元素'] || '?'); });
console.log('兽王眼主元素：' + JSON.stringify(EYE_EL));

let pass = 0, fail = [], byT = {};
const ids = Object.keys(RECS).sort();
for (const id of ids) {
  const r = RECS[id];
  if (!r['可合炼']) continue;
  const T = Number(r['输出转数'] || 0);
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => items.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => {
    const need = parseInt(cd['数量'] || 1, 10), tag = cd['类别'];
    let n = 0;
    for (const e of EYES) if (MATS[e][tag] === true && n < need) { items.push({ 名称: e, 数量: 1 }); n++; }
    if (n < need) items.push({ 名称: '(缺类别料)' + tag, 数量: need - n });
  });
  const total = items.reduce((s, x) => s + x['数量'], 0);
  const proto = PROTOS[r['输出蛊虫']];
  const d = A.refineDecision(r, items, MATS, GUS, proto, null, { random: () => 0.5 });
  const ok = d['可合炼'] && d['成功率'] >= 0.85;
  byT[T] = byT[T] || { n: 0, ok: 0 };
  byT[T].n++; if (ok) { byT[T].ok++; pass++; } else fail.push({ id, 名: r['配方名'], T, 份数: total, 路: d['路径'], 率: d['成功率'], 缺口: d['固定路径缺口'], 基数: d['基数契合'] });
}
console.log('可合炼配方 ' + ids.filter(i => RECS[i]['可合炼']).length + '，实炼通过 ' + pass + '，失败 ' + fail.length);
let p2 = 0;
Object.keys(byT).sort((a, b) => a - b).forEach(t => console.log('  ' + t + ' 转：' + byT[t].ok + '/' + byT[t].n));
if (fail.length) { console.log('--- 失败明细 ---'); fail.forEach(f => console.log(JSON.stringify(f))); }
