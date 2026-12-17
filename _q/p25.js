const fs=require('fs'); const L=fs.readFileSync('E:/安卓工程/server/index.js','utf8').split('\n');
for(let i=4255;i<4440;i++){ const t=L[i]; if(t && t.trim()) console.log((i+1)+': '+t.slice(0,230)); }
