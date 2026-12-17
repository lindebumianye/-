const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const cnt = (k) => s.split(k).length - 1;
['GU_BATTLE_BEGIN', 'GU_BATTLE_END', 'GU_BATTLE', 'gu: {', 'GU_BATTLE.gu', 'Object.assign'].forEach(k => console.log(k + ' → ' + cnt(k)));
// 列出所有 gu: { 出现位置与上下文
let i = -1, n = 0;
while ((i = s.indexOf('gu: {', i + 1)) >= 0) {
  n++;
  const line = s.slice(0, i).split('\n').length;
  console.log('\n#' + n + ' 行 ' + line + ' 上下文: ' + JSON.stringify(s.slice(Math.max(0, i - 120), i + 40)));
}
// 找 月芒蛊 出现次数
console.log('\n"月芒蛊" 出现 ' + cnt('月芒蛊') + ' 次');
let j = -1;
while ((j = s.indexOf('"月芒蛊"', j + 1)) >= 0) {
  console.log('  行 ' + s.slice(0, j).split('\n').length);
}