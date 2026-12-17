// 测收尾 6 条：熊力蛊 / 三气仙蛊 / 黑豕蛊（装备被动）/ 青丝蛊
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

function mkFoe(name, hp, atk) {
  return { name, hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true,
    profile: { 名称: name }, tier: 'normal', kind: 'mob' };
}
function mkUnit(me, name, hp, atk) {
  return { me, name, hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
}

const cases = [
  { gu: '熊力蛊', zhuan: 1, want: /力量/ },
  { gu: '天气仙蛊', zhuan: 8, want: /200,000|200000|气道/ },
  { gu: '地气仙蛊', zhuan: 8, want: /250,000|250000|护盾/ },
  { gu: '人气仙蛊', zhuan: 8, want: /120,000|120000|全属性|恢复/ },
  { gu: '青丝蛊', zhuan: 1, want: /速度|命中/ }
];

let bad = 0;
for (const c of cases) {
  const me = mkUnit(true, '我', 5000, 100);
  const foe = mkFoe('野猪', 8000, 50);
  const player = {
    zhuan: c.zhuan, xiao: 0, zhenyuan: 9999, zhenyuanMax: 9999,
    equipped: [c.gu], cooldowns: {}, buffs: {}, hots: {},
    dmgMul: 1, hp: 5000, hpMax: 5000, wineUntilDays: 0
  };
  const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 1 };
  let out;
  try {
    out = E.resolvePlayerAction(ctx, [c.gu], false, false);
  } catch (e) {
    console.log('✗ ' + c.gu + ' 抛错: ' + e.message); bad++; continue;
  }
  const logs = (out.logs || []).join(' / ');
  const hit = c.want.test(logs);
  console.log((hit ? '✓' : '✗') + ' ' + c.gu.padEnd(8) + ' → ' + logs.slice(0, 160));
  console.log('    敌HP ' + foe.hp + ' 护盾' + foe.shield + ' | 我HP ' + me.hp + ' 护盾' + me.shield + ' 力量' + me.atk);
  if (!hit) bad++;
}

console.log('\n【黑豕蛊】装备被动（假装已装备 5 游戏天）');
const eq = E.equipPassiveOf(['黑豕蛊'], 8, { 黑豕蛊: 3 });
console.log('   ', JSON.stringify(eq));
console.log('\n失败 ' + bad + ' / ' + cases.length);