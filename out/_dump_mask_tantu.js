/* 导出三大江口湾滩涂六处真实 blob 掩码 */
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const BATCH = [
  ['碧口','w02'],['碧湾','w04'],['江湾','w05'],
  ['黄口','w07'],['黄湾','w08'],['江口','w10'],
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
  /* 外扩一圈的真实 surface：1=水，其余视为陆；避免把干流当成岸 */
  const surf=Array.from({length:h+2},(_,i)=>Array.from({length:w+2},(_,j)=>{
    const r=r0-1+i,c=c0-1+j;
    if(r<0||c<0||r>=W.grid.length||c>=W.grid[r].length)return 0;
    return W.surfaceOf(r,c);
  }));
  out[slug]={name,r0,c0,w,h,mask,surf};
}
fs.writeFileSync('E:/压测/out/_tantu_mask.json', JSON.stringify(out));
console.log('ok', Object.keys(out).join(','));
