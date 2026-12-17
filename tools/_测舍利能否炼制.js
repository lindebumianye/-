// 验证：舍利蛊在「自由合炼(mode=create)」与「定向合炼(mode=refine)」两条路上是否会被产出
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const CRAFT = rd('server/自创蛊_运行时.json');
const MATS = CRAFT.材料 || {}, PROTOS = CRAFT.原型 || {};
const P = Object.values(PROTOS);
const SARI = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'];

const normE = e => String(e == null ? '' : e).replace(/道$/, '');
function itemsOf(list) { return list.map(n => ({ 名称: n, 数量: 1 })); }
function poolOf(names) {
  const out = {};
  for (const n of names) if (MATS[n]) out[n] = MATS[n];
  return out;
}

console.log('=== A. 定向合炼：给舍利蛊喂最优材料，看能否过闸 ===');
for (const s of SARI) {
  const proto = PROTOS[s];
  if (!proto) { console.log('  ' + s + ' 无原型'); continue; }
  const need = (proto['必需元素'] || []).map(normE).filter(e => e && e !== '通用');
  const all = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
  const sc = m => need.reduce((a, e) => a + Number((m.E || {})[e] || 0), 0);
  let cand = all.map(m => ({ m, s: sc(m) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || Number(b.m.T) - Number(a.m.T));
  if (cand.length < 3) cand = all.map(m => ({ m, s: 0 }));
  const names = cand.slice(0, 8).map(x => x.m.名称);
  const tries = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) for (let k = j + 1; k < names.length; k++) tries.push([names[i], names[j], names[k]]);
  names.slice(0, 3).forEach(n => tries.push([n, n, n]));
  let ok = null, near = null;
  for (const t of tries) {
    const r = G.refineVectorCheck(itemsOf(t), proto, MATS, {}, { random: () => 0.5 });
    if (r['可自由合炼']) { ok = { t, eff: r['有效匹配度'], L: (r['转数闸'] || {}).L }; break; }
    if (!near) near = { t, reason: r['原因'], eff: r['有效匹配度'] };
  }
  console.log('  ' + s + '(T' + proto.T + ',必需' + JSON.stringify(proto['必需元素']) + ') => ' +
    (ok ? '可炼！' + ok.t.join('+') + ' eff=' + ok.eff + ' L=' + ok.L : '不可炼：' + (near ? near.reason : '无')));
}

console.log('\n=== B. 自由合炼(mode=create)：人道/金道料投进去，结果是否落到舍利蛊 ===');
function freeCraft(matNames) {
  const used = itemsOf(matNames);
  const pool = poolOf(matNames);
  const hits = {};
  for (let n = 0; n < 40; n++) {
    const r = G.createGu(used, pool, P, null, { random: () => (n % 40) / 40 }, true);
    const nm = r && (r.名称 || (r.蛊 && r.蛊.名称) || r.结果);
    if (nm) hits[nm] = (hits[nm] || 0) + 1;
  }
  return hits;
}
const ren = Object.values(MATS).filter(m => m && m.F != null && (normE(m['主元素']) === '人' || (m.E || {})['人'])).sort((a, b) => Number(b.T) - Number(a.T)).slice(0, 6).map(m => m.名称);
for (const combo of [ren.slice(0, 3), ren.slice(0, 1).concat([ren[0], ren[0]]), ['归元涎', '归元涎', '归元涎']]) {
  const c = combo.filter(Boolean);
  if (c.length < 3) continue;
  const h = freeCraft(c);
  const sari = Object.keys(h).filter(k => /舍利/.test(k));
  console.log('  投 ' + c.join('+') + ' → 结果分布 ' + JSON.stringify(h) + (sari.length ? '  ★出现舍利：' + sari.join('、') : ''));
}

console.log('\n=== C. 服务端 mode=create 的候选池里舍利原型是否在列 ===');
console.log('  CRAFT_PROTOS 总数 = ' + P.length + '，其中舍利系 = ' + P.filter(p => /舍利/.test(p.名称 || '')).map(p => p.名称).join('、'));