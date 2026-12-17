// v0.5.50：把 145 条配方按「能否对齐」分类，并统计目标重复
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型, F = rt.配方;
const pool = Object.assign({}, M, P);

function itemsOf(r) {
  const items = []; let bad = 0, why = [];
  (r['输入蛊虫解析'] || []).forEach(x => {
    if (x['泛称']) { bad = 1; why.push('泛称:' + x.n); }
    items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) });
  });
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  (r['输入类别'] || []).forEach(cc => { bad = 1; why.push('类别:' + cc['类别']); const cand = Object.keys(M).filter(n => M[n][cc['类别']] === true); if (cand.length) items.push({ 名称: cand[0], 数量: parseInt(cc['数量'] || 1, 10) }); });
  const miss = [...new Set(items.filter(i => !M[i.名称] && !P[i.名称]).map(i => i.名称))];
  if (miss.length) { bad = 1; why.push('缺:' + miss.join('/')); }
  return { items, bad, why, miss };
}

const rows = [];
const byTarget = {};
Object.keys(F).forEach(id => {
  const r = F[id], tn = r['输出蛊虫'], tp = P[tn];
  const { items, bad, why, miss } = itemsOf(r);
  let eff = null, raw = null, gate = null, vT = null;
  if (!bad && tp) { const V = A.calcPoolVector(items, pool, {}); if (V) { vT = V.T; raw = 1 - A.vectorDistance(V, tp) / A.D_MAX; gate = A.elementGate(V, tp, {}); eff = A.effectiveMatch(raw, gate, {}); } else why.push('向量不可计'); }
  const row = { id, 名: r['配方名'], 目标: tn, T: tp ? tp.T : null, 有原型: !!tp, 可算: !bad && eff !== null, eff: eff === null ? null : Math.round(eff * 1000) / 1000, raw: raw === null ? null : Math.round(raw * 1000) / 1000, 闸门: gate ? gate['通过'] : null, why, 舍利: /舍利/.test(tn), 仙: /仙蛊|伪蛊/.test(tn), 可产出: tp ? tp['可产出'] !== false : null, 份数: items.reduce((s, x) => s + x.数量, 0), 投料: items.map(i => i.名称 + '×' + i.数量).join('＋'), 含斜杠: /[／/]/.test(tn) };
  rows.push(row);
  (byTarget[tn] = byTarget[tn] || []).push(id);
});

const isIn = r => r.有原型 && !r.舍利 && !r.仙 && r.可产出 && r.T && r.T <= 5 && !/[／/]/.test(r.目标);
const inScope = rows.filter(isIn);
console.log('配方 ' + rows.length + ' 条；在范围（T≤5·有原型·非舍利·非仙）' + inScope.length + ' 条');
console.log('  其中可算 ' + inScope.filter(r => r.可算 && r.eff >= 0.85).length + ' 条已 ≥0.85，' + inScope.filter(r => r.可算 && r.eff < 0.85).length + ' 条 <0.85，' + inScope.filter(r => !r.可算).length + ' 条不可算');
console.log('\n== 不可算（在范围内） ==');
inScope.filter(r => !r.可算).forEach(r => console.log(r.id + ' T' + r.T + ' ' + r.名 + ' → ' + r.why.join(';')));
console.log('\n== <0.85（在范围内） ==');
inScope.filter(r => r.可算 && r.eff < 0.85).sort((a, b) => a.eff - b.eff).forEach(r => console.log(r.id + ' T' + r.T + ' ' + r.名 + ' 匹配' + r.eff + ' 闸门' + (r.闸门 ? '过' : '堵') + ' | ' + r.投料));
console.log('\n== 目标重复（多条配方出同一只蛊） ==');
Object.keys(byTarget).filter(k => byTarget[k].length > 1).forEach(k => console.log(k + ' ← ' + byTarget[k].join(',')));
console.log('\n== 目标名含斜杠 ==');
rows.filter(r => r.含斜杠).forEach(r => console.log(r.id + ' 目标=' + r.目标 + ' 配方名=' + r.名));
console.log('\n== 范围外分类 ==');
console.log('T>5 或无原型 或舍利仙: ' + rows.filter(r => !isIn(r)).length + ' 条');
fs.writeFileSync(W + 'tools/_范围0550.json', JSON.stringify(rows, null, 1), 'utf8');