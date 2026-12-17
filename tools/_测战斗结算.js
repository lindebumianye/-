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
  { gu: '大力蛊', zhuan: 2 }, { gu: '蛮力天牛蛊', zhuan: 1 }, { gu: '龙丸蛐蛐蛊', zhuan: 1 },
  { gu: '黄骆天牛蛊', zhuan: 1 }, { gu: '白豕蛊', zhuan: 1 }, { gu: '水光蛊', zhuan: 1 },
  { gu: '一气金光虫', zhuan: 1 }, { gu: '金光虫', zhuan: 1 }, { gu: '铜皮蛊', zhuan: 1 },
  { gu: '肥甲虫', zhuan: 1 }, { gu: '兽皮蛊', zhuan: 1 }, { gu: '火衣蛊', zhuan: 1 },
  { gu: '灵涎蛊', zhuan: 1 }, { gu: '一星半点蛊', zhuan: 1 }, { gu: '焦雷豆母蛊', zhuan: 3 },
  { gu: '月霓裳', zhuan: 2 }, { gu: '爱别离', zhuan: 2 }, { gu: '驭犬蛊', zhuan: 1 }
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
  const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 0 };
  let out;
  try {
    out = E.resolvePlayerAction(ctx, [c.gu], false, false);
  } catch (e) {
    console.log('✗ ' + c.gu + ' 结算抛错: ' + e.message);
    bad++; continue;
  }
  const ok = (out.logs || []).length > 0;
  const line = (out.logs || []).slice(0, 3).join(' / ');
  console.log((ok ? '✓' : '✗') + ' ' + c.gu.padEnd(8) + ' → ' + line);
  if (!ok) bad++;
}
console.log('\n失败 ' + bad + ' / ' + cases.length);