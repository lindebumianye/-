
/* ===== 阶段3m：注册/登录、界面状态、浮层层级契约 ===== */
(function(){
'use strict';
if(typeof document==='undefined')return;
window.QM3M_READY=1;
var $=function(id){return document.getElementById(id)};

/* ---------- 1. 界面状态 class（登录 / 开窍 / 世界） ---------- */
function syncPhase(){
  var m=window.me,ph=(!m)?'login':(m.phase==='world'?'world':'kai');
  var b=document.body;
  b.classList.toggle('qm-phase-login',ph==='login');
  b.classList.toggle('qm-phase-kai',ph==='kai');
  b.classList.toggle('qm-phase-world',ph==='world');
}
syncPhase();setInterval(syncPhase,120);
window.qm3mSyncPhase=syncPhase;

/* ---------- 2. 登录表单：账号 + 密码 + 昵称，两列紧凑 ---------- */
(function(){
  var login=$('login');if(!login||$('pass'))return;
  var aid=$('aid'),code=$('code'),nick=$('nick'),gender=$('gender'),birth=$('birth'),
      connect=$('connect'),url=$('url');
  if(!aid||!connect)return;
  var h2=login.querySelector('h2');if(h2)h2.textContent='蛊 仙 传 · 注 册 / 登 录';
  var kv=login.querySelector('.kv');
  if(kv)kv.innerHTML='首次登录即<b>注册</b>（<b>无需管理员放行</b>）：设置账号、密码与昵称；'+
    '账号不可重复，昵称全服唯一。下次打开会自动填好账号密码，点一下「注 册 / 登 录」即可。';
  aid.setAttribute('placeholder','2~20 字，中英文 / 数字 / _ . -');
  aid.setAttribute('maxlength','20');
  aid.setAttribute('autocomplete','username');
  // 密码框
  var pass=document.createElement('input');
  pass.id='pass';pass.type='password';pass.style.width='100%';
  pass.placeholder='至少 4 位；首次注册设置';pass.maxLength=64;
  pass.setAttribute('autocomplete','current-password');

  var form=document.createElement('div');form.id='qm3mForm';
  function wrap(el,label,cls){
    var d=document.createElement('div');d.className=cls||'f-half';
    var prev=el&&el.previousElementSibling;
    if(prev&&prev.tagName==='LABEL'){prev.classList.add('lb');d.appendChild(prev);}
    else{var l=document.createElement('label');l.className='lb';l.textContent=label||'';d.appendChild(l);}
    if(el)d.appendChild(el);
    form.appendChild(d);return d;
  }
  // 地址 + 3l 锁定按钮占整行
  var full=document.createElement('div');full.className='f-w';
  var ul=url&&url.previousElementSibling;
  if(ul&&ul.tagName==='LABEL'){ul.classList.add('lb');full.appendChild(ul);}
  if(url)full.appendChild(url);
  ['qm3lUrlToggle','qm3lUrlReset','qm3lUrlTip'].forEach(function(id){var e=$(id);if(e)full.appendChild(e);});
  form.appendChild(full);
  // 账号 / 密码 / 昵称 / 邀请码 / 性别 / 出身
  wrap(aid,'账号（2~20 字，全服唯一）','f-half');
  var pw=document.createElement('div');pw.className='f-half';
  var pl=document.createElement('label');pl.className='lb';pl.textContent='密码（首次注册设置）';
  pw.appendChild(pl);pw.appendChild(pass);form.appendChild(pw);
  wrap(nick,'昵称（1~16 字，全服唯一）','f-half');
  wrap(code,'邀请码','f-half');
  var sel=document.createElement('div');sel.className='f-half';
  var sl=document.createElement('label');sl.className='lb';sl.textContent='性别 / 出身';
  sel.appendChild(sl);
  var row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';
  if(gender)row.appendChild(gender);if(birth)row.appendChild(birth);
  sel.appendChild(row);form.appendChild(sel);
  // 把 form 插到 connect 之前
  login.insertBefore(form,connect);
  connect.textContent='注 册 / 登 录';
  // 清记录按钮放到最后，缩小
  var f=$('qmForget');if(f)login.appendChild(f);
  // 原「昵称/性别/出身」grid 若已成空壳，移除
  login.querySelectorAll('div').forEach(function(d){
    if(d!==form&&d.children.length===0&&d.style.display.indexOf('grid')>=0)d.parentNode.removeChild(d);
  });
})();

/* ---------- 3. 登录记忆：只记录，不自动登录 ---------- */
/* 3h 内联脚本已负责存取 qm_login_3h；这里把 pass 纳入，并彻底禁用自动点登录。
   通过覆盖 connect 的 click 捕获：永远不主动触发，只在用户点击时保存。 */
(function(){
  var KEY='qm_login_3h';
  function rd(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}}
  function wr(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  var s=rd();
  if(s.pass&&$('pass'))$('pass').value=String(s.pass);
  if(typeof s.auto!=='undefined'){delete s.auto;wr(s);}   // 3m：取消自动登录标记
  var btn=$('connect');
  if(btn)btn.addEventListener('click',function(){
    var ids=['aid','pass','code','nick','gender','birth'],o={};
    ids.forEach(function(id){var e=$(id);if(e)o[id]=e.value;});
    wr(o);
  },true);
  // 兜底：万一旧脚本仍在 650ms 后自动点，吞掉非用户触发的点击
  document.addEventListener('click',function(e){
    if(e.target&&e.target.id==='connect'&&e.isTrusted===false){
      e.stopImmediatePropagation();e.preventDefault();
    }
  },true);
})();
window.qm3mLoginInfo=function(){
  var s={};try{s=JSON.parse(localStorage.getItem('qm_login_3h')||'{}')||{}}catch(e){}
  return {aid:s.aid||'',hasPass:!!s.pass,nick:s.nick||'',auto:!!s.auto,
    urlValue:$('url')?$('url').value:'',passValue:$('pass')?$('pass').value:'',
    formCols:(function(){var f=$('qm3mForm');return f?getComputedStyle(f).gridTemplateColumns.split(' ').length:0})(),
    hasPassInput:!!$('pass'),
    miniHidden:(function(){var m=$('miniWrap');return m?getComputedStyle(m).display==='none':null})(),
    chatHidden:(function(){var m=$('chatCard');return m?getComputedStyle(m).display==='none':null})(),
    tilebarHidden:(function(){var m=$('tilebar');return m?getComputedStyle(m).display==='none':null})()};
};

/* ---------- 4. 图鉴全屏 class：打开加、关闭摘 ---------- */
(function(){
  var cm=window.closeModal;
  window.closeModal=function(){
    try{if(cm)cm.apply(this,arguments);}catch(e){}
    var m=$('modal');if(m){m.classList.remove('qm-codex');m.classList.remove('qm-jade');}
  };
  var oc=window.openCodex;
  window.openCodex=function(){
    try{if(oc)oc.apply(this,arguments);}catch(e){}
    var m=$('modal');if(m)m.classList.add('qm-codex');
  };
  // 页签切换走 openCodex 本体，加一层委托保证 class 不丢
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('#cxTabs button[data-k]'):null;
    if(b)setTimeout(function(){var m=$('modal');if(m&&m.classList.contains('on'))m.classList.add('qm-codex');},0);
  });
})();

