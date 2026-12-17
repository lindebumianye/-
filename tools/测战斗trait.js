/* tools/测战斗trait.js —— v0.4.19 野怪 traits 行为护栏（纯判定，不连网）
 *
 * 为什么要有：契约里的「每只野怪都有 traits」只查数据有没有，
 * 查不出「编译出来了但引擎不结算」—— v0.4.19 之前 17 只新怪就是这样躺了三轮。
 * 这里直接调 engine 的战斗函数，断言 4 类新机制的结算结果。
 *
 * 用法：node tools\测战斗trait.js
 * 退出码 1 = 有断言失败。
 */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
}

/** 组一场：敌 = 指定怪表名（数值照怪表口径），我方 = 玩家 + 一只傀儡 */
function scene(name, opts) {
  opts = opts || {};
  const prof = { 名称: name, HP: opts.hp || 900, 攻: opts.atk || 40, 减伤: opts.减伤 == null ? 10 : opts.减伤, 速: opts.speed || 5 };
  const e = E.makeEnemy('x', prof.HP, prof, 'e1');
  /* 第 15 批：命中/闪避改由速度差派生后，本套只测「特性数值」不测命中，
     故给敌人 +100% 命中（夹到 100%），等价于改动前的必中口径。 */
  e.hit = 1;
  const me = { id: 'p1', name: '我', me: true, hp: 500, max: 500, atk: 200, speed: 10,
    damageReduce: 0, status: {}, buffs: {}, cooldowns: {}, hots: {}, equipped: [] };
  const ally = { id: 'p2', name: '石傀', me: true, hp: 300, max: 300, atk: 5, speed: 5,
    damageReduce: 0, status: {} };
  const ctx = { units: [me, ally, e], player: me, worldDays: opts.days || 15, rng: () => 0.99 };
  me.equipped = opts.gu || [];
  return { e, me, ally, ctx };
}

console.log('【1】怪物段覆盖');
const MOB = require(path.join(ROOT, 'runtime', '怪物战斗表现.json'));
const NAMES = Object.keys(MOB.怪物);
ok('怪物战斗表现 74 只', NAMES.length === 74, String(NAMES.length));
const empty = NAMES.filter(n => !(MOB.怪物[n].traits || []).length);
ok('每只怪 traits 均非空', empty.length === 0, empty.join(','));
const noEngine = NAMES.filter(n => !(E.GU_BATTLE.mob[n] && E.GU_BATTLE.mob[n].traits.length));
ok('engine GU_BATTLE.mob 与 json 同步', noEngine.length === 0, noEngine.join(','));
const PTS = require(path.join(ROOT, 'runtime', '历练点怪物表.json')).历练点.length;
const metaOk = MOB.meta.怪物 === NAMES.length && MOB.meta.历练点 === PTS;
ok('meta 统计与数据一致（历练点 ' + PTS + ' / 怪物 ' + NAMES.length + '）', metaOk,
  'meta=' + MOB.meta.历练点 + '/' + MOB.meta.怪物);

console.log('【2】蓄力一回合 → 下回合对全体 1.2 倍（坡主·炎犀）');
{
  const s = scene('坡主·炎犀', { atk: 40, 减伤: 10 });
  const r1 = E.enemyTurn(s.ctx, s.e, () => 0.01);
  const h1me = s.me.hp, h1al = s.ally.hp;
  const r2 = E.enemyTurn(s.ctx, s.e, () => 0.01);
  ok('第 1 回合只蓄力不爆发', /蓄力/.test(r1.logs.join('')) && !/爆发/.test(r1.logs.join('')));
  ok('第 1 回合伤害为普通一击（40×0.9=36~40）', h1me > 500 - 45 && h1me < 500 - 30, '剩 ' + h1me);
  ok('第 2 回合爆发并打到全员', /爆发/.test(r2.logs.join('')) && s.ally.hp < h1al,
    '我 ' + s.me.hp + ' / 傀儡 ' + s.ally.hp);
  ok('爆发为 1.2 倍（40×1.2×0.9≈43）', 500 - s.me.hp - (500 - h1me) >= 40,
    '本回合掉 ' + (h1me - s.me.hp));
}

