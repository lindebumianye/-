/* runtime/测试_v0414_蛊机制.js —— v0.4.14 专项：18 条新机制 / 舍利五档 / 权威名单收敛 */
'use strict';
const E = require('./engine.js');
const Q = E.GU_EQUIP, S = E.GU_SKILLS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  PASS ' + m); } else { fail++; console.log('  FAIL ' + m); } };

console.log('== ① 18 条机制全部落地 ==');
const M18 = {
  '三步芳草蛊': 'move_regen', '血瑰蛊': 'use_once', '一心两用蛊': 'rule_cast',
  '一心多用蛊': 'refine_bonus', '归元引蛊': 'battle_turn', '火眼蛊': 'equip_passive',
  '灵光一现蛊': 'refine_bonus', '生生不息蛊': 'battle_turn', '追烟蛊': 'equip_passive',
  '丹火蛊': 'refine_bonus', '白豕蛊': 'equip_passive', '黑豕蛊': 'equip_passive',
  '毒花蛊': 'battle_skill', '青丝蛊': 'battle_skill', '水牢蛊': 'battle_skill',
  '疗光蛊': 'battle_skill', '吞火蛊': 'battle_skill', '黄金舍利蛊': 'use_once',
};
for (const n in M18) {
  const q = Q[n];
  ok(q && q.状态 === 'landed' && q.通道 === M18[n], n + ' → ' + M18[n]);
}
ok(Object.values(Q).every(q => !(q.状态 === 'pending' && M18[q.名称])), '18 条里没有残留 pending');

console.log('== ② 5 只战斗蛊进 GU_SKILLS（转数/真元/冷却/效果）==');
const BAT = { '毒花蛊': [1, 50, 2], '青丝蛊': [1, 50, 4], '水牢蛊': [3, 70, 5], '疗光蛊': [3, 70, 3], '吞火蛊': [4, 90, 4] };
for (const n in BAT) {
  const g = S[n], [z, zy, cd] = BAT[n];
  ok(g && g.转数 === z && g.真元 === zy && g.冷却 === cd && (g.effects || []).length > 0,
    n + ' 转' + z + ' 真元' + zy + ' CD' + cd + ' effects=' + (g ? (g.effects || []).length : 0));
}
ok(S['毒花蛊'].effects[0].type === 'status' && S['毒花蛊'].effects[0].name === '中毒', '毒花蛊 = 中毒层数');
ok(S['水牢蛊'].effects[0].delta === -20 && S['水牢蛊'].effects[0].target === 'enemy', '水牢蛊 = 敌速度-20%');
ok(S['青丝蛊'].effects[0].target === 'enemy', '青丝蛊 = 敌速度下降');
ok(S['疗光蛊'].effects[0].type === 'heal_pct', '疗光蛊 = 治疗');
ok(S['吞火蛊'].effects[0].type === 'eat_burn', '吞火蛊 = 吞噬灼烧');

console.log('== ③ 舍利五档 ==');
const SARI = [['青铜舍利蛊', 1], ['赤铁舍利蛊', 2], ['白银舍利蛊', 3], ['黄金舍利蛊', 4], ['紫晶舍利蛊', 5]];
for (const [n, z] of SARI) {
  const q = Q[n];
  ok(q && q.通道 === 'use_once' && q.数值.限转 === z && q.数值.升阶 === 1, n + ' 限' + z + '转 升1小阶');
  ok(!S[n], n + ' 不从战斗条出（使用型）');
}
ok(SARI.length === 5, '五档齐全');
ok(E.refineCheck({ gu: {}, mats: {}, stones: 1e9, zhenyuan: 1e9, zhuan: 5 }, 'HL032').ok === false,
  'HL032 舍利合炼已禁 · ' + E.refineCheck({ gu: {}, mats: {}, stones: 1e9, zhenyuan: 1e9, zhuan: 5 }, 'HL032').reason);

