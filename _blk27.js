
(function(){
'use strict';
if (typeof document === 'undefined') return;
var $ = function(id){ return document.getElementById(id); };
function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function toasts(s){ try{ if(window.toast) window.toast(s); }catch(e){} }

/* ===== 0. 历史地形名归一化 ===== */
var ALIAS = {'寒潭·老千八':'寒潭','寒潭·老千八·深处':'寒潭深处','寒潭·老千八深处':'寒潭深处',
             '寒潭老千八':'寒潭','寒潭老千八深处':'寒潭深处'};
window.QM018_TILE = function(x){ return ALIAS[x] || x; };

/* ===== 1. 礼盒：该格只有「开启」；候选池二次过滤 ===== */
var _bag = window.qm3hBagOpen;
window.qm3hBagOpen = function(){
  if (_bag) _bag.apply(this, arguments);
  try {
    var body = $('mBody'); if (!body) return;
    body.querySelectorAll('.bag-cell').forEach(function(c){
      var nm = (c.querySelector('.bg-name')||{}).textContent || '';
      if (nm.indexOf('开窍礼盒') < 0) return;
      c.removeAttribute('data-gu');                 // 礼盒不进蛊虫详情链路
      c.classList.add('qm018-gift');
      var act = c.querySelector('.bg-act'); if (!act) return;
      [].slice.call(act.children).forEach(function(ch){
        if (!ch.hasAttribute || !ch.hasAttribute('data-gift-open')) ch.style.display = 'none';
      });
      var b = act.querySelector('[data-gift-open]');
      if (b) { b.textContent = '开 启'; b.style.display = ''; }
    });
  } catch (e) {}
};
try { var bb0 = $('btnBag'); if (bb0) bb0.onclick = window.qm3hBagOpen; } catch (e) {}

var _giftOpen = window.qm010GiftOpen;
window.qm010GiftOpen = function(){
  if (_giftOpen) _giftOpen.apply(this, arguments);
  try {
    var body = $('mBody'); if (!body) return;
    var skills = (window.cfg && window.cfg.guSkills) || [], E = window.E;
    body.querySelectorAll('[data-gift-gu]').forEach(function(c){
      var n = c.getAttribute('data-gift-gu'), ok = true;
      try {
        if (E && E.guRankOf && E.guRankOf(n) !== 1) ok = false;
        if (E && E.canCastGu && !E.canCastGu(n, 1)) ok = false;
        if (skills.length && skills.indexOf(n) < 0) ok = false;
        var sk = E && E.GU_SKILLS && E.GU_SKILLS[n];
        if (sk && (sk.禁用 || sk.不可使用 || sk.仅收录)) ok = false;
      } catch (e) {}
      if (!ok) c.classList.add('qm018-bad');
    });
  } catch (e) {}
};

/* ===== 2. 悬赏榜：在身最多 3 条，榜单 6 张常显示，接满置灰 ===== */
window.QM018_CAP = 3;
function myTasks(){
  var m = window.me || {};
  if (Array.isArray(m.tasks)) return m.tasks;
  return m.task ? [m.task] : [];
}
window.openBounty = function(){
  var m = window.me || {};
  var B = window.QM3L_BOARD_OVERRIDE || m.board || window.board || {};
  var items = B.items || [], z = Number(B.转数档 || m.zhuan || 1);
  var cap = Number(m.taskCap || window.QM018_CAP), L = myTasks();
  var full = L.length >= cap;
  var sc = (typeof esc2f === 'function') ? esc2f : esc;
  var h = '<div class="b3l-head qm018-bhead"><span>' + sc(z) + ' 转榜 · ' +
    sc(B.faction || (window.world && window.world.currentFaction) || '') + ' · 本月 ' + items.length +
    ' 张（全部为当前转数任务）</span>' +
    '<span class="qm018-cap' + (full ? ' full' : '') + '">在身 ' + L.length + ' / ' + cap + '</span></div>';
  h += '<div class="tnote" style="margin-top:0">' + sc(B.refresh || '榜上换了新纸，浆糊还没干。') + '</div>';
  if (L.length) {
    h += '<div class="kv" style="margin:6px 0">在身委托（最多同时 ' + cap + ' 条）：</div>';
    L.forEach(function(t){
      h += '<div class="qm018-task' + (t.done ? ' done' : '') + '">' +
        '<b>' + sc(t.name) + '</b> · ' + sc(t.faction || '') + ' 发榜 · 剩余 ' +
        Number(t.remain || 0).toFixed(1) + ' 游戏天 · ' + (t.done ? '已完成，待提交' : '进行中') +
        (t.event ? ('<br>委托事件：r' + t.event.r + 'c' + t.event.c + '（' + sc(t.event.tile) + '）· ' +
          (t.event.done ? '已打完' : '走过去触发战斗')) : '') + '</div>';
      if (t.done) h += '<button class="btn qm018-submit" data-tid="' + sc(t.id) +
        '" style="margin:0 0 8px">提交【' + sc(t.name) + '】并领取奖励</button>';
    });
  }
  h += '<div class="kv" style="margin:8px 0 4px">本月榜单' + (full ? '（在身已满，完成后才可继续揭榜）' : '') + '：</div>';
  h += '<div class="b3l-grid">';
  items.forEach(function(x){
    var is2 = x.辑 === '第二辑';
    var badge = '<span class="b3l-badge' + (is2 ? ' z2' : '') + '">' + sc(is2 ? '第二辑' : '第一辑') + '</span>';
    if (is2) badge += '<span class="b3l-badge">' + sc(x.难度档 || '') + '</span>';
    h += '<div class="bcard b3l-card' + (is2 ? ' b3l-new' : '') + (full ? ' qm018-locked' : '') + '">';
    h += '<div class="n">' + badge + sc(x.委托名) + ' <span class="qm018-zbadge">' + sc(z) + '转</span></div>';
    h += '<div class="d">' + sc(x.发布人) + ' · ' + sc(x.地点) + '</div>';
    h += '<div class="d">目标：' + sc(x.目标) + '</div>';
    h += '<div class="b3l-txt">' + sc(x.委托文本) + '</div>';
    if (is2) { h += '<div class="d">完成：' + sc(x.完成条件) + '</div>' +
      '<div class="b3l-reward">奖励 元石 <b>' + sc(x.奖励元石) + '</b></div>'; }
    else h += '<div class="d">适合 ' + sc(x.适合) + ' ｜ 战斗 ' + sc(x.战斗怪) + '</div>';
    h += '<div class="p"><button class="mini" data-tid="' + sc(x.id) + '"' +
      (full ? ' disabled' : '') + '>' + (full ? '在身已满' : '揭榜接取') + '</button></div></div>';
  });
  h += '</div>';
  h += '<div class="tnote">悬赏榜只刷新与当前转数相等的任务；最多同时接 ' + cap +
    ' 条。打赢只算完成，回发榜寨悬赏榜提交才发奖；超时各自失效、扣奖励 10%。</div>';
  if (window.modal) window.modal('悬 赏 榜', h);
  var body = $('mBody'); if (!body) return;
  body.querySelectorAll('.b3l-grid [data-tid]').forEach(function(b){
    b.onclick = function(){
      if (b.disabled) { toasts('在身任务已满（最多 ' + cap + ' 条）'); return; }
      if (window.send) window.send({ type: 'accept_task', task_id: b.getAttribute('data-tid') });
      if (window.closeModal) window.closeModal();
    };
  });
  body.querySelectorAll('.qm018-submit').forEach(function(b){
    b.onclick = function(){
      if (window.send) window.send({ type: 'submit_task', task_id: b.getAttribute('data-tid') });
      if (window.closeModal) window.closeModal();
    };
  });
};

/* ===== 3. 主界面：日期并入标题行；摆摊移到左栏底部 ===== */
function layoutOnce(){
  try {
    var mc = $('mapCard'); if (!mc) return;
    if (!$('qm018Date')) {
      var s = document.createElement('div'); s.id = 'qm018Date'; s.textContent = '—';
      mc.appendChild(s);
    }
    var clk = $('clock');
    if (clk) {
      var card = clk.closest ? clk.closest('.card') : null;
      if (card && card.id !== 'qm018HideTop' && card !== mc) card.id = 'qm018HideTop';
    }
    var st = $('u2Stall'), pc = $('playerCard');
    if (st && pc && st.parentNode !== pc) pc.appendChild(st);
  } catch (e) {}
}
function syncDate(){
  try {
    var c = $('clock'), mo = $('moonTag'), d = $('qm018Date');
    if (d) d.textContent = (c ? c.textContent : '—') + (mo ? ' · ' + mo.textContent : '');
  } catch (e) {}
}
layoutOnce(); syncDate();
if (window.MutationObserver) {
  var clk = $('clock');
  if (clk) new MutationObserver(syncDate).observe(clk, { childList:true, characterData:true, subtree:true });
}
setInterval(function(){ layoutOnce(); syncDate(); }, 600);
/* 让底部信息区从地图下沿开始铺满到屏幕底，且与地图卡同底色、左右对齐 */
function fitTilebar(){
  try{
    var mc=$('mapCard'),mg=$('mapGrid'),bar=$('tilebar');if(!mc||!bar)return;
    var r=(mg||mc).getBoundingClientRect(),vh=window.innerHeight||document.documentElement.clientHeight;
    if(!r.height||r.bottom<40)return;
    var top=Math.max(0,Math.min(r.bottom,vh-80));   // 精确贴地图网格下沿，至少留 80px
    bar.style.setProperty('top',Math.round(top)+'px','important');
    bar.style.setProperty('left',Math.round(mc.getBoundingClientRect().left)+'px','important');
    bar.style.setProperty('right',Math.max(0,Math.round((window.innerWidth||document.documentElement.clientWidth)-mc.getBoundingClientRect().right))+'px','important');
    bar.style.setProperty('bottom','0','important');
    bar.style.setProperty('height','auto','important');
    bar.style.setProperty('min-height','0','important');
    bar.style.setProperty('max-height','none','important');
    var bg=getComputedStyle(mc).backgroundColor;
    if(bg&&bg!=='rgba(0, 0, 0, 0)')bar.style.setProperty('background',bg,'important');
  }catch(e){}
}
fitTilebar();
setInterval(fitTilebar,400);
if(window.addEventListener)window.addEventListener('resize',fitTilebar,{passive:true});

/* 底部地块信息区：三列融合排版（按用户要求移除「周 边」列），名称归一化 */
var _tile = window.renderTilebar;
window.renderTilebar = function(){
  if (_tile) _tile.apply(this, arguments);
  try {
    var n=$('tbName'); if(n) n.textContent=window.QM018_TILE(n.textContent);
    var bar=$('tilebar'); if(!bar) return;
    var w=$('qm018TileWrap');
    if(!w){
      w=document.createElement('div');w.id='qm018TileWrap';bar.appendChild(w);
      ['本 格 地 形','本 格 玩 家','可 做 / 动 作'].forEach(function(t){
        var c=document.createElement('div');c.className='qm018-tcol';
        c.innerHTML='<b>'+t+'</b>';w.appendChild(c);
      });
      function mv(id,i){var e=$(id);if(e)w.children[i].appendChild(e);}
      mv('tbName',0);mv('tbDesc',0);mv('tbGate',0);
      mv('tbPeople',1);
      var coord=document.createElement('div');coord.id='qm018Coord';
      coord.style.cssText='font-size:9px;color:var(--dim);margin-top:3px';
      w.children[0].appendChild(coord);
      mv('tbActs',2);mv('tbRight',2);
      /* 空掉的原容器彻底不占位 */
      [].slice.call(bar.children).forEach(function(c){
        if(c!==w)c.style.setProperty('display','none','important');
      });
    }
    var t=window.tile||{},coord=$('qm018Coord');
    if(coord)coord.textContent='坐标 r'+(t.r==null?'—':t.r)+' c'+(t.c==null?'—':t.c);
  } catch (e) {}
};

/* ===== 4. 战斗：复用已有 #qm3aTabs 做三态切页；隐藏顶部条 ===== */
var TAB = 'fight';
function hideTop(){
  try {
    var h = document.querySelector('#fightCard > h2'), f = $('fightStat');
    if (h) h.style.setProperty('display','none','important');
    if (f) f.style.setProperty('display','none','important');
  } catch (e) {}
}
function ensureTabs(){
  var left = $('qm3aLeft'); if (!left) return;
  var tabs = $('qm3aTabs');
  if (tabs && !tabs.getAttribute('data-qm018')) {
    var clone = tabs.cloneNode(true);           // 克隆替换 → 丢掉旧的「动作式」监听器
    clone.setAttribute('data-qm018','1');
    tabs.parentNode.replaceChild(clone, tabs);
    clone.querySelectorAll('[data-q]').forEach(function(b){
      b.onclick = function(){
        var q = b.getAttribute('data-q');
        if (q === 'flee') { if (window.send) window.send({ type:'battle_leave' }); return; }
        TAB = q; renderTab();
      };
    });
  }
  var pane = $('qm018Pane');
  if (!pane) {
    pane = document.createElement('div'); pane.id = 'qm018Pane';
    var ap = $('actPanel');
    if (ap && ap.parentNode) ap.parentNode.insertBefore(pane, ap.nextSibling);
    else left.appendChild(pane);
  }
}
function fmtGu(n){
  try { var E=window.E, sk=E&&E.GU_SKILLS&&E.GU_SKILLS[n];
    return esc(n)+(sk&&sk.真元?' · '+sk.真元+' 真元':''); } catch(e){ return esc(n); }
}
function renderTab(){
  ensureTabs(); hideTop();
  var tabs = $('qm3aTabs'), pane = $('qm018Pane'), ap = $('actPanel');
  if (!tabs || !pane) return;
  tabs.querySelectorAll('[data-q]').forEach(function(b){
    b.classList.toggle('on', b.getAttribute('data-q') === TAB && TAB !== 'flee');
  });
  /* 提示行：内容不变 +「长按查看详情」，保持单行 */
  if (ap) {
    var lb = ap.querySelector('.lb');
    if (lb && lb.innerHTML.indexOf('长按查看详情') < 0)
      lb.innerHTML += '<span>（长按查看详情）</span>';
    if (ap.style.getPropertyPriority('display') === 'important' || TAB !== 'fight')
      ap.style.setProperty('display', TAB === 'fight' ? '' : 'none', TAB === 'fight' ? '' : 'important');
    if (TAB === 'fight') ap.style.removeProperty('display');
  }
  pane.style.display = (TAB === 'fight') ? 'none' : '';
  if (TAB === 'fight') return;
  var m = window.me || {};
  if (TAB === 'rest') {
    var hpMax = Number((m.fight&&m.fight.units&&m.fight.units[0]&&m.fight.units[0].max)||m.hpMax||0);
    var zy = Number(m.zhenyuanMax||0);
    var dh = Math.round(hpMax*0.20), dz = Math.round(zy*0.35), last = '';
    try { var logs=(m.logs||[]).slice().reverse();
      for(var i=0;i<logs.length;i++){var L=String(logs[i]||'');if(L.indexOf('调息')>=0){last=L;break}} } catch(e){}
    pane.innerHTML = '<div class="qm018-h">调 息 · 放弃本回合行动，回复气血与真元</div>'+
      '<div class="qm018-line">调息后本回合不再释放蛊虫与普攻；结算后进入下一回合。</div>'+
      '<div class="qm018-restore">本次预计恢复：气血 <b>+'+dh+'</b> ／ 真元 <b>+'+dz+
      '</b><br><span style="font-size:10px">按当前上限 20% / 35% 估算，以服务端结算为准</span></div>'+
      (last?('<div class="qm018-restore" style="border-color:#4a6a8a;background:#17222c;color:#a9c8e4">上次调息：'+esc(last)+'</div>'):'')+
      '<div style="margin-top:10px"><button class="mini" id="qm018RestGo">确认调息本回合</button></div>';
    var go = $('qm018RestGo');
    if (go) go.onclick = function(){
      if (window.send) window.send({type:'battle_action',seq:[],attack:false,rest:true});
      TAB='fight'; renderTab();
    };
  } else if (TAB === 'bag') {
    var list=[]; try{ list=window.allItems?window.allItems(false):[]; }catch(e){}
    var hh='<div class="qm018-h">背 包 · 战斗内直接查看（不再单独弹出）</div>';
    if(!list.length) hh+='<div class="qm018-line">背包为空</div>';
    else { hh+='<div class="qm018-line">共 '+list.length+' 类物品：</div><div class="qm018-baggrid">';
      list.forEach(function(it){ hh+='<div class="qm018-bagi">'+esc(it.name)+' ×'+esc(it.num)+'</div>'; });
      hh+='</div>';
      var eq=(m.equipped||[]);
      if(eq.length) hh+='<div class="qm018-line" style="margin-top:8px">已装空窍：'+eq.map(fmtGu).join('、')+'</div>';
    }
    pane.innerHTML=hh;
  }
}
var _rf = window.renderFight;
window.renderFight = function(){
  if (_rf) _rf.apply(this, arguments);
  try { if (!window.me || !window.me.fight) { TAB='fight'; return; }
        ensureTabs(); renderTab(); } catch(e){}
};
/* 蛊卡：单击选中，长按才看详情 */
var _apb = window.actPanelBuild;
window.actPanelBuild = function(){
  var a = _apb ? _apb.apply(this, arguments) : null;
  try {
    if (!a) return a;
    a.querySelectorAll('.gsk[data-gu]').forEach(function(b){
      var n=b.getAttribute('data-gu'),timer=null,long=false;
      function start(){ long=false; timer=setTimeout(function(){ long=true;
        try{ if(window.showGuIntro) window.showGuIntro(n); }catch(err){} },520); }
      function end(){ if(timer)clearTimeout(timer); timer=null; }
      b.addEventListener('touchstart',start,{passive:true});
      b.addEventListener('touchend',end); b.addEventListener('touchcancel',end);
      b.addEventListener('mousedown',start); b.addEventListener('mouseup',end); b.addEventListener('mouseleave',end);
      b.addEventListener('click',function(e){ if(long){ e.preventDefault(); e.stopPropagation(); long=false; } },true);
    });
  } catch(e){}
  return a;
};
/* 回合数防 NaN（原值 Math.max(1,S.act) 在 act 缺失时得到 NaN） */
setInterval(function(){
  try { var r=$('btRound'); if(r&&(!r.textContent.trim()||/NaN|undefined/.test(r.textContent))) r.textContent='1'; }
  catch(e){}
},400);
hideTop();
console.log('[QM018] v0.1.8 体验层已装载 · 礼盒/悬赏3条/战斗三态Tab/日期并入/底部融合');
})();
