const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
let i = S.indexOf('function isDanger');
console.log(S.slice(i, i + 700));