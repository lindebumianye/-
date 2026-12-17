const fs=require('fs');
const g=fs.readFileSync('E:/安卓工程/tools/_建新系统表.js','utf8');
let a=g.indexOf('  魂形态: {'); let b=g.indexOf('  升仙', a); console.log(g.slice(a, b>0?b:a+2600));
console.log('=== 魂魄.json 魂形态 ===');
const s=JSON.parse(fs.readFileSync('E:/安卓工程/魂魄.json','utf8'));
console.log(JSON.stringify(s.魂形态, null, 1).slice(0, 1800));
