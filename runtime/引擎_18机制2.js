/* runtime/引擎_18机制2.js —— engine 侧第二批：growAdd + 命中/闪避进战斗 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const P = path.join(__dirname, '..', 'engine.js');
let s = fs.readFileSync(P, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const crlf = t => t.split('\n').join(EOL);
function rep(name, from, to) {
  from = crlf(from); to = crlf(to);
  const n = s.split(from).length - 1;
  if (n === 0) { if (s.includes(to.slice(0, 60))) { console.log('… 已应用：' + name); return; } throw new Error('未命中：' + name); }
  if (n > 1) throw new Error('不唯一(' + n + ')：' + name);
  s = s.replace(from, to); console.log('✓ ' + name);
}

rep('out 增加 growAdd',
`    const out = { add: 0, mul: 1, hpMax: 0, zhenyuanMax: 0, speed: 0, hit: 0, dodge: 0,
      damageReduce: 0, logs: [], count: 0 };`,
`    const out = { add: 0, growAdd: 0, mul: 1, hpMax: 0, zhenyuanMax: 0, speed: 0, hit: 0, dodge: 0,
      damageReduce: 0, logs: [], count: 0 };`);

rep('成长累加 growAdd',
`        if (grow > 0) {
          out.count++;
          out.add += grow;`,
`        if (grow > 0) {
          out.count++;
          out.add += grow;
          out.growAdd += grow;`);

rep('prepareBattleUnit 传 equipSince 并结算命中闪避',
`    const pas = equipPassiveOf((player && player.equipped) || [], player && player.worldDays);
    const b = me._b;
    if (pas.speed) b.speed += pas.speed;
    if (pas.add) b.atk += pas.add;`,
`    const pas = equipPassiveOf((player && player.equipped) || [], player && player.worldDays,
      (player && player.equipSince) || {});
    const b = me._b;
    if (pas.speed) b.speed += pas.speed;
    /* 成长力量已计入面板 power，这里扣掉避免双算 */
    if (pas.add) b.atk += (pas.add - (pas.growAdd || 0));
    if (pas.hit) player.judgeBonus = (player.judgeBonus || 0) + pas.hit;   // 火眼蛊：命中（百分数）
    if (pas.dodge) me.evade = (me.evade || 0) + pas.dodge;                 // 追烟蛊：闪避（比例）`);

fs.writeFileSync(P, s, 'utf8');
console.log('engine.js 已写回');