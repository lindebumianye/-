// 验证真元标准：本转 13~15 次 / 越一转 2~5 次 / 越两转放不出
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

const ZY = { 1: 500, 2: 1100, 3: 2420, 4: 5324, 5: 11713, 6: 25768, 7: 56690, 8: 124718 };
const C = { 1: 36, 2: 79, 3: 173, 4: 380, 5: 837, 6: 1841, 7: 4049, 8: 8908 };

function mkFoe() {
  return { name: '木桩', hp: 1e12, max: 1e12, atk: 0, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true, profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob' };
}
function mkMe(hp) {
  return { me: true, name: '我', hp, max: hp, atk: 100, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
}

// 找每转一个代表蛊（真元 = 标准值、无 consume）
const sample = {};
for (const nm in E.GU_BATTLE.gu) {
  const g = E.GU_BATTLE.gu[nm];
  const z = g.转数;
  if (!C[z] || sample[z]) continue;
  if ((g.effects || []).some(e => e.type === 'consume')) continue;
  if (g.真元 !== C[z]) continue;
  sample[z] = nm;
}
console.log('代表蛊：' + JSON.stringify(sample) + '\n');

function castsAt(pRank, guName) {
  const g = E.GU_BATTLE.gu[guName];
  const base = g.真元;
  const over = g.转数 > pRank ? 1 + (g.转数 - pRank) : 1;
  const cost = base * over;
  if (!cost) return Infinity;
  return Math.floor(ZY[pRank] / cost);
}

let ok = 0, bad = 0;
const rows = [];
for (let p = 1; p <= 8; p++) {
  const row = { 玩家: p + '转', 真元: ZY[p] };
  for (const d of [0, 1, 2]) {
    const z = p + d;
    if (!sample[z]) continue;
    const n = castsAt(p, sample[z]);
    row[(d === 0 ? '本转' : '越' + d + '转') + '(' + z + '转:' + sample[z] + ')'] = n === Infinity ? '∞' : n;
  }
  rows.push(row);
}
console.table(rows);

console.log('\n判定：');
for (let p = 1; p <= 7; p++) {
  const own = sample[p] ? castsAt(p, sample[p]) : null;
  const up1 = sample[p + 1] ? castsAt(p, sample[p + 1]) : null;
  const up2 = sample[p + 2] ? castsAt(p, sample[p + 2]) : null;
  const c1 = own == null || (own >= 13 && own <= 15);
  const c2 = up1 == null || (up1 >= 2 && up1 <= 5);
  const c3 = up2 == null || up2 === 0;
  const good = c1 && c2 && c3;
  if (good) ok++; else bad++;
  console.log((good ? '✓' : '✗') + ' ' + p + '转：本转 ' + own + ' 次 / 越一转 ' + up1 + ' 次 / 越两转 ' + up2 + ' 次');
}
console.log('\n通过 ' + ok + ' / 失败 ' + bad);

// 直接用引擎跑一次，确认日志
console.log('\n=== 引擎实测：1 转玩家放 2 转蛊 ===');
const me = mkMe(5000), foe = mkFoe();
const player = { zhuan: 1, zhenyuan: 500, zhenyuanMax: 500, cooldowns: {}, buffs: {}, hots: {},
  equipped: [sample[2]], dmgMul: 1, hp: 5000, hpMax: 5000, wineUntilDays: 0 };
const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 1 };
const out = E.resolvePlayerAction(ctx, [sample[2]], false, false);
console.log('真元 500 → ' + player.zhenyuan + '（消耗 ' + (500 - player.zhenyuan) + '）');
console.log('日志: ' + (out.logs || []).slice(0, 2).join(' / '));