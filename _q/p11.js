const fs=require('fs');
const g=fs.readFileSync('E:/安卓工程/tools/_建新系统表.js','utf8');
console.log('len', g.length);
let k=g.indexOf('writeFileSync'); console.log(g.slice(Math.max(0,k-500), k+500));
