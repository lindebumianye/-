const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
let i=T.indexOf('终于到了最关键的时刻');
console.log('=== 放蛊（太白云生） ===');
console.log(T.slice(i-60,i+1500).replace(/\s+/g,' '));
i=T.indexOf('而特等福地更加广袤');
console.log('\n=== 特等福地 ===');
console.log(T.slice(i-80,i+520).replace(/\s+/g,' '));
