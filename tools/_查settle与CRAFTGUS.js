const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
console.log('=== settleCraftJobs 完整 ===');
const i = sv.indexOf('function settleCraftJobs');
console.log(sv.slice(i, i + 2200));
console.log('\n=== CRAFT_GUS 定义 ===');
const j = sv.indexOf('CRAFT_GUS');
console.log(sv.slice(Math.max(0, j - 300), j + 500));
console.log('\n=== CRAFT_MATS / CRAFT 来源 ===');
for (const k of ['const CRAFT =', 'CRAFT_MATS =', 'CRAFT_GUS =']) {
  const p = sv.indexOf(k);
  if (p > 0) console.log(k + ' → 行 ' + sv.slice(0, p).split('\n').length + ': ' + sv.slice(p, p + 260).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== 幡然/浪子 是否在 CRAFT_GUS/CRAFT_MATS ===');
console.log('幡然蛊: ' + (sv.includes('幡然蛊') ? 'server 有' : 'server 无'));
const craftFile = 'E:/安卓工程/自创蛊_算法.js';
const ca = fs.readFileSync(craftFile, 'utf8');
console.log('算法文件里 幡然: ' + (ca.includes('幡然') ? '有' : '无') + ' | 浪子: ' + (ca.includes('浪子') ? '有' : '无'));