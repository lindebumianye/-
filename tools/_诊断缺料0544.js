// v0.5.44 诊断：可炼性失败到底缺什么（元素 × 转数）
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const MATS = CRAFT.材料, PROTOS = CRAFT.原型;
const normE = e => String(e == null ? '' : e).replace(/道$/, '');

// 元素 × 转数 覆盖：该档位有几条材料带这个元素（E≥3 视为主元素级）
const cov = {};
Object.values(MATS).forEach(m => {
  const t = Number(m.T) || 1;
  Object.keys(m.E || {}).forEach(e => {
    if ((m.E[e] || 0) >= 3) { cov[e] = cov[e] || {}; cov[e][t] = (cov[e][t] || 0) + 1; }
  });
});

function bestCombo(P) {
  const need = (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
  const score = m => need.reduce((s, e) => s + Number((m.E || {})[e] || 0), 0);
  let scored = all.map(m => ({ m, s: score(m) })).filter(x => x.s > 0);
  if (scored.length < 3) scored = all.map(m => ({ m, s: 0 }));
  scored.sort((a, b) => (b.s - a.s) || (Number(b.m.T) - Number(a.m.T)) || (Number(b.m.R) - Number(a.m.R)));
  const top = scored.slice(0, 8).map(x => x.m);
  const combos = [];
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) for (let k = j + 1; k < top.length; k++) combos.push([top[i], top[j], top[k]]);
  if (top[0]) combos.push([top[0], top[0], top[0]]);
  if (top[1]) combos.push([top[1], top[1], top[1]]);
  if (top[2]) combos.push([top[2], top[2], top[2]]);
  let best = null;
  for (const c of combos) {
    let r;
    try { r = G.refineVectorCheck(c.map(m => ({ 名称: m.名称, 数量: 1 })), P, MATS, {}, { random: () => 0.5 }); } catch (e) { continue; }
    if (r['可自由合炼']) return { ok: true, eff: r['有效匹配度'] };
    if (!best || String(r['原因']).length > String(best).length) best = r['原因'];
  }
  return { ok: false, reason: best };
}

const fail = [];
for (const g of CX) {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  if (T > 5) continue;
  const P = PROTOS[n];
  if (!P) continue;
  const r = bestCombo(P);
  if (r.ok) continue;
  const need = (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  fail.push({ n, T, need, reason: String(r.reason || '') });
}
console.log('1~5 转不可炼：' + fail.length + ' 只');

// 缺料统计：对每只失败蛊，找它在 need 元素上「目标档位没有材料」的元素
const gap = {};
for (const f of fail) {
  for (const e of f.need) {
    if (!cov[e] || !(cov[e][f.T] > 0)) {
      const k = e + '@' + f.T;
      gap[k] = (gap[k] || 0) + 1;
    }
  }
}
console.log('\n=== 元素@档位 缺料（按涉及蛊数排序） ===');
Object.keys(gap).sort((a, b) => gap[b] - gap[a]).forEach(k => console.log('  ' + k + '：' + gap[k] + ' 只蛊缺'));

console.log('\n=== 现有覆盖（每个元素各档位材料数） ===');
Object.keys(cov).sort().forEach(e => console.log('  ' + e + ' → ' + JSON.stringify(cov[e])));

// 非「元素缺失」类失败：转数层级/匹配度
const other = fail.filter(f => f.need.every(e => cov[e] && cov[e][f.T] > 0));
console.log('\n非纯缺料的失败 ' + other.length + ' 只，样例：');
other.slice(0, 12).forEach(f => console.log('  ' + f.n + '(' + f.T + ') need=' + f.need.join('/') + ' :: ' + f.reason.slice(0, 60)));