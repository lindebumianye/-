const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const a=s.indexOf('function castKillmove'); const b=s.indexOf('\n}', a);
console.log(s.slice(a, b+3));
