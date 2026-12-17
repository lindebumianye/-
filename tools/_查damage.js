const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf("case 'damage'");
console.log('=== damage 分支 ===');
console.log(s.slice(i, i + 2600));
console.log('\n=== 全局搜 enemy_all / ally_all / all ===');
['enemy_all', 'ally_all', "'all'"].forEach(k => console.log(k + ' → ' + (s.split(k).length - 1) + ' 处'));