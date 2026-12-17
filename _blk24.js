
/* ===== v0.1.5 · Tap 登录接入（前端层）=====
   链路：PrivacyGate(两按钮) → TapBridge.initOnce(同意后/一次) → 本层按钮
        → QMApp.tapLogin(scope) → QM_TAP_RESULT → 服务端 tap_login
        → account_map 映射回既有 accountId → 走原有 hello/session。

   硬约束（逐条对照《客户端开发清单》与《双轨账号补充条款》）：
     · 不接管 send 的裁决逻辑；只在「拒绝隐私」时丢弃 telemetry 上报帧。
     · 不假设申请了 basic_info 就一定拿到；scopes 一律以实际返回为准。
     · 登录错误码只透传 code/msg，不造枚举、不串合规认证回调码
       （500 / 1000 / 1030 / 1050 属于另一套流程）。
     · 双轨：accountId 是唯一主键；openid 只做映射列，不进 netlog / anchors 文件名。
     · 拒绝 / 取消 / 失败 / 适配点未补齐 → 统一落到自建二级入口，不循环弹窗。
     · 老 APK / 浏览器无原生桥时整段优雅降级，自建入口照常可玩。 */
(function(){
'use strict';
if(typeof document==='undefined'||typeof window==='undefined')return;
var NAT=(function(){try{return (window.QMApp&&typeof window.QMApp==='object')?window.QMApp:null;}catch(e){return null;}})();
function call(name,def){try{return NAT&&typeof NAT[name]==='function'?NAT[name]():def;}catch(e){return def;}}

/* 浏览器端（无原生桥）不是 App 首次启动场景：不显示 Tap 按钮、不拦埋点；
   原生隐私门控由 PrivacyGate 负责，这里只做能力探测。 */
var HAS_BRIDGE=!!NAT;
var ACCEPTED=HAS_BRIDGE?(call('privacyAccepted',false)===true):true;
var TAP_READY=HAS_BRIDGE&&ACCEPTED&&(call('tapConfigured',false)===true);
window.QM_TAP_INFO=function(){
  return {ready:1,hasBridge:HAS_BRIDGE,accepted:ACCEPTED,tapConfigured:TAP_READY,
    privacyDecision:String(call('privacyDecision','')||''),
    tapState:String(call('tapState','')||''),
    silentReady:(call('tapSilentReady',false)===true),
    cachedScopes:String(call('tapCachedScopes','')||''),
    telemetryBlocked:!ACCEPTED};
};

/* ---------- 同意前/拒绝后零采集：拦截 telemetry ----------
   qm014 的 report() 调的是它闭包里的 baseSend；本脚本排在 qm014 之前，
   所以那个 baseSend 正好指向下面这层包装。其余意图全部原样透传。 */
var baseSend=window.send;
window.send=function(o){
  try{ if(o&&typeof o==='object'&&o.type==='telemetry'&&!ACCEPTED)return false; }catch(e){}
  return baseSend?baseSend.call(this,o):undefined;
};

/* ---------- UI ---------- */
function hint(msg){
  var e=document.getElementById('qmTapHint');
  if(!e)return;
  e.textContent=msg||'';e.style.display=msg?'block':'none';
}
var SELF_NODES=[],KEEP=['qmTapLogin','qmTapHint','qmSelfEntry'];
function showTapBtn(on){var b=document.getElementById('qmTapLogin');if(b)b.style.display=on?'':'none';}
function applySelf(on){
  SELF_NODES.forEach(function(el){
    try{el.style.display=on?(el.__qmDisp||''):'none';}catch(e){}
  });
}
function openSelf(){
  var d=document.getElementById('qmSelfEntry');
  if(d)d.open=true;
  applySelf(true);
}
/* 在登录表单美化脚本（同步执行，login.insertBefore(form,connect)）之后收集，
   只改 style.display，不改变任何父子关系 —— 避免破坏既有脚本的 DOM 假设。 */
function collectSelf(){
  var login=document.getElementById('login');if(!login)return;
  Array.prototype.forEach.call(login.children,function(el){
    if(!el||KEEP.indexOf(el.id)>=0||el.tagName==='H2')return;
    el.__qmDisp=el.style.display||'';
    SELF_NODES.push(el);
    el.style.display='none';
  });
  var d=document.getElementById('qmSelfEntry');
  if(d)d.addEventListener('toggle',function(){applySelf(d.open);});
}

function initUI(){
  showTapBtn(TAP_READY);
  if(!HAS_BRIDGE)return;                       /* 浏览器 / 旧壳：什么都不做 */
  if(!ACCEPTED){
    hint('已拒绝隐私政策：未启用 TapTap 登录，可通过下方「账号 / 设置」使用应用内账号正常游玩。');
    openSelf();return;
  }
  if(!TAP_READY){
    hint('TapTap 登录暂不可用（凭证未配置或初始化未完成），请使用应用内账号。');
    openSelf();return;
  }
  /* 静默登录：本机登录态有效 → 免登录界面；失效则展示登录页，不自动重试 */
  var silent=call('tapSilentReady',false)===true;
  var cached='';
  try{cached=localStorage.getItem('qm_tap_account_id')||'';}catch(e){}
  if(silent&&cached){
    var aid=document.getElementById('aid');
    if(aid){aid.value=cached;aid.dispatchEvent(new Event('input',{bubbles:true}));}
    hint('已恢复上次登录态');
    var btn=document.getElementById('connect');
    if(btn)setTimeout(function(){try{btn.click();}catch(e){}},60);
    return;
  }
  if(silent&&!cached){ try{NAT.tapClearSession();}catch(e){} }  /* 清态，展示登录页 */
}

/* ---------- 登录按钮：只有用户手动点击才拉起 ---------- */
function onClick(){
  if(!TAP_READY){hint('TapTap 登录暂不可用，请使用应用内账号。');openSelf();return;}
  hint('正在拉起 TapTap 登录…');
  try{NAT.tapLogin('basic_info');}catch(e){fail(0,'桥接异常');}
}
function fail(code,msg){
  /* 只透传，不解释平台码、不循环弹窗 */
  hint('TapTap 登录未完成（'+String(code||0)+' '+String(msg||'')+'），已为你保留应用内账号入口。');
  openSelf();
}

/* 原生回调入口（TapBridge.tapLogin 调 evaluateJavascript） */
window.QM_TAP_RESULT=function(state,code,msg,token,scopes,openid,unionid){
  try{
    var st=String(state||'');
    if(st==='PENDING_OFFICIAL_DOC'){
      hint('TapTap 登录尚待官方登录章节核对完成，已为你保留应用内账号入口。');
      openSelf();return;
    }
    if(st!=='OK'&&st!=='SUCCESS'){
      if(st==='CANCELLED')hint('已取消 TapTap 授权，可使用应用内账号继续。');
      else fail(code,msg||st);
      openSelf();return;
    }
    /* 成功：scopes 以实际返回为准，不假设；只把 Access Token 交给服务端，
       绝不自己把 openid 当账号。服务端自行换 openid 并查 account_map。 */
    var s=String(scopes||'');
    if(s){try{NAT.markSilent?NAT.markSilent(s):null;}catch(e){}}
    hint('身份已获取，正在同步游戏账号…');
    try{
      if(typeof window.send==='function')window.send({
        type:'tap_login',access_token:String(token||''),scopes:s,
        requested_scope:'basic_info'});
    }catch(e){fail(0,'发送登录请求失败');}
  }catch(e){fail(0,String(e&&e.message||'回调异常'));}
};

/* 服务端 tap_login_ack：映射回既有 accountId 后走原有 hello。
   fallback=true 表示出网/适配层降级 → 落自建入口，不白屏。 */
window.QM_TAP_LOGIN_ACK=function(m){
  try{
    if(!m)return;
    if(m.ok&&m.accountId){
      try{localStorage.setItem('qm_tap_account_id',String(m.accountId));}catch(e){}
      var aid=document.getElementById('aid');
      if(aid){aid.value=String(m.accountId);aid.dispatchEvent(new Event('input',{bubbles:true}));}
      hint('已绑定游戏账号（原有存档与历史记录保持不变）');
      var b=document.getElementById('connect');
      if(b)setTimeout(function(){try{b.click();}catch(e){}},60);
    }else{
      hint('TapTap 身份暂未绑定成功（'+String(m.reason||'降级')+'），可使用应用内账号。');
      openSelf();
    }
  }catch(e){openSelf();}
};

function bind(){
  try{
    var b=document.getElementById('qmTapLogin');
    if(b)b.addEventListener('click',onClick);
  }catch(e){}
  /* 只有原生 App（有桥）才收起自建入口；浏览器 / 旧壳保持原样可玩 */
  if(HAS_BRIDGE)collectSelf();
  initUI();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);
else bind();
})();
