const fs=require('fs'); const L=fs.readFileSync('E:/安卓工程/tools/_建新系统表.js','utf8').split('\n');
for(let i=112;i<160;i++) console.log((i+1)+': '+L[i]);
