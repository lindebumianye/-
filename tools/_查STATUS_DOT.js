const fs = require('fs');
for (const p of ['E:/安卓工程/调参.json', 'E:/安卓工程/server/调参.json']) {
  if (!fs.existsSync(p)) continue;
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  console.log('\n=== ' + p + ' ===');
  console.log('STATUS_DOT = ' + JSON.stringify(d.STATUS_DOT));
  console.log('战斗段 keys: ' + Object.keys(d['战斗'] || {}).join(', '));
}
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
console.log('\nCFG.STATUS_DOT 定义处：');
let i = -1;
while ((i = s.indexOf('STATUS_DOT', i + 1)) >= 0) {
  console.log('  行 ' + s.slice(0, i).split('\n').length + ': ' + s.slice(Math.max(0, i - 90), i + 90).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\nDOT_STATUS 定义：');
const j = s.indexOf('DOT_STATUS =');
console.log(s.slice(j, j + 200));