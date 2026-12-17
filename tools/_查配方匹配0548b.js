const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8').split('\n');
// 找 输入材料 被比较的地方（=== 或 includes）
s.forEach((l, i) => {
  if (/输入材料/.test(l) && /===|includes|every|some|filter/.test(l)) console.log((i + 1) + ': ' + l.trim().slice(0, 160));
});
console.log('--- 3240~3270 ---');
for (let i = 3239; i < 3270; i++) console.log((i + 1) + ': ' + s[i].slice(0, 150));