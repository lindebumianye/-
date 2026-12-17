const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('function hitE');
console.log(s.slice(i, i + 1800));
const j = s.indexOf('const guMul');
console.log('\n=== guMul ===');
console.log(s.slice(j, j + 400));