const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const cnt = k => s.split(k).length - 1;
['player.power', '.power ', 'equipSince', 'growAdd', '基础力量', '面板'].forEach(k => console.log(k + ' → ' + cnt(k)));
let i = -1, n = 0;
console.log('\n=== player.power 用法 ===');
while ((i = s.indexOf('player.power', i + 1)) >= 0 && n < 10) {
  n++;
  console.log('  行 ' + s.slice(0, i).split('\n').length + ': ' + s.slice(Math.max(0, i - 110), i + 110).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== equipSince 用法 ===');
i = -1; n = 0;
while ((i = s.indexOf('equipSince', i + 1)) >= 0 && n < 8) {
  n++;
  console.log('  行 ' + s.slice(0, i).split('\n').length + ': ' + s.slice(Math.max(0, i - 120), i + 120).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== server 里 equipSince / power ===');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
['equipSince', 'p.power', '.power'].forEach(k => console.log('  ' + k + ' → ' + (sv.split(k).length - 1) + ' 处'));
i = -1; n = 0;
while ((i = sv.indexOf('equipSince', i + 1)) >= 0 && n < 6) {
  n++;
  console.log('  行 ' + sv.slice(0, i).split('\n').length + ': ' + sv.slice(Math.max(0, i - 130), i + 130).replace(/\r?\n/g, ' ⏎ '));
}