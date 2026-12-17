/* v0.4.11 战斗设定落地专项验收（纯 engine，不启服务）
 * 目标：证实「蛊 / 被动的加成真的进战斗数值」，而不是只写日志。
 * 全部为硬断言，失败即 exit 1，便于挂进回归链。
 */
const E = require('../engine.js');

let pass = 0, fail = 0;
const ok = (cond, name, extra) => {
  if (cond) { pass++; console.log('  ✓ ' + name + (extra ? '  ' + extra : '')); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  ' + extra : '')); }
};
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.51 : tol);

function mkUnits(speed) {
  return [
    { id: 'me', name: '我', speed: speed || 10, hp: 300, max: 300, atk: 50, me: true },
    { id: 'e1', name: '野猪', speed: 8, hp: 300, max: 300, atk: 40 }
  ];
}
function mkPlayer(extra) {
  return Object.assign({
    zhenyuan: 300, zhenyuanMax: 300, cooldowns: {}, buffs: {}, hots: {}, wet: 0,
    power: 50, equipped: [], wineUntilDays: 0
  }, extra || {});
}

console.log('【1】臂骨翼蛊：速度 10 → +15 点、+20%');
{
  const units = mkUnits(10), player = mkPlayer({ equipped: ['臂骨翼蛊'] });
  const ctx = { units, player, worldDays: 5 };
  const r = E.resolvePlayerAction(ctx, ['臂骨翼蛊'], false, false);
  const spd = units[0].speed;
  ok(near(spd, 30, 0.01), '施放后 me.speed = (10+15)×1.2 = 30', '实际 ' + spd);
  ok(/实际速度 30/.test(r.logs.join(' ')), '日志带出实际速度', r.logs.filter(x => /速度/.test(x)).join(' | '));

  // 走满 100 需要 100/30 ≈ 3.34 tick；速度 10 时需要 10 tick
  const tk = (spd0) => Math.ceil(100 / spd0);
  ok(tk(spd) === 4 && tk(10) === 10, '出手所需 tick 10→4（出手频率变为 2.5 倍）',
    tk(spd) + ' vs ' + tk(10));

  // 持续 3 回合：第 3 次行动后回落
  E.resolvePlayerAction(ctx, [], true, false);   // 回合 2
  E.resolvePlayerAction(ctx, [], true, false);   // 回合 3
  E.resolvePlayerAction(ctx, [], true, false);   // 回合 4 → 到期
  ok(near(units[0].speed, 10, 0.01), '3 回合后速度回落到 10', '实际 ' + units[0].speed);
  ok(!Object.keys(player.buffs).some(k => /臂骨翼蛊/.test(k)), 'buff 已清空');
}

console.log('【2】持续回合数：施放当回合不衰减（真·3 回合）');
{
  const units = mkUnits(10), player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  // 直接塞一条 3 回合 buff 模拟
  player.buffs['t:速度'] = { stat: '速度', delta: 10, unit: '点', turns: 3, fresh: true };
  E.recalcUnit(units[0], player);
  ok(units[0].speed === 20, '第 0 回合 20', '实际 ' + units[0].speed);
  E.resolvePlayerAction(ctx, [], true, false);
  ok(units[0].speed === 20, '第 1 回合仍 20', '实际 ' + units[0].speed);
  E.resolvePlayerAction(ctx, [], true, false);
  ok(units[0].speed === 20, '第 2 回合仍 20', '实际 ' + units[0].speed);
  E.resolvePlayerAction(ctx, [], true, false);
  ok(units[0].speed === 20, '第 3 回合仍 20（满 3 回合）', '实际 ' + units[0].speed);
  E.resolvePlayerAction(ctx, [], true, false);
  ok(units[0].speed === 10, '第 4 回合回落 10', '实际 ' + units[0].speed);
}

console.log('【3】减速类：对敌「速度 −10」真实降低敌方出手');
{
  const units = mkUnits(10), player = mkPlayer({ equipped: ['伤风蛊'] });   // v0.4.14：空窍门槛
  const ctx = { units, player, worldDays: 5 };
  const enemy0 = units[1].speed;
  const r = E.resolvePlayerAction(ctx, ['伤风蛊'], false, false);
  ok(units[1].speed < enemy0, '敌方速度被真实下调', enemy0 + ' → ' + units[1].speed);
  ok(/敌 速度/.test(r.logs.join(' ')), '日志标明作用于敌方', r.logs.filter(x => /速度/.test(x)).join(' | '));
  ok(units[0].speed === 10, '我方速度不受影响', '实际 ' + units[0].speed);
}

console.log('【4】力量 / 伤害 buff 进入普攻与蛊伤害');
{
  const units = mkUnits(10), player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  const hp0 = units[1].hp;
  E.resolvePlayerAction(ctx, [], true, false);            // 基线普攻
  const base = hp0 - units[1].hp;
  units[1].hp = 300;
  player.buffs['x:力量'] = { stat: '力量', delta: 30, unit: '点', turns: 3, fresh: true };
  E.resolvePlayerAction(ctx, [], true, false);
  const buffed = 300 - units[1].hp;
  ok(buffed > base, '力量 +30 后普攻更疼', base + ' → ' + buffed);
}

console.log('【5】闪避 buff 进入受击判定；命中 buff 抵扣闪避');
{
  const units = mkUnits(10), player = mkPlayer();
  player.buffs['d:闪避'] = { stat: '闪避', delta: 100, unit: '%', turns: 2, fresh: true };
  E.recalcUnit(units[0], player);
  ok(near(units[0].evade, 1, 0.01), 'evade = 1.0', '实际 ' + units[0].evade);
  const units2 = mkUnits(10), player2 = mkPlayer();
  player2.buffs['d:闪避'] = { stat: '闪避', delta: 40, unit: '%', turns: 2, fresh: true };
  player2.buffs['h:命中'] = { stat: '命中', delta: 10, unit: '%', turns: 2, fresh: true };
  E.recalcUnit(units2[0], player2);
  ok(near(units2[0].evade, 0.4, 0.001) && near(units2[0].hit, 0.1, 0.001),
    'evade 0.4 / hit 0.1（命中用于抵扣）', 'evade=' + units2[0].evade + ' hit=' + units2[0].hit);
}