console.log('【3】点数减伤（石雷龟 受击减伤 12）');
{
  const s = scene('石雷龟', { 减伤: 10, gu: ['月光蛊'] });
  E.resolvePlayerAction(s.ctx, ['月光蛊'], false);
  const dmg = 900 - s.e.hp;
  ok('减伤按点数扣（非百分比）：80×0.9-12=60', dmg === 60, '实得 ' + dmg);
}

console.log('【4】先手首击 +30%（崖蜂）');
{
  const s = scene('崖蜂', { hp: 100, atk: 20, 减伤: 0 });
  E.enemyTurn(s.ctx, s.e, () => 0.01);
  const d1 = 500 - s.me.hp;
  E.enemyTurn(s.ctx, s.e, () => 0.01);
  const d2 = 500 - d1 - s.me.hp;
  ok('首击 20×1.3=26', d1 === 26, '实得 ' + d1);
  ok('第二击回到 20', d2 === 20, '实得 ' + d2);
}

console.log('【5】护盾破裂 → 对全体反震 50% 攻击（坡主·铁甲犀）');
{
  const s = scene('坡主·铁甲犀', { atk: 40, 减伤: 10, gu: ['月光蛊'] });
  s.e.shield = 40;   // 护盾 40 < 60 伤害，一击打空才谈得上「破裂」
  const r = E.resolvePlayerAction(s.ctx, ['月光蛊'], false);
  const bossAtk = s.e.atk;
  ok('护盾被打空', (s.e.shield || 0) === 0, '剩 ' + s.e.shield);
  ok('反震记入日志', /护盾破裂/.test(r.logs.join('')));
  ok('我方与傀儡都掉血（各 20 = 40×50%）',
    s.me.hp === 480 && s.ally.hp === 280, s.me.hp + '/' + s.ally.hp + ' bossAtk=' + bossAtk);
}

console.log('【6】首次受击后才加闪避（鳞背蜥 断尾求生）');
{
  const s = scene('鳞背蜥', { hp: 200, atk: 20, 减伤: 0, gu: ['月光蛊'] });
  ok('开战时闪避为 0', (s.e.evade || 0) === 0, 'evade=' + s.e.evade);
  E.resolvePlayerAction(s.ctx, ['月光蛊'], false);
  ok('受击一次后闪避 +15%', Math.abs((s.e.evade || 0) - 0.15) < 1e-9, 'evade=' + s.e.evade);
}

console.log('【7】状态层数达标的道系增伤（瀑主·水蜗王 潮湿≥3 → 水行 +15%）');
{
  const s = scene('瀑主·水蜗王', { hp: 900, 减伤: 0, gu: ['水钻蛊'] });
  const base = scene('瀑主·水蜗王', { hp: 900, 减伤: 0, gu: ['水钻蛊'] });
  E.resolvePlayerAction(base.ctx, ['水钻蛊'], false);
  const plain = 900 - base.e.hp;
  for (let i = 0; i < 3; i++) E.addStatus(s.e, '潮湿', 1, 9);
  E.resolvePlayerAction(s.ctx, ['水钻蛊'], false);
  const amps = 900 - s.e.hp;
  ok('潮湿 3 层时水行伤害更高', amps > plain, plain + ' → ' + amps);
}

console.log('【8】护盾存在时攻击 +10%（潭主·寒螭）');
{
  const s = scene('潭主·寒螭', { atk: 40, 减伤: 10 });
  s.e.shield = 80; s.e.turnNo = 1;
  E.enemyTurn(s.ctx, s.e, () => 0.01);
  const withShield = 500 - s.me.hp;
  const t = scene('潭主·寒螭', { atk: 40, 减伤: 10, hp: 900 });
  t.e.shield = 0; t.e.turnNo = 1;
  E.enemyTurn(t.ctx, t.e, () => 0.01);
  const noShield = 500 - t.me.hp;
  ok('有盾 40×1.1×0.9≈40 > 无盾 36', withShield > noShield, withShield + ' vs ' + noShield);
}

console.log('\n结果：' + (fail ? 'FAIL ' + fail : 'PASS') + ' / 通过 ' + pass);
process.exit(fail ? 1 : 0);
