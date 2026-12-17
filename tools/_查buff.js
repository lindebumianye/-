const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('const GU_STAT_MAP');
console.log('=== GU_STAT_MAP ===');
console.log(s.slice(i, i + 1400));
const j = s.indexOf("case 'buff'");
console.log('\n=== buff 分支 ===');
console.log(s.slice(j, j + 2200));