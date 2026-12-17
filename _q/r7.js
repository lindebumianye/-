const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
for(const kw of ['红枣仙元','白荔仙元','黄杏仙元']){ const i=T.indexOf(kw); console.log('\n== '+kw+' ==\n'+T.slice(Math.max(0,i-160),i+120).replace(/\s+/g,' ')); }
