const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const d2 = JSON.parse(fs.readFileSync('E:/安卓工程/2r数据.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('=== 2r数据 合炼/配方相关键 ===');
for (const k of Object.keys(d2)) if (/合炼|配方|炼/.test(k)) console.log('  ' + k + ' → ' + JSON.stringify(d2[k]).slice(0, 600));

console.log('\n=== server: refine_start 分支 ===');
const i = sv.indexOf("case 'refine_start'");
console.log(i > 0 ? sv.slice(i, i + 2600) : '（无该分支）');

console.log('\n=== engine: refineCheck ===');
const j = en.indexOf('function refineCheck');
console.log(j > 0 ? en.slice(j, j + 2000) : '（无）');