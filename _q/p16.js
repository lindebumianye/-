const fs=require('fs'); const L=fs.readFileSync('E:/安卓工程/engine.js','utf8').split('\n');
console.log(L.slice(36525,36548).join('\n').slice(0,1500));
console.log('=====');console.log(L.slice(37018,37030).join('\n').slice(0,1400));
