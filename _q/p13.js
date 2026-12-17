const fs=require('fs');
const b=fs.readFileSync('E:/安卓工程/tools/新系统客户端块.js','utf8');
const L=(i)=>b.slice(0,i).split('\n').length;
for(const kw of ['data-swallow','data-form','.形态','sig','function renderSoul']){
 let c=-1,n=0; while((c=b.indexOf(kw,c+1))>=0&&n<8){ console.log('['+kw+' @L'+L(c)+'] '+b.slice(Math.max(0,c-200),c+260).replace(/\n/g,' ⏎ ')); console.log('---'); n++ }
}
console.log('slice renderSoul -> renderAscend len', b.indexOf('function renderAscend')-b.indexOf('function renderSoul'));
