const fs = require('fs');
const ch = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');

console.log('=== client 里 refine_start 的发送点 ===');
let i = -1, n = 0;
while ((i = ch.indexOf("refine_start", i + 1)) >= 0 && n < 6) {
  n++;
  console.log('\n行 ' + ch.slice(0, i).split('\n').length + ': ' + ch.slice(Math.max(0, i - 260), i + 200).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== refinePlan 完整 ===');
const j = ch.indexOf('function refinePlan');
console.log(j > 0 ? ch.slice(j, j + 1600) : '（未找到 refinePlan）');
console.log('\n=== client 里 gu_craft / gu_refine 发送点 ===');
for (const kw of ['gu_craft', 'gu_refine']) {
  let k = -1, m = 0;
  while ((k = ch.indexOf(kw, k + 1)) >= 0 && m < 2) {
    m++;
    console.log('\n[' + kw + '] 行 ' + ch.slice(0, k).split('\n').length + ': ' + ch.slice(Math.max(0, k - 200), k + 160).replace(/\r?\n/g, ' ⏎ '));
  }
}