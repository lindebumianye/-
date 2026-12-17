/* 导出第四批 blob 掩码 */
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const BATCH = [
  ['野松林','w32'],['狗熊岭','w33'],['月下竹林','w34'],['山鹿草甸','w35'],
  ['山溪瀑布','w36'],['猴群石林','w37'],['毒虫崖','w38'],['狮子岭','w39'],
  ['黑棘林','w40'],['寒潭','w41'],['铁鳞坡','w42'],['刺棘林','w43'],
  ['豺狼领地','w44'],['赤炎坡','w45'],
];
const out = {};
for (const [name, slug] of BATCH) {
  const deep = name + '·深处';
  let r0=1e9,r1=-1,c0=1e9,c1=-1; const cells=[];
  for (let r=0;r<W.grid.length;r++) for (let c=0;c<W.grid[r].length;c++) {
    const t=W.grid[r][c]; if(t!==name&&t!==deep)continue;
    cells.push([r,c]);
    if(r<r0)r0=r; if(r>r1)r1=r; if(c<c0)c0=c; if(c>c1)c1=c;
  }
  const w=c1-c0+1,h=r1-r0+1;
  const mask=Array.from({length:h},()=>Array(w).fill(0));
  for (const [r,c] of cells) mask[r-r0][c-c0]=1;
  out[slug]={name,w,h,mask};
}
fs.writeFileSync('E:/压测/out/_batch4_mask.json', JSON.stringify(out));
console.log('ok');
