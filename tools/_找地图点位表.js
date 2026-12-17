const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const idx = [];
let i = -1;
while ((i = S.indexOf('可进入', i + 1)) !== -1) idx.push(i);
console.log('engine.js 中「可进入」出现', idx.length, '次');
for (const k of idx.slice(0, 8)) console.log('  ...', S.slice(Math.max(0, k - 160), k + 120).replace(/\n/g, '\\n'));
console.log('==== 江口');
let j = -1, c = 0;
while ((j = S.indexOf('江口', j + 1)) !== -1 && c < 6) { console.log('  ...', S.slice(Math.max(0, j - 200), j + 200).replace(/\n/g, '\\n')); c++; }