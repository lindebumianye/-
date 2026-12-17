/* 生成 v0.5.57 更新说明用的 32 点位表 */
const fs = require('fs');
const T = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8'));
const NEW = ['黄果山', '玄冥山', '龟背山', '白骨山', '悬磁山·雷磁山', '黄龙江入海口', '花果山', '雷流山', '百兽山', '紫竹山', '凤凰山', '火炭山', '东南群山', '人烟山脉', '西部群山', '百炼山', '云竹山脉', '栖凰顶', '江心大漩涡·尸皇芋顶天', '腐臭烂泥山', '弑魂大凹地', '悲风山脉', '义天山', '顽石滩', '蜈蚣峡谷', '三叉山', '紫幽山', '毒水瀑布', '铁牙山', '纯白雪山', '飞猴山', '剑断山谷'];
const rows = [];
for (const n of NEW) {
  const p = T.历练点.find(x => x.名称 === n);
  if (!p) { console.log('缺', n); continue; }
  const g = p.普通怪.map(m => m.名称).join('、');
  const b = p.首领.名称 || (p.首领[0] && p.首领[0].名称);
  rows.push('| ' + n + ' | ' + p.推荐档位 + ' | ' + g + ' | ' + b + ' |');
}
console.log('| 点位 | 档位 | 普通怪 | 首领 |');
console.log('|---|---|---|---|');
console.log(rows.join('\n'));
console.log('共', rows.length);
