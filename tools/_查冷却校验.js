const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['冷却中', '还在冷却', '未放入空窍', 'canCastGu', 'function resolvePlayerAction'].forEach(k => {
  const n = s.split(k).length - 1;
  console.log('\n===== ' + k + '（' + n + '）=====');
  let idx = -1, c = 0;
  while ((idx = s.indexOf(k, idx + 1)) > 0 && c < 3) {
    console.log('@' + idx + ' ' + s.slice(Math.max(0, idx - 260), idx + 260).replace(/\n/g, ' '));
    c++;
  }
});