const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['immuneStatus', '威慑', '恐惧'].forEach(k => {
  console.log('\n===== ' + k + ' =====');
  let idx = -1, n = 0;
  while ((idx = s.indexOf(k, idx + 1)) > 0 && n < 6) {
    console.log('@' + idx + '  ...' + s.slice(Math.max(0, idx - 110), idx + 110).replace(/\n/g, ' ') + '...');
    n++;
  }
  console.log('  共 ' + (s.split(k).length - 1) + ' 处');
});