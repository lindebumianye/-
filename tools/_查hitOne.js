const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('const hitOne');
console.log(s.slice(i, i + 2000));