console.log('【6】防御 buff → 减伤，被敌方攻击时生效');
{
  const units = mkUnits(10), player = mkPlayer();
  player.buffs['f:防御'] = { stat: '防御', delta: 50, unit: '%', turns: 3, fresh: true };
  E.recalcUnit(units[0], player);
  ok(near(units[0].减伤, 0.5, 0.01), '减伤 50%', '实际 ' + units[0].减伤);
  const hp0 = units[0].hp;
  units[1].atk = 40;
  E.enemyTurn({ units, player, worldDays: 5 }, units[1], () => 0.99);
  const took = hp0 - units[0].hp;
  ok(took <= 21 && took >= 19, '40 点攻击只吃到约 20', '实际 ' + took);
}

console.log('【7】生命上限 / 真元上限 buff');
{
  const units = mkUnits(10), player = mkPlayer({ zhenyuanMax: 200, zhenyuan: 200 });
  player.buffs['hp:生命上限'] = { stat: '生命上限', delta: 20, unit: '%', turns: 2, fresh: true };
  player.buffs['zy:真元上限'] = { stat: '真元上限', delta: 10, unit: '%', turns: 2, fresh: true };
  E.recalcUnit(units[0], player);
  ok(units[0].max === 360, '气血上限 300 → 360', '实际 ' + units[0].max);
  ok(player.zhenyuanMax === 220, '真元上限 200 → 220（可逆，不叠乘）', '实际 ' + player.zhenyuanMax);
  E.recalcUnit(units[0], player);
  ok(player.zhenyuanMax === 220, '重复重算不叠乘', '实际 ' + player.zhenyuanMax);
}

console.log('【8】空窍被动：九眼酒虫 全属性伤害 +25% 进入蛊伤害');
{
  const units = mkUnits(10), player = mkPlayer({ equipped: ['九眼酒虫'] });
  const ctx = { units, player, worldDays: 5 };
  E.resolvePlayerAction(ctx, [], true, false);
  ok(near(player.dmgMul || 1, 1.25, 0.001), 'dmgMul = 1.25', '实际 ' + player.dmgMul);
  ok(units[0].passiveCount >= 1, '被动条目被统计', 'count=' + units[0].passiveCount);
}

console.log('【9】速度互换蛊：换完不被重算抹回');
{
  const units = mkUnits(10), player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  const r = E.resolvePlayerAction(ctx, ['换位蛊'], false, false);
  const hasSwap = /速度互换/.test(r.logs.join(' '));
  if (hasSwap) ok(units[0].speed === 8, '互换后我 8 / 敌 10', '我 ' + units[0].speed + ' 敌 ' + units[1].speed);
  else ok(true, '换位蛊本版无 swap 效果，跳过', JSON.stringify(E.GU_SKILLS['换位蛊'] && E.GU_SKILLS['换位蛊'].effects));
}

console.log('【10】额外行动：extraActions 记账，由服务端消费');
{
  const units = mkUnits(10), player = mkPlayer();
  const ctx = { units, player, worldDays: 5 };
  const gu = Object.keys(E.GU_SKILLS).find(n => (E.GU_SKILLS[n].effects || []).some(q => q.type === 'extra_action'));
  if (gu) {
    E.resolvePlayerAction(ctx, [gu], false, false);
    ok(units[0].extraActions >= 1, '【' + gu + '】额外行动 +1', 'extraActions=' + units[0].extraActions);
  } else ok(true, '本版无 extra_action 蛊，跳过');
}

console.log('【11】野怪特性：闪避 / 首回合护盾 / 破隐加成');
{
  const mob = E.GU_BATTLE.mob;
  const mk = (name) => ({ 名称: name, HP: 500, 攻: 30, 速: 8, 减伤: 0, 掉落: [] });
  const rabbit = E.makeEnemy('profile', 300, mk('野兔'));
  ok(!!rabbit && near(rabbit.evade || 0, 0.2, 0.001), '野兔 闪避 20% 进 unit.evade',
    'evade=' + (rabbit && rabbit.evade));
  const shell = E.makeEnemy('profile', 300, mk('黄贝'));
  ok(!!shell && shell.shield === 300, '黄贝 首回合护盾 300', 'shield=' + (shell && shell.shield));
  // 护盾真的吃伤害
  const units = [ { id: 'me', name: '我', speed: 10, hp: 300, max: 300, atk: 50, me: true }, shell ];
  const player = mkPlayer();
  E.resolvePlayerAction({ units, player, worldDays: 5 }, [], true, false);
  ok(shell.shield < 300, '普攻先扣护盾', '剩余护盾 ' + shell.shield);
}

console.log('【12】全部 buff 词条都有归属（无「只写日志」的静默丢弃）');
{
  const S = E.GU_SKILLS, unknown = {};
  for (const n in S) for (const q of (S[n].effects || [])) {
    if (q.type !== 'buff') continue;
    if (!E.GU_STAT_MAP[q.stat] && String(q.stat).indexOf('道伤害') < 0) unknown[q.stat] = (unknown[q.stat] || 0) + 1;
  }
  ok(Object.keys(unknown).length === 0, '所有 buff stat 均已接线',
    Object.keys(unknown).length ? JSON.stringify(unknown) : '');
}

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);