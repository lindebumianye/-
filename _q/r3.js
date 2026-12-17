const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
function show(kw, n=3, w=200, step=600){
  let i=-1,c=0,out=[];
  while((i=T.indexOf(kw,i+1))>=0&&c<n){ const seg=T.slice(Math.max(0,i-w),i+w).replace(/\s+/g,' '); if(!out.some(x=>x.slice(50,120)===seg.slice(50,120))) { out.push(seg); c++; } i+=step; }
  console.log('\n==== '+kw+' ('+(T.match(new RegExp(kw,'g'))||[]).length+') ====');
  out.forEach((x,k)=>console.log('#'+k+' '+x));
}
show('地灾十年',4,220); show('三次天劫',4,220); show('天劫百年',3,220); show('浩劫',3,220); show('青提仙元',3,200); show('地灵',2,200); show('仙窍碎片',2,200); show('仙元石',2,200);
