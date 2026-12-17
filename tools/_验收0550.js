// v0.5.50 验收：固定配方可算性 / 基数契合 / 成功率 / 份数 / 舍利锁定 / 本转可炼
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型, R = rt.配方;
const pool = Object.assign({}, M, P);
const elN = e => String(e || '').replace(/道$/, '');
const itemsOf = r => {
  const out = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) out.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => { const m = String(n).match(/^(.*?)[×xX*](\d+)$/); out.push({ 名称: m ? m[1] : n, 数量: m ? parseInt(m[2], 10) : 1 }); });
  return out;
};

const problems = [];
const stats = { 有基数: 0, 达标: 0, 未达标: 0, 成功率达标: 0 };
let maxQty = 0, maxQtyId = '';
Object.keys(R).forEach(id => {
  const r = R[id], tn = r['输出蛊虫'], tp = P[tn];
  const items = itemsOf(r);
  const miss = items.filter(i => !M[i.名称] && !P[i.名称]);
  if (miss.length) problems.push(id + ' ' + tn + ' 未登记投料：' + miss.map(x => x.名称).join('/'));
  const q = items.reduce((s, x) => s + x.数量, 0) + (r['输入类别'] || []).reduce((s, c) => s + parseInt(c['数量'] || 1, 10), 0);
  if (q > maxQty) { maxQty = q; maxQtyId = id + ' ' + tn; }
  if (q > 8 && tp) problems.push(id + ' ' + tn + ' 份数 ' + q + ' > 玉石盘 8 格');
  if (!r['基数校验']) return;
  stats.有基数++;
  if (!tp) { problems.push(id + ' 有基数校验但目标无原型'); return; }
  const V = A.calcPoolVector(items, pool, {});
  if (!V) { problems.push(id + ' 投料向量不可计'); return; }
  const g = A.elementGate(V, tp, {});
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const eff = A.effectiveMatch(raw, g, {});
  if (eff >= 0.85) stats.达标++; else { stats.未达标++; problems.push(id + ' ' + tn + ' 基数匹配 ' + eff.toFixed(3) + ' < 0.85（闸门' + (g.通过 ? '过' : '堵') + ' 污' + g.污染度 + ' 缺' + g.缺失元素 + '）'); }
  if (r['成功率'] >= 0.9) stats.成功率达标++; else problems.push(id + ' ' + tn + ' 成功率 ' + r['成功率'] + ' < 0.90');
});

// 本转可炼（自由炼制口径）
const TIERS = [1, 2, 3, 4, 5];
const craftable = {};
TIERS.forEach(T => {
  const mats = Object.keys(M).filter(n => Number(M[n].T) <= T && M[n]['可作材料'] !== false);
  const targets = Object.keys(P).filter(n => Number(P[n].T) === T && P[n]['可产出'] !== false && !/舍利/.test(n));
  let ok = 0;
  targets.forEach(n => {
    const tp = P[n];
    const need = (tp['必需元素'] || []).map(elN).filter(e => e && e !== '通用');
    const byEl = {};
    mats.forEach(m => { const e = elN(M[m]['主元素']); if (!byEl[e]) byEl[e] = m; });
    const pick = [...new Set(need.map(e => byEl[e]).filter(Boolean))];
    if (!pick.length) { ok++; return; }
    const its = pick.map(x => ({ 名称: x, 数量: 3 }));
    const V = A.calcPoolVector(its, pool, {});
    if (!V) return;
    const g = A.elementGate(V, tp, {});
    if (g.通过) ok++;
  });
  craftable[T] = ok + '/' + targets.length;
});

// 舍利锁定：任意 1~3 种材料 × 数量 3 都不该出舍利
let sari = 0, sariHit = [];
const matNames = Object.keys(M).filter(n => M[n]['可作材料'] !== false);
for (let i = 0; i < matNames.length; i++) {
  const tp = P['金人骨'];
  const its = [{ 名称: matNames[i], 数量: 3 }];
  const V = A.calcPoolVector(its, pool, {});
  if (!V) continue;
  Object.keys(P).filter(n => /舍利/.test(n)).forEach(n => {
    const t = P[n];
    const g = A.elementGate(V, t, {});
    const raw = 1 - A.vectorDistance(V, t) / A.D_MAX;
    if (A.effectiveMatch(raw, g, {}) >= A.CFG.matchPerfect) { sari++; sariHit.push(matNames[i] + '→' + n); }
  });
}

console.log('配方 ' + Object.keys(R).length + '，带基数校验 ' + stats.有基数 + '：达标 ' + stats.达标 + ' / 未达标 ' + stats.未达标 + '；成功率≥90% ' + stats.成功率达标);
console.log('最大投料份数 ' + maxQty + '（' + maxQtyId + '）');
console.log('本转可炼（元素可取料即算）：' + JSON.stringify(craftable));
console.log('舍利穷举命中 ' + sari + (sariHit.length ? '：' + sariHit.slice(0, 5).join('，') : ''));
console.log('\n问题 ' + problems.length + ' 条：');
problems.forEach(x => console.log('  ' + x));
