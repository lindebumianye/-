// 闸门堵的诊断：目标必需元素 vs 投料元素构成 + 可补料候选数
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const MT = rd('材料总表.json');
const M = rt.材料, P = rt.原型, F = rt.配方;
const pool = Object.assign({}, M, P);
const cfg = {};
const rows = rd('tools/_范围0550.json');
const inScope = rows.filter(r => r.有原型 && !r.舍利 && !r.仙 && r.可产出 && r.T && r.T <= 5 && !/[／/]/.test(r.目标));
// 材料总表索引：主元素→[{名,T}]
const byElem = {};
const matRows = MT.材料 || MT;
Object.keys(matRows).forEach(n => {
  const m = matRows[n]; const e = m['主元素'] || (m.E && Object.keys(m.E)[0]); const t = Number(m['转数'] || m.T || 0);
  if (!e || !t) return;
  (byElem[e] = byElem[e] || []).push({ n, T: t });
});

const bad = [];
inScope.forEach(r0 => {
  const r = F[r0.id], tp = P[r['输出蛊虫']];
  if (!tp) return;
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => { const m = String(n).match(/^(.*?)[×xX*](\d+)$/); items.push(m ? { 名称: m[1], 数量: parseInt(m[2], 10) } : { 名称: n, 数量: 1 }); });
  const have = items.filter(i => M[i.名称] || P[i.名称]);
  const V = A.calcPoolVector(have, pool, cfg);
  if (!V) return;
  const g = A.elementGate(V, tp, cfg);
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const eff = A.effectiveMatch(raw, g, cfg);
  if (eff >= 0.85) return;
  const need = (tp['必需元素'] || []).filter(e => e && e !== '通用');
  const E = V.E || {};
  const top = Object.entries(E).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] + x[1].toFixed(1)).join(',');
  const miss = need.filter(e => (E[e] || 0) < 1);
  bad.push({ id: r0.id, 名: r['配方名'], 目标: r['输出蛊虫'], T: tp.T, eff: Math.round(eff * 1000) / 1000, 主: V['主元素'], 主值: V['主元素值'], top, 需: need, 缺: miss, 污: g['无关元素'], 原因: g['原因'] || '', 投料: items.map(i => i['名称'] + '×' + i['数量']).join('＋'), 缺料候选: miss.map(e => e + ':' + (byElem[e] || []).filter(x => x.T <= tp.T).length) });
});
console.log('未达标 ' + bad.length + ' 条');
bad.forEach(b => console.log(b.id + ' T' + b.T + ' ' + b.目标 + ' eff' + b.eff + ' 投料主=' + b.主 + b.主值 + ' [' + b.top + '] 需=' + b.需.join('/') + ' 缺=' + (b.缺.join('/') || '-') + ' 污=' + JSON.stringify(b.污) + ' 候选=' + b.缺料候选.join(',') + (b.原因 ? ' 因:' + b.原因 : '')));
fs.writeFileSync(W + 'tools/_诊断0550.json', JSON.stringify(bad, null, 1), 'utf8');