/* 导出第五批 blob 掩码 */
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const BATCH = [
  ['义天山','w46'],['悬磁山·雷磁山','w47'],['雷流山','w48'],['百兽山','w49'],
  ['三叉山','w50'],['飞猴山','w51'],['蜈蚣峡谷','w52'],['铁牙山','w53'],
  ['玄冥山','w54'],['剑断山谷','w55'],['白骨山','w56'],['紫幽山','w57'],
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
fs.writeFileSync('E:/压测/out/_batch5_mask.json', JSON.stringify(out));
console.log('ok');
