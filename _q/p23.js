const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>s.slice(0,i).split('\n').length;
for(const kw of ["case 'ascend_step'","case 'aperture_enter'","case 'aperture_action'","case 'aperture_leave'","xianyuan","ascend_step","function apex","APERTURE","灾劫","师法"]){
  let c=-1,n=0,arr=[]; while((c=s.indexOf(kw,c+1))>=0&&n<10){ arr.push('L'+L(c)); n++; }
  console.log(kw+' x'+((s.match(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length)+' @ '+arr.join(','));
}
