const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const cnt = k => s.split(k).length - 1;
['永久', 'perm', 'worldDays', 'recalcUnit', 'player.atk', 'atkBonus', '成长', '每5', '游戏日'].forEach(k => console.log(k + ' → ' + cnt(k) + ' 处'));

console.log('\n=== recalcUnit ===');
let i = s.indexOf('function recalcUnit');
console.log(s.slice(i, i + 1600));

console.log('\n=== worldDays 推进点（前 12 处）===');
let j = -1, n = 0;
while ((j = s.indexOf('worldDays', j + 1)) >= 0 && n < 12) {
  n++;
  const ln = s.slice(0, j).split('\n').length;
  console.log('  行 ' + ln + ': ' + s.slice(Math.max(0, j - 70), j + 90).replace(/\r?\n/g, ' ⏎ '));
}