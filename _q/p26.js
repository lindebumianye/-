const fs=require('fs');
const b=fs.readFileSync('E:/安卓工程/tools/新系统客户端块.js','utf8');
const a=b.indexOf('  function renderAscend'); const z=b.indexOf('  /* ---------- 视图：仙窍');
console.log(b.slice(a, z));
