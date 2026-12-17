// 验证 2026-12-14 修正后的比例：真元池 / 蛊消耗 / 跨转伤害占比
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

console.log('=== ① 真元池（空窍五成）===');
const ZY = {};
for (let z = 1; z <= 8; z++) {
  const st = E.levelStats(z, 0);
  ZY[z] = Math.round(st.qiaoCap * 0.5);
  console.log('  ' + z + ' 转：空窍 ' + st.qiaoCap + ' → 真元 ' + ZY[z]);
}

console.log('\n=== ② 蛊消耗与可放次数 ===');
const C = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200, 6: 50000, 7: 210000, 8: 900000 };
const rows = [];
for (let p = 1; p <= 8; p++) {
  const r = { 玩家: p + '转', 真元: ZY[p] };
  for (const d of [0, 1, 2]) {
    const z = p + d;
    if (!C[z]) continue;
    r[(d === 0 ? '本转' : '越' + d + '转') + '(' + z + '转:' + C[z] + ')'] = Math.floor(ZY[p] / C[z]);
  }
  rows.push(r);
}
console.table(rows);

console.log('\n=== ③ 跨转伤害占比（引擎真实结算）===');
function hpOf(z) { return E.levelStats(z, 0).hpMax; }
function mkFoe(hp) {
  return { name: '木桩', hp, max: hp, atk: 0, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true, profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob' };
}
function mkMe(hp) {
  return { me: true, name: '我', hp, max: hp, atk: 100, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
}
function pureDamageGu(z) {
  // 找该转一个只有 damage、无其它机制的蛊
  let best = null;
  for (const nm in E.GU_BATTLE.gu) {
    const g = E.GU_BATTLE.gu[nm];
    if (g.转数 !== z) continue;
    const eff = (g.effects || []).filter(e => e && e.type !== 'flavor');
    if (eff.length !== 1 || eff[0].type !== 'damage') continue;
    if (!best) best = nm;
  }
  return best;
}
for (const [atkZ, tag] of [[1, '一转蛊'], [2, '二转蛊'], [3, '三转蛊']]) {
  const nm = pureDamageGu(atkZ);
  if (!nm) { console.log('  ' + tag + '：无纯伤害样本'); continue; }
  const g = E.GU_BATTLE.gu[nm];
  const dmg = (g.effects[0].value || 0) * (g.effects[0].count || 1);
  const line = [tag + ' ' + nm + '（' + dmg + ' 伤害）'];
  for (const pz of [1, 2, 3]) {
    const hp = hpOf(pz);
    line.push(pz + '转(' + hp + '血) ' + Math.round(dmg / hp * 100) + '%');
  }
  console.log('  ' + line.join(' → '));
}

console.log('\n=== ④ 锚点判定 ===');
const d1 = E.GU_BATTLE.gu[pureDamageGu(1)].effects[0].value;
const d2 = E.GU_BATTLE.gu[pureDamageGu(2)].effects[0].value;
const d3 = E.GU_BATTLE.gu[pureDamageGu(3)].effects[0].value;
const hp1 = hpOf(1), hp2 = hpOf(2);
const checks = [
  ['二转蛊打一转玩家 ≈80%', Math.round(d2 / hp1 * 100), 80, Math.abs(d2 / hp1 * 100 - 80) <= 8],
  ['三转蛊秒杀一转玩家', Math.round(d3 / hp1 * 100) + '%', '>100', d3 > hp1],
  ['一转蛊打二转玩家 ≈15%', Math.round(d1 / hp2 * 100), 15, Math.abs(d1 / hp2 * 100 - 15) <= 4],
  ['二转玩家放二转蛊 ≈12 次', Math.floor(ZY[2] / C[2]), 12, Math.abs(Math.floor(ZY[2] / C[2]) - 12) <= 1],
  ['一转玩家放二转蛊 ≈3 次', Math.floor(ZY[1] / C[2]), 3, Math.floor(ZY[1] / C[2]) === 3],
  ['三转玩家放三转蛊 ≈11 次', Math.floor(ZY[3] / C[3]), 11, Math.abs(Math.floor(ZY[3] / C[3]) - 11) <= 2],
  ['二转玩家放一转蛊 ≈60 次', Math.floor(ZY[2] / C[1]), 60, Math.abs(Math.floor(ZY[2] / C[1]) - 60) <= 6],
  ['一转玩家放不了三转蛊', Math.floor(ZY[1] / C[3]), 0, Math.floor(ZY[1] / C[3]) === 0]
];
let ok = 0;
for (const [name, got, want, pass] of checks) {
  console.log((pass ? '✓' : '✗') + ' ' + name.padEnd(28) + ' 实得 ' + got + ' / 期望 ' + want);
  if (pass) ok++;
}
console.log('\n通过 ' + ok + '/' + checks.length);
