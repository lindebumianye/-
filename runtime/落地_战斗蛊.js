/* runtime/落地_战斗蛊.js
 * 18 条新机制里的「改为战斗中使用」5 只 —— 纯数据落地（引擎现有 status / buff / heal 语义已支持）。
 * 另：白银 / 紫晶舍利蛊原来是战斗条（紫晶还是错的 9500 伤害），一并从战斗表移除，改走 GU_EQUIP 使用型。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const R = __dirname;
const P = path.join(R, '蛊虫战斗表.json');
const t = JSON.parse(fs.readFileSync(P, 'utf8'));
const G = t.蛊虫;

function mk(o) { return Object.assign({ 转数: 1, 流派: null, 真元: 50, 冷却: 1, 持续: null,
  消耗自身: false, 词条: [], 带月相词条: false, effects: [], 收录册: '一~三转',
  未解析片段: [], 机制陈述: '' }, o); }

const ADD = {
  /* 毒花蛊：战斗时附加中毒，层数随转数（1 转 1 层） */
  '毒花蛊': mk({ 转数: 1, 流派: '毒道', 真元: 50, 冷却: 2, 词条: ['中毒'],
    effects: [{ type: 'status', name: '中毒', layers: 1, target: 'enemy', raw: '附加 1 层中毒' }],
    机制陈述: '战斗中使用：对敌方单体附加 1 层中毒（层数随转数提升），消耗50点真元，冷却2回合' }),
  /* 青丝蛊：战斗时降低敌人速度 */
  '青丝蛊': mk({ 转数: 1, 流派: '变化道', 真元: 50, 冷却: 4, 持续: 2,
    effects: [{ type: 'buff', stat: '速度', delta: -15, unit: '点', target: 'enemy', raw: '敌方速度降低15' }],
    机制陈述: '战斗中使用：使目标速度降低15点，持续2回合，消耗50点真元，冷却4回合' }),
  /* 水牢蛊：目标速度 -20%，2 回合，冷却 5 */
  '水牢蛊': mk({ 转数: 3, 流派: '水道', 真元: 70, 冷却: 5, 持续: 2,
    effects: [{ type: 'buff', stat: '速度', delta: -20, unit: '%', target: 'enemy', raw: '敌方速度降低20%' }],
    机制陈述: '战斗中使用：使目标速度下降20%，持续2回合，消耗70点真元，冷却5回合' }),
  /* 疗光蛊：战斗时使用后治疗 */
  '疗光蛊': mk({ 转数: 3, 流派: '光道', 真元: 70, 冷却: 3,
    effects: [{ type: 'heal_pct', value: 0.30, target: 'self', raw: '恢复自身 30% 最大生命' }],
    机制陈述: '战斗中使用：恢复自身30%最大生命，消耗70点真元，冷却3回合' }),
  /* 吞火蛊：吞噬自身灼烧标记回血，数值随转数（4 转 → 每层 8%） */
  '吞火蛊': mk({ 转数: 4, 流派: '火道', 真元: 90, 冷却: 4, 收录册: '四至五转', 词条: ['灼烧'],
    effects: [{ type: 'eat_burn', perLayer: 0.08, target: 'self', raw: '吞噬自身全部灼烧，每层恢复 8% 最大生命' }],
    机制陈述: '战斗中使用：吞噬自身身上的全部灼烧标记，每层恢复8%最大生命，消耗90点真元，冷却4回合' }),
};
for (const n in ADD) {
  if (G[n]) console.log('已存在，覆盖：' + n);
  G[n] = ADD[n];
}

/* 白银 / 紫晶 战斗条移除（改用 GU_EQUIP 一次性升阶） */
for (const n of ['白银舍利蛊', '紫晶舍利蛊']) {
  if (G[n]) { delete G[n]; console.log('战斗表移除：' + n); }
}

t.meta = t.meta || {};
t.meta.条目 = Object.keys(G).length;
t.meta.说明 = 'v0.4.14 收敛后 ' + Object.keys(G).length + ' 条';
fs.writeFileSync(P, JSON.stringify(t, null, 2) + '\n', 'utf8');
console.log('战斗表现有 ' + Object.keys(G).length + ' 条');
for (const n of Object.keys(ADD)) console.log('  ✓ ' + n + ' 转' + G[n].转数 + ' ' + G[n].流派);