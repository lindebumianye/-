const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/engine.js','utf8');
const k=s.indexOf('未装入空窍，无法施放');
console.log(s.slice(k-900,k+260));
