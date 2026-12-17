
/* ===== v0.1.4 · 步骤 6 差量推流（客户端应用端） =====
   服务端按能力分流：只有 hello 声明 caps.patch=1 的客户端才收 type:'patch'；
   老包 / 浏览器老页永远收原样全量 snapshot，零新增字段。
   本层把 patch 还原成完整 snapshot 对象，由 qm014 改写 e.data，
   整条 onmessage 链路（wrapMsg → origOnMessage → 游戏 render）完全透明。 */
(function(){
'use strict';
var CACHE=null, REV=-1;
var ST={full:0,patch:0,ops:0,dels:0,fallback:0,errors:0};
function setPath(o,p,v){
  var cur=o;
  for(var i=0;i<p.length-1;i++){
    var k=p[i];
    if(!cur[k]||typeof cur[k]!=='object')cur[k]={};
    cur=cur[k];
  }
  cur[p[p.length-1]]=v;
}
function delPath(o,p){
  var cur=o;
  for(var i=0;i<p.length-1;i++){
    var k=p[i];
    if(!cur||typeof cur[k]!=='object')return;
    cur=cur[k];
  }
  if(cur&&p.length)delete cur[p[p.length-1]];
}
function requestFull(){
  ST.fallback++;
  try{
    /* net_full_sync 在 qm014 的排除列表里 → 不带 net_seq，服务端按原路径清基线回全量 */
    if(typeof window.send==='function')window.send({type:'net_full_sync'});
  }catch(e){ST.errors++;}
}
window.QM_PATCH_APPLY=function(m){
  if(!m||m.type!=='patch')return null;
  if(m.full){                       /* 基线帧：整份权威 snapshot */
    CACHE=m.full; REV=m.rev; ST.full++;
    return CACHE;
  }
  if(!CACHE||m.base!==REV){ requestFull(); return null; }
  var ops=m.ops||[],del=m.del||[],i;
  for(i=0;i<del.length;i++)delPath(CACHE,del[i]);
  for(i=0;i<ops.length;i++)setPath(CACHE,ops[i][0],ops[i][1]);
  REV=m.rev; ST.patch++; ST.ops+=ops.length; ST.dels+=del.length;
  return CACHE;
};
window.QM_PATCH_RESET=function(){CACHE=null;REV=-1;};
window.QM_PATCH_INFO=function(){return {ready:1,rev:REV,hasCache:!!CACHE,stats:ST};};
})();
