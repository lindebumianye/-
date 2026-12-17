const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const i = s.indexOf("case 'gu_craft'");
console.log('位置行 ' + s.slice(0, i).split('\n').length);
console.log(s.slice(i, i + 3600));