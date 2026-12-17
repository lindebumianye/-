/* runtime/服务端_18机制.js —— engine 导出 castLimitOf + server 侧接线（第一批） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

function patch(file, list) {
  let s = fs.readFileSync(file, 'utf8');
  const EOL = s.includes('\r\n') ? '\r\n' : '\n';
  const crlf = t => t.split('\n').join(EOL);
  let ok = 0;
  for (const [name, from, to] of list) {
    const F = crlf(from), T = crlf(to);
    const n = s.split(F).length - 1;
    if (n === 0) { if (s.includes(T.slice(0, 50))) { console.log('… 已应用：' + name); continue; } throw new Error('未命中：' + file + ' :: ' + name); }
    if (n > 1) throw new Error('不唯一(' + n + ')：' + name);
    s = s.replace(F, T); ok++; console.log('✓ ' + name);
  }
  fs.writeFileSync(file, s, 'utf8');
  return ok;
}

patch(path.join(ROOT, 'engine.js'), [
  ['导出 castLimitOf',
    `  equipPassiveOf, buffDebuffAudit, U2,`,
    `  equipPassiveOf, castLimitOf, buffDebuffAudit, U2,`],
]);

patch(path.join(ROOT, 'server', 'index.js'), [
  /* ① recalcStats：世界天数 + 成长力量进面板 */
  ['recalcStats 成长力量',
    `  p.hpMax = s.hpMax; p.qiaoCap = s.qiaoCap; p.speed = s.speed; p.power = s.power;
  p.zhenyuanMax = E.zhenyuanMaxOf(p.qiaoCap, p.seaRatio);`,
    `  p.hpMax = s.hpMax; p.qiaoCap = s.qiaoCap; p.speed = s.speed;
  /* v0.4.14：空窍里「每游戏天成长」被动（白豕 / 黑豕）计入面板力量 */
  p.worldDays = (typeof WORLD !== 'undefined' && WORLD.days) || p.worldDays || 0;
  const _pas = E.equipPassiveOf(p.equipped || [], p.worldDays, p.equipSince || {});
  p.power = s.power + Math.round(_pas.growAdd || 0);
  p.zhenyuanMax = E.zhenyuanMaxOf(p.qiaoCap, p.seaRatio);`],

  /* ② battle_action：施放上限走 castLimitOf（一心两用蛊） */
  ['battle_action 动态施放上限',
    `      const allSeq = Array.isArray(msg.seq) ? msg.seq : [];
      const seq = allSeq.slice(0, E.CFG.CAST_LIMIT);`,
    `      const allSeq = Array.isArray(msg.seq) ? msg.seq : [];
      /* v0.4.14：一心两用蛊 → 空窍内有则可一次施放两只蛊 */
      const _castCap = (E.castLimitOf ? E.castLimitOf(p) : E.CFG.CAST_LIMIT);
      const seq = allSeq.slice(0, _castCap);`],

  ['battle_action 超限提示文案',
    `        log(p, '一次行动只能释放 ' + E.CFG.CAST_LIMIT + ' 个施放项（蛊虫 / 杀招），多余 ' +
          (allSeq.length - seq.length) + ' 项已忽略');`,
    `        log(p, '一次行动只能释放 ' + _castCap + ' 个施放项（蛊虫 / 杀招）' +
          (_castCap > 1 ? '（一心两用蛊 ENABLED）' : '') + '，多余 ' +
          (allSeq.length - seq.length) + ' 项已忽略');`],

  /* ③ 回合末：归元引回真元 / 生生不息回血 */
  ['回合末装备被动结算',
    `      res.logs.forEach(s => log(p, s));
      p.hp = p.fight.units[0].hp;
      const _meU = p.fight.units[0];`,
    `      res.logs.forEach(s => log(p, s));
      p.hp = p.fight.units[0].hp;
      const _meU = p.fight.units[0];
      /* v0.4.14：装备进空窍的「战斗每回合」被动 —— 归元引蛊回真元 / 生生不息蛊回血 */
      if (_meU && _meU.hp > 0) {
        for (const _n of (p.equipped || [])) {
          const _q = E.GU_EQUIP[_n];
          if (!_q || _q.状态 !== 'landed' || _q.通道 !== 'battle_turn') continue;
          const _v = _q.数值 || {};
          if (Number(_v.真元) > 0) {
            const _g = Math.round((p.zhenyuanMax || 0) * Number(_v.真元));
            p.zhenyuan = Math.min(p.zhenyuanMax || 0, (p.zhenyuan || 0) + _g);
            log(p, '【' + _n + '】被动生效：每回合恢复真元 +' + _g + '（当前 ' + Math.round(p.zhenyuan) + '）');
          }
          if (Number(_v.气血) > 0) {
            const _g = Math.round((_meU.max || 0) * Number(_v.气血));
            _meU.hp = Math.min(_meU.max || 0, _meU.hp + _g);
            p.hp = _meU.hp;
            log(p, '【' + _n + '】被动生效：每回合恢复气血 +' + _g + '（当前 ' + Math.round(_meU.hp) + '）');
          }
        }
      }`],
]);
console.log('done');