console.log('== ④ 一心两用：施放上限 ==');
ok(E.castLimitOf({ equipped: [] }) === 1, '无该蛊 → 1 只');
ok(E.castLimitOf({ equipped: ['一心两用蛊'] }) === 2, '装备该蛊 → 2 只');
ok(E.castLimitOf({ equipped: ['一心两用蛊', '追烟蛊'] }) === 2, '多只混装仍为 2');

console.log('== ⑤ 装备被动：追烟(速度/闪避) 火眼(命中) ==');
const p1 = E.equipPassiveOf(['追烟蛊', '火眼蛊'], 100, {});
ok(p1.speed === 8, '追烟蛊 速度 +8');
ok(Math.abs(p1.dodge - 0.05) < 1e-9, '追烟蛊 闪避 +5%');
ok(p1.hit === 8, '火眼蛊 命中 +8%');

console.log('== ⑥ 白豕/黑豕：每游戏天成长 ==');
const g0 = E.equipPassiveOf(['白豕蛊'], 100, { '白豕蛊': 100 });
const g2 = E.equipPassiveOf(['白豕蛊'], 100, { '白豕蛊': 98 });
const g9 = E.equipPassiveOf(['白豕蛊'], 100, { '白豕蛊': 91 });
ok(g0.growAdd === 0, '装备当天 成长 0');
ok(g2.growAdd === 4, '装 2 天 成长 +4');
ok(g9.growAdd === 10, '装 9 天 封顶 +10');
ok(E.equipPassiveOf(['黑豕蛊'], 100, { '黑豕蛊': 97 }).growAdd === 6, '黑豕蛊 同规则');

console.log('== ⑦ 合炼加成与变异 ==');
const a1 = E.adventureOf({}, ['丹火蛊']);
ok(Math.abs(a1.refineBonus - 0.08) < 1e-9, '丹火蛊 合炼成功率 +8%');
const a2 = E.adventureOf({}, ['一心多用蛊', '灵光一现蛊']);
ok(Math.abs(a2.mutateBonus - 0.04) < 1e-9, '变异率合计 +4%（1% + 3%）');
ok(Math.abs(a2.mutateQuality - 0.2) < 1e-9, '变异品质 +0.2');

console.log('== ⑧ 舍利在空窍外不生效（只走 gu_use）==');
ok(Q['黄金舍利蛊'].通道 === 'use_once' && Q['黄金舍利蛊'].数值.升阶 === 1, '黄金舍利蛊 只能使用、+1 小阶');

console.log('== ⑨ 第 14 批：mark（标记增伤）与 split（分身分担）实装 ==');
function tRng(s) { var x = (s >>> 0) || 1; return function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }; }
function tMk(equip) {
  var profile = E.makeSecretProfile('花酒传承', 1, 30000);
  var me = { id: 'me', me: true, name: '我', hp: 9000, max: 9000, atk: 60, speed: 14 };
  var enemy = E.makeEnemy('boss', 30000, profile, 'e1');
  var player = { equipped: (equip || []).slice(), zhenyuan: 2000, zhenyuanMax: 2000, power: 60, dmgMul: 1, hit: 0,
    cooldowns: {}, buffs: {}, hots: {}, wet: 0, zyUpkeep: 0, level: 3, zhuan: 2, xiao: 1 };
  var ctx = { units: [me, enemy], player: player, target: 'e1', worldDays: 100, rng: tRng(12345), logs: [] };
  return { me: me, enemy: enemy, player: player, ctx: ctx };
}
var mA = tMk(['星辉叠影蛊']);
E.resolvePlayerAction(mA.ctx, ['星辉叠影蛊'], false, false);
ok(mA.enemy.marked === true, 'mark：目标被打上标记');
ok(Math.abs((mA.enemy.markedValue || 0) - 0.08) < 1e-9, 'mark：星辉叠影蛊数值 0.08 取自表数据 value');
var mT = tMk(['痕石蛊']);
E.resolvePlayerAction(mT.ctx, ['痕石蛊'], false, false);
ok(Math.abs((mT.enemy.markedValue || 0) - 0.05) < 1e-9,
  'mark：痕石蛊数值 0.05 取自表数据（机制陈述写明「受到伤害增加5%」）');
