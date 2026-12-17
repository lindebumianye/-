/* runtime/落地_功能蛊.js
 * 18 条新机制里「装备被动 / 规则 / 一次性」的 13 只 → 改 GU_EQUIP 通道；
 * 舍利蛊五档 → 全部改成 use_once 升阶型（青铜1/赤铁2/白银3/黄金4/紫晶5）。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const P = path.join(ROOT, 'engine.js');
let src = fs.readFileSync(P, 'utf8');

function findObj(str, start) {
  let d = 0, i = start, quote = null, esc = false;
  while (i < str.length) {
    const ch = str[i];
    if (quote) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === quote) quote = null;
    } else if (ch === '"') quote = ch;
    else if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return [start, i]; }
    i++;
  }
  throw new Error('GU_EQUIP 括号未闭合');
}

const tag = 'const GU_EQUIP = ';
const at = src.indexOf(tag);
if (at < 0) throw new Error('找不到 GU_EQUIP');
const bs = src.indexOf('{', at + tag.length);
const [i, j] = findObj(src, bs);
const Q = JSON.parse(src.slice(i, j + 1));
console.log('GU_EQUIP 原 ' + Object.keys(Q).length + ' 条');

function set(n, o) {
  if (!Q[n]) console.log('  ⚠ 新建 ' + n);
  Q[n] = Object.assign({
    状态: 'landed', 通道: 'equip_passive', enabled: true,
    启用钩子: 'equipPassiveOf(names, worldDays)', 挂起原因: '',
    effects: [], 数值: {}, 真元: 0, 冷却: 0, 已生效通道: [],
  }, o);
}

const P2 = (stat, value, raw) => ({ type: 'passive', stat, value, raw });

/* ① 三步芳草蛊：移动 3 步回 5% 生命与真元 */
set('三步芳草蛊', {
  通道: 'move_regen', 启用钩子: 'server.move_step → GU_HOOKS.三步芳草蛊.move',
  effects: [{ type: 'passive', stat: '移动恢复', value: 0.05, raw: '每移动3步恢复5%生命与真元' }],
  数值: { 步: 3, 生命: 0.05, 真元: 0.05 },
  已生效通道: ['server.move_step'],
});

/* ② 血瑰蛊：战斗外使用，消耗，每人一次，+10% 最大生命（基数=初始最大生命） */
set('血瑰蛊', {
  通道: 'use_once', 启用钩子: 'gu_use → p.bloodRose',
  effects: [{ type: 'once', stat: '气血', value: 0.10, raw: '永久提升最大生命10%（基数取初始最大生命）' }],
  数值: { 最大生命比例: 0.10, 每人限一次: 1 },
  已生效通道: ['server.gu_use'],
});

/* ③ 一心两用蛊：装备后每回合可施放两只蛊 */
set('一心两用蛊', {
  通道: 'rule_cast', 启用钩子: 'CFG.CAST_LIMIT 动态读取',
  effects: [{ type: 'passive', stat: '施放数', value: 2, raw: '每回合可同时施放两只蛊' }],
  数值: { 每回合施放数: 2 },
  已生效通道: ['resolvePlayerAction → CAST_LIMIT', 'server.battle_action'],
});

/* ④ 一心多用蛊：合炼成功率 +3%，变异率 +1% */
set('一心多用蛊', {
  通道: 'refine_bonus', 启用钩子: 'adventureOf(effects, names)',
  effects: [{ type: 'passive', stat: '合炼', value: 3, raw: '合炼成功率+3%，变异率+1%' }],
  数值: { 成功率: 0.03, 变异率: 0.01 },
  已生效通道: ['adventureOf.refineBonus', 'refineCheck', 'refineRoll'],
});

/* ⑤ 归元引蛊：战斗中每回合恢复 10% 真元 */
set('归元引蛊', {
  通道: 'battle_turn', 启用钩子: 'battle turn end → GU_HOOKS',
  effects: [{ type: 'passive', stat: '真元', value: 0.10, raw: '战斗中每回合恢复10%真元' }],
  数值: { 真元: 0.10 },
  已生效通道: ['server.battle_action 回合末'],
});

