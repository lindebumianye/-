const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>j.slice(0,i).split('\n').length;
let k=j.indexOf("case 'gu_use'"); console.log('@L'+L(k)); console.log(j.slice(k, k+1600));
k=j.indexOf("case 'equip_set'"); console.log('=== equip_set ==='); console.log(j.slice(k, k+1500));
k=j.indexOf('const INTENTS'); let e=j.indexOf(']);', k); console.log('=== INTENTS full ==='); console.log(j.slice(k, e+3));
