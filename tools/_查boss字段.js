const fs = require('fs');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');

console.log('=== tryTame 完整 ===');
const i = en.indexOf('function tryTame');
console.log(i > 0 ? en.slice(i, i + 1700) : '（无）');

console.log('\n=== makeEnemy 里 boss 赋值 ===');
let j = -1, n = 0;
while ((j = en.indexOf('boss', j + 1)) >= 0 && n < 14) {
  n++;
  const line = en.slice(0, j).split('\n').length;
  if (line > 14000) console.log('  行 ' + line + ': ' + en.slice(Math.max(0, j - 130), j + 130).replace(/\r?\n/g, ' ⏎ '));
}

console.log('\n=== 野猪王 / boarKing 定义 ===');
j = en.indexOf("boarKing");
console.log(en.slice(Math.max(0, j - 400), j + 900));

console.log('\n=== 水蜗 相关 ===');
j = -1; n = 0;
while ((j = en.indexOf('水蜗', j + 1)) >= 0 && n < 5) {
  n++;
  console.log('  行 ' + en.slice(0, j).split('\n').length + ': ' + en.slice(Math.max(0, j - 160), j + 200).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== server 里 野猪王/水蜗 ===');
for (const k of ['野猪王', '水蜗', 'boarKing', 'isBoss']) {
  j = -1; n = 0;
  while ((j = sv.indexOf(k, j + 1)) >= 0 && n < 3) {
    n++;
    console.log('  [' + k + '] 行 ' + sv.slice(0, j).split('\n').length + ': ' + sv.slice(Math.max(0, j - 110), j + 130).replace(/\r?\n/g, ' ⏎ '));
  }
}