const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
let i = -1;
while ((i = s.indexOf('GU_BATTLE.gu', i + 1)) >= 0) {
  const ln = s.slice(0, i).split('\n').length;
  console.log('\n行 ' + ln + ': ' + JSON.stringify(s.slice(Math.max(0, i - 200), i + 220)));
}
console.log('\n===== Object.assign 各处 =====');
i = -1;
while ((i = s.indexOf('Object.assign', i + 1)) >= 0) {
  const ln = s.slice(0, i).split('\n').length;
  console.log('行 ' + ln + ': ' + JSON.stringify(s.slice(i, i + 200)));
}