const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>j.slice(0,i).split('\n').length;
let c=-1,n=0; while((c=j.indexOf('soul:',c+1))>=0&&n<25){ console.log('soul: @L'+L(c)+'  '+j.slice(Math.max(0,c-70),c+120).replace(/\n/g,' ⏎ ')); n++ }
console.log('=== INTENTS add ===');
c=-1; while((c=j.indexOf('INTENTS.add',c+1))>=0){ console.log('@L'+L(c)+' '+j.slice(c-40,c+110).replace(/\n/g,' ⏎ ')); }
