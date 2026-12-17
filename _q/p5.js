const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>j.slice(0,i).split('\n').length;
let c=-1,n=0; while((c=j.indexOf('castKillmove(',c+1))>=0&&n<10){ console.log('=== castKillmove call @L'+L(c)+' ==='); console.log(j.slice(c-700,c+420)); n++ }
