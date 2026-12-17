const fs=require('fs');
const T=fs.readFileSync('E:/蛊真人原文.txt','utf8').replace(/\r/g,'');
function show(kw, n=3, w=200, step=900){
  let i=-1,c=0; console.log('\n==== '+kw+' ('+(T.match(new RegExp(kw,'g'))||[]).length+') ====');
  while((i=T.indexOf(kw,i+1))>=0&&c<n){ console.log('#'+c+' '+T.slice(Math.max(0,i-w),i+w).replace(/\s+/g,' ')); c++; i+=step; }
}
show('七转蛊仙的仙元',3,200); show('仙元分为',2,250); show('白空仙元',2,180); show('七转仙元',2,200); show('时光流速',4,180,1500); show('光阴小脉',3,160); show('光阴长河',2,180,20);
