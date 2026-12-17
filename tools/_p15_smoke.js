/* tools/_p15_smoke.js —— 第 15 批冒烟：速度差 → 双方命中/闪避，日志含 miss，missFx 递增 */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));

let seed = 20261213;
const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const prof = E.makeSecretProfile('花酒传承', 3, 6000);
const me = { id: 'me', me: true, name: '我', hp: 6000, max: 6000, atk: 40, speed: 4 };
const enemy = E.makeEnemy('boss', 6000, prof, 'e1');
enemy.speed = 24;                      // 敌快 20 点 → 我命中 ≈ 95% − 6.7% ≈ 88%
const player = { equipped: [], zhenyuan: 9999, zhenyuanMax: 9999, power: 40, dmgMul: 1,
  cooldowns: {}, buffs: {}, hots: {}, level: 4, zhuan: 2, fight: {} };
const ctx = { units: [me, enemy], player, target: 'e1', worldDays: 100, rng, logs: [] };

let miss = 0, hits = 0, lastN = 0;
for (let i = 0; i < 60 && me.hp > 0 && enemy.hp > 0; i++) {
  const r = E.resolvePlayerAction(ctx, [], true, false);
  for (const t of (r.logs || [])) { if (/miss/.test(t)) miss++; else if (/伤害/.test(t)) hits++; }
  const r2 = E.enemyTurn(ctx, enemy, rng);
  for (const t of (r2.logs || [])) { if (/miss/.test(t)) miss++; else if (/伤害/.test(t)) hits++; }
  if (player.fight.missFx && player.fight.missFx.n !== lastN) lastN = player.fight.missFx.n;
}
console.log('命中 ' + hits + ' 次 / miss ' + miss + ' 次');
console.log('missFx 序号 ' + lastN + '，最后一个被闪避单位 ' + (player.fight.missFx && player.fight.missFx.uid));
const ev = (1 - E.hitRateOf(me, enemy));
console.log('我打敌的闪避率 ' + (ev * 100).toFixed(1) + '%（期望 ≈ ' +
  ((1 - (0.95 + (4 - 24) / 3 * 0.01)) * 100).toFixed(1) + '%）');
console.log('敌打我的闪避率 ' + ((1 - E.hitRateOf(enemy, me)) * 100).toFixed(1) + '%（期望 0%）');
if (miss > 0 && lastN > 0) console.log('SMOKE PASS');
else { console.log('SMOKE FAIL'); process.exit(1); }