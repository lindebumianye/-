const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
console.log(s.slice(1293900, 1295100));