ok(E.statusLayers(mA.enemy, '标记') >= 1, 'mark：以状态层承载，回合结束可自然衰减');

function tPlainHit(withMark) {
  var r = tMk();
  if (withMark) { E.addStatus(r.enemy, '标记', 1, 3); r.enemy.markedValue = 0.08; }
  var hp0 = r.enemy.hp;
  E.resolvePlayerAction(r.ctx, [], true, false);
  return hp0 - r.enemy.hp;
}
var h0 = tPlainHit(false), h1 = tPlainHit(true);
ok(h1 > h0, 'mark：被标记目标受伤提高（' + h0 + ' → ' + h1 + '）');
ok(Math.abs(h1 / h0 - 1.08) < 0.06, 'mark：增幅约 8%（实测 ' + (h1 / h0).toFixed(3) + '）');

var mB = tMk(['幻影月蛊']);
E.resolvePlayerAction(mB.ctx, ['幻影月蛊'], false, false);
ok(Math.abs((mB.me.splitRatio || 0) - 0.5) < 1e-9, 'split：写入 splitRatio 0.5（实测 ' + (mB.me.splitRatio || 0) + '）');

function tEnemyHit(split) {
  var r = tMk();
  if (split) r.me.splitRatio = 0.5;
  var hp0 = r.me.hp, got = 0;
  for (var i = 0; i < 3 && got === 0; i++) { E.enemyTurn(r.ctx, r.enemy, r.ctx.rng); got = hp0 - r.me.hp; }
  return got;
}
var e0 = tEnemyHit(false), e1 = tEnemyHit(true);
ok(e1 > 0 && e1 < e0, 'split：分身分担后受伤下降（' + e0 + ' → ' + e1 + '）');
ok(Math.abs(e1 / e0 - 0.5) < 0.15, 'split：降幅约 50%（实测 ' + (e1 / e0).toFixed(3) + '）');

console.log('== ⑩ 第 15 批：命中/闪避（速度差派生，加法叠加）==');
const near = (a, b) => Math.abs(a - b) < 1e-9;
ok(near(E.hitRateOf({ speed: 10 }, { speed: 10 }), 0.95), '速度相等 → 命中 95%');
ok(near(E.hitRateOf({ speed: 13 }, { speed: 10 }), 0.96), '快 3 点 → 命中 96%');
ok(near(E.hitRateOf({ speed: 10 }, { speed: 13 }), 0.94), '慢 3 点 → 命中 94%（对方闪避 6%）');
ok(near(E.hitRateOf({ speed: 16 }, { speed: 10 }), 0.97), '快 6 点 → 命中 97%');
ok(near(E.hitRateOf({ speed: 11 }, { speed: 10 }), 0.95 + 1 / 300), '差 1 点 → 1/3 %');
ok(near(E.hitRateOf({ speed: 10, hit: 0.03 }, { speed: 10 }), 0.98),
  '命中加成加法叠加（速度相等 +3% → 98%，对方闪避 2%）');
ok(near(1 - E.hitRateOf({ speed: 10, hit: 0.03 }, { speed: 10 }), 0.02), '对应闪避 2%');
ok(near(E.hitRateOf({ speed: 10 }, { speed: 10, evade: 0.04 }), 0.91), '守方闪避加成直接减命中');
ok(near(E.hitRateOf({ speed: 10, hit: 0.03 }, { speed: 10, evade: 0.03 }), 0.95),
  '命中 +3% 与闪避 +3% 相互抵消（加成都是加法）');
ok(near(E.hitRateOf({ speed: 999 }, { speed: 10 }), 1), '命中上限 100%');
ok(near(E.hitRateOf({ speed: 10 }, { speed: 999 }), 0.1), '命中下限 10%（闪避上限 90%）');
ok(near(1 - E.hitRateOf({ speed: 10 }, { speed: 10, evade: 0.9 }), 0.9), '闪避封顶 90%');
ok(near(E.hitRateOf({ speed: 10 }, { speed: 10, evade: 0.2 }), 0.75), '闪避 20% → 命中 75%');

