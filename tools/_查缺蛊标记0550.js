const fs = require('fs');
const RT = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8'));
const P = RT['原型'], G = RT['投料视图'];
const names = ['黑豕蛊', '青丝蛊', '白豕蛊', '直撞蛊', '多胎蛊', '死胎蛊', '安胎蛊', '胎魂俑蛊', '四胎蛊', '饭袋草蛊', '大力蛊', '极乐雪蝠群', '兽力胎盘蛊', '月霓裳', '一胎蛊'];
for (const n of names) {
  const p = P[n];
  console.log(n + ' | 原型=' + (p ? '有 T' + p.T + ' 可产出=' + p['可产出'] + ' 可作材料=' + p['可作材料'] : '无') + ' | 投料视图=' + (G[n] ? '有' : '无'));
}
console.log('投料视图里 __kind=蛊 的条数：' + Object.keys(G).filter(k => G[k].__kind === '蛊').length);
console.log('原型总数 ' + Object.keys(P).length + '，原型里可产出 ' + Object.keys(P).filter(k => P[k]['可产出']).length + '，可作材料≠false ' + Object.keys(P).filter(k => P[k]['可作材料'] !== false).length);