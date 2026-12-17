
/* ===== 阶段3c：两端版本契约（只提示，不阻断游戏）===== */
window.QM_BUILD_ID='v0.5.55';window.QM_HOTFIX_VERSION='v0.5.55';
window.QM_BUILD_SEEN=false;
function qmBuildBar(){var b=document.getElementById('qmBuildBar');
  if(!b){b=document.createElement('div');b.id='qmBuildBar';
    b.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;padding:6px 10px;'+
      'font:13px/1.5 sans-serif;text-align:center;background:#3a1010;color:#ffd7d7;'+
      'border-bottom:1px solid #a33;box-shadow:0 2px 8px rgba(0,0,0,.5)';
    document.body.appendChild(b);}return b;}
function qmBuildWarn(s){var b=qmBuildBar();b.textContent='⚠ '+s;b.style.display='block';}
window.qmBuildCheck=function(m){
  window.QM_BUILD_SEEN=true;
  var mine=window.QM_BUILD_ID||'?',srv=m&&m.build_id;
  if(srv!==mine){qmBuildWarn('版本不同步：客户端 '+mine+' / 服务端 '+(srv||'未上报')+
    ' —— 请同时覆盖完整包与安卓包，并重启 node server/index.js');return;}
  if(m.intents_ok===false){qmBuildWarn('服务端白名单缺意图：'+((m.missing||[]).join(',')||'未知')+
    ' —— 摆摊/炼化会失效，请重启 node server/index.js');return;}
  var b=document.getElementById('qmBuildBar');if(b)b.style.display='none';
};
