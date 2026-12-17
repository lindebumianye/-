/* runtime/服务端_18机制2.js —— 第二批：血瑰 / 三步芳草 / 合炼变异 / equipSince / gu_use */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

function patch(file, list) {
  let s = fs.readFileSync(file, 'utf8');
  const EOL = s.includes('\r\n') ? '\r\n' : '\n';
  const crlf = t => t.split('\n').join(EOL);
  for (const [name, from, to] of list) {
    const F = crlf(from), T = crlf(to);
    const n = s.split(F).length - 1;
    if (n === 0) { if (s.includes(T.slice(0, 50))) { console.log('… 已应用：' + name); continue; } throw new Error('未命中：' + name); }
    if (n > 1) throw new Error('不唯一(' + n + ')：' + name);
    s = s.replace(F, T); console.log('✓ ' + name);
  }
  fs.writeFileSync(file, s, 'utf8');
}

/* ===== engine：变异蛊战斗加成 ===== */
patch(path.join(ROOT, 'engine.js'), [
  ['变异蛊 +3%/档 伤害',
    `    if (pas.count) me.passiveCount = pas.count;
    recalcUnit(me, player);`,
    `    if (pas.count) me.passiveCount = pas.count;
    /* v0.4.14：变异蛊（灵光一现蛊 / 一心多用蛊 提升变异率产出的）—— 每档 +3% 蛊伤害 */
    const _mg = (player && player.mutantGu) || {};
    let _ms = 0;
    for (let _i = 0; _i < ((player && player.equipped) || []).length; _i++)
      _ms += Number(_mg[player.equipped[_i]]) || 0;
    if (_ms > 0) me.passiveMul = (me.passiveMul || 1) * (1 + 0.03 * _ms);
    recalcUnit(me, player);`],
]);

/* ===== server ===== */
patch(path.join(ROOT, 'server', 'index.js'), [
  /* ① 血瑰蛊：永久 +10% 最大生命 */
  ['recalcStats 血瑰加成',
    `  p.hpMax = s.hpMax; p.qiaoCap = s.qiaoCap; p.speed = s.speed;`,
    `  p.hpMax = s.hpMax;
  /* v0.4.14 血瑰蛊：永久提升最大生命 10%（比例法，基数随初始最大生命一起涨） */
  if (p.bloodRose) p.hpMax = Math.round(p.hpMax * 1.10);
  p.qiaoCap = s.qiaoCap; p.speed = s.speed;`],

  /* ② 意图白名单 */
  ['gu_use 意图白名单',
   `'inn_rest', 'inn_news', 'use_stone', 'battle_start'`,
   `'inn_rest', 'inn_news', 'use_stone', 'gu_use', 'battle_start'`],

  /* ③ 三步芳草蛊：每 3 步回 5% 生命与真元 */
  ['移动三步恢复',
    `    const from = tileOf(p);
    p.mapR = r; p.mapC = c; p.lastAct = Date.now();`,
    `    const from = tileOf(p);
    p.mapR = r; p.mapC = c; p.lastAct = Date.now();
    /* v0.4.14 三步芳草蛊：每移动 N 步恢复 5% 生命与真元 */
    p.moveSteps = (p.moveSteps || 0) + 1;
    for (let _ei = 0; _ei < (p.equipped || []).length; _ei++) {
      const _n = p.equipped[_ei], _q = E.GU_EQUIP[_n];
      if (!_q || _q.状态 !== 'landed' || _q.通道 !== 'move_regen') continue;
      const _v = _q.数值 || {}, _every = Math.max(1, Number(_v.步) || 3);
      if (p.moveSteps % _every) continue;
      const _hp = Math.round((p.hpMax || 0) * (Number(_v.生命) || 0));
      const _zy = Math.round((p.zhenyuanMax || 0) * (Number(_v.真元) || 0));
      if (_hp) p.hp = Math.min(p.hpMax || 0, (p.hp || 0) + _hp);
      if (_zy) p.zhenyuan = Math.min(p.zhenyuanMax || 0, (p.zhenyuan || 0) + _zy);
      log(p, '【' + _n + '】移动 ' + _every + ' 步 → 恢复气血 +' + _hp + '、真元 +' + _zy);
    }`],

  /* ④ refine_start 记录变异率 */
  ['refine_start 记录变异率',
    `      p.refineJobs.push({ id, 名称: r.配方名, 输出: r.输出, 率: chk.rate,
        失败: r.失败, 投入蛊: inputs, untilDays: WORLD.days + (chk.days || 1) });`,
    `      p.refineJobs.push({ id, 名称: r.配方名, 输出: r.输出, 率: chk.rate,
        变异率: adv.mutateBonus || 0, 变异品质: adv.mutateQuality || 0,
        失败: r.失败, 投入蛊: inputs, untilDays: WORLD.days + (chk.days || 1) });`],

  /* ⑤ 合炼结算：变异分支 */
  ['settleRefineJobs 变异产出',
    `    if (rng() < (j.率 || 0)) {
      grantGu(p, j.输出, '自炼');
      log(p, '合炼成功【' + j.名称 + '】→ 获得【' + j.输出 + '】');
      continue;
    }`,
    `    if (rng() < (j.率 || 0)) {
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 → 合炼变异率；变异产物额外属性加成 */
      const _mr = Math.max(0, Number(j.变异率) || 0);
      if (_mr > 0 && rng() < _mr) {
        grantGu(p, j.输出, '变异');
        p.mutantGu = p.mutantGu || {};
        const _q = Math.max(1, 1 + Math.round((Number(j.变异品质) || 0) * 10));
        p.mutantGu[j.输出] = Math.max(Number(p.mutantGu[j.输出]) || 0, _q);
        log(p, '合炼变异！【' + j.名称 + '】→ 获得变异【' + j.输出 + '】（额外 +' + _q + ' 档，战斗蛊伤每档 +3%）');
        continue;
      }
      grantGu(p, j.输出, '自炼');
      log(p, '合炼成功【' + j.名称 + '】→ 获得【' + j.输出 + '】');
      continue;
    }`],

  /* ⑥ equip_set 记录装入起始日 */
  ['equip_set 记录 equipSince',
    `      p.equipped = arr.slice(0, cap);`,
    `      const _prevEq = (p.equipped || []).slice();
      p.equipped = arr.slice(0, cap);
      /* v0.4.14：记录每只蛊装入空窍的起始游戏天（白豕 / 黑豕 按天成长） */
      p.equipSince = p.equipSince || {};
      for (const _n of p.equipped) if (!_prevEq.includes(_n) || p.equipSince[_n] == null) p.equipSince[_n] = WORLD.days;
      for (const _k of Object.keys(p.equipSince)) if (!p.equipped.includes(_k)) delete p.equipSince[_k];`],
]);
console.log('done');