const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('function addStatus');
console.log('=== addStatus + 其后 1200 字 ===');
console.log(s.slice(i, i + 1500));
const j = s.indexOf('CTRL_STATUS');
console.log('\n=== CTRL_STATUS 定义 ===');
console.log(s.slice(j - 200, j + 300));