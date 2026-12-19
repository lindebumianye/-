/* Task #8 修复补丁：给 仙材渠道.json 补机器可读的「落点」语义。
 * 仙元石是货币（p.xianyuanStone），不是背包材料；其余仙材进 p.inventory。
 * 幂等：重复运行只覆盖 落点/落点口径/免仙元石价，不动原文本与概率。
 */
const fs = require('fs');
const file = '仙材渠道.json';
const d = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

d.落点口径 = {
  "_说明": "Task #8：仙元石是货币，必须累加 p.xianyuanStone（与凝结/吸收同字段），不得写 inventory 死条目；服务端 xcGrant 只读本表 落点 分流，不硬编码材料名。",
  "背包材料": "p.inventory[材料名]：可用于合炼/持有/图鉴展示，21 条中除仙元石外均属此类",
  "仙元石货币": "p.xianyuanStone：仙元凝结/吸收/宝黄天/天庭均走此唯一字段",
  "仙元石天庭兑换": "免收仙元石价——否则「用 12 石换 12 石」玩家净亏功勋，仍属产物无效；只扣功勋"
};

let n = 0;
for (const m of d.材料) {
  const isStone = m.材料名 === '仙元石';
  m.落点 = isStone ? '仙元石货币' : '背包材料';
  if (isStone) for (const h of (m.挂点 || [])) if (h.T === '天庭') { h.免仙元石价 = true; n++; }
}
fs.writeFileSync(file, JSON.stringify(d, null, 2) + '\n', 'utf8');
console.log('Task #8 配置补丁完成：落点 ' + d.材料.length + ' 条（仙元石货币 1 / 背包材料 ' + (d.材料.length - 1) + '），免仙元石价挂点 ' + n + ' 个');
