const fs = require('fs');
const T = fs.readFileSync('E:/蛊真人原文.txt', 'utf8');
const names = ['黄果山', '玄冥山', '龟背山', '悬磁山', '雷磁山', '黄龙江', '花果山', '雷流山', '百兽山', '紫竹山', '凤凰山', '火炭山', '东南群山',
  '百炼山', '云竹山脉', '栖凰顶', '尸皇芋', '江心大漩涡', '夏家', '巴家', '武家', '铁家', '商家城', '侯家', '翼家', '影宗', '柴家', '人烟山', '人烟山脉', '西部群山',
  '乔家', '池家', '腐臭烂泥山', '弑魂大凹地', '顽石滩', '剑断山谷', '蜈蚣峡谷', '悲风山脉', '羊家', '鬼手山', '五毒教', '三叉山', '紫幽山', '毒水瀑布', '铁牙山', '义天山', '纯白雪山', '飞家', '飞猴山', '蟾鸣山', '罗家', '天蓝山', '白骨山', '青茅山'];
const out = [];
for (const n of names) {
  let c = 0, i = -1, first = '';
  while ((i = T.indexOf(n, i + 1)) !== -1) { c++; if (c === 1) first = T.slice(Math.max(0, i - 90), i + 90).replace(/\s+/g, ' '); }
  out.push({ 名: n, 次数: c, 首现: first });
}
out.sort((a, b) => b.次数 - a.次数);
for (const o of out) console.log(o.名 + '\t' + o.次数 + '\t' + o.首现);
fs.writeFileSync('E:/安卓工程/tools/_原著地名扫描.json', JSON.stringify(out, null, 1), 'utf8');