/* ⑥ 火眼蛊：命中率被动，强度随转数（3 转 → +8%） */
set('火眼蛊', {
  effects: [P2('命中', 8, '命中+8%')],
  数值: { 命中: 0.08 },
  已生效通道: ['equipPassiveOf.hit'],
});

/* ⑦ 灵光一现蛊：合炼变异率 +3%，变异属性更好 */
set('灵光一现蛊', {
  通道: 'refine_bonus', 启用钩子: 'adventureOf(effects, names)',
  effects: [{ type: 'passive', stat: '合炼', value: 3, raw: '变异率+3%，变异属性更优' }],
  数值: { 变异率: 0.03, 变异品质: 0.2 },
  已生效通道: ['adventureOf.refineBonus', 'refineRoll'],
});

/* ⑧ 生生不息蛊：战斗中每回合恢复 15% 气血 */
set('生生不息蛊', {
  通道: 'battle_turn', 启用钩子: 'battle turn end → GU_HOOKS',
  effects: [{ type: 'passive', stat: '气血', value: 0.15, raw: '战斗中每回合恢复15%气血' }],
  数值: { 气血: 0.15 },
  已生效通道: ['server.battle_action 回合末'],
});

/* ⑨ 追烟蛊：速度 +8，闪避 +5% */
set('追烟蛊', {
  effects: [P2('速度', 8, '速度+8'), P2('闪避', 5, '闪避+5%')],
  数值: { 速度: 8, 闪避: 0.05 },
  已生效通道: ['equipPassiveOf.speed', 'equipPassiveOf.dodge'],
});

/* ⑩ 丹火蛊：合炼成功率 +8% */
set('丹火蛊', {
  通道: 'refine_bonus', 启用钩子: 'adventureOf(effects, names).refineBonus',
  effects: [{ type: 'passive', stat: '合炼', value: 8, raw: '合炼成功率+8%' }],
  数值: { 成功率: 0.08 },
  已生效通道: ['adventureOf.refineBonus', 'refineCheck'],
});

/* ⑪⑫ 白豕蛊 / 黑豕蛊：装备后每游戏天 +2 力量，最多 +10 */
for (const n of ['白豕蛊', '黑豕蛊']) {
  set(n, {
    effects: [P2('力量', 2, '每游戏天+2力量，最多+10（随装备天数累计）')],
    数值: { 力量: 2, 每游戏天: 2, 上限: 10 },
    已生效通道: ['equipPassiveOf.grow'],
  });
}

/* ⑬ 舍利蛊五档：使用后 +1 小阶，不升转，同转限一次 */
const SARIRA = [['青铜舍利蛊', 1], ['赤铁舍利蛊', 2], ['白银舍利蛊', 3], ['黄金舍利蛊', 4], ['紫晶舍利蛊', 5]];
for (const [n, z] of SARIRA) {
  set(n, {
    通道: 'use_once', 启用钩子: 'gu_use → p.sariUsed[转数]',
    effects: [{ type: 'rank_up', 阶: 1, raw: '提升一个小阶（不升转）' }],
    数值: { 升阶: 1, 限转: z },
    已生效通道: ['server.gu_use → canLevel/applyLevel'],
  });
}

const out = 'const GU_EQUIP = ' + JSON.stringify(Q) + ';';
src = src.slice(0, at) + out + src.slice(j + 2);
fs.writeFileSync(P, src, 'utf8');
console.log('GU_EQUIP 现 ' + Object.keys(Q).length + ' 条');
for (const [n] of SARIRA) console.log('  ◆ ' + n);
for (const n of ['三步芳草蛊', '毒花蛊', '血瑰蛊', '一心两用蛊', '一心多用蛊', '归元引蛊', '水牢蛊', '火眼蛊',
  '灵光一现蛊', '生生不息蛊', '疗光蛊', '追烟蛊', '丹火蛊', '吞火蛊', '白豕蛊', '黑豕蛊', '青丝蛊']) {
  const q = Q[n];
  console.log('  ' + n + ' → ' + (q ? q.通道 + (q.状态 === 'landed' ? ' ✓' : ' ✗' + q.状态) : '不在表里'));
}