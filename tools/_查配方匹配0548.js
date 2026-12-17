const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8').split('\n');
s.forEach((l, i) => {
  if (/输入材料|配方匹配|recipe|固定配方/.test(l)) console.log((i + 1) + ': ' + l.trim().slice(0, 130));
});