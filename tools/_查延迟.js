const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['\u5ef6\u8fdf', 'pendingDamage', 'delayed'].forEach(k => {
  const n = s.split(k).length - 1;
  console.log('\n===== ' + k + '（' + n + ' 处）=====');
  let i = -1, c = 0;
  while ((i = s.indexOf(k, i + 1)) > 0 && c < 6) {
    console.log('@' + i + ' ' + s.slice(Math.max(0, i - 150), i + 200).replace(/\n/g, ' '));
    c++;
  }
});