/* ---------- 5. 聊天：3b 页签处理器让位给 3e（否则私聊页会露出系统日志） ---------- */
window.QM3M_TABS_OWNED=1;   // qm3bJs 读这个标记后直接 return
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('#chatTabs button[data-ct]'):null;
  if(!b)return;
  var w=$('chatWorld'),p=$('chatPm'),s=$('chatSys'),k=b.getAttribute('data-ct');
  if(w)w.style.display=k==='world'?'flex':'none';
  if(p)p.style.display=k==='pm'?'flex':'none';
  if(s)s.style.display=k==='sys'?'block':'none';
},false);   // 冒泡末段兜底，确保三个页签互斥

/* ---------- 6. 浮层层级契约：运行时可枚举、可校验 ---------- */
var LAYER_IDS=['tilebar','chatCard','miniWrap','bigMap','fightCard','modal','stOverlay',
               'refineBar','cxDetail','btUnit','kmQiao','jdpMask','toast','qmBoot'];
window.qm3mLayers=function(){
  return LAYER_IDS.map(function(id){
    var e=$(id);if(!e)return {id:id,exists:false};
    var cs=getComputedStyle(e),z=parseInt(cs.zIndex,10);
    var vis=cs.display!=='none'&&cs.visibility!=='hidden'&&parseFloat(cs.opacity)>0;
    return {id:id,exists:true,vis:vis,z:isNaN(z)?0:z,display:cs.display};
  });
};
window.qm3mTopCheck=function(target){
  var skip={toast:1,qmBoot:1,qmBuildWarn:1};   // 全局提示层本就该压在一切之上
  var a=window.qm3mLayers().filter(function(x){return x.exists&&x.vis&&!skip[x.id]});
  var t=null,maxOther=0;
  a.forEach(function(x){if(x.id===target)t=x;else maxOther=Math.max(maxOther,x.z)});
  return {target:target,z:t?t.z:0,visible:a.map(function(x){return x.id+':'+x.z}),
    isTop:!!t&&t.z>=maxOther,maxOther:maxOther};
};
window.QM3M_LAYER_ORDER={tilebar:20,chatCard:25,miniWrap:30,bigMap:500,fightCard:600,
  modal:13000,stOverlay:13100,refineBar:13200,cxDetail:13300,btUnit:13300,
  kmQiao:13400,jdpMask:13500,qmBoot:20000,toast:21000};
