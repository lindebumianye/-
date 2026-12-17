
/* ===== 阶段3g：原生化全局 Loading 生命周期 =====
   页面启动 → 启动屏；点「连接并登录」→ 转圈；进入世界 / 连接失败 → 淡出。
   网络慢时一直有转圈与骨架条，不会像 WebView 死机。 */
(function(){
  'use strict';
  if(typeof document==='undefined')return;
  var boot=document.getElementById('qmBoot'), txt=document.getElementById('qmBootTxt');
  if(!boot)return;
  var connecting=false;
  function show(t){ if(txt)txt.textContent=t||'正在载入…';
    boot.classList.remove('hide'); boot.classList.add('lock'); boot.style.visibility=''; }
  function hide(){ boot.classList.add('hide'); boot.classList.remove('lock');
    setTimeout(function(){ if(boot.classList.contains('hide')) boot.style.visibility='hidden'; },320); }
  window.qm3gBootShow=show; window.qm3gBootHide=hide;

  /* 启动屏：DOM 就绪后短暂展示即淡出，露出登录页 */
  setTimeout(function(){ if(!connecting)hide(); },650);

  /* 点连接立刻转圈 */
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t&&(t.id==='connect'||(t.closest&&t.closest('#connect')))){
      connecting=true; show('正在连接服务端…');
    }
  },true);

  /* 状态行文字变化（#status 虽被隐藏，DOM 仍会更新） */
  var st=document.getElementById('status');
  if(st&&window.MutationObserver){
    try{ new MutationObserver(function(){
      var s=(st.textContent||'').trim();
      if(/连接中|已连接|hello/.test(s)){ connecting=true; show('正在连接服务端…'); }
      else if(/已在线/.test(s)){ connecting=false; hide(); }
      else if(/断开|失败|请填写|昵称/.test(s)){ connecting=false; hide(); }
    }).observe(st,{childList:true,subtree:true,characterData:true}); }catch(e){}
  }
  /* 网络极慢时也不能把界面永久锁死：15 秒后放行并提示 */
  setTimeout(function(){
    if(!boot.classList.contains('hide')){
      if(txt)txt.textContent='连接较慢 · 可点下方重试';
      boot.classList.remove('lock');
    }
  },15000);

  /* 兜底轮询：进世界 / 登录页消失就淡出；断线时状态行会触发上面的观察 */
  setInterval(function(){
    try{
      if(window.me&&window.me.phase==='world'){ connecting=false; hide(); return; }
      var lg=document.getElementById('login');
      if(lg&&getComputedStyle(lg).display==='none'&&!connecting)hide();
    }catch(e){}
  },220);
})();
