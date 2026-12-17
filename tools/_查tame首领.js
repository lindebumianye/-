const fs = require('fs');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');

console.log('=== tame 相关关键词计数 ===');
for (const k of ["'tame'", 'tame', 'boarKing', '水蜗', '野猪王', '首领', 'isBoss', 'boss']) {
  console.log('  ' + k.padEnd(10) + ' engine=' + (en.split(k).length - 1) + '  server=' + (sv.split(k).length - 1));
}

console.log('\n=== engine 里 type === "tame" 的实现 ===');
let i = en.indexOf("f.type === 'tame'");
if (i < 0) i = en.indexOf('"tame"');
if (i < 0) i = en.indexOf("'tame'");
console.log('位置 ' + i + '（行 ' + en.slice(0, i).split('\n').length + '）');
console.log(en.slice(Math.max(0, i - 400), i + 2600));