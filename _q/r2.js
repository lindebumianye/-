const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
function show(kw, n=4, w=170, step=350){
  let i=-1,c=0,out=[];
  while((i=T.indexOf(kw,i+1))>=0&&c<n){ out.push(T.slice(Math.max(0,i-w),i+w).replace(/\s+/g,' ')); c++; i+=step; }
  console.log('\n==== '+kw+' ('+(T.match(new RegExp(kw,'g'))||[]).length+') ====');
  out.forEach((x,k)=>console.log('#'+k+' '+x));
}
show('小福地',3,200); show('中福地',2,200); show('大福地',2,200); show('上福地',2,200); show('特等福地',2,200); show('福地品级',3,220);
