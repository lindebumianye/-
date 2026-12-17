// P1-C：自由炼制覆盖率实测
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();

const MATS = CRAFT.材料 || {}, PROTOS = CRAFT.原型 || {}, RECIPES = CRAFT.配方 || {};
const protoNames = new Set(Object.keys(PROTOS));
const outNames = new Set(Object.values(RECIPES).map(r => String(r.输出 || r.输出蛊虫 || '')));

/* 1. 覆盖率矩阵 */
console.log('=== 1. 覆盖率（按转数） ===');
console.log('转数 | 图鉴 | 有配方 | 有原型 | 两者都无');
const byT = {};
CX.forEach(g => {
  const T = Number(g.转数) || 0, n = String(g.名称).trim();
  byT[T] = byT[T] || { all: 0, r: 0, p: 0, none: 0 };
  byT[T].all++;
  const hasR = outNames.has(n), hasP = protoNames.has(n);
  if (hasR) byT[T].r++;
  if (hasP) byT[T].p++;
  if (!hasR && !hasP) byT[T].none++;
});
let ta = 0, tr = 0, tp = 0, tn = 0;
Object.keys(byT).sort((a, b) => a - b).forEach(T => {
  const x = byT[T]; ta += x.all; tr += x.r; tp += x.p; tn += x.none;
  console.log('  ' + T + ' 转 | ' + x.all + ' | ' + x.r + ' | ' + x.p + ' | ' + x.none);
});
console.log('  合计 | ' + ta + ' | ' + tr + ' | ' + tp + ' | ' + tn);
console.log('  可指定目标覆盖率 = ' + tp + '/' + ta + ' = ' + (tp / ta * 100).toFixed(1) + '%');

/* 2. 自由路径可达性抽样：给目标蛊找 3 份最合适的同流派材料，跑 refineVectorCheck */
console.log('\n=== 2. 自由路径可达性抽样（60 只） ===');
const matList = Object.values(MATS).filter(m => m && m.名称 && m.F != null);
function score(m, P) {
  let s = 0;
  if (m.主元素 && P.主元素 && m.主元素 === P.主元素) s += 10;
  s -= Math.abs(Number(m.F) - Number(P.F)) + Math.abs(Number(m.M) - Number(P.M)) +
       Math.abs(Number(m.R) - Number(P.R)) + Math.abs(Number(m.S) - Number(P.S));
  if (Number(m.T) > Number(P.T)) s -= 6;          // 过高转材料会拉低转数闸
  return s;
}
const sample = [];
for (let T = 1; T <= 5; T++) {
  const pool = CX.filter(g => Number(g.转数) === T && PROTOS[String(g.名称).trim()]);
  const step = Math.max(1, Math.floor(pool.length / 12));
  for (let i = 0; i < 12 && i * step < pool.length; i++) sample.push(pool[i * step]);
}
let pass = 0, fail = 0;
const reasons = {};
const fails = [];
for (const g of sample) {
  const n = String(g.名称).trim();
  const P = PROTOS[n];
  if (!P) { fail++; reasons['无原型'] = (reasons['无原型'] || 0) + 1; continue; }
  const top = matList.slice().sort((a, b) => score(b, P) - score(a, P)).slice(0, 3);
  const items = top.map(m => ({ 名称: m.名称, 数量: 1 }));
  let r;
  try { r = G.refineVectorCheck(items, P, MATS, {}, { random: () => 0.5 }); }
  catch (e) { r = { 可自由合炼: false, 原因: '异常:' + e.message }; }
  if (r['可自由合炼']) pass++;
  else {
    fail++; fails.push(n + '(' + g.转数 + '转)：' + String(r['原因']).slice(0, 90));
    const key = String(r['原因']).split('；')[0].slice(0, 24);
    reasons[key] = (reasons[key] || 0) + 1;
  }
}
console.log('  抽样 ' + sample.length + ' 只：可自由合炼 ' + pass + '，不可 ' + fail + '（' + (pass / sample.length * 100).toFixed(0) + '%）');
Object.entries(reasons).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('   · ' + k + ' × ' + v));
console.log('  失败样例：');
fails.slice(0, 12).forEach(x => console.log('     - ' + x));

/* 3. 配方路径的「死配方」 */
console.log('\n=== 3. 配方路径健康度 ===');
const guSet = new Set(CX.map(g => String(g.名称).trim()));
const matSet = new Set(matList.map(m => m.名称));
let deadOut = [], deadIn = [], matStr = 0;
for (const [id, r] of Object.entries(RECIPES)) {
  const out = String(r.输出 || '').trim();
  if (!guSet.has(out)) deadOut.push(id + '→' + out);
  for (const x of (r.输入 || [])) {
    const nm = String(x && (x.n || x.名称) || '').trim();
    if (!nm) continue;
    if (!guSet.has(nm) && !matSet.has(nm)) deadIn.push(id + '←' + nm);
  }
  for (const m of (r.材料 || [])) {
    const s = String(m).trim();
    if (/[＋+、，\/]/.test(s)) matStr++;
  }
}
console.log('  输出不在图鉴：' + deadOut.length + ' → ' + deadOut.join('、'));
console.log('  输入名两边都没有：' + deadIn.length + ' → ' + deadIn.slice(0, 20).join('、'));
console.log('  材料字段是复合串（含＋/、/，）：' + matStr);