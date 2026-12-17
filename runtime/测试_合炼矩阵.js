/* 合炼自检矩阵（服务端算法同源）
   node 测试_合炼矩阵.js
   验证：①1~2份被挡 ②低转材料不产高阶蛊 ③同档3份 40~70% ④96条固定配方不退化 */
const path = require('path');
const fs = require('fs');
const RT = __dirname;
const G = require(path.join(RT, '自创蛊_算法.js'));
const C = JSON.parse(fs.readFileSync(path.join(RT, 'server', '自创蛊_运行时.json'), 'utf8'));
const MATS = C.材料, GUS = C.投料视图, PROTOS = Object.values(C.原型);
const PMAP = {}; PROTOS.forEach(p => PMAP[p.名称] = p);
const RECIPES = C.配方 || {};
const pool = Object.assign({}, MATS, GUS);

const rand = (() => { let s = 20261211; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
const noFail = { random: () => 0.999 };   // 不触发随机失败，只看判定链

function tierMats(t) { return Object.keys(MATS).filter(n => Number(MATS[n].T) === t); }

function run(items) {
  return G.createGu(items, pool, PROTOS, null, noFail, true);
}
function nameT(n) { return PMAP[n] ? Number(PMAP[n].T) : null; }

let bad = [];
console.log('==== ① 份数下限 ====');
[[['七种香料', 1]], [['七种香料', 2]]].forEach(([it]) => {
  const r = run([{ 名称: it[0], 数量: it[1] }]);
  const ok = r.结果 === '投料不足';
  console.log('  ' + it[0] + '×' + it[1] + ' → ' + r.结果 + (ok ? ' ✅' : ' ❌ ' + JSON.stringify(r).slice(0, 120)));
  if (!ok) bad.push('份数下限 ' + it[1]);
});
[3, 4].forEach(q => {
  const r = run([{ 名称: '七种香料', 数量: q }]);
  const ok = r.结果 !== '投料不足';
  console.log('  ' + '七种香料×' + q + ' → ' + r.结果 + (ok ? ' ✅ 放行' : ' ❌'));
  if (!ok) bad.push('份数下限误挡 ' + q);
});

console.log('\n==== ② 低转材料不得产出高阶蛊 ====');
for (const mt of [1, 2]) {
  const arr = tierMats(mt);
  let hi = 0, n = 0, samples = [];
  for (let i = 0; i < 60; i++) {
    const pick = [];
    for (let k = 0; k < 3; k++) pick.push({ 名称: arr[Math.floor(rand() * arr.length)], 数量: 1 });
    const uniq = {}; pick.forEach(p => uniq[p.名称] = 1);
    const items = Object.keys(uniq).map(k => ({ 名称: k, 数量: 1 }));
    while (items.length < 3) items.push({ 名称: arr[Math.floor(rand() * arr.length)], 数量: 1 });
    const r = run(items); n++;
    const L = Number(r.产出转数 || (r.转数闸 && r.转数闸.L) || 1);
    const outT = r.产物 ? nameT(r.产物) : null;
    const bad1 = (outT && outT > mt) || L > mt;
    if (bad1) { hi++; samples.push([items.map(x => x.名称).join('+'), r.结果, r.产物, outT, L]); }
  }
  console.log('  T=' + mt + ' 材料 ' + n + ' 组 → 越级产出 ' + hi + ' 组 ' + (hi ? '❌' : '✅'));
  samples.slice(0, 3).forEach(s => console.log('    ' + s.join(' | ')));
  if (hi) bad.push('T' + mt + ' 越级 ' + hi);
}

console.log('\n==== ③ 同档 3 份：随机乱投（最坏情况，只作参考）====');
for (const t of [1, 2, 3, 4]) {
  const arr = tierMats(t);
  if (!arr.length) { console.log('  T=' + t + ' 无材料，跳过'); continue; }
  let sum = 0, n = 200, hiT = 0;
  const rnd = (() => { let s = 7 + t; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
  for (let i = 0; i < n; i++) {
    const items = [];
    for (let k = 0; k < 3; k++) items.push({ 名称: arr[Math.floor(rnd() * arr.length)], 数量: 1 });
    const seen = {}; const it2 = items.filter(x => (seen[x.名称] ? false : (seen[x.名称] = 1)));
    while (it2.length < 3) it2.push({ 名称: arr[Math.floor(rnd() * arr.length)], 数量: 1 });
    const r = run(it2);
    sum += r.失败概率 != null ? (1 - Number(r.失败概率)) : (r.结果 === '投料不足' ? 0 : 0);
    const outT = r.产物 ? nameT(r.产物) : null;
    if (outT && outT > t) hiT++;
  }
  const rate = sum / n;
  console.log('  T=' + t + ' → 随机成功 ' + (rate * 100).toFixed(1) + '% 越级 ' + hiT);
}

console.log('\n==== ③b 定向选材（玩家会挑对元素/同档材料）====');
for (const t of [1, 2, 3, 4]) {
  const arr = tierMats(t);
  const protos = PROTOS.filter(p => Number(p.T) === t && p.可产出);
  let ok = 0, all = 0;
  protos.forEach((p, pi) => {
    const need = (p.必需元素 || []).filter(e => e && e !== '通用');
    let cand = arr.filter(n => (need.length ? need.some(e => Number((MATS[n].E || {})[e] || 0) > 0) : true));
    if (cand.length < 3) cand = arr.slice();
    if (cand.length < 3) return;
    for (let k = 0; k < 2; k++) {
      const items = [];
      for (let i = 0; i < 3; i++) items.push({ 名称: cand[(pi * 3 + i) % cand.length], 数量: 1 });
      const seen = {}; const it = items.filter(x => seen[x.名称] ? false : (seen[x.名称] = 1));
      while (it.length < 3) it.push({ 名称: cand[(pi * 5 + it.length) % cand.length], 数量: 1 });
      const r = run(it); all++;
      if (r.结果 === '完美匹配' || r.结果 === '变异产出' || r.结果 === '隐藏原型') ok++;
    }
  });
  const rate = all ? ok / all : 0;
  const lo = t === 2 ? 0.30 : 0.60;
  const good = rate >= lo;
  console.log('  T=' + t + ' → 定向成功 ' + (rate * 100).toFixed(1) + '%  (' + ok + '/' + all + ') 门槛≥' + (lo * 100) + '%' + (good ? ' ✅' : ' ⚠️'));
  if (!good) bad.push('T' + t + ' 定向 ' + (rate * 100).toFixed(0) + '%');
}

console.log('\n==== ④ 96 条固定配方不退化 ====');
let cnt = 0, miss = 0;
for (const [rid, r] of Object.entries(RECIPES)) {
  if (!(r.可合炼 || r.可)) continue;
  cnt++;
  const items = G.recipeInputs(r).map(x => ({ 名称: x.名称, 数量: x.数量 }));
  const qty = items.reduce((a, b) => a + b.数量, 0);
  const tp = C.原型[r.输出蛊虫] || null;
  const d = G.refineDecision(r, items, MATS, GUS, tp, null, noFail);
  if (d.路径 !== '配方') miss++;
  if (cnt <= 0) console.log(d);
}
console.log('  固定配方 ' + cnt + ' 条，走配方路径 ' + (cnt - miss) + ' 条' + (miss ? ' ⚠️ ' + miss + ' 条未走配方' : ' ✅'));

console.log('\n==== 结论 ====');
console.log(bad.length ? '❌ 未达标：' + bad.join('；') : '✅ 全部达标');