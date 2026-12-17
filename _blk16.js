
/* ===== 阶段3l / 3m-云地址定版：默认服务器地址锁定 =====
   内置默认 ws://8.138.91.66:8787，输入框只读、不可随意更改；
   点「解锁地址」后才允许编辑并自动保存，再点「锁定地址」回到默认。
   解锁状态与自定义地址分别存 localStorage，重开 App 仍保持。
   三层可改地址的口子（不再只写死在一处）：
     ① 登录页「解锁地址」→ 玩家自己填，运行期保存；
     ② 编译期 gradle.properties 的 QM_SERVER_URL / CI 变量 QM_SERVER_URL → QMApp 注入；
     ③ 以上都为空或残留禁用地址时，一律回退内置公网地址。
   旧域名 / 内网网卡示例 / 回环 / TLS / 443 一律自动迁移回内置地址，防止旧包缓存把玩家带偏。 */
(function(){
'use strict';
if(typeof document==='undefined')return;
window.QM3L_READY=1;
var BUILTIN='ws://8.138.91.66:8787';
var LEGACY=[/dns\.army|ddns|dynv6|no-ip|changeip/i,/172\.19\.0\.21/i,/^ws:\/\/127\.0\.0\.1(?::|\/|$)/i,
            /^ws:\/\/localhost(?::|\/|$)/i,/^wss:\/\//i,/:443(?:\/|$)/];
function cleanUrl(v){
  v=String(v||'').trim();
  if(!v)return '';
  for(var i=0;i<LEGACY.length;i++)if(LEGACY[i].test(v))return '';
  return v;
}
var DEF=(function(){
  try{
    var u=window.QMApp&&window.QMApp.getServerUrl?window.QMApp.getServerUrl():'';
    u=String(u||'').trim();
    if(!u||!/^ws:\/\//.test(u)||cleanUrl(u)!==u)return BUILTIN;
    return u;
  }catch(e){return BUILTIN;}
})();
var K_LOCK='qm3l_url_unlocked',K_CUSTOM='qm3l_url_custom';
function get(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function rm(k){try{localStorage.removeItem(k)}catch(e){}}

var el=document.getElementById('url');
if(!el)return;
var unlocked=get(K_LOCK)==='1';
var _raw=get(K_CUSTOM).trim();
var custom=cleanUrl(_raw);
var MIGRATED=false;
if(_raw&&_raw!==custom){rm(K_CUSTOM);MIGRATED=true;}

var toggle=document.getElementById('qm3lUrlToggle');
if(!toggle){
  toggle=document.createElement('button');
  toggle.type='button';toggle.id='qm3lUrlToggle';toggle.className='mini';
  if(el.parentNode)el.parentNode.insertBefore(toggle,el.nextSibling);
}
var reset=document.getElementById('qmUrlReset')||document.getElementById('qm3lUrlReset');
if(reset)reset.id='qm3lUrlReset';
else{
  reset=document.createElement('button');
  reset.type='button';reset.id='qm3lUrlReset';reset.className='mini';
  if(toggle.parentNode)toggle.parentNode.insertBefore(reset,toggle.nextSibling);
}
var tip=document.getElementById('qmServerTip')||document.getElementById('qm3lUrlTip');
if(tip)tip.id='qm3lUrlTip';
else{
  tip=document.createElement('div');tip.id='qm3lUrlTip';
  if(reset.parentNode)reset.parentNode.insertBefore(tip,reset.nextSibling);
}
reset.textContent='恢复内置地址';

function apply(){
  el.readOnly=!unlocked;
  if(unlocked)el.removeAttribute('readonly');else el.setAttribute('readonly','readonly');
  el.value=unlocked?(custom||DEF):DEF;
  el.setAttribute('placeholder',DEF);
  toggle.textContent=unlocked?'锁 定 地 址':'解 锁 地 址';
  toggle.classList.toggle('on',unlocked);
  reset.disabled=!unlocked;
  reset.style.display=unlocked?'':'none';   /* 未解锁时不占位，登录页不留灰按钮 */
  tip.innerHTML=(MIGRATED?'<b style="color:var(--gold)">检测到旧地址，已自动切换到当前公网地址</b><br>':'')+
    (unlocked
    ? '地址已解锁 · 当前 <b>'+String(el.value).replace(/</g,'&lt;')+'</b> · 改动即时保存'
    : '默认服务器 <b>'+DEF+'</b> · 已锁定，点上方按钮可手动开启修改');
}
function persist(){
  if(!unlocked)return;
  var v=cleanUrl(el.value);
  if(v!==String(el.value).trim()){el.value=v||DEF;MIGRATED=true;}
  custom=v;
  if(custom===DEF||!custom)rm(K_CUSTOM);else set(K_CUSTOM,custom);
  tip.innerHTML=(MIGRATED?'<b style="color:var(--gold)">检测到旧地址，已自动切换到当前公网地址</b><br>':'')+
    '地址已解锁 · 当前 <b>'+String(el.value).replace(/</g,'&lt;')+'</b> · 改动即时保存';
}
el.addEventListener('input',persist);
el.addEventListener('change',persist);
var go=document.getElementById('connect');
if(go)go.addEventListener('click',persist,true);
toggle.onclick=function(){
  unlocked=!unlocked;
  if(unlocked){set(K_LOCK,'1');apply();try{el.focus();el.setSelectionRange(el.value.length,el.value.length);}catch(e){}}
  else{set(K_LOCK,'0');rm(K_CUSTOM);custom='';apply();}
};
reset.onclick=function(){
  if(!unlocked)return;
  el.value=DEF;rm(K_CUSTOM);custom='';persist();apply();
};
apply();

/* 自检探针 */
window.QM3L_INFO=function(){
  return {ready:1,build:window.QM_BUILD_ID||'',
    builtin:BUILTIN,def:DEF,value:el.value,readonly:el.readOnly,
    unlocked:unlocked,migrated:MIGRATED,toggle:toggle?toggle.textContent:'',
    tip:tip?tip.textContent:'',resetDisabled:reset?reset.disabled:null,
    hasToggle:!!toggle,hasReset:!!reset};
};
window.QM3L_CLEAN=cleanUrl;
})();
