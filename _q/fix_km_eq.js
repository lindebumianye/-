const fs=require('fs'); const f='E:/安卓工程/server/index.js'; let s=fs.readFileSync(f,'utf8');
const a=`  let res;
  try { res = E.resolvePlayerAction(ctx, [key], false, false); }
  finally { delete E.GU_SKILLS[key]; }`;
const b=`  let res;
  /* r8：引擎 v0.4.14 起要求「装入空窍」才肯施放——杀招临时蛊不是真的装在空窍里，这里临时借出空窍位，结算完立刻归还 */
  const _eqKm = (ctx && ctx.player && Array.isArray(ctx.player.equipped)) ? ctx.player.equipped : (Array.isArray(p && p.equipped) ? p.equipped : null);
  if (_eqKm) _eqKm.push(key);
  try { res = E.resolvePlayerAction(ctx, [key], false, false); }
  finally {
    delete E.GU_SKILLS[key];
    if (_eqKm) { const _ki = _eqKm.indexOf(key); if (_ki >= 0) _eqKm.splice(_ki, 1); }
  }`;
if(s.split(a).length!==2) throw new Error('anchor');
s=s.replace(a,b); fs.writeFileSync(f,s); console.log('castKillmove equipped borrow patched');
const f2='E:/压测/服_新系统/server/index.js'; let t=fs.readFileSync(f2,'utf8');
if(t.split(a).length!==2) throw new Error('anchor2'); t=t.replace(a,b); fs.writeFileSync(f2,t); console.log('synced staging');
