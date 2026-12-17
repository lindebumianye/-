const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8').replace(/\r\n/g,'\n');
const L=j.split('\n');
for(let i=5152;i<5200;i++) console.log((i+1)+': '+L[i].slice(0,240));
