const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
for (const w of ['束缚', '禁疗', '中毒', '潮湿', '流血', '眩晕', '麻痹']) {
  let i = S.indexOf(w), n = 0;
  while (i >= 0 && n < 2) { console.log(w, '→', S.slice(Math.max(0, i - 90), i + 60).replace(/\s+/g, ' ')); i = S.indexOf(w, i + 1); n++; }
  if (n === 0) console.log(w, '→ 无');
}