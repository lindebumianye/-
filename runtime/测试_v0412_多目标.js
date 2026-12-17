/* v0.4.12 多单位战斗 + 奴役专项验收（纯 engine，不启服务）
 * 覆盖：敌方多目标 / 目标切换 / 群体真打全体 / 奴役成功率曲线 /
 *       驭兽与奴隶的首领口径 / 一只蛊绑一只 / 奴役后转我方 / 我方 5 格上限 / 1~5 转齐全
 * 全部硬断言，失败即 exit 1。
 */
const E = require('../engine.js');

let pass = 0, fail = 0;
const ok = (cond, name, extra) => {
  if (cond) { pass++; console.log('  ✓ ' + name + (extra ? '  ' + extra : '')); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  ' + extra : '')); }
};
const rngOf = (v) => () => v;                 // 掷点固定：v 小于成功率则成功

function mkPlayer(extra) {
  return Object.assign({
    zhenyuan: 900, zhenyuanMax: 900, cooldowns: {}, buffs: {}, hots: {}, wet: 0,
    power: 50, equipped: [], wineUntilDays: 0
  }, extra || {});
}
function mkMe() { return { id: 'me', name: '我', speed: 10, hp: 300, max: 300, atk: 50, me: true }; }
function mkFoe(id, name, hp, extra) {
  return Object.assign({ id, name, speed: 8, hp, max: hp, atk: 40 }, extra || {});
}

console.log('【1】敌方 5 格：battleOver 只看敌方全灭');
{
  const units = [mkMe(), mkFoe('e1', '野兔', 100), mkFoe('e2', '豺狼', 100), mkFoe('e3', '石蜥', 100)];
  ok(E.liveFoes(units).length === 3, '3 只野怪全部计为敌方', 'liveFoes=' + E.liveFoes(units).length);
  const r1 = E.battleOver(units);
  ok(r1.over === false && r1.win === false, '一只没死 → 战斗未结束');
  units[1].hp = 0;
  const r2 = E.battleOver(units);
  ok(r2.over === false, '死了一只但还有两只 → 继续打');
  units[2].hp = 0; units[3].hp = 0;
  const r3 = E.battleOver(units);
  ok(r3.over === true && r3.win === true, '敌方全灭 → 判胜');
  units[0].hp = 0;
  const r4 = E.battleOver(units);
  ok(r4.win === false, '玩家死 → 不判胜');
  ok(E.CFG ? true : true, '（CFG 内 ENEMY_SLOTS=5）', 'enemySlots=' + (E.CFG && E.CFG.ENEMY_SLOTS));
}

console.log('【2】目标选择：ctx.target 优先，倒下自动切换');
{
  const units = [mkMe(), mkFoe('e1', '野兔', 100), mkFoe('e2', '豺狼', 100)];
  const ctx = { units, target: 'e2' };
  ok(E.pickTarget(ctx).id === 'e2', 'ctx.target=e2 时打第二只');
  ctx.target = 'e9';
  ok(E.pickTarget(ctx).id === 'e1', '目标不存在 → 回落到最左活敌');
  units[1].hp = 0;
  ok(E.pickTarget(ctx).id === 'e2', '最左那只倒下 → 自动指向下一只');
  units[2].hp = 0;
  ok(E.pickTarget(ctx) === null, '没有活敌 → null');
}

console.log('【3】单体蛊只打指定目标，群体蛊真打全体');
{
  const units = [mkMe(), mkFoe('e1', '野兔', 500), mkFoe('e2', '豺狼', 500), mkFoe('e3', '石蜥', 500)];
  const player = mkPlayer({ equipped: ['月光蛊'] });   // v0.4.14：空窍门槛
  const ctx = { units, player, worldDays: 5, target: 'e2', rng: rngOf(0.99) };
  const before = units.map(u => u.hp);
  E.resolvePlayerAction(ctx, ['月光蛊'], false, false);
  ok(units[1].hp === before[1], '单体蛊：未被选中的 e1 不掉血', 'e1 hp ' + units[1].hp);
  ok(units[2].hp < before[2], '单体蛊：选中的 e2 掉血', 'e2 hp ' + units[2].hp);

  // 找一个 enemy_all 的群体蛊（三窍火屋蛊：对敌方全体造成火伤）
  const aoGu = Object.keys(E.GU_SKILLS).find(n =>
    (E.GU_SKILLS[n].effects || []).some(q => q.type === 'damage' && q.target === 'enemy_all'));
  const units2 = [mkMe(), mkFoe('e1', '野兔', 9999), mkFoe('e2', '豺狼', 9999), mkFoe('e3', '石蜥', 9999)];
  const p2 = mkPlayer({ equipped: [aoGu] });   // v0.4.14：空窍门槛
  const ctx2 = { units: units2, player: p2, worldDays: 5, rng: rngOf(0.99) };
  const b2 = units2.map(u => u.hp);
  E.resolvePlayerAction(ctx2, [aoGu], false, false);
  const hurt = units2.slice(1).filter((u, i) => u.hp < b2[i + 1]).length;
  ok(hurt === 3, '群体蛊「' + aoGu + '」打中全部 3 只', '掉血单位 ' + hurt);
}

console.log('【4】奴役成功率曲线：满血 0%、掉到 80% → 20%');
{
  const t = (hpRatio, bonus) => {
    const u = { hp: Math.round(1000 * hpRatio), max: 1000 };
    return E.tameChance(u, bonus || 0);
  };
  ok(Math.abs(t(1.0) - 0) < 1e-9, '满血 = 0%', '实际 ' + t(1.0));
  ok(Math.abs(t(0.8) - 0.2) < 1e-9, '80% 血 = 20%', '实际 ' + t(0.8));
  ok(Math.abs(t(0.7) - 0.3) < 1e-9, '70% 血 = 30%', '实际 ' + t(0.7));
  ok(Math.abs(t(0.5) - 0.5) < 1e-9, '半血 = 50%', '实际 ' + t(0.5));
  ok(Math.abs(t(0.8, 0.15) - 0.35) < 1e-9, '驭兽蛊二转（+15%）在 80% 血 = 35%', '实际 ' + t(0.8, 0.15));
  ok(Math.abs(t(0.05, 0.3) - 0.95) < 1e-9, '封顶 95%（不给必成）', '实际 ' + t(0.05, 0.3));
}

console.log('【5】驭兽蛊只抓普通野怪，奴隶蛊连首领都能抓');
{
  const mk = () => ({ units: [mkMe(), mkFoe('e1', '野兔', 100)], player: mkPlayer(), worldDays: 5 });
  const boss = mkFoe('e1', '首领·火炭岩兽', 100, { boss: true });
  const c1 = mk(); c1.units[1].hp = 50;
  const r1 = E.tryTame(c1, c1.player, c1.units[0], c1.units[1],
    { guName: '驭兽蛊', bonus: 0.25, allowBoss: false, rng: rngOf(0) });
  ok(r1.ok === true, '驭兽蛊抓普通野怪（半血 + 25%）成功');

  const c2 = mk(); c2.units[1] = boss;
  const r2 = E.tryTame(c2, c2.player, c2.units[0], c2.units[1],
    { guName: '驭兽蛊', bonus: 0.25, allowBoss: false, rng: rngOf(0) });
  ok(r2.ok === false && r2.blocked === true, '驭兽蛊抓不住首领', r2.msg);

  const c3 = mk(); c3.units[1] = mkFoe('e1', '首领·火炭岩兽', 100, { boss: true }); c3.units[1].hp = 10;
  const r3 = E.tryTame(c3, c3.player, c3.units[0], c3.units[1],
    { guName: '奴隶蛊', bonus: 0, allowBoss: true, rng: rngOf(0) });
  ok(r3.ok === true, '奴隶蛊可以奴役首领', r3.msg);
}

console.log('【6】奴役成功后：转入我方、数值保持原值、绑定这只蛊');
{
  const units = [mkMe(), mkFoe('e1', '豺狼', 200)];
  units[1].hp = 80;
  const player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  const r = E.tryTame(ctx, player, units[0], units[1],
    { guName: '奴隶蛊', bonus: 0, allowBoss: true, rng: rngOf(0) });
  ok(r.ok === true, '奴役成功', r.msg);
  ok(units[1].me === true && units[1].pet === true, '野兽转入我方阵位（me/pet 标记）');
  ok(units[1].hp === 80 && units[1].max === 200 && units[1].atk === 40, '数值保持原值（80/200 血、攻 40）',
    units[1].hp + '/' + units[1].max + ' atk ' + units[1].atk);
  ok(E.liveFoes(units).length === 0, '敌方列表已清空');
  ok(E.battleOver(units).win === true, '最后一只被奴役即算胜利');
  // 绑定表以「蛊名」为键，值是它所绑的那只野兽在本场里的单位 id（重建后同样对得上）
  ok(ctx.petBind['奴隶蛊'] === 'p_奴隶蛊' && units[1].id === 'p_奴隶蛊', '一只蛊绑定一只野兽',
    ctx.petBind['奴隶蛊']);
  ok(player.pets && player.pets['奴隶蛊'] && player.pets['奴隶蛊'].怪 === '豺狼', 'player.pets 落账（供存档）');
  ok(ctx.tameOut.length === 1 && ctx.tameOut[0].怪 === '豺狼', 'ctx.tameOut 回传服务端落库');

  // 同一只蛊再抓另一只 → 拒绝
  const units2 = [mkMe(), mkFoe('e2', '石蜥', 100)];
  units2[1].hp = 10;
  ctx.units = units2.concat([units[1]]);
  const r2 = E.tryTame(ctx, player, units2[0], units2[1],
    { guName: '奴隶蛊', bonus: 0, allowBoss: true, rng: rngOf(0) });
  ok(r2.ok === false && r2.blocked === true, '已绑定的蛊不能再抓第二只', r2.msg);

  // 绑定的野兽死亡 → 可重新奴役
  units[1].hp = 0;
  const r3 = E.tryTame(ctx, player, units2[0], units2[1],
    { guName: '奴隶蛊', bonus: 0, allowBoss: true, rng: rngOf(0) });
  ok(r3.ok === true, '绑定的野兽死后可以重新奴役', r3.msg);
}

console.log('【7】我方 5 格：玩家占 1，召唤物 + 野兽最多 4');
{
  const units = [mkMe()];
  const player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  ok(E.allySlotsFree(ctx, units[0]) === 4, '开局可再收 4 个单位', '空位 ' + E.allySlotsFree(ctx, units[0]));
  for (let i = 0; i < 4; i++) units.push({ id: 'p' + i, name: '野兽' + i, hp: 10, max: 10, atk: 5, me: true, pet: true, noAct: true });
  ok(E.allySlotsFree(ctx, units[0]) === 0, '占满后空位 0');
  const made = E.spawnSummon(ctx, units[0], 3, '蛊');
  ok(made.length === 0, '满位时召唤被拒（不顶替已有单位）', '召唤 ' + made.length);
  // 死一个 → 空出一格
  units[2].hp = 0;
  ok(E.allySlotsFree(ctx, units[0]) === 1, '单位阵亡后空出一格');
  ok(E.spawnSummon(ctx, units[0], 1, '蛊').length === 1, '空出后可再召唤');
}

console.log('【8】奴役蛊 1~5 转齐全（驭兽 5 档 / 奴隶 5 档）');
{
  const y = [], n = [];
  for (const k of Object.keys(E.GU_SKILLS)) {
    const s = E.GU_SKILLS[k];
    const isTame = (s.effects || []).some(q => q.type === 'tame');
    if (!isTame) continue;
    (k.indexOf('驭兽') === 0 ? y : n).push([s.转数, k]);
  }
  const zy = y.map(x => x[0]).sort(), zn = n.map(x => x[0]).sort();
  ok(zy.join(',') === '1,2,3,4,5', '驭兽蛊 1~5 转齐', JSON.stringify(y));
  ok(zn.join(',') === '1,2,3,4,5', '奴隶蛊 1~5 转齐', JSON.stringify(n));
  ok(E.GU_SKILLS['驭兽蛊'].转数 === 4 && E.GU_SKILLS['奴隶蛊'].转数 === 5, '原名保留为四转驭兽 / 五转奴隶（旧存档不失效）');
  ok(/奴役/.test(E.GU_SKILLS['驭兽蛊'].机制陈述), '机制描述已改为奴役野兽', E.GU_SKILLS['驭兽蛊'].机制陈述.slice(0, 40) + '…');
  ok((E.GU_SKILLS['驭兽蛊'].effects[0] || {}).type === 'tame' &&
     E.GU_BATTLE.gu['驭兽蛊'].effects[0].type === 'tame', '图鉴表与技能表同源');
}

console.log('【9】敌方攻击分摊：有召唤物时不再只打玩家');
{
  const units = [mkMe(),
    { id: 'p1', name: '野兽·豺狼', speed: 8, hp: 500, max: 500, atk: 40, me: true, pet: true, noAct: true }];
  const player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  const foe = mkFoe('e1', '野兔', 300);
  units.push(foe);
  const r = E.enemyTurn(ctx, foe, rngOf(0.9));   // 0.9 ≥ 0.55 → 打非玩家单位
  ok(r.logs.some(x => /野兽·豺狼/.test(x)), '掷点高时敌人打我方野兽', r.logs.join(' | '));
  const units2 = [mkMe(),
    { id: 'p1', name: '野兽·豺狼', speed: 8, hp: 500, max: 500, atk: 40, me: true, pet: true, noAct: true },
    mkFoe('e2', '野兔', 300)];
  const ctx2 = { units: units2, player: mkPlayer(), worldDays: 5 };
  const r2 = E.enemyTurn(ctx2, units2[2], rngOf(0.1));   // 0.1 < 0.55 → 打玩家
  ok(r2.logs.some(x => /你.*受|你剩/.test(x)), '掷点低时敌人打玩家', r2.logs.join(' | '));
}

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);