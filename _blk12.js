
/* ===== 阶段3h：战斗态 / 登录记忆 / 大地图自动缩放 / 背包格子 / 杀招推演 ===== */
(function(){
'use strict';
if(typeof document==='undefined')return;
var $=function(s,r){return (r||document).querySelector(s);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function toast(s,warn){if(window.toast)window.toast(s,!!warn,2400);}

/* ---------- A. 真机 20:9 标记 + 战斗态 ---------- */
function markMobile(){try{document.body.classList.toggle('qm-mobile',innerWidth/innerHeight>=2.0);}catch(e){}}
markMobile();addEventListener('resize',markMobile);
/* 给「开始闯关 / 离开战斗」那一行加 id，供 .on 网格定位 */
try{
  var bf=document.getElementById('btnFight');
  if(bf&&bf.parentNode&&!document.getElementById('fightCardTail'))bf.parentNode.id='fightCardTail';
}catch(e){}
setInterval(function(){
  try{
    var me=window.me||{};
    var fighting=!!(me.fight||me.spar||(document.getElementById('fightCard')&&
      document.getElementById('fightCard').classList.contains('on')));
    document.body.classList.toggle('qm-battle',fighting);
    var fc=document.getElementById('fightCard');
    if(fighting&&fc){fc.style.display='grid';fc.classList.add('on');}
  }catch(e){}
},160);

/* ---------- B. 登录记忆 ---------- */
(function(){
  var KEY='qm_login_3h';
  function rd(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}}
  function wr(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  var s=rd(),IDS=['aid','pass','code','nick','gender','birth'];  /* 3m：只记录，不自动登录 */
  IDS.forEach(function(id){var e=document.getElementById(id);
    if(e&&typeof s[id]==='string'&&s[id])e.value=s[id];});
  var btn=document.getElementById('connect');
  if(btn&&!document.getElementById('qmForget')){
    var f=document.createElement('button');f.type='button';f.id='qmForget';f.className='mini';
    f.textContent='清除登录记录';f.style.width='100%';
    f.onclick=function(){try{localStorage.removeItem(KEY)}catch(e){}
      ['aid','pass','nick'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});
      toast('已清除，请重新输入账号密码昵称');};
    btn.parentNode.insertBefore(f,btn.nextSibling);
  }
  var saved=false;
  setInterval(function(){
    try{
      if(!saved&&window.me&&window.me.phase==='world'){
        var o={};IDS.forEach(function(id){var e=document.getElementById(id);if(e)o[id]=e.value;});
        wr(o);saved=true;
      }
    }catch(e){}
  },300);
  /* 3m：自动登录已取消 —— 只把账号密码填好，等玩家自己点按钮 */
})();

/* ---------- C. 大地图自动缩放 + 双指 pinch ---------- */
window.qm3hAutoFit=function(){
  try{
    var cv=document.getElementById('bmCanvas');if(!cv)return;
    var rect=cv.getBoundingClientRect();
    var W=cv.clientWidth||rect.width||800,H=cv.clientHeight||rect.height||520;
    var rows=(window.mmRows?window.mmRows():300),cols=(window.mmCols?window.mmCols():400);
    var arr=(window.me&&window.me.explored)||[];
    var r0=rows,c0=cols,r1=0,c1=0,any=false;
    for(var w=0;w<arr.length;w++){
      var x=(arr[w]||0)>>>0;if(!x)continue;
      for(var b=0;b<32;b++)if(x&(1<<b)){
        var i=w*32+b,r=Math.floor(i/cols),c=i%cols;
        if(r>=rows||c>=cols)continue;
        any=true;if(r<r0)r0=r;if(r>r1)r1=r;if(c<c0)c0=c;if(c>c1)c1=c;
      }
    }
    var z=10;
    if(any){
      var bw=Math.max(6,c1-c0+1),bh=Math.max(6,r1-r0+1);
      if(bw>120||bh>120){        /* 探索范围过大：自动适配玩家附近 48×32 局部，仍以玩家为中心 */
        z=Math.max(6,Math.min(18,Math.min(W/48,H/32)));
      }else{
        z=Math.max(6,Math.min(22,Math.min(W/bw,H/bh)));
      }
    }
    if(typeof MM!=='undefined')MM.zoom=Math.round(z*10)/10;
    if(window.mmCenter)window.mmCenter();
    if(window.drawBig)window.drawBig();
  }catch(e){}
};
if(window.openBigMap){
  window.openBigMap=function(){
    var el=document.getElementById('bigMap');if(!el)return;
    el.style.display='';                 /* 清掉旧代码留下的 inline display:none */
    el.classList.add('on');
    if(typeof MM!=='undefined')MM.big=true;
    if(typeof MM!=='undefined'&&!MM.inited){if(window.mmInitEvents)window.mmInitEvents();MM.inited=true;}
    requestAnimationFrame(function(){requestAnimationFrame(function(){window.qm3hAutoFit();});});
  };
}
if(window.mmInitEvents){
  var _init=window.mmInitEvents;
  window.mmInitEvents=function(){
    _init();
    var cv=document.getElementById('bmCanvas');if(!cv||cv.dataset.qm3hPinch)return;
    cv.dataset.qm3hPinch='1';var pts={};
    cv.addEventListener('pointerdown',function(e){pts[e.pointerId]={x:e.clientX,y:e.clientY};});
    cv.addEventListener('pointermove',function(e){
      if(!pts[e.pointerId])return;
      pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var ids=Object.keys(pts);
      if(ids.length===2){
        var a=pts[ids[0]],b=pts[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(cv._lastD&&Math.abs(d-cv._lastD)>1){
          var rect=cv.getBoundingClientRect();
          if(window.mmZoom)window.mmZoom(d/cv._lastD,(a.x+b.x)/2-rect.left,(a.y+b.y)/2-rect.top);
        }
        cv._lastD=d;if(typeof MM!=='undefined')MM.drag=false;
      }else cv._lastD=0;
    });
    ['pointerup','pointercancel','pointerleave'].forEach(function(t){
      cv.addEventListener(t,function(e){delete pts[e.pointerId];cv._lastD=0;});
    });
  };
}

/* ---------- D. 背包格子化 ---------- */
window.qm3hKmBadge=function(n){
  var s=window.qm3hKmSlots?window.qm3hKmSlots():[];
  var i=s.indexOf(n);if(i<0)return '';
  return '<span class="km-slot-badge">'+(i===0?'核':'辅'+i)+'</span>';
};
window.qm3hBagOpen=function(){
  var me=window.me;if(!me)return toast('未连接');
  var list=(window.allItems?window.allItems(false):[]);
  var h='<div class="kv">分类：全部 / 材料 / 食物 / 蛊虫 · <b>数量为 0 不显示</b> · 一横排 5 格</div>';
  h+='<div class="bag-grid">';
  if(!list.length)h+='<div class="km-qiao-empty">背包为空</div>';
  list.forEach(function(it){
    h+='<div class="bag-cell'+(it.gu?' gu':'')+'"'+(it.gu?' data-gu="'+esc(it.name)+'"':'')+'>'+
      '<div class="bg-name">'+esc(it.name)+'</div>'+
      '<div class="bg-num">×'+esc(it.num)+'</div>'+
      '<div class="bg-cat">'+esc(it.cat)+'</div>'+
      '<div class="bg-act">'+
        (it.claim?'<button class="mini" data-claim="'+esc(it.name)+'">收入</button>':'')+
        (it.drink?'<button class="mini" data-drink="1">饮用</button>':'')+
      '</div></div>';
  });
  h+='</div>';
  var rf=me.refining||[];
  if(rf.length)h+='<div class="tnote"><b>历史炼化队列 '+rf.length+' 只</b>：'+
    rf.map(function(x){return x.name+' 剩 '+Math.max(0,x.untilDays-(window.world?window.world.days:0)).toFixed(1)+' 天';}).join('、')+'</div>';
  if(me.guRefine)h+='<div class="tnote"><b>炼化中：'+esc(me.guRefine.name)+'</b>（1 游戏日）</div>';
  if(me.benming)h+='<div class="tnote">本命蛊：<b>'+esc(me.benming)+'</b></div>';
  var rj=me.refineJobs||[];
  if(rj.length)h+='<div class="tnote"><b>合炼中 '+rj.length+' 项</b>：'+rj.length+' 项进行中</div>';
  var adv=me.adventure||{};
  h+='<div class="tnote">冒险层：赶路 +'+(adv.moveBonus||0)+' 格 · 直达 '+(adv.canDirect?'有':'无')+
    ' · 传信 '+(adv.canChat?'有':'无')+' · 延寿 '+(adv.lifeBonusDays||0)+' 天</div>';
  h+='<button class="mini" id="bagFriends" style="margin-top:8px">好友 / 私聊</button>';
  if(window.modal)window.modal('背 包',h);
  var body=document.getElementById('mBody');if(!body)return;
  body.querySelectorAll('[data-gu]').forEach(function(b){
    b.onclick=function(e){
      if(e.target.closest&&e.target.closest('button'))return;
      if(window.showGuIntro)window.showGuIntro(b.getAttribute('data-gu'));
    };});
  body.querySelectorAll('[data-drink]').forEach(function(b){
    b.onclick=function(){if(window.send)window.send({type:'drink'});if(window.closeModal)window.closeModal();};});
  body.querySelectorAll('[data-claim]').forEach(function(b){
    b.onclick=function(){if(window.send)window.send({type:'gu_claim',name:b.getAttribute('data-claim')});
      if(window.closeModal)window.closeModal();};});
  var bf=document.getElementById('bagFriends');
  if(bf)bf.onclick=function(){if(window.openFriends)window.openFriends();};
};
try{var bb=document.getElementById('btnBag');if(bb)bb.onclick=window.qm3hBagOpen;}catch(e){}

/* ---------- E. 杀招推演 ---------- */
var KM={tab:'owned',target:0,sel:[],note:''};
function kmMe(){return window.me||{};}
window.qm3hKmSlots=function(){
  var k=kmMe().killmove||{},a=(Array.isArray(k.aux)?k.aux:[]).slice(0,9);
  while(a.length<9)a.push(null);
  return [k.core||null].concat(a);
};
function kmUnlockedAux(){var z=Number(kmMe().zhuan||1);return z>=2?Math.min(9,z):0;}
function kmUnlocked(){return kmUnlockedAux()>0?1+kmUnlockedAux():0;}
function kmLabel(i){return i===0?'核心蛊':'辅助蛊';}
function kmSlotName(i){return i===0?'核心蛊':'辅助蛊'+i;}
function kmCircle(i,gu,unlocked){
  var cls=(i===0?'km-core':'km-aux')+(unlocked?'':' locked')+(gu?' filled':'');
  var pos=i===0?'':' style="left:'+(50+34*Math.cos((-90+(i-1)*40)*Math.PI/180)).toFixed(2)+
    '%;top:'+(50+34*Math.sin((-90+(i-1)*40)*Math.PI/180)).toFixed(2)+'%"';
  var h='<div class="'+cls+'" data-km="'+i+'"'+pos+'>'+
    (i>0?'<span class="km-idx">'+i+'</span>':'')+
    '<span class="km-lbl">'+kmLabel(i)+'</span>';
  if(!unlocked)h+='<span class="km-gu">未解锁</span>';
  else if(gu){h+='<span class="km-gu">'+esc(gu)+'</span>'+
    '<button class="mini km-unload" data-km-unload="'+i+'">卸下</button>';}
  else h+='<span class="km-gu">＋</span>';
  return h+'</div>';
}
function kmRing(){
  var slots=window.qm3hKmSlots(),ua=kmUnlockedAux();
  var h='<div class="km-ring" id="kmRing">'+kmCircle(0,slots[0],true);
  for(var i=1;i<=9;i++)h+=kmCircle(i,slots[i],i<=ua);
  return h+'</div>';
}
function kmOwnedHTML(){
  var slots=window.qm3hKmSlots(),ua=kmUnlockedAux();
  var h='<div class="km-tip">杀招释放<b>默认不可用</b>，数值 / 合炼规则待定。当前只开放「推演装配」：'+
    '放入杀招圆的蛊仍在空窍中，战斗时正常使用生效。</div>';
  h+='<div class="km-list">';
  var any=false;
  for(var i=0;i<=ua;i++)if(slots[i]){any=true;
    h+='<span>'+kmSlotName(i)+' <b>'+esc(slots[i])+'</b></span>';}
  if(!any)h+='<span>尚未装配任何蛊</span>';
  h+='</div>';
  h+='<div class="km-tip" style="margin-top:6px">已解锁 <b>'+(ua+1)+'</b> 个圆（核心蛊 + '+ua+
    ' 个辅助蛊）· '+(kmMe().zhuan||1)+' 转 · 每提升一转解锁 1 个辅助蛊</div>';
  h+='<button class="btn km-btn-deduce" id="kmGoDeduce">杀 招 推 演</button>';
  if(KM.note)h+='<div class="km-tip" style="margin-top:6px">'+esc(KM.note)+'</div>';
  return h;
}
function kmDeduceHTML(){
  var ua=kmUnlockedAux();
  return '<div class="km-head"><span>点任意已解锁圆 → 打开空窍选择蛊虫</span>'+
    '<span>已解锁 '+(ua+1)+' / 10</span></div>'+
    kmRing()+
    '<div class="km-foot"><span class="km-tip">核心蛊居中，九个辅助蛊环绕；'+
    '二转默认开核心 + 2 辅助，每升一转 +1。</span>'+
    '<button class="mini" id="kmBackOwned">返回</button></div>';
}
function kmRender(){
  if(typeof window.modal!=='function')return;
  var me=kmMe(),z=Number(me.zhuan||1);
  var h='';
  if(z<2){
    h='<div class="km-tip" style="font-size:11px;line-height:1.8">杀招推演与释放需<b>至少二转实力</b>。<br>'+
      '当前境界：'+esc(me.realm||'—')+'（'+z+' 转）。<br>杀招默认处于不可用状态。</div>';
    if(KM.note)h+='<div class="km-tip">'+esc(KM.note)+'</div>';
  }else{
    h='<div class="km-tabbar"><button data-kmtab="owned" class="'+(KM.tab==='owned'?'on':'')+'">已有杀招</button>'+
      '<button data-kmtab="deduce" class="'+(KM.tab==='deduce'?'on':'')+'">推演杀招</button></div>';
    h+=(KM.tab==='owned'?kmOwnedHTML():kmDeduceHTML());
  }
  window.modal('杀 招 · 推 演',h);
  var body=document.getElementById('mBody');if(!body)return;
  body.querySelectorAll('[data-kmtab]').forEach(function(b){
    b.onclick=function(){KM.tab=b.getAttribute('data-kmtab');kmRender();};});
  var gd=document.getElementById('kmGoDeduce');
  if(gd)gd.onclick=function(){KM.tab='deduce';kmRender();};
  var bk=document.getElementById('kmBackOwned');
  if(bk)bk.onclick=function(){KM.tab='owned';kmRender();};
  body.querySelectorAll('[data-km]').forEach(function(c){
    c.onclick=function(e){
      if(e.target.closest&&e.target.closest('[data-km-unload]'))return;
      var i=Number(c.getAttribute('data-km'));
      if(c.classList.contains('locked')){toast('该辅助蛊尚未解锁',true);return;}
      kmOpenQiao(i);
    };});
  body.querySelectorAll('[data-km-unload]').forEach(function(b){
    b.onclick=function(e){e.stopPropagation();
      var i=Number(b.getAttribute('data-km-unload'));
      kmSetSlots(function(s){s[i]=null;return s;});
    };});
}
window.u2KillOpen=function(){
  KM.tab='owned';KM.note='';
  if(window.send)window.send({type:'killmove_query'});
  kmRender();
};
window.u2KillRender=function(){kmRender();};
/* 兼容 u2OnMessage 收到 killmoves 时刷新 */
window.qm3hKmNote=function(t){KM.note=t||'';
  try{var m=document.getElementById('modal');
    if(m&&m.classList.contains('on'))kmRender();}catch(e){}
};
function kmSetSlots(fn){
  var s=window.qm3hKmSlots();s=fn(s);
  var km={core:s[0],aux:s.slice(1,10)};
  kmMe().killmove=km;
  if(window.send)window.send({type:'killmove_set',slots:s});
  KM.sel=[];kmCloseQiao();kmRender();
  setTimeout(kmRender,420);
}
function kmCloseQiao(){var q=document.getElementById('kmQiao');if(q)q.classList.remove('on');}
function kmOpenQiao(i){
  KM.target=i;KM.sel=[];
  var q=document.getElementById('kmQiao');
  if(!q){q=document.createElement('div');q.id='kmQiao';document.body.appendChild(q);}
  q.classList.add('on');kmQiaoRender();
}
function kmQiaoRender(){
  var q=document.getElementById('kmQiao');if(!q)return;
  var me=kmMe(),eq=(me.equipped||[]).slice(),slots=window.qm3hKmSlots(),ua=kmUnlockedAux();
  var filled=0,empty=[];
  for(var i=0;i<=ua;i++){if(slots[i])filled++;else empty.push(i);}
  var lim=kmUnlocked();
  var h='<div class="km-qiao-box"><div class="km-qiao-head">空 窍 · 选择杀招蛊（浮层置顶）</div>'+
    '<div class="km-qiao-hint">'+
    '点击蛊虫按选择顺序标记 ①②③…；最多 <b>'+lim+'</b> 只（当前已解锁 '+kmUnlocked()+' 圆）。'+
    '确认后按顺位放入空的已解锁圆；已有蛊的圆顺位后推。<br>'+
    '本次目标：<b>'+kmSlotName(KM.target)+'</b>'+(slots[KM.target]?'（已有 '+esc(slots[KM.target])+'）':'（空）')+
    ' · 已选 <b>'+KM.sel.length+'</b> 只</div>'+
    '<div class="km-qiao-grid">';
  if(!eq.length)h+='<div class="km-qiao-empty">空窍里还没有蛊虫，请先在空窍面板放入已炼化的蛊</div>';
  eq.forEach(function(n){
    var k=KM.sel.indexOf(n),on=k>=0;
    h+='<div class="km-qiao-cell'+(on?' sel':'')+'" data-kmg="'+esc(n)+'">'+
      (on?'<span class="km-mark">'+(k+1)+'</span>':'')+
      '<span>'+esc(n)+'</span><span class="kc-sub">'+(n===me.benming?'本命蛊':'空窍中')+'</span></div>';
  });
  h+='</div><div class="km-qiao-foot">'+
    '<div><button class="mini" id="kmCancel">取消</button>'+
    (slots[KM.target]?'<button class="mini" id="kmUnloadHere" style="margin-left:6px;color:#e4b3a8">卸下此蛊</button>':'')+'</div>'+
    '<div><span class="km-tip" id="kmSeqHint"></span> '+
    '<button class="mini km-confirm" id="kmConfirm">确认（'+KM.sel.length+' 只）</button></div>'+
    '</div></div>';
  q.innerHTML=h;
  var hint=document.getElementById('kmSeqHint');
  if(hint){
    var parts=KM.sel.map(function(n,k){return (k<empty.length?kmSlotName(empty[k]):'—')+'→'+n;});
    hint.textContent=parts.length?parts.join(' · '):'未选择';
  }
  q.querySelectorAll('[data-kmg]').forEach(function(c){
    c.onclick=function(){
      var n=c.getAttribute('data-kmg'),k=KM.sel.indexOf(n);
      if(k>=0)KM.sel.splice(k,1);
      else if(KM.sel.length>=lim){toast('最多只能选 '+lim+' 只（已解锁圆数量）',true);return;}
      else KM.sel.push(n);
      kmQiaoRender();
    };});
  var c1=document.getElementById('kmCancel');if(c1)c1.onclick=kmCloseQiao;
  var c2=document.getElementById('kmUnloadHere');
  if(c2)c2.onclick=function(){var i=KM.target;kmSetSlots(function(s){s[i]=null;return s;});};
  var c3=document.getElementById('kmConfirm');
  if(c3)c3.onclick=function(){
    if(!KM.sel.length){toast('请先选择至少一只蛊',true);return;}
    var extra=Math.max(0,KM.sel.length-empty.length);
    if(extra)toast('只有 '+empty.length+' 个空圆，多余 '+extra+' 只未放入',true);
    kmSetSlots(function(s){
      for(var k=0;k<Math.min(KM.sel.length,empty.length);k++)s[empty[k]]=KM.sel[k];
      return s;});
  };
}
/* 杀招圆/空窍浮层统一事件委托（modal 重绘后仍生效） */
document.addEventListener('click',function(e){
  var t=e.target;if(!t||!t.closest)return;
  var un=t.closest('[data-km-unload]');
  if(un){e.stopPropagation();return;}
  if(t.closest('#kmQiao'))return;
  var c=t.closest('.km-core,.km-aux');
  if(c){ /* kmRender 里已绑定，这里只兜底 */ }
},true);

/* ---------- F. 空窍面板徽章（杀招蛊也在人物面板空窍中显示） ---------- */
try{
  var qb=document.getElementById('qiaoBtn');
  if(qb){var _old=qb.onclick;qb.onclick=function(){if(_old)_old();
    setTimeout(function(){
      var body=document.getElementById('mBody');if(!body)return;
      body.querySelectorAll('.slot.filled').forEach(function(sl){
        var sp=sl.querySelector('span:not(.bm-badge):not(.km-slot-badge)');
        if(!sp)return;var n=(sp.textContent||'').trim();
        var b=window.qm3hKmBadge(n);
        if(b&&!sl.querySelector('.km-slot-badge'))sl.insertAdjacentHTML('afterbegin',b);
      });
    },60);
  };}
}catch(e){}
})();
