// P1-C2：自由炼制「理论上限」实测——给每只目标蛊找最优材料组合，看闸门到底能不能过
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const MATS = CRAFT.材料 || {}, PROTOS = CRAFT.原型 || {}, TARGETS = CRAFT.配方目标 || {};

/* 材料按主元素分组 */
const byElem = {};
Object.values(MATS).forEach(m => {
  if (!m || !m.名称 || m.F == null) return;
  const e = String(m.主元素 || '通用');
  (byElem[e] = byElem[e] || []).push(m);
});

/* 每种主元素：材料数 / 最高转数 */
console.log('=== 材料覆盖（按主元素） ===');
const elems = Object.keys(byElem).sort((a, b) => byElem[b].length - byElem[a].length);
elems.forEach(e => {
  const arr = byElem[e];
  const maxT = Math.max(...arr.map(m => Number(m.T) || 1));
  const tCount = {};
  arr.forEach(m => { const t = Number(m.T) || 1; tCount[t] = (tCount[t] || 0) + 1; });
  console.log('  ' + e + '：' + arr.length + ' 种，最高 T' + maxT + '，分布 ' + JSON.stringify(tCount));
});

/* 目标蛊：找最优组合
   v0.5.41 起按「必需元素覆盖」选料：不再是只挑主元素同名的前 6 条，
   否则血月花这种双属性材料永远进不了候选池，复合蛊会被误判成炼不出。 */
const normE = e => String(e == null ? '' : e).replace(/道$/, '');
function bestCombo(P) {
  const T = Number(P.T) || 1;
  const need = (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
  const statD = m => Math.abs(Number(m.F) - Number(P.F)) / 5 * 2 + Math.abs(Number(m.M) - Number(P.M)) / 5
    + Math.abs(Number(m.R) - Number(P.R)) / 5 * 0.5 + Math.abs(Number(m.S) - Number(P.S)) / 5;
  /* v0.5.44：候选池不再按「元素总分前 8 条」拍脑袋取，改成
     每个必需元素各取档位达标且元素最强的前 6 条 + 数值最贴近目标的 10 条，
     否则高转材料会被低转高分材料挤出候选，误判成炼不出。 */
  const poolMap = new Map();
  for (const e of need) {
    all.filter(m => Number((m.E || {})[e] || 0) >= 3)
      .sort((a, b) => (Number(b.T) >= T ? 1 : 0) - (Number(a.T) >= T ? 1 : 0)
        || Number((b.E || {})[e] || 0) - Number((a.E || {})[e] || 0)
        || (Number(b.T) - Number(a.T)))
      .slice(0, 6).forEach(m => poolMap.set(m.名称, m));
  }
  all.filter(m => Number(m.T) >= T).sort((a, b) => statD(a) - statD(b)).slice(0, 10).forEach(m => poolMap.set(m.名称, m));
  const top = Array.from(poolMap.values()).slice(0, 26);
  const combos = [];
  for (let i = 0; i < top.length; i++)
    for (let j = i; j < top.length; j++)
      for (let k = j; k < top.length; k++)
        combos.push([top[i], top[j], top[k]]);
  let bestFail = null;
  for (const c of combos) {
    const items = c.map(m => ({ 名称: m.名称, 数量: 1 }));
    let r;
    try { r = G.refineVectorCheck(items, P, MATS, {}, { random: () => 0.5 }); }
    catch (e2) { continue; }
    if (r['可自由合炼']) return { ok: true, combo: c.map(m => m.名称).join('+'), eff: r['有效匹配度'], L: (r['转数闸'] || {}).L };
    if (!bestFail || String(r['原因']).length < String(bestFail).length) bestFail = r['原因'];
  }
  return { ok: false, reason: bestFail };
}

console.log('\n=== 目标蛊可炼性（用最优材料组合试） ===');
const stat = {};
const bad = [];
for (const g of CX) {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  const P = PROTOS[n];
  stat[T] = stat[T] || { all: 0, ok: 0 };
  stat[T].all++;
  if (!P) { bad.push(n + '(' + T + '转)：无原型'); continue; }
  const r = bestCombo(P);
  if (r.ok) stat[T].ok++;
  else bad.push(n + '(' + T + '转)：' + String(r.reason).slice(0, 70));
}
let A = 0, O = 0;
Object.keys(stat).sort((a, b) => a - b).forEach(T => {
  A += stat[T].all; O += stat[T].ok;
  console.log('  ' + T + ' 转：' + stat[T].ok + '/' + stat[T].all + ' 可炼（' + (stat[T].ok / stat[T].all * 100).toFixed(0) + '%）');
});
console.log('  合计 ' + O + '/' + A + ' = ' + (O / A * 100).toFixed(1) + '%');
console.log('\n  不可炼 ' + bad.length + ' 只，前 30 条：');
bad.slice(0, 30).forEach(x => console.log('   · ' + x));

/* 配方目标健康度 */
console.log('\n=== 配方健康度（用 配方目标 自带标记） ===');
const rows = Object.values(TARGETS);
const noProto = rows.filter(r => r.目标在原型库 === false);
const noOut = rows.filter(r => r.目标可产出 === false);
const matMiss = rows.filter(r => Number(r.输入材料命中材料表) < Number(r.输入材料总数));
console.log('  配方 ' + rows.length + ' 条');
console.log('  目标不在原型库：' + noProto.length + ' → ' + noProto.map(r => r.编号 + ':' + r.输出蛊).join('、'));
console.log('  目标不可产出：' + noOut.length + ' → ' + noOut.map(r => r.编号 + ':' + r.输出蛊).join('、'));
console.log('  输入材料未全命中材料表：' + matMiss.length + ' → ' + matMiss.slice(0, 15).map(r => r.编号 + ':' + r.配方名).join('、'));