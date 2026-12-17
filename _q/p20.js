const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
let i=-1; while((i=s.indexOf('castKillmove(',i+1))>=0){ const ln=s.slice(0,i).split('\n').length; console.log('L'+ln+': '+s.slice(i-160,i+90).replace(/\n/g,' ⏎ ')); console.log('---'); }
