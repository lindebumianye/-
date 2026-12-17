const fs=require('fs');
const b=fs.readFileSync('E:/安卓工程/tools/新系统客户端块.js','utf8');
const a=b.indexOf('  body.addEventListener'); const z=b.indexOf('  // =====');
console.log(b.slice(a, a+1900));
