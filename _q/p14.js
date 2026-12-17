const fs=require('fs');
const b=fs.readFileSync('E:/安卓工程/tools/新系统客户端块.js','utf8');
const a=b.indexOf('  function renderSoul'); const z=b.indexOf('  /* ---------- 视图：升仙');
console.log(b.slice(a, z));
const c=b.indexOf('  body.addEventListener'); console.log('==== HANDLER ===='); console.log(b.slice(c, c+560));
