const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD, n = W.SURFACE_NAMES;
const spots = {'黄果山':[303,79],'凤凰山':[172,255],'百炼山':[167,134],'花果山':[99,80],'云竹山脉':[214,77],'紫竹山':[184,220]};
for (const [name,[r,c]] of Object.entries(spots)){
  const cnt={};
  for(let dr=-8;dr<=8;dr++)for(let dc=-8;dc<=8;dc++){
    const rr=r+dr,cc=c+dc; if(rr<0||cc<0||rr>=W.rows||cc>=W.cols)continue;
    const x=W.surfaceOf(rr,cc); cnt[n[x]]=(cnt[n[x]]||0)+1;
  }
  console.log(name, `r${r}c${c}`, JSON.stringify(cnt));
}
