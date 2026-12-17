
/* ===== v0.1.3 A 档 · 表现层本地时间轴（L3）+ R2 逐段飘字 =====
   原则：只读 window.me 的权威值做视觉插值，绝不写回权威坐标、不报终点、不回滚。
   R1 战斗 50ms progress 快照 → 本地 rAF 缓动 + 限速 + 到 100 定格；
   R3 单格点击 → 纯 CSS 预落点（renderMap 重建即消失，零回滚）；
   R4 开窍 1s/5 步回推 → 本地连续插值，界面不再依赖回推；
   R2 组合行动 → 消费新增日志逐段飘字，不再按一次 HP 差值只飘普攻。
   全部参数集中在 CFG，L0 埋点出数后可直接调，不用反复发包。 */
(function(){
'use strict';
if(typeof document==='undefined')return;

var CFG=window.QM013_CFG={
  ROUND_MS:1500,        /* 一轮 0→100 的最小视觉时长：不慢也不跳 */
  EASE_TAU:110,         /* 指数缓出时间常数(ms)，把 50ms 跳变摊成连续帧 */
  SETTLE_MS:170,        /* 到 100 的结算定格 */
  RESET_MS:230,         /* 新回合归零的过渡，避免「啪」一下 */
  COMBO_GAP:190,        /* 组合逐段飘字间隔 */
  KAI_STEP_PER_SEC:5,   /* 与服务端 1s=5步 同频，但本地连续 */
  KAI_SOFT:0.28,        /* 松手后向权威步数软收敛 */
  PREDICT_MS:900        /* 预落点最长保留（快照通常 200ms 内到） */
};
var S=window.__bt2f||(window.__bt2f={});
var cur={},target={},resetFrom=null,resetAt=0,settleAt=0,wasWaiting=false;
var kaiVisual=null,lastKaiAuth=0,kaiInited=false,localHold=null;
var lastTail='',queue=[],busy=false,predictTimer=null,seen=[];
var $ =function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function unitList(m){
  if(!m)return [];
  if(m.fight&&m.fight.units&&m.fight.units.length)return m.fight.units;
  if(m.spar&&m.spar.units&&m.spar.units.length)return m.spar.units;
  if(m.fight&&m.fight.units)return m.fight.units;   /* 空壳也返回，保持形状 */
  return [];
}
function progMap(m){
  if(!m)return {};
  var f=m.fight&&m.fight.progress,s=m.spar&&m.spar.progress;
  if(f&&Object.keys(f).length)return f;
  if(s&&Object.keys(s).length)return s;
  return f||s||{};
}
function allyId(m){
  var el=$('.bt-card.ally');
  if(el&&el.id&&el.id.indexOf('bt_')===0)return el.id.slice(3);
  var us=unitList(m);
  for(var i=0;i<us.length;i++)if(us[i].me||String(us[i].id)==='me')return us[i].id;
  return 'me';
}

function enemyId(m){
  var el=$('.bt-card.enemy');
  if(el&&el.id&&el.id.indexOf('bt_')===0)return el.id.slice(3);
  var us=unitList(m);
  for(var i=0;i<us.length;i++)if(!us[i].me&&String(us[i].id)!=='me')return us[i].id;
  return 'e1';
}

/* ---------- 流派符号 / 伤害分色（与 v0.1.1 同规则：火优先于雷） ---------- */
var PATH=[
  [/火道|焰流|灼烧|炎|火|焰|焚|炽/,'🔥'],[/月道|月光|月华|月痕|月/,'🌙'],
  [/毒道|瘴|毒|中毒/,'☠️'],[/雷道|雷鸣|雷|电|麻痹/,'⚡'],
  [/金道|金锋|剑|金/,'🗡️'],[/木道|青藤|藤|木/,'🌿'],
  [/水道|寒水|冰|水|潮湿/,'💧'],[/土道|岩甲|岩|土|石/,'🪨'],
  [/普攻|拳|掌|物理/,'💥']
];
function sym(t){for(var i=0;i<PATH.length;i++)if(PATH[i][0].test(t))return PATH[i][1];return '💥';}
function col(n){n=Math.abs(+n||0);
  return n>=200?'#cc44ff':n>=100?'#ff3333':n>=50?'#ff8800':n>=20?'#ffdd44':'#ffffff';}

/* ================= R1：回合条本地连续 ================= */
function writeBtTrack(m){
  var tr=$('#btTrack');if(!tr)return;
  var us=unitList(m),pm=progMap(m);
  $$('.bt-unit',tr).forEach(function(el){
    var n=$('.bt-name',el),name=n?String(n.textContent||''):'';
    var u=null;for(var i=0;i<us.length;i++)if(String(us[i].name||'')===name){u=us[i];break;}
    if(!u)return;
    var v=cur[u.id];if(v==null)return;
    el.style.left='calc('+(v/100).toFixed(4)+' * (100% - 54px))';
  });
}
function writeTrack(m){
  var tr=$('#track');if(!tr)return;
  var us=unitList(m);
  $$('.token',tr).forEach(function(el,i){
    if(!us[i])return;var v=cur[us[i].id];if(v==null)return;
    el.style.left=(6+v)+'px';
  });
}
function stepProgress(dt,m){
  var pm=progMap(m),us=unitList(m),now=performance.now();
  var maxStep=100/CFG.ROUND_MS*dt;                 /* 限速：一轮至少 ROUND_MS */
  var k=1-Math.exp(-dt/CFG.EASE_TAU);
  us.forEach(function(u){
    var t=clamp(+pm[u.id]||0,0,100),c=cur[u.id];
    if(c==null){cur[u.id]=t;target[u.id]=t;return;}
    target[u.id]=t;
    if(t<c-25){                                   /* 新回合：不硬归零，走过渡 */
      if(resetFrom==null){resetFrom=c;resetAt=now;}
      var rp=clamp((now-resetAt)/CFG.RESET_MS,0,1);
      cur[u.id]=resetFrom*(1-rp)+t*rp;
      if(rp>=1){resetFrom=null;cur[u.id]=t;}
    }else{
      resetFrom=null;
      var want=c+(t-c)*k;                          /* 指数缓出 */
      var d=want-c;
      if(d>maxStep)d=maxStep;                     /* 不因快照大增量而跳 */
      if(d<-maxStep*2.2)d=-maxStep*2.2;
      cur[u.id]=clamp(c+d,0,100);
    }
  });
  /* 到 100 的结算定格 + 行动窗口高亮 */
  var anyFull=us.some(function(u){return cur[u.id]>=99.4;});
  var fc=$('#fightCard');
  if(anyFull){if(!settleAt)settleAt=now;if(fc)fc.classList.add('qm-round-ready');}
  else{settleAt=0;if(fc)fc.classList.remove('qm-round-ready');}
  var waiting=!!(m&&(m.waitingAction||(m.spar&&m.spar.waiting)));
  if(waiting&&!wasWaiting){
    var ap=$('#actPanel');
    if(ap){ap.classList.remove('qm-action-ready');void ap.offsetWidth;ap.classList.add('qm-action-ready');}
  }
  wasWaiting=waiting;
  if(!m||(!m.fight&&!m.spar)){cur={};target={};resetFrom=null;settleAt=0;}
}

/* ================= R4：开窍步数本地连续 ================= */
function stepKai(dt,m){
  if(!m||!m.kai||m.phase==='world'){kaiInited=false;kaiVisual=null;return;}
  var k=m.kai,auth=+k.step||0;
  if(!kaiInited){kaiVisual=auth;kaiInited=true;lastKaiAuth=auth;}
  if(auth!==lastKaiAuth)lastKaiAuth=auth;
  var holding=(localHold==null)?!!k.holding:localHold;
  if(holding&&!k.done){
    kaiVisual+=CFG.KAI_STEP_PER_SEC*dt/1000;      /* 按住：本地连续，不校正 */
  }else{
    kaiVisual+=(auth-kaiVisual)*CFG.KAI_SOFT;     /* 松手：软收敛，不硬跳 */
    if(Math.abs(auth-kaiVisual)<.05)kaiVisual=auth;
  }
  kaiVisual=clamp(kaiVisual,0,50);
  var b=$('#kaiStat b');
  if(b)b.textContent=String(Math.floor(kaiVisual));
  var el=$('#kaiScroll');
  if(el){
    var per=(window.cfg&&window.cfg.kaiDotAdvancePerStep)||.12;
    var mx=(window.cfg&&window.cfg.kaiDotAdvanceMax)||6;
    el.style.setProperty('--kai-advance',Math.min(kaiVisual*per,mx)+'px');
  }
}

/* R4：按住状态本地维护，按下即走，不等 1 秒一次的服务端回推 */
function isHold(e){return !!(e&&e.target&&e.target.closest&&e.target.closest('#hold'));}
document.addEventListener('pointerdown',function(e){if(isHold(e))localHold=true;},true);
['pointerup','pointerleave','pointercancel'].forEach(function(ev){
  document.addEventListener(ev,function(e){if(isHold(e))localHold=false;},true);
});

/* ================= 主 rAF ================= */
var last=performance.now();
function frame(now){
  var dt=Math.min(60,now-last);last=now;
  try{
    var m=window.me;
    stepProgress(dt,m);
    writeBtTrack(m);writeTrack(m);
    stepKai(dt,m);
  }catch(e){}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ================= R2：组合行动逐段飘字 ================= */
var origLog=window.btLogHTML;
var origFloat=window.btFloat;
function freshLogs(logs){
  var a=logs||[];
  if(!a.length){lastTail='';return [];}
  var tail=String(a[a.length-1]);
  if(!lastTail){lastTail=tail;return [];}          /* 首次/切战斗：不飘历史 */
  if(tail===lastTail)return [];
  var idx=-1;
  for(var i=a.length-2;i>=0;i--){if(String(a[i])===lastTail){idx=i;break;}}
  var out=idx>=0?a.slice(idx+1):[];                /* 失配保守不飘，防误报 */
  lastTail=tail;
  return out;
}
window.btLogHTML=function(logs){
  var fresh=freshLogs(logs);
  fresh.forEach(function(line){
    var t=String(line||''),m=t.match(/(\d+)[^0-9]{0,8}伤害/);
    if(!m)return;
    var d=+m[1];if(d<=0)return;
    if(seen.indexOf(t)>=0)return;               /* 同一条结算行只飘一次 */
    seen.push(t);if(seen.length>24)seen.shift();
      var toEnemy=/敌剩|^敌|敌 受/.test(t)?true
                 :(/你剩|^我|我 受|你 受/.test(t)?false:true);
      queue.push({dmg:d,sym:sym(t),color:col(d),crit:/暴击|会心/.test(t),text:t,enemy:toEnemy});
  });
  if(queue.length&&!busy)drain();
  return origLog?origLog.apply(this,arguments):'';
};
function drain(){
  if(!queue.length){busy=false;return;}
  busy=true;
  var it=queue.shift(),m=window.me,id=it.enemy?enemyId(m):allyId(m);
  S.lastFx={sym:it.sym,color:it.color,dmg:it.dmg,crit:it.crit};
  if(origFloat)origFloat(id,'-'+it.dmg,'dmg');
  setTimeout(drain,CFG.COMBO_GAP);
}
/* HP 差值的 dmg 飘字一律抑制（改由日志事件逐段驱动）；heal/buff 照旧 */
window.btFloat=function(id,text,kind){
  if(kind==='dmg')return;
  return origFloat?origFloat.apply(this,arguments):undefined;
};

/* ================= R3：单格移动纯视觉预落点（零回滚） ================= */
function clearPredict(){
  $$('#mapGrid .qm-move-predict,#mapGrid .qm-move-leaving').forEach(function(el){
    el.classList.remove('qm-move-predict','qm-move-leaving');
  });
}
document.addEventListener('click',function(e){
  var g=$('#mapGrid');if(!g||!e.target||!e.target.closest)return;
  var t=e.target.closest('.tile');
  if(!t||!g.contains(t))return;
  var m=window.me;
  if(!m||m.phase!=='world'||m.fight||m.spar)return;
  if(typeof t.onclick!=='function')return;        /* 只处理可移动格，守卫格不预测 */
    clearPredict();
    /* 同源寻路第一格：纯视觉把人物标记挪过去，绝不写 window.me / window.tile。
       服务端快照到达时 renderMap() 重建网格即自然收敛；第一格与服务端 BFS
       必然一致，因此不存在「拉回动画」。算不出路径则退回只做预落点高亮。 */
    var moved=false;
    try{
      var E2=window.E,tl=window.tile,mt=(t.title||'').match(/^r(\d+)c(\d+)/);
      if(E2&&E2.findPathWorld&&tl&&mt){
        var pth=E2.findPathWorld(tl.r,tl.c,+mt[1],+mt[2],false);
        if(pth&&pth.length){
          var a=pth[0],r0=Array.isArray(a)?a[0]:a.r,c0=Array.isArray(a)?a[1]:a.c;
          var tag='r'+r0+'c'+c0;
          $$('#mapGrid .tile.me').forEach(function(el){
            el.classList.remove('me');el.classList.add('qm-move-leaving');});
          $$('#mapGrid .tile').forEach(function(el){
            if((el.title||'').indexOf(tag)===0)el.classList.add('me');});
          moved=true;
        }
      }
    }catch(e){}
    if(!moved)$$('#mapGrid .tile.me').forEach(function(el){el.classList.add('qm-move-leaving');});
    t.classList.add('qm-move-predict');
  if(predictTimer)clearTimeout(predictTimer);
  predictTimer=setTimeout(clearPredict,CFG.PREDICT_MS);
},true);
/* 不设 MutationObserver：renderMap() 的 g.innerHTML='' 会自然清掉旧类，
   任何「检测到 .tile.me 就清」的观察器都会把刚加上的预落点误删。
   只留 PREDICT_MS 兜底，避免快照迟迟不到时留一个永久高亮。 */

/* ================= 自检探针 ================= */
window.QM013_INFO=function(){
  var m=window.me||{};
  return {ready:1,cfg:CFG,cur:JSON.parse(JSON.stringify(cur)),
    target:JSON.parse(JSON.stringify(target)),
    kai:{visual:kaiVisual==null?null:+kaiVisual.toFixed(2),
         auth:(m.kai&&m.kai.step)||0,inited:kaiInited},
    combo:{queued:queue.length,busy:busy,lastTail:lastTail?lastTail.slice(0,40):''},
    predict:$$('#mapGrid .qm-move-predict').length,
    roundReady:!!$('.qm-round-ready')};
};
  /* R4 防闪：快照重建 #kaiStat 时立刻用本地插值覆盖，不露权威 5 步 */
  var origKaiRender=window.renderKai;
  if(typeof origKaiRender==='function'){
    window.renderKai=function(){
      origKaiRender.apply(this,arguments);
      if(kaiVisual==null)return;
      var bb=$('#kaiStat b');
      if(bb)bb.textContent=String(Math.floor(kaiVisual));
    };
  }

window.QM013_TEST={
    sym:sym,col:col,
    allyId:allyId,enemyId:enemyId,
    targetOf:function(t){return /敌剩|^敌|敌 受/.test(t)?true:(/你剩|^我|我 受|你 受/.test(t)?false:true);},
  logs:function(a){return window.btLogHTML(a||[]);},
  reset:function(){lastTail='';queue=[];busy=false;cur={};target={};kaiInited=false;seen=[];},
  info:function(){return window.QM013_INFO();}
};
})();
