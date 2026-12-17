const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const i = s.indexOf("'gu_use'");
console.log('=== gu_use 分支 ===');
console.log(s.slice(i, i + 1800));