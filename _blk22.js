
/* ===== v0.1.5 · D 档 / 6b 原生能力接入层 =====
   全部调用都做优雅降级：旧 APK(16) 没有新桥方法时整段静默跳过，
   所以 v0.1.5 热更仍可下发给 min_native=16 的老包，不强制升级。

   边界（写死，别被后续改动无意破坏）：
     · 不接管 send / 不裁决数值 / 不推进世界时钟 —— 仍是服务端权威。
     · 离线只做「只读现场 + 标识 + 操作暂存提示」；断线补发沿用 v0.1.2 的 NET.queue。
       遇怪结果、掉落、战斗结算、WORLD.days 全在服务端，离线一律不本地定稿。
     · 不把原生 VSYNC 时间戳强灌进 rAF（双时间轴会漂移），只提供单调时钟
       与帧节拍观测；A 档的 Math.min(60,dt) 已是防跳保护。 */
(function(){
'use strict';
if(typeof document==='undefined'||typeof window==='undefined')return;
var NAT=(function(){try{return (window.QMApp&&typeof window.QMApp==='object')?window.QMApp:null;}catch(e){return null;}})();
function call(name,def){try{return NAT&&typeof NAT[name]==='function'?NAT[name]():def;}catch(e){return def;}}

/* ---------- 单调时钟（不受系统时间被改影响）---------- */
window.QM_NOW=function(){
  var v=call('monotonicNow',null);
  return (typeof v==='number'&&v>=0)?v:((typeof performance!=='undefined'&&performance.now)?performance.now():Date.now());
};
/* ---------- VSYNC 帧节拍观测（原生每秒汇总一次）---------- */
window.QM_VSYNC_INFO={fps:null,slow:0,ts:0,updates:0};
window.QM_VSYNC=function(d){
  try{
    if(!d||typeof d!=='object')return;
    window.QM_VSYNC_INFO.fps=(typeof d.fps==='number')?d.fps:window.QM_VSYNC_INFO.fps;
    window.QM_VSYNC_INFO.slow=Number(d.slow)||0;
    window.QM_VSYNC_INFO.ts=Number(d.ts)||0;
    window.QM_VSYNC_INFO.updates++;
  }catch(e){}
};
window.QM_INTEGRITY={ok:call('isIntegrityOk',true),status:String(call('getIntegrityStatus','未启用（浏览器/旧壳）')||'')};
window.QM_NATIVE_INFO=function(){
  return {ready:1,edition:String(call('getNativeEdition','web')||'web'),
    hasBridge:!!NAT,monotonicNow:window.QM_NOW(),
    vsync:window.QM_VSYNC_INFO,integrity:window.QM_INTEGRITY,
    offline:!!document.body.classList.contains('qm-offline'),
    serverUrl:String(call('getServerUrl','')||''),
    inviteCode:String(call('getInviteCode','')||'')};
};

/* ---------- 地址 / 邀请码下发纠偏（手动 > 下发 > 编译期）---------- */
function applyConfig(){
  try{
    var u=document.getElementById('url');
    var su=String(call('getServerUrl','')||'').trim();
    var unlocked=false;
    try{unlocked=localStorage.getItem('qm3l_url_unlocked')==='1';}catch(e){}
    if(u&&su&&!unlocked&&/^ws:\/\//.test(su)&&su!==String(u.value||'').trim()){
      u.value=su;
      u.setAttribute('placeholder',su);
      var tip=document.getElementById('qm3lUrlTip');
      if(tip&&window.QM3L_READY)tip.innerHTML='服务器地址已由服务端下发：<b>'+su.replace(/</g,'&lt;')+'</b> · 已锁定';
    }
    var code=document.getElementById('code');
    var ic=String(call('getInviteCode','')||'').trim();
    /* 只在仍是内置占位码时覆盖，绝不盖掉玩家手填的码 */
    if(code&&ic&&String(code.value||'').trim()==='QINGMAO-2026'&&ic!=='QINGMAO-2026'){
      code.value=ic;
    }
  }catch(e){}
}

/* ---------- 离线只读态 ---------- */
var bar=null,offline=false;
function ensureBar(){
  if(bar)return bar;
  bar=document.createElement('div');
  bar.id='qmOfflineBar';
  bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99998;'
    +'padding:5px 10px;text-align:center;font-size:11px;line-height:1.5;'
    +'background:rgba(11,16,20,.94);color:#e8c56a;border-top:1px solid #2a343c;'
    +'pointer-events:none;display:none';
  document.body.appendChild(bar);
  return bar;
}
function setOffline(on){
  if(on===offline)return;
  offline=on;
  var b=ensureBar();
  if(on){
    document.body.classList.add('qm-offline');
    b.innerHTML='离线 · 只读现场；操作已暂存，重连后自动补发（遇怪 / 掉落 / 战斗结果仍由服务端裁决）';
    b.style.display='block';
    try{window.dispatchEvent(new CustomEvent('qm:offline',{detail:{offline:true}}));}catch(e){}
  }else{
    document.body.classList.remove('qm-offline');
    b.style.display='none';
    try{window.dispatchEvent(new CustomEvent('qm:offline',{detail:{offline:false}}));}catch(e){}
  }
}
function probe(){
  /* 原生网络判定优先；浏览器环境回退 navigator.onLine */
  var nav=(typeof navigator!=='undefined'&&typeof navigator.onLine==='boolean')?navigator.onLine:true;
  var ok=call('isNetworkAvailable',nav);
  setOffline(ok===false);
}
function init(){
  applyConfig();
  probe();
  try{
    window.addEventListener('online',probe);
    window.addEventListener('offline',probe);
    document.addEventListener('visibilitychange',function(){
      if(!document.hidden){
        probe();
        try{window.dispatchEvent(new CustomEvent('qm:vsync-resume',{detail:{ts:window.QM_NOW()}}));}catch(e){}
      }
    });
  }catch(e){}
  /* 桥接不可用时也有基本的浏览器 online/offline 覆盖；轮询兜底 3 秒 */
  setInterval(probe,3000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
