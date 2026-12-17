const fs=require('fs');
const e=fs.readFileSync('E:/安卓工程/engine.js','utf8');
let c=-1,n=0; while((c=e.indexOf('SOUL_SHAPES',c+1))>=0&&n<20){ console.log('@L'+e.slice(0,c).split('\n').length+' '+e.slice(Math.max(0,c-60),c+80).replace(/\n/g,' ⏎ ')); n++ }
