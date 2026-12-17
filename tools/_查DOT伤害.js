const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
// 找 tickStatuses
const i = s.indexOf('function tickStatuses');
console.log('tickStatuses @ ' + i);
console.log(s.slice(i, i + 3200));