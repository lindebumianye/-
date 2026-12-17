const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = S.indexOf('return { cd, miss, hit, pity, checked');
console.log(JSON.stringify(S.slice(i - 10, i + 220)));