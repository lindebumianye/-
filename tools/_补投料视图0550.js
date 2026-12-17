// v0.5.50c：把 670 只原型里缺席的蛊补进「投料视图」（舍利系除外），修「配方要求的蛊根本不在投料池」
const fs = require('fs');
const W = 'E:/安卓工程/';
const F = W + 'server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
const P = RT['原型'], G = RT['投料视图'];
const SARI = /舍利/;
let add = 0, skip = [];
for (const name of Object.keys(P)) {
  if (G[name]) continue;
  const p = P[name];
  if (SARI.test(name) || SARI.test(name)) { skip.push(name); continue; }
  G[name] = {
    '名称': name,
    '来源表': p['来源表'] || '战斗',
    E: p.E,
    F: p.F, M: p.M, T: p.T, R: p.R, S: p.S,
    '主元素': p['主元素'],
    '主元素值': p['主元素值'],
    '必需元素': p['必需元素'],
    '转数原文': p['转数原文'],
    '流派': p['流派'],
    '__kind': '蛊',
    '回炉系数': 0.4,
    '计入升转闸': false,
    '可作材料': true,
    '可产出': !!p['可产出']
  };
  add++;
}
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
console.log('补进投料视图 ' + add + ' 只，跳过舍利 ' + skip.length + ' 只（' + skip.join('、') + '）');
console.log('投料视图现在 ' + Object.keys(G).length + ' 条');
['黑豕蛊', '青丝蛊', '白豕蛊', '直撞蛊', '饭袋草蛊', '月霓裳'].forEach(n => {
  const g = G[n];
  console.log(' ' + n + '：' + (g ? 'T' + g.T + ' 主' + g['主元素'] + ' ' + JSON.stringify(g.E) : '仍无'));
});