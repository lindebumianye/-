
/* ===== 阶段3i：战斗小格 / 背包详情回退 / 杀招推演全流程 ===== */
(function(){
'use strict';
if(typeof document==='undefined')return;
var $=function(s,r){return (r||document).querySelector(s);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function toast(s,w){if(window.toast)window.toast(s,!!w,2400);}
function me(){return window.me||{};}
function send(o){if(window.send)window.send(o);}
function modal(t,h){if(window.modal)window.modal(t,h);}
function closeModal(){if(window.closeModal)window.closeModal();}
function isOn(id){var e=document.getElementById(id);return !!(e&&e.classList.contains('on'));}
function title(){var e=document.getElementById('mTitle');return e?(e.textContent||''):'';}
try{ACT.km=null;}catch(e){}
var KI={tab:'owned',view:'tabs',sel:[],target:0,note:'',namingShown:false,
        lastSig:'',introId:null,fromBag:false,pendingKey:''};

/* ---------- A. 战斗：去大取消 / 小方格 / 杀招入网格 ---------- */
function wrapOn(el,fn){
  if(!el)return;var old=el.onclick;
  el.onclick=function(){try{ACT.km=null;}catch(e){} if(old)old.apply(this,arguments);};
}
if(typeof window.actPanelBuild==='function'){
  var _build=window.actPanelBuild;
  window.actPanelBuild=function(mode,round,opt){
    var origGo=opt.go;
    var o2={};for(var k in opt)o2[k]=opt[k];
    o2.go=function(seq,attack,rest){
      var km=null;try{km=ACT.km||null;ACT.km=null;}catch(e){}
      origGo(seq,attack,rest,km);
    };
    _build(mode,round,o2);
    var a=$('#actPanel');if(!a)return;
    var gb=$('#guBtns');
    if(gb){
      /* 删掉 3h 追加在网格里的那个「大取消选择」 */
      var big=gb.querySelectorAll('button.mini');
      for(var i=0;i<big.length;i++)big[i].parentNode&&big[i].parentNode.removeChild(big[i]);
      /* 已装蛊按钮：点它时清掉杀招选择态 */
      var gs=gb.querySelectorAll('.gsk');
      for(var j=0;j<gs.length;j++)wrapOn(gs[j]);
      /* 杀招方格（与蛊虫同网格、同单选逻辑） */
      var kms=me().killmoves||[],meta={};
      (me().killmovesMeta||[]).forEach(function(x){meta[x.id]=x;});
      kms.forEach(function(k){
        var m=meta[k.id]||{usable:true,reason:''};
        var b=document.createElement('button');b.type='button';
        b.className='gsk km-gsk';b.setAttribute('data-km',k.id);
        b.setAttribute('data-gu','km:'+k.id);b.setAttribute('data-cost','杀招');
        b.disabled=!m.usable;
        b.title=m.usable?('数值 '+k.value+' · 真元 '+k.zy+' · 冷却参考 '+k.cd+' 回合'):m.reason;
        b.innerHTML='<span class="t"><b>'+esc(k.name)+'</b><em>杀招</em></span>';
        b.onclick=function(){
          try{ACT.km=(ACT.km===k.id)?null:k.id;
            if(ACT.km){ACT.cast=null;ACT.attack=false;ACT.rest=false;}}catch(e){}
          if(window.actSync)window.actSync();
        };
        gb.appendChild(b);
      });
    }
    /* 普攻 / 调息 / 取消：都保持互斥且清杀招；小「取消选择」功能不丢 */
    var at=$('#atk');
    if(at){var oa=at.onchange;at.onchange=function(){try{ACT.km=null;}catch(e){} if(oa)oa.apply(this,arguments);};}
    var rb=$('#restBtn');
    if(rb){var orr=rb.onclick;rb.onclick=function(){try{ACT.km=null;}catch(e){} if(orr)orr.apply(this,arguments);};}
    var cl=$('#clearBtn');
    if(cl)cl.onclick=function(){
      try{ACT.cast=null;ACT.attack=true;ACT.rest=false;ACT.km=null;}catch(e){}
      if(window.actSync)window.actSync();
    };
    var kb=$('#killBtn');if(kb&&kb.parentNode)kb.parentNode.removeChild(kb);
  };
}
if(typeof window.actSync==='function'){
  var _sync=window.actSync;
  window.actSync=function(){
    _sync();
    var gb=$('#guBtns');
    if(gb){
      var bs=gb.querySelectorAll('.km-gsk');
      for(var i=0;i<bs.length;i++){
        var on=false;try{on=bs[i].getAttribute('data-km')===ACT.km;}catch(e){}
        bs[i].classList.toggle('on',on);
        var em=bs[i].querySelector('.t em');if(em)em.textContent=on?'已选':'杀招';
      }
    }
    var sq=$('#seq');if(!sq)return;
    var txt;
    try{
      if(ACT.rest)txt='调息';
      else if(ACT.km){var k=(me().killmoves||[]).filter(function(x){return x.id===ACT.km;})[0];
        txt='杀招 · '+(k?k.name:ACT.km);}
      else if(ACT.cast&&ACT.attack)txt=ACT.cast+' → 普攻';
      else txt=ACT.cast?ACT.cast:(ACT.attack?'普攻':'—');
    }catch(e){txt='—';}
    sq.textContent='本次释放：'+txt;
  };
}

/* ---------- B. 背包蛊详情：只留右上角，关闭回背包 ---------- */
KI.backToBag=function(){
  closeModal();KI.fromBag=false;
  if(window.qm3hBagOpen)window.qm3hBagOpen();
};
if(typeof window.showGuIntro==='function'){
  var _gu=window.showGuIntro;
  window.showGuIntro=function(name,fromBag){
    KI.fromBag=(fromBag!==false);
    _gu(name);
    var body=document.getElementById('mBody');
    if(body){
      var bottom=document.getElementById('guIntroClose');
      if(bottom&&bottom.parentNode)bottom.parentNode.removeChild(bottom);
      var rg=document.getElementById('guRefineGo');
      if(rg)rg.onclick=function(){
        send({type:'gu_refine',name:name});
        if(window.closeModal)window.closeModal();   /* 3m：不回背包，炼化进度条浮最上 */
        KI.fromBag=false;
      };
    }
  };
}
var mc=$('#mClose');
if(mc)mc.onclick=function(){
  var from=KI.fromBag&&title().indexOf('蛊 虫')>=0;
  var intro=KI.view==='intro';
  closeModal();
  if(from)KI.backToBag();
  else {KI.fromBag=false;if(intro){KI.tab='owned';KI.view='tabs';kiRender();}}
};

/* ---------- C. 杀招：工具 ---------- */
function kiUnlockedAux(){var z=Number(me().zhuan||1);return z>=2?Math.min(9,z):0;}
function kiSlots(){return window.qm3hKmSlots?window.qm3hKmSlots():[null,null,null,null,null,null,null,null,null,null];}
function kiLabel(i){return i===0?'核心蛊':'辅助蛊';}
function kiSlotName(i){return i===0?'核心蛊':'辅助蛊'+i;}
function kiMeta(id){var o=null;(me().killmovesMeta||[]).forEach(function(x){if(x.id===id)o=x;});return o||{usable:true,reason:''};}
function kiCircle(i,gu,unlocked){
  var cls=(i===0?'km-core':'km-aux')+(unlocked?'':' locked')+(gu?' filled':'');
  var pos=i===0?'':' style="left:'+(50+34*Math.cos((-90+(i-1)*40)*Math.PI/180)).toFixed(2)+
    '%;top:'+(50+34*Math.sin((-90+(i-1)*40)*Math.PI/180)).toFixed(2)+'%"';
  var h='<div class="'+cls+'" data-ki="'+i+'"'+pos+'>'+
    (i>0?'<span class="km-idx">'+i+'</span>':'')+
    '<span class="km-lbl">'+kiLabel(i)+'</span>';
  if(!unlocked)h+='<span class="km-gu">未解锁</span>';
  else if(gu)h+='<span class="km-gu">'+esc(gu)+'</span>'+
    '<button class="mini km-unload" data-ki-unload="'+i+'">卸下</button>';
  else h+='<span class="km-gu">＋</span>';
  return h+'</div>';
}
function kiRing(){
  var s=kiSlots(),ua=kiUnlockedAux();
  var h='<div class="km-ring" id="kmRing">'+kiCircle(0,s[0],true);
  for(var i=1;i<=9;i++)h+=kiCircle(i,s[i],i<=ua);
  return h+'</div>';
}
function kiPreview(slots){
  var E=window.E||window.ENGINE||{},G=E.GU_SKILLS||{};
  function val(n){
    var s=G[n]||{},rank=(E.guRankOf?E.guRankOf(n):0)||s.转数||1;
    var d=Number(s.伤害)||0;
    if(!d)(s.effects||[]).forEach(function(q){
      if(['damage','shield','heal','heal_pct'].indexOf(q.type)>=0)d+=(Number(q.value)||0)*(Number(q.count)||1);});
    if(!d)d=50*Math.max(1,rank);
    return {d:d,zy:s.真元!=null?Number(s.真元)||0:50*Math.max(1,rank),
            cd:s.冷却!=null?Number(s.冷却)||0:1,
            traits:(s.词条||[]).slice(),moon:!!s.带月相词条,rank:rank};
  }
  var all=slots.filter(Boolean),aux=slots.slice(1).filter(Boolean);
  if(!slots[0])return null;
  var value=Math.ceil(val(slots[0]).d*1.4+aux.reduce(function(a,n){return a+val(n).d*1.2;},0));
  var zy=Math.ceil(all.reduce(function(a,n){return a+val(n).zy;},0)*0.8);
  var cd=Math.max(1,Math.ceil(all.reduce(function(a,n){return a+val(n).cd;},0)/Math.max(1,all.length)));
  var ts=[];all.forEach(function(n){val(n).traits.forEach(function(t){if(ts.indexOf(t)<0)ts.push(t);});
    if(val(n).moon&&ts.indexOf('月相')<0)ts.push('月相');});
  return {value:value,zy:zy,cd:cd,traits:ts};
}
function kiTraitText(ts){return (ts||[]).length?ts.map(function(t){return '<span class="ki-trait">'+esc(t)+'</span>';}).join(''):'<span class="ki-note">无特殊词条</span>';}
function kiGuList(k){
  var s=k.slots||[],h='<div class="ki-gu-list">';
  s.forEach(function(n,i){if(!n)return;h+='<span class="'+(i===0?'core':'aux')+'">'+kiSlotName(i)+' · '+esc(n)+'</span>';});
  return h+'</div>';
}

/* ---------- D. 杀招：已有 / 推演 / 介绍 / 命名 ---------- */
function kiOwnedHTML(){
  var m=me(),ks=m.killmoves||[];
  var h='<div class="ki-note">已有杀招 <b>'+ks.length+'</b> 个 · 点击卡片查看介绍 · 战斗中与蛊虫同格单选释放。</div>';
  if(m.killmoveDeduce)h+=kiProgressHTML(m.killmoveDeduce);
  if(m.killmovePending)h+='<div class="ki-bar"><div class="kt">推演完成 · 待命名</div>'+
    '<div class="kf">圆已自动清空。给杀招取个名字后收入「已有杀招」。</div>'+
    '<button class="mini ki-confirm-btn" id="kiGoName2" style="margin-top:6px">立即命名</button></div>';
  h+='<div class="ki-owned-grid">';
  if(!ks.length)h+='<div class="km-qiao-empty">还没有杀招 · 去「推演杀招」装配并推演</div>';
  ks.forEach(function(k){
    var mt=kiMeta(k.id);
    h+='<div class="ki-card" data-kicard="'+esc(k.id)+'">'+
      '<span class="kn">'+esc(k.name)+'</span>'+
      '<span class="kv">数值 '+k.value+' · 真元 '+k.zy+'</span>'+
      '<span class="kz">'+k.zhuan+' 转'+(mt.usable?'':' · 不可用')+'</span></div>';
  });
  h+='</div>';
  h+='<button class="btn ki-deduce-btn" id="kiToDeduce">前 往 推 演 杀 招</button>';
  if(KI.note)h+='<div class="ki-note" style="margin-top:6px">'+esc(KI.note)+'</div>';
  return h;
}
function kiProgressHTML(d){
  var now=(window.world&&window.world.days)||0,from=d.fromDays||0,until=d.untilDays||(from+1);
  var pct=Math.max(0,Math.min(100,(now-from)/Math.max(.001,until-from)*100));
  return '<div class="ki-bar"><div class="kt">杀 招 推 演 中</div>'+
    '<div class="ktrack"><i style="width:'+pct.toFixed(1)+'%"></i></div>'+
    '<div class="kf">进度 '+pct.toFixed(1)+'% · 剩余 '+Math.max(0,until-now).toFixed(1)+
    ' 游戏天<br>推演期间不能进行任何操作；完成后自动清空圆并弹出命名。</div></div>';
}
function kiDeduceHTML(){
  var m=me();
  if(m.killmoveDeduce)return '<div class="ki-note">推演进行中，请等待 1 游戏天。</div>'+
    kiProgressHTML(m.killmoveDeduce)+'<div class="km-foot"><span></span><button class="mini" id="kiBackOwned">返回</button></div>';
  if(m.killmovePending)return '<div class="ki-note">推演已完成，圆已清空，等待命名。</div>'+
    '<div class="ki-bar"><div class="kt">推 演 完 成</div><div class="kf">点击下方按钮为杀招取名。</div></div>'+
    '<button class="btn ki-deduce-btn" id="kiGoName">为 杀 招 命 名</button>'+
    '<div class="km-foot"><span></span><button class="mini" id="kiBackOwned">返回</button></div>';
  var s=kiSlots(),ua=kiUnlockedAux(),aux=s.slice(1,ua+1).filter(Boolean);
  var can=!!s[0]&&aux.length>=2;
  var pv=kiPreview(s);
  var h='<div class="km-head"><span>点已解锁圆 → 打开空窍选择蛊虫</span><span>已解锁 '+(ua+1)+' / 10</span></div>';
  h+=kiRing();
  if(pv)h+='<div class="ki-note" style="margin-top:4px">预计：数值 <b>'+pv.value+'</b> · 真元 <b>'+pv.zy+
    '</b> · 冷却参考 <b>'+pv.cd+'</b> 回合 · 词条 '+kiTraitText(pv.traits)+'</div>';
  if(can)h+='<button class="btn ki-deduce-btn" id="kiStartDeduce">推 演 杀 招（需 1 游戏天）'+
    (pv?'<span class="ki-deduce-sub">预计 数值 '+pv.value+' · 真元 '+pv.zy+
      ' · 冷却参考 '+pv.cd+' 回合 · 词条 '+(pv.traits.length?pv.traits.join('、'):'无')+'</span>':'')+'</button>';
  else h+='<div class="ki-note" style="margin-top:7px">需放入<b>核心蛊 + 至少 2 个辅助蛊</b>才可推演（当前核心 '+
    (s[0]?'有':'无')+' · 辅助 '+aux.length+' 只）。</div>';
  h+='<div class="km-foot"><span class="km-tip">核心蛊居中，九个辅助蛊环绕；二转开核心+2辅助，每升一转 +1。</span>'+
    '<button class="mini" id="kiBackOwned">返回</button></div>';
  return h;
}
function kiIntro(k){
  KI.view='intro';KI.introId=k.id;
  var mt=kiMeta(k.id);
  var h='<div class="ki-intro">'+
    '<div class="ki-intro-row"><span>名称</span><b>'+esc(k.name)+'</b></div>'+
    '<div class="ki-intro-row"><span>品阶 / 推演时境界</span><b>'+k.zhuan+' 转 · 第 '+(k.xiao||0)+' 阶</b></div>'+
    '<div class="ki-intro-row"><span>数值（核心×1.4 + Σ辅助×1.2，向上取整）</span><b>'+k.value+' 伤害</b></div>'+
    '<div class="ki-intro-row"><span>真元消耗（Σ组成蛊×0.8）</span><b>'+k.zy+'</b></div>'+
    '<div class="ki-intro-row"><span>冷却回合（平均，向上取整且≥1）</span><b>'+k.cd+' 回合（参考值）</b></div>'+
    '<div class="ki-intro-row"><span>词条效果</span><div style="text-align:right;max-width:62%">'+kiTraitText(k.traits)+'</div></div>'+
    '<div class="ki-intro-row"><span>组成蛊（'+k.gu.length+' 只）</span><div style="text-align:right;max-width:62%'+
      '">'+kiGuList(k)+'</div></div>'+
    '<div class="ki-intro-row"><span>当前可用性</span><b style="color:'+
      (mt.usable?'var(--green)':'#e4b3a8')+'">'+(mt.usable?'可释放':esc(mt.reason||'不可用'))+'</b></div>'+
    '<div class="ki-note" style="margin-top:6px">释放后：所有组成蛊进入<b>蛊虫自身冷却</b>（无冷却者不进入），'+
    '不受杀招冷却影响；任一组成蛊冷却或不在空窍时本杀招不可用。'+
    '月相 / 灼烧等词条对整个杀招生效。</div>'+
    '<div class="ki-intro-foot"><button class="mini ki-del" id="kiDel">删除杀招</button>'+
    '<button class="mini" id="kiIntroClose">关闭</button></div></div>';
  modal('杀 招 · '+k.name,h);
  var d=$('#kiDel');if(d)d.onclick=function(){
    send({type:'killmove_delete',id:k.id});KI.tab='owned';KI.view='tabs';kiRender();};
  var c=$('#kiIntroClose');if(c)c.onclick=function(){
    KI.tab='owned';KI.view='tabs';kiRender();};
}
function kiNameOpen(){
  var p=me().killmovePending;if(!p)return;
  KI.view='naming';
  var st=p.stats||{};
  var h='<div class="ki-note">推演完成，圆已自动清空。给杀招取个名字（1~16 字，不可与已有杀招重名）。</div>'+
    '<div class="ki-intro-row"><span>预计数值</span><b>'+(st.value||0)+'</b></div>'+
    '<div class="ki-intro-row"><span>真元 / 冷却参考</span><b>'+(st.zy||0)+' / '+(st.cd||1)+'</b></div>'+
    '<input id="kiNameInput" class="ki-name-input" maxlength="16" placeholder="例如：月影三叠">'+
    '<div class="ki-intro-foot"><button class="mini" id="kiNameCancel">稍后</button>'+
    '<button class="mini ki-confirm-btn" id="kiNameOk">确 认 命 名</button></div>';
  modal('杀 招 · 命 名',h);
  var inp=$('#kiNameInput');if(inp)setTimeout(function(){try{inp.focus();}catch(e){}},80);
  var ok=$('#kiNameOk');if(ok)ok.onclick=function(){
    var v=(inp&&inp.value||'').trim().slice(0,16);
    if(!v){toast('请先输入杀招名',true);return;}
    send({type:'killmove_name',name:v});
    KI.tab='owned';KI.namingShown=true;KI.view='tabs';
    closeModal();setTimeout(kiRender,450);
  };
  var cc=$('#kiNameCancel');if(cc)cc.onclick=function(){
    KI.view='tabs';closeModal();KI.tab='deduce';kiRender();};
}
function kiRender(){
  var m=me(),z=Number(m.zhuan||1);
  KI.view='tabs';
  var h='';
  if(z<2){
    h='<div class="ki-note" style="font-size:11px;line-height:1.8">杀招推演与释放需<b>至少二转实力</b>。<br>'+
      '当前境界：'+esc(m.realm||'—')+'（'+z+' 转）。</div>';
  }else{
    h='<div class="km-tabbar"><button data-kitab="owned" class="'+(KI.tab==='owned'?'on':'')+'">已有杀招</button>'+
      '<button data-kitab="deduce" class="'+(KI.tab==='deduce'?'on':'')+'">推演杀招</button></div>';
    h+=(KI.tab==='owned'?kiOwnedHTML():kiDeduceHTML());
  }
  modal('杀 招 · '+(KI.tab==='owned'?'已 有 杀 招':'推 演'),h);
  var body=document.getElementById('mBody');if(!body)return;
  body.querySelectorAll('[data-kitab]').forEach(function(b){
    b.onclick=function(){KI.tab=b.getAttribute('data-kitab');kiRender();};});
  body.querySelectorAll('[data-kicard]').forEach(function(c){
    c.onclick=function(){
      var k=(me().killmoves||[]).filter(function(x){return x.id===c.getAttribute('data-kicard');})[0];
      if(k)kiIntro(k);
    };});
  var td=$('#kiToDeduce');if(td)td.onclick=function(){KI.tab='deduce';kiRender();};
  var bk=$('#kiBackOwned');if(bk)bk.onclick=function(){KI.tab='owned';kiRender();};
  var st=$('#kiStartDeduce');if(st)st.onclick=function(){
    send({type:'killmove_deduce_start'});KI.note='推演已开始 · 需 1 游戏天';setTimeout(kiRender,300);};
  var gn=$('#kiGoName'),gn2=$('#kiGoName2');
  if(gn)gn.onclick=kiNameOpen;if(gn2)gn2.onclick=kiNameOpen;
  /* 圆：点开空窍 / 卸下 */
  body.querySelectorAll('[data-ki]').forEach(function(c){
    c.onclick=function(e){
      if(e.target.closest&&e.target.closest('[data-ki-unload]'))return;
      var i=Number(c.getAttribute('data-ki'));
      if(c.classList.contains('locked')){toast('该辅助蛊尚未解锁',true);return;}
      kiOpenQiao(i);
    };});
  body.querySelectorAll('[data-ki-unload]').forEach(function(b){
    b.onclick=function(e){e.stopPropagation();
      var i=Number(b.getAttribute('data-ki-unload'));kiSetSlots(function(s){s[i]=null;return s;});};});
}
function kiSetSlots(fn){
  var s=kiSlots();s=fn(s);
  var km={core:s[0],aux:s.slice(1,10)};
  me().killmove=km;
  send({type:'killmove_set',slots:s});
  KI.sel=[];kiCloseQiao();kiRender();setTimeout(kiRender,420);
}
function kiCloseQiao(){var q=document.getElementById('kmQiao');if(q)q.classList.remove('on');}
function kiOpenQiao(i){
  KI.target=i;KI.sel=[];
  var q=document.getElementById('kmQiao');
  if(!q){q=document.createElement('div');q.id='kmQiao';document.body.appendChild(q);}
  q.classList.add('on');kiQiaoRender();
}
function kiQiaoRender(){
  var q=document.getElementById('kmQiao');if(!q)return;
  var m=me(),eq=(m.equipped||[]).slice(),s=kiSlots(),ua=kiUnlockedAux();
  var filled=0,empty=[];
  for(var i=0;i<=ua;i++){if(s[i])filled++;else empty.push(i);}
  var lim=ua+1;
  var h='<div class="km-qiao-box"><div class="km-qiao-head">空 窍 · 选择杀招蛊（浮层置顶）</div>'+
    '<div class="km-qiao-hint">点击蛊虫按选择顺序标记 ①②③…；最多 <b>'+lim+'</b> 只。'+
    '确认后按顺位放入空的已解锁圆；已有蛊的圆顺位后推。<br>'+
    '本次目标：<b>'+kiSlotName(KI.target)+'</b>'+(s[KI.target]?'（已有 '+esc(s[KI.target])+'）':'（空）')+
    ' · 已选 <b>'+KI.sel.length+'</b> 只</div><div class="km-qiao-grid">';
  if(!eq.length)h+='<div class="km-qiao-empty">空窍里还没有蛊虫</div>';
  eq.forEach(function(n){
    var k=KI.sel.indexOf(n),on=k>=0;
    h+='<div class="km-qiao-cell'+(on?' sel':'')+'" data-kig="'+esc(n)+'">'+
      (on?'<span class="km-mark">'+(k+1)+'</span>':'')+
      '<span>'+esc(n)+'</span><span class="kc-sub">'+(n===m.benming?'本命蛊':'空窍中')+'</span></div>';
  });
  h+='</div><div class="km-qiao-foot"><div><button class="mini" id="kiCancel">取消</button>'+
    (s[KI.target]?'<button class="mini" id="kiUnloadHere" style="margin-left:6px;color:#e4b3a8">卸下此蛊</button>':'')+
    '</div><div><span class="km-tip" id="kiSeqHint"></span> '+
    '<button class="mini km-confirm" id="kiConfirm">确认（'+KI.sel.length+' 只）</button></div></div></div>';
  q.innerHTML=h;
  var hint=$('#kiSeqHint');
  if(hint)hint.textContent=KI.sel.length?KI.sel.map(function(n,k){
    return (k<empty.length?kiSlotName(empty[k]):'—')+'→'+n;}).join(' · '):'未选择';
  q.querySelectorAll('[data-kig]').forEach(function(c){
    c.onclick=function(){
      var n=c.getAttribute('data-kig'),k=KI.sel.indexOf(n);
      if(k>=0)KI.sel.splice(k,1);
      else if(KI.sel.length>=lim){toast('最多只能选 '+lim+' 只（已解锁圆数量）',true);return;}
      else KI.sel.push(n);
      kiQiaoRender();
    };});
  var c1=$('#kiCancel');if(c1)c1.onclick=kiCloseQiao;
  var c2=$('#kiUnloadHere');
  if(c2)c2.onclick=function(){var i=KI.target;kiSetSlots(function(s){s[i]=null;return s;});};
  var c3=$('#kiConfirm');
  if(c3)c3.onclick=function(){
    if(!KI.sel.length){toast('请先选择至少一只蛊',true);return;}
    var extra=Math.max(0,KI.sel.length-empty.length);
    if(extra)toast('只有 '+empty.length+' 个空圆，多余 '+extra+' 只未放入',true);
    kiSetSlots(function(s){
      for(var k=0;k<Math.min(KI.sel.length,empty.length);k++)s[empty[k]]=KI.sel[k];
      return s;});
  };
}
window.u2KillOpen=function(){
  KI.tab='owned';KI.note='';KI.view='tabs';
  send({type:'killmove_query'});kiRender();
};
window.u2KillRender=function(){if(KI.view==='tabs')kiRender();};

/* ---------- E. 消息 / 命名弹窗 / 进度条 / 面板刷新 ---------- */
if(typeof window.u2OnMessage==='function'){
  var _u2=window.u2OnMessage;
  window.u2OnMessage=function(m){
    if(m.type==='killmoves'){
      KI.note=m.说明||'';
      if(m.ready)KI.namingShown=false;
      if(m.killmoves&&window.me)window.me.killmoves=m.killmoves;
      _u2(m);
      return true;
    }
    return _u2(m);
  };
}
function kiSig(){
  var m=me();
  try{return JSON.stringify([m.killmoves,m.killmove,m.killmovePending,
    m.killmoveDeduce,m.killmovesMeta,m.zhuan]);}catch(e){return '';}
}
function kiBar(){
  var el=document.getElementById('kiDeduceBar'),d=me().killmoveDeduce;
  if(!d){if(el&&el.parentNode)el.parentNode.removeChild(el);return;}
  if(!el){el=document.createElement('div');el.id='kiDeduceBar';document.body.appendChild(el);}
  var now=(window.world&&window.world.days)||0,from=d.fromDays||0,until=d.untilDays||(from+1);
  var pct=Math.max(0,Math.min(100,(now-from)/Math.max(.001,until-from)*100));
  el.innerHTML='<div class="kt">杀 招 推 演 中</div><div class="ktrack"><i style="width:'+
    pct.toFixed(1)+'%"></i></div><div class="kf">进度 '+pct.toFixed(1)+'% · 剩余 '+
    Math.max(0,until-now).toFixed(1)+' 游戏天 · 期间不能进行任何操作</div>';
}
setInterval(function(){
  var m=me();
  var pk=m.killmovePending?(m.killmovePending.untilDays||'x')+'':'';
  if(m.killmovePending&&!KI.namingShown){KI.namingShown=true;kiNameOpen();}
  if(!m.killmovePending){KI.namingShown=false;KI.pendingKey='';}
  kiBar();
  var on=isOn('modal');
  if(on&&KI.view==='tabs'&&title().indexOf('杀 招')>=0){
    var sg=kiSig();
    if(sg!==KI.lastSig){KI.lastSig=sg;kiRender();}
  }else if(!on){KI.lastSig='';KI.view='tabs';}
},450);
})();
