const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
console.log('=== s.power 用法 ===');
let i = -1, n = 0;
while ((i = sv.indexOf('s.power', i + 1)) >= 0 && n < 10) {
  n++;
  console.log('  行 ' + sv.slice(0, i).split('\n').length + ': ' + sv.slice(Math.max(0, i - 150), i + 150).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== gu_use 通道 ===');
i = sv.indexOf('gu_use');
console.log('首次 ' + i);
let j = -1, m = 0;
while ((j = sv.indexOf('gu_use', j + 1)) >= 0 && m < 6) {
  m++;
  console.log('  行 ' + sv.slice(0, j).split('\n').length + ': ' + sv.slice(Math.max(0, j - 130), j + 200).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== 玩家初始 power 定义 ===');
const e = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const k2 = e.indexOf('power:');
console.log(e.slice(Math.max(0, k2 - 300), k2 + 400));