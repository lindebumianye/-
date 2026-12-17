const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>j.slice(0,i).split('\n').length;
let c=-1,n=0; while((c=j.indexOf('equipped:',c+1))>=0&&n<40){ const s=j.slice(Math.max(0,c-50),c+140).replace(/\n/g,' ⏎ '); console.log('@L'+L(c)+'  '+s); n++ }
console.log('=== 2620-2632 ==='); const lines=j.split('\n'); for(let i=2618;i<2632;i++) console.log((i+1)+': '+lines[i].slice(0,260));
