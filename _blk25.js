
/* ===== v0.1.3 · C-1 / L0 埋点基线 + L1 附加字段 =====
   只观测、不裁决：不写权威坐标、不改渲染、不做本地推演（那是 C-2）。
   net_seq 只是附加字段；服务端不认识时自动降级，老路径一寸不动。 */
(function(){
'use strict';
if(typeof document==='undefined'||typeof window==='undefined')return;

var CFG=window.QM014_CFG={
  REPORT_MS:12000,      /* 埋点批量上报间隔 */
  STALL_MS:600,         /* 相邻 snapshot 超过该间隔计一次卡点 */
  MAX_SAMPLES:240,      /* 单批样本上限，防内存增长 */
  EVENT_REPLY_MAX:120
};
var S=window.QM014={
  enabled:false,        /* 服务端支持 C-1 才翻 true（优雅降级） */
  seq:0, last:0, intents:0, corrections:0, rejects:0, stalls:0,
  rtt:[], firstFrame:[], snapBytes:[], errors:[], events:[],
  pendingFirst:0, lastSnap:0, sessionStart:Date.now(),
  build:'', accountId:'', wsWrapped:false, reports:0
};
function day(){return new Date(Date.now()+8*3600*1000).toISOString().slice(0,10);}
function push(a,v){if(!Array.isArray(a))return;a.push(v);if(a.length>CFG.MAX_SAMPLES)a.shift();}
function num(v){v=Number(v);return isFinite(v)&&v>=0&&v<30000?v:null;}

/* ---------- 包装 WebSocket：拿 snapshot 字节 / 到达时刻 / 拒绝回执 ---------- */
var OrigWS=window.WebSocket;
if(typeof OrigWS==='function'){
  function Wrapped(url,protocols){
    var w=(protocols===undefined)?new OrigWS(url):new OrigWS(url,protocols);
    try{
      w.addEventListener('message',onMsg);
      w.addEventListener('close',function(){push(S.errors,'ws_close');});
      w.addEventListener('error',function(){push(S.errors,'ws_error');});
    }catch(e){}
    /* v0.1.4：重连必清差量缓存，服务端新 client 也无基线 → 首帧自然回 full */
    if(window.QM_PATCH_RESET)try{window.QM_PATCH_RESET();}catch(e){}
    return w;
  }
  Wrapped.prototype=OrigWS.prototype;
  ['CONNECTING','OPEN','CLOSING','CLOSED'].forEach(function(k){
    try{Object.defineProperty(Wrapped,k,{value:OrigWS[k],enumerable:true});}catch(e){}
  });
  try{window.WebSocket=Wrapped;S.wsWrapped=true;}catch(e){}
}

function onMsg(e){
  var raw=(e&&e.data)||'';
  if(typeof raw!=='string')return;
  push(S.snapBytes,raw.length);        /* 真实网络下行字节：patch 帧的原始长度 */
  var m;try{m=JSON.parse(raw);}catch(x){return;}
  /* v0.1.4 差量：patch → 完整 snapshot，改写 e.data 让后续所有监听器透明 */
  if(m.type==='patch'){
    var full=null;
    try{ full=window.QM_PATCH_APPLY?window.QM_PATCH_APPLY(m):null; }catch(err){}
    if(!full)return;                  /* 基线缺失已自动请求全量，本帧丢弃 */
    try{
      raw=JSON.stringify(full);
      Object.defineProperty(e,'data',{value:raw,configurable:true});
    }catch(err){ return; }
    m=full;                            /* 后续 net_seq / ack / snapshot 判断按完整快照走 */
  }
  /* 服务端带 net_seq → C-1 已部署，启用新协议；顺手续号（重连/顶号自动恢复） */
  if(m.net_seq&&typeof m.net_seq.last==='number'){
    S.enabled=true;S.last=m.net_seq.last;
    S.seq=Math.max(S.seq,m.net_seq.last+1);
  }
  if(m.type==='build'&&m.build_id)S.build=String(m.build_id);
  if(m.net_ack){
    var r=num(Date.now()-m.net_ack.ct);
    if(r!=null)push(S.rtt,r);
  }
  if(m.type==='net_reject'){
    S.rejects++;S.corrections++;
    S.last=Number(m.last_processed_seq)||S.last;
    S.seq=Math.max(S.seq,S.last+1);   /* 静默对齐，不做回滚动画（C-1 无推演） */
    push(S.errors,'net_reject:'+String(m.reason||''));
  }
  if(m.type==='net_events'&&Array.isArray(m.events)){
    S.events=m.events.slice(-CFG.EVENT_REPLY_MAX);
  }
  if(m.type==='snapshot'){
    var now=Date.now();
    if(S.lastSnap&&now-S.lastSnap>CFG.STALL_MS)S.stalls++;
    S.lastSnap=now;
    if(S.pendingFirst){var f=num(now-S.pendingFirst);if(f!=null)push(S.firstFrame,f);S.pendingFirst=0;}
    if(m.player&&m.player.accountId)S.accountId=String(m.player.accountId);
  }
}

/* ---------- 包装 window.send：只给「已启用」的业务意图附加 net_seq ---------- */
var baseSend=window.send;
window.send=function(o){
  try{
    /* v0.1.4：能力协商。老包不带该字段，服务端永远回全量 */
    if(o&&typeof o==='object'&&o.type==='hello'&&!o.caps){
      o=Object.assign({},o,{caps:{patch:1}});
    }
    if(o&&typeof o==='object'&&S.enabled&&S.seq>0&&
       ['hello','ping','pong','telemetry','net_events_since','net_full_sync'].indexOf(o.type)<0){
      o=Object.assign({},o,{net_seq:S.seq++,ct:Date.now()});
      S.intents++;S.pendingFirst=Date.now();
    }
  }catch(e){}
  return baseSend?baseSend.call(this,o):undefined;
};

/* ---------- 报错采集 ---------- */
window.addEventListener('error',function(e){
  push(S.errors,'js:'+String((e&&e.message)||'error').slice(0,110));});
window.addEventListener('unhandledrejection',function(e){
  push(S.errors,'rej:'+String((e&&e.reason&&e.reason.message)||e.reason||'').slice(0,110));});
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='hidden')report();});
window.addEventListener('pagehide',report);

