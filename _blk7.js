
/* ===== 阶段3a：战斗界面重排 / 蛊虫介绍 / 炼化进度条 ===== */
(function(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function'
     ||typeof document.createElement!=='function')return;   // 冒烟 DOM stub 安全跳过
  var fc=document.getElementById('fightCard'), stage=document.getElementById('btStage');
  if(!fc||!stage||document.getElementById('qm3aLeft'))return;
  var log=stage.querySelector('.bt-log'), act=document.getElementById('actPanel');
  var track=document.getElementById('track');
  var left=document.createElement('div');left.id='qm3aLeft';
  var tabs=document.createElement('div');tabs.className='qm3a-tabs';tabs.id='qm3aTabs';
  tabs.innerHTML='<button data-q="fight" class="on">战斗</button><button data-q="rest">调息</button>'+
    '<button data-q="bag">背包</button><button data-q="flee" class="danger">逃跑</button>';
  left.appendChild(tabs);
  if(act)left.appendChild(act);
  if(track){track.style.display='none';left.appendChild(track);}
  if(log)left.appendChild(log);
  fc.insertBefore(left,stage);
  var bf=document.getElementById('btnFight');
  if(bf&&bf.parentNode&&bf.parentNode.tagName==='DIV')bf.parentNode.id='fightCardTail';
  tabs.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('button[data-q]'):null;if(!b)return;
    var q=b.getAttribute('data-q');
    if(q==='fight'){if(act)act.style.display='';return;}
    if(q==='rest'){var r=document.getElementById('restBtn');if(r)r.click();else if(window.toast)toast('当前没有可行动的回合');return;}
    if(q==='bag'){var bb=document.getElementById('btnBag');if(bb)bb.click();return;}
    if(q==='flee'){var fl=document.getElementById('btnFightLeave');if(fl)fl.click();return;}
  });
  var N=window.QM_VIEW_N||15;   // App 由 建安卓工程.py 注入 11，PC 保持 15
  document.documentElement.style.setProperty('--qm-view-n',N);
})();

/* 蛊虫介绍界面：未炼化显示「炼化」按钮 */
function showGuIntro(name){
  if(typeof me==='undefined'||!me)return;
  var refined=(me.refinedGu||[]).indexOf(name)>=0, isBm=me.benming===name;
  var sk=(E&&E.GU_SKILLS)?E.GU_SKILLS[name]:null;
  var rank=(E&&E.guRankOf)?(E.guRankOf(name)||1):1;
  var h='<div class="kv">名称 <b>'+name+'</b>　转数 <b>'+rank+' 转</b><br>'+
    '状态 <b>'+(isBm?'本命蛊 · ':'')+(refined?'已炼化':'未炼化')+'</b><br>'+
    '真元 <b>'+((sk&&sk.真元)||0)+'</b>　冷却 <b>'+((sk&&sk.冷却)||0)+'</b> 回合</div>';
  h+='<div class="note">'+(sk&&sk.描述?sk.描述:'机制陈述见「图鉴 · 蛊虫」，此处只作快速查看。')+'</div>';
  if(!refined){
    h+='<div class="note">未炼化的蛊<b>不能装入空窍、不能在战斗中使用</b>。炼化需 1 游戏日，期间不能进行任何操作。</div>'+
       '<button class="btn" id="guRefineGo" style="margin-top:10px">炼 化</button>';
  }else{
    h+='<div class="note">已炼化：可放入空窍'+(isBm?'；<b>本命蛊不可随意替换</b>':'')+'。</div>';
  }
  h+='<button class="mini" id="guIntroClose" style="margin-top:8px">关闭</button>';
  if(window.modal)modal('蛊 虫 · '+name,h);
  var go=document.getElementById('guRefineGo');
  if(go)go.onclick=function(){send({type:'gu_refine',name:name});if(window.closeModal)closeModal();};
  var cl=document.getElementById('guIntroClose');
  if(cl)cl.onclick=function(){if(window.closeModal)closeModal();};
}

/* 炼化进度条：浮在地图上层，完成自动弹走 */
function renderRefineBar(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  var el=document.getElementById('refineBar'), g=window.me&&me.guRefine;
  if(!g){if(el&&el.parentNode)el.parentNode.removeChild(el);return;}
  if(!el){el=document.createElement('div');el.id='refineBar';document.body.appendChild(el);}
  var from=g.fromDays||0, until=g.untilDays||(from+1), total=Math.max(0.001,until-from);
  var now=(window.world&&world.days)||0;
  var pct=Math.max(0,Math.min(100,(now-from)/total*100));
  el.innerHTML='<div class="rb-t">炼 化 中 · '+g.name+'</div>'+
    '<div class="rb-track"><i style="width:'+pct.toFixed(1)+'%"></i></div>'+
    '<div class="rb-foot">进度 '+pct.toFixed(1)+'% · 剩余 '+Math.max(0,until-now).toFixed(1)+' 游戏天<br>'+
    '炼化期间<b>不能进行任何操作</b>；完成自动弹走，蛊虫才可装入空窍。</div>';
}
