// v0.5.45 核查：目标 N 转蛊，只允许用 ≤N 转的材料，还能不能炼出来
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const MATS = CRAFT.材料, PROTOS = CRAFT.原型;
const normE = e => String(e == null ? '' : e).replace(/道$/, '');
// 材料元素归一（力道→力、月道→月），否则「力道」类材料会被漏掉
const MN = {};
Object.keys(MATS).forEach(n => {
  const m = MATS[n], e = {};
  Object.keys(m.E || {}).forEach(k => { const kk = normE(k); e[kk] = (e[kk] || 0) + Number(m.E[k] || 0); });
  MN[n] = e;
});
const elemOf = (name, e) => (MN[name] && MN[name][e]) || 0;

// 模拟「材料转数不得高于目标」的闸门
function overCap(items, P) {
  const bad = [];
  (items || []).forEach(it => {
    const m = MATS[it['名称']];
    if (!m) return;
    if (Number(m.T) > Number(P.T)) bad.push(it['名称'] + '(' + m.T + '转)');
  });
  return bad;
}

function solve(P) {
  const T = Number(P.T) || 1;
  const need = (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false && Number(m.T) <= T);
  const statD = m => Math.abs(Number(m.F) - Number(P.F)) / 5 * 2 + Math.abs(Number(m.M) - Number(P.M)) / 5
    + Math.abs(Number(m.R) - Number(P.R)) / 5 * 0.5 + Math.abs(Number(m.S) - Number(P.S)) / 5;
  const poolMap = new Map();
  for (const e of need) {
    all.filter(m => elemOf(m.名称, e) >= 3)
      .sort((a, b) => (Number(b.T) === T ? 1 : 0) - (Number(a.T) === T ? 1 : 0) || elemOf(b.名称, e) - elemOf(a.名称, e))
      .slice(0, 6).forEach(m => poolMap.set(m.名称, m));
  }
  all.slice().sort((a, b) => statD(a) - statD(b)).slice(0, 12).forEach(m => poolMap.set(m.名称, m));
  const cands = Array.from(poolMap.values()).slice(0, 26);
  let best = null, bestCombo = null, bestReason = '';
  const test = c => {
    const items = c.map(m => ({ 名称: m.名称, 数量: 1 }));
    const bad = overCap(items, P);
    let r;
    try { r = G.refineVectorCheck(items, P, MATS, {}, { random: () => 0.5 }); } catch (e) { return; }
    const ok = !!r['可自由合炼'] && !bad.length;
    const key = ok ? 1000 + r['有效匹配度'] : r['有效匹配度'];
    if (!best || key > best.key) { best = { key, r, ok }; bestCombo = c.map(m => m['名称'] + '(' + m.T + '转)'); bestReason = bad.length ? '超转：' + bad.join('、') : String(r['原因']); }
  };
  for (let i = 0; i < cands.length; i++)
    for (let j = i; j < cands.length; j++)
      for (let k = j; k < cands.length; k++) test([cands[i], cands[j], cands[k]]);
  return { ok: !!(best && best.ok), combo: bestCombo, reason: bestReason, eff: best && best.r['有效匹配度'] };
}

const byT = {}, bad = [];
for (const g of CX) {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  if (T > 5) continue;
  const P = PROTOS[n];
  byT[T] = byT[T] || { all: 0, ok: 0, noProto: 0 };
  byT[T].all++;
  if (!P) { byT[T].noProto++; bad.push({ n, T, reason: '无原型' }); continue; }
  if (P['可产出'] === false) { byT[T].noProto++; bad.push({ n, T, reason: '原型不可产出' }); continue; }
  const r = solve(P);
  if (r.ok) byT[T].ok++; else bad.push({ n, T, reason: r.reason, combo: r.combo });
}
let A = 0, O = 0;
Object.keys(byT).sort((a, b) => a - b).forEach(t => {
  const x = byT[t]; A += x.all; O += x.ok;
  console.log(t + ' 转：' + x.ok + '/' + x.all + ' 可炼（限 ≤' + t + ' 转料）' + (x.noProto ? '  [无原型/不可产出 ' + x.noProto + ']' : ''));
});
console.log('合计 ' + O + '/' + A + ' = ' + (O / A * 100).toFixed(1) + '%');
console.log('\n失败 ' + bad.length + ' 只：');
bad.forEach(x => console.log('  ' + x.n + '(' + x.T + ') ← ' + x.reason + (x.combo ? ' | 试过 ' + x.combo.join('+') : '')));

