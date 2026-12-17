
/* ===== v0.1.0：版本比对 / 热更状态 / 开窍礼盒 / 详情栏自适应 ===== */
(function(){
'use strict';
if(typeof document==='undefined')return;
window.QM010_READY=1;
var $=function(id){return document.getElementById(id)};
var BASE=(window.QM_BUILD_ID||'v0.1.0').replace(/\.\d+$/,'');

/* ---- 1. 版本比对按 base：热更只动 patch，不再误报「版本不同步」 ---- */
var _oldCheck=window.qmBuildCheck;
window.qmBuildCheck=function(m){
  if(!m)return;
  window.QM_BUILD_SEEN=true;
  var mine=window.QM_HOTFIX_VERSION||window.QM_BUILD_ID||'?';
  var srv=m.build_id||'';
  var srvBase=m.base||srv.replace(/\.\d+$/,'');
  if(srvBase!==BASE){
    if(_oldCheck)_oldCheck(m);
    else if(window.qmBuildWarn)window.qmBuildWarn('主版本不同步：客户端 '+BASE+' / 服务端 '+srvBase);
    return;
  }
  if(m.intents_ok===false){ if(window.qmBuildWarn)
    window.qmBuildWarn('服务端白名单缺意图：'+((m.missing||[]).join(',')||'未知')); return; }
  var b=$('qmBuildBar');if(b)b.style.display='none';
  try{ if(window.QMApp&&window.QMApp.hotfixHealthy)window.QMApp.hotfixHealthy(); }catch(e){}
};

/* ---- 2. 版本 / 热更状态条 + 手动检查更新 ---- */
function hotfixInfo(){
  try{
    if(!window.QMApp)return {v:window.QM_BUILD_ID||'v0.1.0',s:'浏览器（无热更通道）',native:false};
    var v=window.QMApp.getHotfixVersion?window.QMApp.getHotfixVersion():window.QM_BUILD_ID;
    var s=window.QMApp.getHotfixStatus?window.QMApp.getHotfixStatus():'';
    return {v:v||window.QM_BUILD_ID,s:s||'',native:true};
  }catch(e){return {v:window.QM_BUILD_ID||'v0.1.0',s:'',native:false};}
}
function paintVer(){
  var e=$('qm010Ver');if(!e){e=document.createElement('div');e.id='qm010Ver';document.body.appendChild(e);}
  var i=hotfixInfo();
  e.textContent='蛊仙传 '+i.v+(i.s?(' · '+i.s):'');
  var b=$('qm010HotBtn');
  if(!b){b=document.createElement('button');b.id='qm010HotBtn';b.type='button';b.textContent='检查更新';
    document.body.appendChild(b);b.onclick=function(){
      try{ if(window.QMApp&&window.QMApp.checkHotfix){
        window.QMApp.checkHotfix(); if(window.toast)window.toast('正在检查热更新…');
        setTimeout(paintVer,2500);
      }else if(window.toast)window.toast('浏览器版请直接刷新页面获取最新前端'); }catch(err){}
    };}
  b.style.display=i.native?'':'none';
}
setTimeout(paintVer,600);setInterval(paintVer,8000);

/* ---- 3. 底部详情栏：按实际高度给地图让位，两排永不裁切 ---- */
function syncTilebar(){
  var t=$('tilebar'),g=$('mapGrid');if(!t||!g)return;
  t.style.setProperty('height','auto','important');
  t.style.setProperty('max-height','none','important');
  t.style.setProperty('overflow','visible','important');
  [].slice.call(t.querySelectorAll('.tbrow')).forEach(function(r){
    r.style.setProperty('height','18px','important');
    r.style.setProperty('max-height','18px','important');
    r.style.setProperty('line-height','18px','important');
    r.style.setProperty('white-space','nowrap','important');
    r.style.setProperty('display','block','important');
  });
  var h=Math.ceil(t.getBoundingClientRect().height)||40;
  g.style.marginBottom=Math.max(42,h+4)+'px';
}
setTimeout(syncTilebar,400);setInterval(syncTilebar,3000);
window.addEventListener('resize',function(){setTimeout(syncTilebar,120);});

/* ---- 4. 开窍礼盒：背包里点「开启」→ 任选一只一转可用蛊 ---- */
window.QM010_GIFT='开窍礼盒';
window.qm010GiftOpen=function(){
  var pool=window.giftPool||[];
  if(!pool.length)return window.toast&&window.toast('未收到可选蛊列表，请重连');
  var h='<div class="kv">选择一只<b>一转可使用</b>的蛊（共 '+pool.length+' 只）· 每开一个礼盒消耗 1 个</div>';
  h+='<div class="qm010-giftgrid">';
  pool.forEach(function(n){
    h+='<div class="qm010-giftcell" data-gift-gu="'+String(n).replace(/"/g,'&quot;')+'">'+
       '<b>'+String(n).replace(/</g,'&lt;')+'</b><em>一转</em></div>';
  });
  h+='</div><div class="tnote">获得的蛊为未炼化状态，在背包点开它选「炼化」后方可装入空窍。</div>';
  if(window.modal)window.modal('开 窍 礼 盒',h);
  var body=$('mBody');if(!body)return;
  body.querySelectorAll('[data-gift-gu]').forEach(function(c){
    c.onclick=function(){
      var n=c.getAttribute('data-gift-gu');
      if(window.send)window.send({type:'gift_open',gu:n});
      if(window.closeModal)window.closeModal();
      setTimeout(function(){if(window.qm3hBagOpen)window.qm3hBagOpen();},420);
    };});
};
/* 包装背包打开：给礼盒格加金色描边与「开启」按钮 */
var _bag=window.qm3hBagOpen;
window.qm3hBagOpen=function(){
  if(_bag)_bag.apply(this,arguments);
  try{
    var body=$('mBody');if(!body)return;
    body.querySelectorAll('.bag-cell').forEach(function(c){
      var t=(c.querySelector('.bg-name')||{}).textContent||'';
      if(t.indexOf(window.QM010_GIFT)<0)return;
      c.classList.add('qm010-gift');
      var act=c.querySelector('.bg-act');if(!act)return;
      if(act.querySelector('[data-gift-open]'))return;
      var b=document.createElement('button');b.className='mini qm010-giftbtn';
      b.type='button';b.textContent='开启';b.setAttribute('data-gift-open','1');
      b.onclick=function(e){e.stopPropagation();window.qm010GiftOpen();};
      act.appendChild(b);
    });
  }catch(e){}
  setTimeout(syncTilebar,60);
};
try{var bb=$('btnBag');if(bb)bb.onclick=window.qm3hBagOpen;}catch(e){}

/* ---- 5. 悬赏榜：标注「本榜专属」，空榜给明确诊断而非空话 ---- */
var _bounty=window.openBounty;
window.openBounty=function(){
  if(_bounty)_bounty.apply(this,arguments);
  try{
    var b=window.QM3L_BOARD_OVERRIDE||window.board||{};
    var head=document.querySelector('#mBody .b3l-head');
    if(head&&!head.querySelector('.qm010-owner')){
      var s=document.createElement('span');s.className='qm010-owner';
      s.textContent='· 本榜专属 '+(b.owner||'')+' · 同转数';
      head.appendChild(s);
    }
    var grid=document.querySelector('#mBody .b3l-grid');
    if(grid&&grid.children.length===0){
      grid.innerHTML='<div class="kv" style="grid-column:1/-1">'+
        '榜单为空：服务端未下发同转数任务，请确认已覆盖 v0.1.0 完整包并重启 node server/index.js。</div>';
    }
  }catch(e){}
};

/* ---- 6. 页面健康上报：确认热更版前端真的跑起来了 ---- */
setTimeout(function(){
  try{ if(window.QMApp&&window.QMApp.hotfixHealthy)window.QMApp.hotfixHealthy(); }catch(e){}
},1800);
})();
