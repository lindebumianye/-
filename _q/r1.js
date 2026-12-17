const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
console.log('len',T.length, 'has 升仙', (T.match(/升仙/g)||[]).length, '碎窍',(T.match(/碎窍/g)||[]).length,'纳气',(T.match(/纳气/g)||[]).length,'放蛊',(T.match(/放蛊/g)||[]).length,'地灾',(T.match(/地灾/g)||[]).length,'天劫',(T.match(/天劫/g)||[]).length,'仙窍',(T.match(/仙窍/g)||[]).length,'福地',(T.match(/福地/g)||[]).length);
for(const kw of ['碎窍','纳气','放蛊','师法自然','三气','同化']){
  let i=-1,n=0,out=[];
  while((i=T.indexOf(kw,i+1))>=0&&n<6){ out.push(T.slice(Math.max(0,i-120),i+160).replace(/\s+/g,' ')); n++; i+=kw.length+200; }
  console.log('\n==== '+kw+' ====');
  out.forEach((x,k)=>console.log('#'+k+' '+x));
}
