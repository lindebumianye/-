const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
const m={}; let re=/([\u4e00-\u9fa5]{2})仙元/g,x; while((x=re.exec(T))){ m[x[1]]=(m[x[1]]||0)+1; }
console.log(Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,14).map(e=>e[0]+'×'+e[1]).join(' '));
for(const kw of ['白荔仙元','黄杏仙元','碧空仙元','混沌劫','万劫']){ console.log(kw,(T.match(new RegExp(kw,'g'))||[]).length); }
