
/* ===== v0.1.2：后台保持 / 断网重连 / 现场恢复 =====
   根因：原来 onclose 只把 #status 改成「连接已断开」，没有重连；
   且 send() 在 readyState!=1 时直接 toast('未连接') 丢弃意图 → 界面还在、什么也做不了。
   本层：
     ① 不主动关闭连接、不弹全屏 Loading；
     ② 断线按指数退避自动重连，复用原 onmessage，重发 hello（服务端幂等、顶号接管）；
     ③ 断线期间点的操作暂存队列，收到 snapshot 后按原 event_id 补发（服务端 once 幂等）；
     ④ 回前台 / online 事件立即探活，半开连接 2.5s 无 pong 主动重连；
     ⑤ 前台 25s 心跳；被真·顶号才停止重连，避免两端互踢。
   服务端配合：断线宽限期内保留会话与切磋现场，超时才清理（见 server/index.js）。 */
(function(){
'use strict';
if(typeof document==='undefined')return;

var NET=window.QM_NET={
  state:'idle', tries:0, queue:[], pendingWs:null, stopped:false,
  origClick:null, origOnMessage:null, wasLost:false,
  lastPong:0, lastPing:0, lostAt:0, timer:null,
  GRACE_HINT:120000
};
var BACKOFF=[800,1500,3000,6000,12000,15000];
function $(id){return document.getElementById(id);}
function toast(s,warn,ms){try{if(window.toast)window.toast(s,!!warn,ms||1800);}catch(e){}}
function eid(){try{return (window.eid?window.eid():'e'+Date.now()+'-'+Math.random().toString(36).slice(2));}catch(e){return 'e'+Date.now();}}
function jitter(n){return Math.round(n*(0.85+Math.random()*0.3));}

/* ---------- 状态胶囊 ---------- */
var bar=null;
function ensureBar(){
  if(bar)return bar;
  bar=document.createElement('div');bar.id='qmNet';
  bar.setAttribute('role','status');
  document.body.appendChild(bar);
  bar.addEventListener('click',function(){
    if(!NET.stopped)return;
    NET.stopped=false;NET.tries=0;cancelTimer();reconnect();
  });
  return bar;
}
function paint(cls,html){var b=ensureBar();b.className=(cls||'')+' show';b.innerHTML=html;}
function clearBar(){var b=ensureBar();b.className='';b.innerHTML='';}
function hideBarSoon(ms){setTimeout(function(){if(NET.state==='online')clearBar();},ms||2200);}

/* ---------- 意图队列 ---------- */
function enqueue(o,raw){
  NET.queue.push({o:o,raw:raw,t:Date.now()});
  if(NET.queue.length>20)NET.queue.shift();
  paint('warn','操作已暂存 · 恢复后自动补发（'+NET.queue.length+'）');
}
function replay(){
  var q=NET.queue.splice(0),now=Date.now(),n=0;
  q.forEach(function(it,i){
    if(now-it.t>45000)return;
    if(/^(battle_action|spar_action|kaiqiao_hold)$/.test(it.o.type)&&now-it.t>10000)return;
    setTimeout(function(){
      var s=(typeof sock!=='undefined')?sock:null;
      if(s&&s.readyState===1&&NET.state==='online'){try{s.send(it.raw);}catch(e){}}
    },30*i);
    n++;
  });
  if(n)toast('已补发 '+n+' 条操作',false,2200);
}

/* ---------- 覆盖 send：断线不再丢操作 ---------- */
window.send=function(o){
  if(!o||typeof o!=='object')return false;
  var s=(typeof sock!=='undefined')?sock:null;
  var raw;
  try{raw=JSON.stringify(Object.assign({event_id:eid()},o));}catch(e){return false;}
  if(o.type==='hello'||o.type==='ping'){
    if(s&&s.readyState===1){try{s.send(raw);return true;}catch(e){}}
    return false;
  }
  if(NET.state==='online'&&s&&s.readyState===1){
    try{s.send(raw);return true;}catch(e){}
  }
  enqueue(o,raw);
  return false;
};

/* ---------- 复用原 onmessage ---------- */
function wrapMsg(e){
  try{
    var m=JSON.parse(e.data);
    if(m.type==='pong'){NET.lastPong=Date.now();}
    else if(m.type==='snapshot'){onSnapshot();}
    else if(m.type==='notice'&&/其他位置登录/.test(String(m.msg||''))){
      NET.stopped=true;cancelTimer();
      paint('bad','账号在其他设备登录 · 点此重新连接');
    }
  }catch(x){}
  if(NET.origOnMessage){try{NET.origOnMessage.call(this,e);}catch(err){}}
}
function onSnapshot(){
  var was=NET.wasLost;
  NET.state='online';NET.tries=0;NET.wasLost=false;
  NET.lastPong=Date.now();
  if(was){paint('','✓ 已恢复 · 现场已同步');toast('连接已恢复 · 现场已同步',false,2200);hideBarSoon(2200);}
  else clearBar();
  cancelTimer();
  replay();
}

/* ---------- 建立 / 重连 ---------- */
function helloObj(){
  var g=function(id){var e=$(id);return e?String(e.value||''):'';};
  return {type:'hello',account_id:g('aid').trim(),password:g('pass'),
    code:g('code').trim(),nick:g('nick').trim(),gender:g('gender'),birth:g('birth')};
}
function cancelTimer(){if(NET.timer){clearTimeout(NET.timer);NET.timer=null;}}
function schedule(){
  cancelTimer();
  var d=BACKOFF[Math.min(NET.tries,BACKOFF.length-1)];
  NET.timer=setTimeout(function(){NET.timer=null;reconnect();},jitter(d));
}
function open(){
  if(NET.stopped)return;
  /* 上一轮半开连接先收掉，避免多连接并存 / 两端互踢 */
  var prev=NET.pendingWs;
  if(prev&&NET.state!=='online'){
    try{prev.onclose=null;prev.onerror=null;prev.close();}catch(err){}
  }
  var u=$('url')?String($('url').value||'').trim():'';
  if(!u)u='ws://8.138.91.66:8787';
  var h=helloObj();
  if(!h.account_id){paint('bad','缺少账号 · 点此重试');NET.stopped=true;return;}
  var ws;
  try{ws=new WebSocket(u);}catch(err){schedule();return;}
  try{sock=ws;}catch(err){}       /* 同步全局词法变量，供其它脚本里的 send 判定 */
  NET.pendingWs=ws;
  ws.onmessage=wrapMsg;
  ws.onopen=function(){
    NET.handshakeAt=Date.now();
    try{ws.send(JSON.stringify(Object.assign({event_id:eid()},h)));}catch(err){}
  };
  ws.onclose=function(){lost(ws);};
  ws.onerror=function(){};        /* onclose 统一处理，避免双触发 */
  /* 握手超时：半开连接 9 秒没拿到 snapshot 就重来 */
  setTimeout(function(){
    if(NET.pendingWs===ws&&NET.state!=='online'){
      try{ws.close();}catch(err){lost(ws);}
    }
  },9000);
}
function reconnect(){
  if(NET.stopped)return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false){
    paint('warn','网络不可用 · 等待网络恢复');
    return;
  }
  NET.tries++;
  paint('warn','<span class="qm-net-spin"></span>正在重连 · 第 '+NET.tries+' 次');
  open();
  schedule();                    /* 兜底：这次没成，继续退避 */
}
function lost(ws){
  if(NET.pendingWs!==ws)return;   /* 旧连接被新连接接管，忽略 */
  if(NET.stopped)return;
  NET.state='offline';NET.wasLost=true;NET.lostAt=Date.now();
  paint('warn','<span class="qm-net-spin"></span>连接已断开 · 正在重连');
  cancelTimer();
  schedule();
}
function probe(){
  /* 还没点过登录 / 正在首次握手：不探活，否则会被误判成「缺少账号」锁死 */
  if(NET.state==='idle'||NET.state==='connecting')return;
  if(NET.state==='offline'){cancelTimer();reconnect();return;}
  var s=(typeof sock!=='undefined')?sock:null;
  if(!s||s.readyState!==1){cancelTimer();reconnect();return;}
  NET.lastPing=Date.now();
  try{s.send(JSON.stringify({event_id:eid(),type:'ping'}));}catch(e){try{s.close();}catch(x){}return;}
  setTimeout(function(){
    if(NET.state==='online'&&NET.lastPong<NET.lastPing&&NET.pendingWs===s){
      try{s.close();}catch(e){}
    }
  },2500);
}

/* ---------- 接管首次连接（保留原校验 / 启动屏行为） ---------- */
var btn=$('connect');
if(btn&&btn.onclick){
  var orig=btn.onclick;
  NET.origClick=orig;
  btn.onclick=function(){
    var prevS=(typeof sock!=='undefined')?sock:null;
    NET.stopped=false;NET.tries=0;NET.state='connecting';
    var r=orig.call(this);
    var s=(typeof sock!=='undefined')?sock:null;
    if(prevS&&prevS!==s){try{prevS.onclose=null;prevS.close();}catch(err){}}
    if(s){
      NET.origOnMessage=s.onmessage;
      NET.pendingWs=s;
      s.onmessage=wrapMsg;
      s.onclose=function(){lost(s);};
      s.onerror=function(){toast('连接错误',true);};
    }
    return r;
  };
}

/* ---------- 回前台 / 网络事件：秒级探活 ---------- */
document.addEventListener('visibilitychange',function(){
  if(!document.hidden)probe();
});
window.addEventListener('online',function(){NET.stopped=false;probe();});
window.addEventListener('offline',function(){
  if(NET.state==='online')paint('warn','网络已断开 · 等待恢复');
});
/* 前台心跳：25s 一次，7s 无 pong 视为半开 */
setInterval(function(){
  if(document.hidden)return;
  if(NET.state!=='online')return;
  var s=(typeof sock!=='undefined')?sock:null;
  if(!s||s.readyState!==1)return;
  NET.lastPing=Date.now();
  try{s.send(JSON.stringify({event_id:eid(),type:'ping'}));}catch(e){return;}
  setTimeout(function(){
    if(NET.state==='online'&&NET.lastPong<NET.lastPing&&NET.pendingWs===s){
      try{s.close();}catch(e){}
    }
  },7000);
},25000);

/* ---------- 自检探针（供视口自检 / 协议自检读取） ---------- */
window.QM012_INFO=function(){
  var s=(typeof sock!=='undefined')?sock:null;
  return {ready:1,state:NET.state,tries:NET.tries,queued:NET.queue.length,
    stopped:NET.stopped,readyState:s?s.readyState:-1,
    bar:bar?{cls:bar.className,txt:bar.textContent}:null,
    hasOrig:!!NET.origOnMessage};
};
window.QM012_TEST={
  drop:function(){var s=(typeof sock!=='undefined')?sock:null;if(s)try{s.close();}catch(e){}},
  probe:probe,
  info:function(){return window.QM012_INFO();}
};
})();