window.qm3mLayerAudit=function(){
  var o=window.QM3M_LAYER_ORDER,bad=[];
  window.qm3mLayers().forEach(function(x){
    if(!x.exists||o[x.id]===undefined)return;
    if(x.z!==o[x.id])bad.push(x.id+' 期望 '+o[x.id]+' 实际 '+x.z);
  });
  return {ok:bad.length===0,bad:bad,layers:window.qm3mLayers()};
};

/* ---------- 7. 浮层守卫：后开的界面绝不允许被旧界面压住 ----------
   用户痛点："新界面在老界面下面，被挡住甚至不知道已经出现新界面"。
   两条硬保证：
   a) 每次点击后 60ms，把所有功能浮层的 z 写回契约值（防旧 CSS 覆盖）；
   b) 主面板从「开」变「关」时，自动收掉依附它的子浮层（关了 A 不留 B 挡屏）。
   巡检输出 window.qm3mGuardLog() 供 UI 自检读取。 */
(function(){
  var C=window.QM3M_LAYER_ORDER, ids=['modal','stOverlay','refineBar','cxDetail','btUnit','kmQiao','jdpMask'];
  var log=[];
  function lift(){
    ids.forEach(function(id){
      var e=document.getElementById(id);if(!e||C[id]===undefined)return;
      var cs=getComputedStyle(e);
      if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return;
      var z=parseInt(cs.zIndex,10);
      if(z!==C[id]){e.style.zIndex=C[id];
        log.push({at:Date.now(),fix:id,from:z,to:C[id]});if(log.length>40)log.shift();}
    });
  }
  function sweepChildren(){
    var j=document.getElementById('jdpMask');if(j&&j.style.display!=='none')j.style.display='none';
    var k=document.getElementById('kmQiao');if(k)k.classList.remove('on');
  }
  var mc=window.closeModal;
  window.closeModal=function(){
    var m=document.getElementById('modal'),was=m&&m.classList.contains('on');
    try{if(mc)mc.apply(this,arguments);}catch(e){}
    if(was&&m&&!m.classList.contains('on'))sweepChildren();
  };
  document.addEventListener('click',function(){setTimeout(lift,60);},true);
  setInterval(lift,260);
  window.qm3mGuardLog=function(){return log.slice();};
  window.qm3mLift=lift;
})();
})();
