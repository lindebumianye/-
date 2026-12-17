// 用「按数值贴近度 + 元素覆盖」做更聪明的选料搜索，判断失败到底是数据缺料还是搜索太笨
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const MATS = CRAFT.材料, PROTOS = CRAFT.原型;
const normE = e => String(e == null ? '' : e).replace(/道$/, '');

function solve(P) {
  const T = Number(P.T) || 1;
  const need = (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
  const statD = m => Math.abs(Number(m.F) - Number(P.F)) / 5 * 2 + Math.abs(Number(m.M) - Number(P.M)) / 5
    + Math.abs(Number(m.R) - Number(P.R)) / 5 * 0.5 + Math.abs(Number(m.S) - Number(P.S)) / 5;
  // 候选池：每个必需元素各取「档位达标且元素最强」的前 6 条，再补数值最贴近的若干条
  const poolMap = new Map();
  for (const e of need) {
    const arr = all.filter(m => Number((m.E || {})[e] || 0) >= 3)
      .sort((a, b) => (Number(b.T) >= T ? 1 : 0) - (Number(a.T) >= T ? 1 : 0)
        || Number((b.E || {})[e] || 0) - Number((a.E || {})[e] || 0)
        || (Number(b.T) - Number(a.T)));
    arr.slice(0, 6).forEach(m => poolMap.set(m.名称, m));
  }
  const byStat = all.filter(m => Number(m.T) >= T).sort((a, b) => statD(a) - statD(b)).slice(0, 10);
  byStat.forEach(m => poolMap.set(m.名称, m));
  const cands = Array.from(poolMap.values()).slice(0, 26);
  let best = null, bestCombo = null;
  const test = c => {
    let r;
    try { r = G.refineVectorCheck(c.map(m => ({ 名称: m.名称, 数量: 1 })), P, MATS, {}, { random: () => 0.5 }); } catch (e) { return; }
    const ok = !!r['可自由合炼'];
    const key = ok ? 1000 + r['有效匹配度'] : r['有效匹配度'];
    if (!best || key > best.key) { best = { key, r, ok }; bestCombo = c.map(m => m.名称); }
  };
  for (let i = 0; i < cands.length; i++) {
    for (let j = i; j < cands.length; j++) {
      for (let k = j; k < cands.length; k++) {
        test([cands[i], cands[j], cands[k]]);
        if (best && best.ok && best.r['有效匹配度'] > 0.75) return { ok: true, combo: bestCombo, r: best.r };
      }
    }
  }
  return { ok: !!(best && best.ok), combo: bestCombo, r: best && best.r };
}

const rows = [];
for (const g of CX) {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  if (T > 5) continue;
  const P = PROTOS[n]; if (!P || P['可产出'] === false) continue;
  const r = solve(P);
  rows.push({ n, T, ok: r.ok, combo: r.combo, eff: r.r && r.r['有效匹配度'], reason: r.r && r.r['原因'], L: r.r && (r.r['转数闸'] || {}).L });
}
const byT = {};
rows.forEach(x => { byT[x.T] = byT[x.T] || { all: 0, ok: 0 }; byT[x.T].all++; if (x.ok) byT[x.T].ok++; });
let A = 0, O = 0;
Object.keys(byT).sort().forEach(t => { A += byT[t].all; O += byT[t].ok; console.log(t + ' 转：' + byT[t].ok + '/' + byT[t].all); });
console.log('合计 ' + O + '/' + A + ' = ' + (O / A * 100).toFixed(1) + '%');
const bad = rows.filter(x => !x.ok);
console.log('仍不可炼 ' + bad.length);
bad.slice(0, 15).forEach(x => console.log('  ' + x.n + '(' + x.T + ') eff=' + x.eff + ' L=' + x.L + ' 组合=' + (x.combo || []).join('+') + ' :: ' + String(x.reason).slice(0, 50)));