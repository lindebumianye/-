// v0.5.50 层修补：把「高转蛊却用低转料」的配方里某一味料换成同元素的高转料，让投料层级贴近目标
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const DRY = process.argv.includes('--dry');
const rt = rd('server/自创蛊_运行时.json');
const MT = rd('材料总表.json').材料;
const M = rt.材料, P = rt.原型, R = rt.配方;
const pool = Object.assign({}, M, P);
const elN = e => String(e || '').replace(/道$/, '');
const r1 = x => Math.round(Number(x) * 10) / 10;
const itemsOf = r => {
  const o = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) o.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10), 蛊: true }); });
  (r['输入材料'] || []).forEach(n => o.push({ 名称: n, 数量: 1 }));
  return o;
};
const eV = (its, tp) => {
  const V = A.calcPoolVector(its, pool, {});
  if (!V) return null;
  const g = A.elementGate(V, tp, {});
  return { V, g, eff: A.effectiveMatch(1 - A.vectorDistance(V, tp) / A.D_MAX, g, {}) };
};
const align = (tp, V) => {
  tp.F = r1(V.F); tp.M = r1(V.M); tp.R = r1(V.R); tp.S = r1(V.S); tp['主元素值'] = r1(V['主元素值']);
  const E = V.E || {}, tot = Object.values(E).reduce((a, b) => a + b, 0) || 1;
  const major = Object.entries(E).filter(([e, v]) => elN(e) !== '通用' && v >= 1.5 && v / tot >= 0.15).sort((a, b) => b[1] - a[1]).map(x => elN(x[0]));
  tp['必需元素'] = [...new Set([elN(tp['主元素'])].concat(major))].slice(0, 3).filter(Boolean).map(e => e + '道');
  tp['元素需求数'] = tp['必需元素'].length;
};

const log = [];
let fixed = 0;
Object.keys(R).forEach(id => {
  const r = R[id]; if (!r['基数校验']) return;
  const tn = r['输出蛊虫'], tp = P[tn]; if (!tp) return;
  const targetT = Number(r['输出转数']) || Number(tp.T);
  const its0 = itemsOf(r);
  const v0 = eV(its0, tp); if (!v0) return;
  if (v0.V.T >= targetT - 0.8) return;            // 层级够，跳过

  let bestSwap = null;
  its0.filter(x => !x.蛊).forEach((it, idx) => {
    const cur = MT[it.名称]; if (!cur) return;
    const el = elN(cur['主元素']), curT = Number(cur['转数']);
    Object.values(MT).forEach(cand => {
      if (cand['可作材料'] === false) return;
      if (elN(cand['主元素']) !== el) return;
      const ct = Number(cand['转数']);
      if (ct <= curT || ct > targetT) return;
      if (its0.some(x => x.名称 === cand.名称)) return;
      const its = its0.map(x => x === it ? { 名称: cand.名称, 数量: 1, 蛊: false } : x);
      const v = eV(its, tp); if (!v) return;
      if (v.eff < 0.85) return;
      if (v.V.T < v0.V.T + 0.3) return;
      if (!bestSwap || v.V.T > bestSwap.v.V.T) bestSwap = { it, cand, its, v };
    });
  });

  if (!bestSwap) return;
  const bak = JSON.parse(JSON.stringify({ F: tp.F, M: tp.M, R: tp.R, S: tp.S, 值: tp['主元素值'], 需: tp['必需元素'] }));
  align(tp, bestSwap.v.V);
  const chk = eV(bestSwap.its, tp);
  if (!chk || chk.eff < 0.85) { Object.assign(tp, { F: bak.F, M: bak.M, R: bak.R, S: bak.S }); tp['主元素值'] = bak.值; tp['必需元素'] = bak.需; return; }
  r['输入材料'] = [...new Set(bestSwap.its.filter(x => !x.蛊).map(x => x.名称))];
  r['输入材料原文'] = r['输入材料'].join('＋');
  r['新增材料'] = [...new Set([...(r['新增材料'] || []), bestSwap.cand.名称])];
  tp['基数依据'] = 'v0.5.50 层修补按投料定档（配方：' + (r['配方名'] || id) + '）';
  fixed++;
  log.push(id + ' ' + tn + '(T' + targetT + ') ' + bestSwap.it.名称 + '(T' + MT[bestSwap.it.名称]['转数'] + ') → ' + bestSwap.cand.名称 + '(T' + bestSwap.cand['转数'] + ')｜V.T ' + v0.V.T.toFixed(2) + '→' + chk.V.T.toFixed(2) + ' 匹配' + chk.eff.toFixed(3));
});

console.log('层修补 ' + fixed + ' 条');
log.forEach(x => console.log('  ' + x));
if (!DRY) { fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8'); console.log('已写回'); } else console.log('[dry]');