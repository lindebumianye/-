const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
let idx = -1, c = 0;
while ((idx = s.indexOf('cooldowns', idx + 1)) > 0 && c < 12) {
  console.log('@' + idx + '  ' + s.slice(Math.max(0, idx - 150), idx + 150).replace(/\n/g, ' '));
  console.log('---');
  c++;
}
console.log('共 ' + (s.split('cooldowns').length - 1) + ' 处');