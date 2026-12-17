const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['extraActions', 'me.reflect', 'reflect'].forEach(k => {
  const n = s.split(k).length - 1;
  console.log('\n===== ' + k + '（' + n + ' 处）=====');
  let idx = -1, c = 0;
  while ((idx = s.indexOf(k, idx + 1)) > 0 && c < 5) {
    console.log('@' + idx + ' ' + s.slice(Math.max(0, idx - 130), idx + 130).replace(/\n/g, ' '));
    c++;
  }
});