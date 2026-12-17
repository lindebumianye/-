/* 导出第六批 blob 掩码 */
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const BATCH = [
  ['巴家','w58'],['乔家','w59'],['蟾鸣山·贾家','w60'],['罗家·天蓝山','w61'],
  ['武家·武仪山','w62'],['侯家','w63'],['影宗','w64'],['夏家','w65'],
  ['柴家·人烟山','w66'],['池家','w67'],['翼家','w68'],['羊家·鬼手山','w69'],
  ['五毒教','w70'],['姚家','w71'],['飞家','w72'],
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
fs.writeFileSync('E:/压测/out/_batch6_mask.json', JSON.stringify(out));
console.log('ok');
