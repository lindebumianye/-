const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['player.power', 'powerBonusOf', 'LEGACY_GU'].forEach(k => {
  const n = s.split(k).length - 1;
  console.log('\n===== ' + k + '（' + n + '）=====');
  let i = -1, c = 0;
  while ((i = s.indexOf(k, i + 1)) > 0 && c < 8) {
    console.log('@' + i + ' ' + s.slice(Math.max(0, i - 120), i + 160).replace(/\n/g, ' '));
    c++;
  }
});