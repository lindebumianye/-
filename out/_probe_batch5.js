const E = require('E:/安卓工程/engine.js');
const W = E.WORLD, n = W.SURFACE_NAMES, g = W.grid;
const spots = ['义天山','悬磁山·雷磁山','雷流山','百兽山','三叉山','飞猴山','蜈蚣峡谷','铁牙山','玄冥山','剑断山谷','白骨山','紫幽山'];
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
