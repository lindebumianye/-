const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('function buffTargetOf');
console.log(s.slice(i, i + 500));
const j = s.indexOf('function recalcUnit');
const blk = s.slice(j, j + 2600);
console.log('\n=== recalcUnit 里 mods 的处理 ===');
const k = blk.indexOf('mods');
console.log(blk.slice(Math.max(0, k - 300), k + 1600));