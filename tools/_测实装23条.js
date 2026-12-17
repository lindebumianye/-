// 验收：Z 批 17 条实装 + AA 批 6 条功能蛊转战斗 + 净水/酒阵补 heal
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

function run(gu, opt) {
  opt = opt || {};
  const g = E.GU_BATTLE.gu[gu];
  if (!g) return { miss: true };
  const me = { me: true, name: '我', id: 'me', hp: opt.hp || 5000, max: opt.max || 20000, atk: 100, speed: 10,
    shield: 0, evade: 0, hit: 0, reduce: 0, '减伤': 0, damageReduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
  const foe = { name: '木桩', hp: 60000, max: 60000, atk: 50, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, '减伤': 0, damageReduce: 0, mods: [], traits: [], statuses: {}, turnNo: 0,
    isFoe: true, live: true, profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob', id: 'f1' };
  const foe2 = opt.two ? { name: '木桩二', hp: 60000, max: 60000, atk: 50, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, '减伤': 0, damageReduce: 0, mods: [], traits: [], statuses: {}, turnNo: 0,
    isFoe: true, live: true, profile: { 名称: '木桩二' }, tier: 'normal', kind: 'mob', id: 'f2' } : null;
  const units = foe2 ? [me, foe, foe2] : [me, foe];
  const player = { zhuan: g['转数'], xiao: 0, zhenyuan: 999999, zhenyuanMax: 999999,
    equipped: [gu], cooldowns: {}, buffs: {}, hots: {}, dmgMul: 1, hp: me.hp, hpMax: me.max, wineUntilDays: 0 };
  const ctx = { units, player, worldDays: 1, rng: () => 0.5, target: 0 };
  const out = E.resolvePlayerAction(ctx, [gu], false, false);
  return { me, foe, foe2, player, logs: out.logs || [], g };
}
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; } else { fail++; console.log('  ✗ ' + n + (d ? '  ' + d : '')); } };

// Z 批 17 条：[名, 期望伤害下限, 是否群体, 期望状态]
const Z = [
  ['三步芳草蛊', 124, false, [['中毒', 1]]], ['血瑰蛊', 124, false, []], ['镇魔铁索蛊', 124, false, []],
  ['松针蛊', 950, true, [['中毒', 1]]], ['豪夺蛊', 950, false, []], ['定星蛊', 9500, false, []],
  ['马到成功蛊', 2850, false, []], ['乐山乐水蛊', 2850, false, []], ['合魂蛊', 2850, false, []],
  ['呕心婴泣蛊', 2850, false, []], ['将魂蛊', 2850, false, []], ['怨魂蛊', 2850, false, []],
  ['蒙尘蛊', 2850, false, []], ['虎吼蛊', 2850, false, []], ['诗魂蛊', 2850, false, []],
  ['紫烟蝉', 9500, false, [['灼烧', 2]]], ['通天蛊', 9500, false, []]
];
console.log('【Z 批 17 条实装】');
const V = nm => (E.GU_BATTLE.gu[nm].effects || []).filter(f => f.type === 'damage').reduce((a, f) => a + f.value, 0);
for (const [nm, base, aoe, sts] of Z) {
  const r = run(nm, aoe ? { two: true } : {});
  if (r.miss) { chk(nm, false, 'engine 无此条'); continue; }
  const real = 60000 - r.foe.hp;
  chk(nm + ' 结算', r.logs.length > 0 && real >= V(nm) * 0.9, '实伤=' + real + ' / 表值=' + V(nm));
  for (const [s, L] of sts) chk(nm + ' ' + s + ' ' + L + ' 层', E.statusLayers(r.foe, s) === L, 'layers=' + E.statusLayers(r.foe, s));
  if (aoe) chk(nm + ' 群体', r.foe2.hp < 60000, '二敌剩=' + (60000 - r.foe2.hp));
}

console.log('\n【AA 批 6 条功能蛊转战斗】');
for (const [nm, base, aoe, sts] of [
  ['血芳蛊', 240, false, [['中毒', 1]]], ['泽魂蛊', 2850, false, [['封印', 1]]],
  ['冰炭栅蛊', 950, false, [['冻结', 1], ['灼烧', 1]]], ['风酒吼蛊', 950, true, [['沉默', 1]]],
  ['星泽魂蛊', 9500, false, [['封印', 1]]], ['醉月蛊', 8000, true, [['睡眠', 1]]]]) {
  const r = run(nm, aoe ? { two: true } : {});
  if (r.miss) { chk(nm, false, 'engine 无此条'); continue; }
  const real = 60000 - r.foe.hp;
  chk(nm + ' 结算', r.logs.length > 0 && real >= V(nm) * 0.9, '实伤=' + real + ' / 表值=' + V(nm));
  for (const [s, L] of sts) chk(nm + ' ' + s + ' ' + L + ' 层', E.statusLayers(r.foe, s) === L, 'layers=' + E.statusLayers(r.foe, s));
}

console.log('\n【净水 / 酒阵 回血】');
for (const nm of ['净水蛊', '酒阵蛊']) {
  const r = run(nm, { hp: 1000, max: 20000 });
  chk(nm + ' 回血', r.me.hp > 1000, 'hp=' + r.me.hp);
}

console.log('\n【图鉴 effects 与 engine 一致】');
{
  const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
  const idx = {}; cx.forEach(x => idx[x['名称']] = x);
  let bad = [];
  for (const nm in E.GU_BATTLE.gu) {
    const x = idx[nm]; if (!x) continue;
    if (JSON.stringify(x['effects'] || []) !== JSON.stringify(E.GU_BATTLE.gu[nm].effects || [])) bad.push(nm);
  }
  chk('全库一致', bad.length === 0, bad.slice(0, 8).join('、'));
}
console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);