/* ---------- 批量上报（带外帧，不参与权威序号） ---------- */
function report(){
  if(!S.enabled||!baseSend)return;
  var m={day:day(),accountId:S.accountId,sessionMs:Date.now()-S.sessionStart,
    rtt:S.rtt.slice(),firstFrame:S.firstFrame.slice(),
    corrections:S.corrections,intents:S.intents,snapBytes:S.snapBytes.slice(),
    stalls:S.stalls,errors:S.errors.slice(),build:S.build};
  S.rtt=[];S.firstFrame=[];S.snapBytes=[];S.errors=[];
  S.corrections=0;S.intents=0;S.stalls=0;S.reports++;
  try{baseSend({type:'telemetry',metrics:m});}catch(e){}
}
setInterval(report,CFG.REPORT_MS);

/* ---------- 事件流读取口子（C-2 重放 / C-3 差量会用它） ---------- */
function eventsSince(since){
  if(!S.enabled||!baseSend)return false;
  try{baseSend({type:'net_events_since',since:Number(since)||0});return true;}catch(e){return false;}
}

/* ---------- 自检探针 ---------- */
window.QM014_INFO=function(){
  return {ready:1,enabled:S.enabled,wsWrapped:S.wsWrapped,seq:S.seq,last:S.last,
    intents:S.intents,corrections:S.corrections,rejects:S.rejects,stalls:S.stalls,
    reports:S.reports,rttN:S.rtt.length,firstFrameN:S.firstFrame.length,
    snapBytesN:S.snapBytes.length,errorsN:S.errors.length,eventsN:S.events.length,
    accountId:S.accountId,build:S.build,cfg:CFG};
};
window.QM014_TEST={
  report:report,eventsSince:eventsSince,
  reset:function(){S.rtt=[];S.firstFrame=[];S.snapBytes=[];S.errors=[];
    S.corrections=0;S.intents=0;S.stalls=0;S.rejects=0;},
  /* 供验收在不连服务端时验证降级逻辑 */
  onFrame:function(m){onMsg({data:JSON.stringify(m)});},
  info:function(){return window.QM014_INFO();}
};
})();
