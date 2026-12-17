const E = require('E:/安卓工程/engine.js');
const W = E.WORLD, n = W.SURFACE_NAMES, g = W.grid;
const spots = ['巴家','乔家','蟾鸣山·贾家','罗家·天蓝山','武家·武仪山','侯家','影宗','夏家','柴家·人烟山','池家','翼家','羊家·鬼手山','五毒教','姚家','飞家'];
for (const name of spots) {
  const deep = name + '·深处';
  let r0=1e9,r1=-1,c0=1e9,c1=-1,cnt=0; const sur={};
  for (let r=0;r<g.length;r++) for (let c=0;c<g[r].length;c++) {
    const t=g[r][c]; if(t!==name&&t!==deep)continue;
    cnt++; if(r<r0)r0=r; if(r>r1)r1=r; if(c<c0)c0=c; if(c>c1)c1=c;
    const s=W.surfaceOf(r,c); sur[n[s]]=(sur[n[s]]||0)+1;
  }
  console.log(name, `r${r0} c${c0} ${c1-c0+1}x${r1-r0+1} 格=${cnt}`, JSON.stringify(sur));
}
