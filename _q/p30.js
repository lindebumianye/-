const fs=require('fs');
const s=fs.readFileSync('E:/压测/服_新系统/server/smoke-new-sys.js','utf8');
const i=s.indexOf('满 9 条再使用');
console.log(s.slice(i-1500,i+900));
