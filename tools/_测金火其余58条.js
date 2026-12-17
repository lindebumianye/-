// 验收：金道 11 + 火道 7 + 其余 40（第 4、5 批）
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
  const me = { me: true, name: '我', id: 'me', hp: opt.hp || 5000, max: opt.max || 20000, atk: 100, speed: 10,
    shield: 0, evade: 0, hit: 0, reduce: 0, '减伤': 0, damageReduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
  const foe = { name: '木桩', hp: 60000, max: 60000, atk: 50, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, '减伤': opt.reduce || 0, damageReduce: opt.reduce || 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true,
    profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob', id: 'f1' };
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
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? '  ' + d : '')); } };

const ALL = ['金针蛊', '刀光蛊', '刀气蛊', '剑影蛊', '剑气蛊', '多重剑影蛊', '金龙蛊', '万箭穿心蛊', '剑鞘蛊', '铁柜蛊', '铁钩银划蛊',
  '油龙蛊', '火人蛊', '火爪蛊', '火龙蛊', '五窍火塔蛊', '火冒三丈蛊', '火蛟蛊',
  '伤风蛊', '风花蛊', '龙卷蛊', '追风蛊', '月痕蛊', '月芒蛊', '月影蛊', '月旋蛊', '血影', '血手印', '血月蛊', '血月凝蛊',
  '魂爆蛊', '百鬼夜行蛊', '潜魂兽衣蛊', '破釜沉舟蛊', '金刚怒目蛊', '闭门蛊', '闪光蛊', '小光蛊', '曝光蛊',
  '毒针蛊', '毒蝎蛊', '骨枪蛊', '螺旋骨枪蛊', '青藤蛊', '石窍蛊', '霜箭蛊', '镇岳甲蛊', '影殇蛊', '叠影蛊',
  '偷袭蛊', '星河蛊', '星念蛊', '鬼叫蛊', '雷锤蛊', '水箭蛊', '泉蛋蛊'];
console.log('【基础】' + ALL.length + ' 条都能结算');
for (const nm of ALL) { const r = run(nm); chk(nm, r.logs.length > 0, (r.logs[0] || '').slice(0, 46)); }

console.log('\n【金道 破防/群体】');
{
  const a = run('剑鞘蛊', { reduce: 0.5 });
  chk('剑鞘蛊 破防 30%（实伤应约为表值 65%，高于无破防的 50%）', (60000 - a.foe.hp) > (E.GU_BATTLE.gu['剑鞘蛊'].effects.filter(f=>f.type==='damage')[0].value) * 0.6 && (60000 - a.foe.hp) < (E.GU_BATTLE.gu['剑鞘蛊'].effects.filter(f=>f.type==='damage')[0].value) * 0.7, '实伤=' + (60000 - a.foe.hp) + ' / 表值=' + E.GU_BATTLE.gu['剑鞘蛊'].effects.filter(f=>f.type==='damage')[0].value);
  const b = run('刀气蛊', { two: true });
  chk('刀气蛊 群体', b.foe2.hp < 60000, '二敌剩=' + b.foe2.hp);
  const c = run('万箭穿心蛊', { two: true });
  chk('万箭穿心 伤害 + 2 层中毒', (60000 - c.foe.hp) === (E.GU_BATTLE.gu['万箭穿心蛊'].effects.filter(f=>f.type==='damage')[0].value + 2 * 1200), '实伤=' + (60000 - c.foe.hp));
  chk('万箭穿心 带毒', E.statusLayers(c.foe, '中毒') === 2, 'layers=' + E.statusLayers(c.foe, '中毒'));
}

console.log('\n【火道 灼烧分层】');
{
  const V = nm => (E.GU_BATTLE.gu[nm].effects || []).filter(f => f.type === 'damage').reduce((a, f) => a + f.value, 0);
  const cases = [['火爪蛊', 2, true], ['火龙蛊', 3, false], ['五窍火塔蛊', 5, false], ['油龙蛊', 1, false]];
  for (const [nm, layers, aoe] of cases) {
    const r = run(nm, aoe ? { two: true } : {});
    chk(nm + ' 灼烧 ' + layers + ' 层', E.statusLayers(r.foe, '灼烧') === layers, 'layers=' + E.statusLayers(r.foe, '灼烧'));
    // DOT 现按目标最大生命 2%/层：木桩 60000 → 1200/层
    chk(nm + ' 伤害 ' + V(nm) + ' + 灼烧 ' + (layers * 1200), (60000 - r.foe.hp) === V(nm) + layers * 1200, '实伤=' + (60000 - r.foe.hp));
  }
  const h = run('火冒三丈蛊');
  chk('火冒三丈 自身伤害 +20%', Math.abs((h.player.dmgMul || 1) - 1.2) < 1e-6, 'dmgMul=' + h.player.dmgMul);
}

console.log('\n【血道 吸血 / 其余新增】');
{
  const V = nm => (E.GU_BATTLE.gu[nm].effects || []).filter(f => f.type === 'damage').reduce((a, f) => a + f.value, 0);
  const a = run('血影', { hp: 2000, max: 20000 });
  chk('血影 吸血回血', a.me.hp > 2000, 'hp=' + a.me.hp);
  const b = run('追风蛊');
  chk('追风蛊 速度 +20', (b.me.speed || 0) > 25, 'speed=' + b.me.speed);
  const c = run('影殇蛊');
  chk('影殇蛊 闪避', (c.me.evade || 0) > 0, 'evade=' + c.me.evade);
  const d = run('镇岳甲蛊');
  chk('镇岳甲 护盾', (d.me.shield || 0) >= 1500, 'shield=' + d.me.shield);
  const e = run('偷袭蛊', { reduce: 0.5 });
  chk('偷袭蛊 破防 30%（实伤应 > 表值一半）', (60000 - e.foe.hp) > V('偷袭蛊') * 0.5, '实伤=' + (60000 - e.foe.hp) + ' / 表值=' + V('偷袭蛊'));
  const f = run('闭门蛊');
  chk('闭门蛊 护盾', (f.me.shield || 0) >= 2000, 'shield=' + f.me.shield);
  const h = run('霜箭蛊');
  chk('霜箭蛊 减速', (h.foe.speed || 0) < 10, 'speed=' + h.foe.speed);
}

console.log('\n【模板句清零 + LEGACY 未破】');
{
  const codex = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
  const TPL = /^(对敌方(单体|全体)?造成|造成)\s*[\d,]+\s*点伤害/;
  const left = codex['蛊虫'].filter(x => TPL.test(String(x['机制陈述'] || '')));
  chk('没有模板句残留', left.length === 0, left.map(x => x['名称']).join('、') || '0 条');
  const m = run('月光蛊'); chk('月光蛊 仍走老分支', m.logs.some(l => /月光蛊/.test(l)), m.logs[0]);
  const x = run('溪流蛊'); chk('溪流蛊 仍走老分支', x.logs.some(l => /潮湿/.test(l)), x.logs[0]);
}
console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);