// 必中（true_hit）绕开闪避：星辉叠影蛊 打高闪避目标必掉血
function tHit(guName, dodge) {
  var r = tMk([guName]);
  r.enemy.evade = dodge;
  var hp0 = r.enemy.hp;
  E.resolvePlayerAction(r.ctx, [guName], false, false);
  return hp0 - r.enemy.hp;
}
ok(tHit('星辉叠影蛊', 0.9) > 0, '必中蛊无视 90% 闪避，仍然命中');
// 普通攻击在 90% 闪避下几乎打不中
var missN = 0;
for (var i = 0; i < 40; i++) { if (tHit(null, 0.9) === 0) missN++; }
ok(missN >= 32, '90% 闪避下普攻大量 miss（40 次中 miss ' + missN + ' 次）');

// 数据侧：速度类 / 侦察类的取值与冻结项
var G15 = E.GU_BATTLE.gu;
function rawOf(n) { return (G15[n].effects || []).map(e => String(e.raw || '')).join('|'); }
ok(/命中\+18%/.test(rawOf('迅影蛊')), '迅影蛊（3 转主动·速度 25）命中 +18%');
ok(/闪避\+12%/.test(rawOf('迅影蛊')), '迅影蛊 同时给闪避 +12%');
ok(/命中\+40%/.test(rawOf('宝光蛊')), '宝光蛊（8 转侦察）命中 +40%');
ok(/命中\+10%/.test(rawOf('伤风蛊')) && !/闪避\+/.test(rawOf('伤风蛊')), '减速类只给命中（伤风蛊 +10%）');
ok(/命中\+3%/.test(rawOf('餐风蛊')) && /被动生效/.test(rawOf('餐风蛊')), '餐风蛊 被动 +3%');
ok(/命中\+6%/.test(rawOf('炎瞳蛊')) && /被动生效/.test(rawOf('炎瞳蛊')), '炎瞳蛊（4 转被动侦察）+6%');
ok(!/第15批/.test(rawOf('星索蛊')) && !/第15批/.test(rawOf('流镖蛊')), '星索蛊 / 流镖蛊 保持不变');
ok(/命中\+/.test(rawOf('浪迹江湖蛊')), 'D03_2V 覆盖蛊（浪迹江湖蛊）同样带加成');

// 主动释放后 me.hit 真的上涨
var rS = tMk(['迅影蛊']);
var hb = rS.me.hit || 0;
E.resolvePlayerAction(rS.ctx, ['迅影蛊'], false, false);
ok((rS.me.hit || 0) - hb > 0.17, '主动释放迅影蛊 → 自身命中 +' + Math.round(((rS.me.hit || 0) - hb) * 100) + '%');

// 被动装备后 b.hit 生效
var rP = tMk([]);
var pp = { equipped: ['餐风蛊'], zhenyuan: 2000, zhenyuanMax: 2000, power: 60, dmgMul: 1, cooldowns: {}, buffs: {}, hots: {}, level: 3, zhuan: 2 };
var meP = { id: 'me', me: true, name: '我', hp: 9000, max: 9000, atk: 60, speed: 14 };
E.prepareBattleUnit(meP, pp);
ok(Math.abs((meP.hit || 0) - 0.03) < 1e-9, '被动餐风蛊 装备后命中 +3%（实测 ' + (meP.hit || 0) + '）');

// miss 事件写到对局对象上，供客户端飘字
var rM = tMk([]);
rM.player.fight = {};
E.markMiss(rM.player, rM.enemy);
ok(rM.player.fight.missFx && rM.player.fight.missFx.uid === 'e1' && rM.player.fight.missFx.n === 1,
  'markMiss：missFx 记录目标与序号');

console.log('\n表规模：GU_SKILLS ' + Object.keys(S).length + ' / GU_EQUIP ' + Object.keys(Q).length +
  ' / 战斗表 ' + Object.keys(E.GU_BATTLE.gu).length);
console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);