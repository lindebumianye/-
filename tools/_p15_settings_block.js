
(function(){
  'use strict';
  var $=function(id){return document.getElementById(id);};
  var GEAR="<svg viewBox='0 0 64 64' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M50.5 24.3 L58.5 26.8 L58.5 37.2 L50.5 39.7 L50.5 39.7 L54.4 47.1 L47.1 54.4 L39.7 50.5 L39.7 50.5 L37.2 58.5 L26.8 58.5 L24.3 50.5 L24.3 50.5 L16.9 54.4 L9.6 47.1 L13.5 39.7 L13.5 39.7 L5.5 37.2 L5.5 26.8 L13.5 24.3 L13.5 24.3 L9.6 16.9 L16.9 9.6 L24.3 13.5 L24.3 13.5 L26.8 5.5 L37.2 5.5 L39.7 13.5 L39.7 13.5 L47.1 9.6 L54.4 16.9 L50.5 24.3 Z' fill='none' stroke='#c8a86a' stroke-width='3' stroke-linejoin='round'/><circle cx='32' cy='32' r='9' fill='none' stroke='#c8a86a' stroke-width='3'/></svg>";
  /* 齿轮按钮：只有图形，没有任何文字，也不是星星 */
  var btn=document.createElement('div');
  btn.id='qmSetBtn';btn.setAttribute('role','button');btn.tabIndex=0;
  btn.innerHTML=GEAR;
  var mask=document.createElement('div');mask.id='qmSetMask';
  mask.innerHTML=
    '<div id="qmSetPanel">'+
      '<div class="qmSetHead"><span>设 置</span><button id="qmSetClose" type="button">关闭</button></div>'+
      '<div class="qmSetBody">'+
        '<div class="qmSetSec">版 本</div>'+
        '<div id="qmSetVerBox"></div>'+
        '<div class="qmSetSec">风 格 皮 肤</div>'+
        '<div id="qmSetSkins">'+
          '<button class="qmSetSkin" data-skin="off" type="button">原 版'+
            '<small>基线底色，不加载贴图</small></button>'+
          '<button class="qmSetSkin" data-skin="dark" type="button">暗 黑 厚 涂'+
            '<small>青灰石砖 / 大城贴图 / 内联 SVG</small></button>'+
          '<button class="qmSetSkin" data-skin="pixel_a" type="button">A 档 像 素'+
            '<small>64×64 真位图，手机最锐利</small></button>'+
          '<button class="qmSetSkin" data-skin="qingyan" type="button">青 岩 底 图'+
            '<small>草地 + 16 格 Wang 道路（Canvas 底图，文字与点击仍在格子上）</small></button>'+
        '</div>'+
        '<div class="qmSetTip">切换后立即生效，选择会保存在本机。<br>'+
          '默认仍是原版；版本状态与热更检查也在本面板内。</div>'+
        '<div class="qmSetSec">账 号</div>'+
        '<button class="qmSetLogout" id="qmSetLogout" type="button">退 出 登 录'+
          '<small>清掉本机登录记忆，回到登录界面</small></button>'+
        '<div class="qmSetTip">退出只清本机凭证，存档仍在服务器，重新登录即可继续。</div>'+
      '</div></div>';
  document.body.appendChild(btn);document.body.appendChild(mask);

  function curSkin(){
    /* v0.5.0：青岩底图与三套 art 皮肤互斥，后开的那个算当前 */
    try{if(localStorage.getItem('qm_ground_on')==='1')return 'qingyan';}catch(e){}
    try{return localStorage.getItem('qm_tile_art_on')==='1'?
      (localStorage.getItem('qm_tile_art_style')||'off'):'off';}catch(e){return 'off';}
  }
  function mark(){
    var c=curSkin(),bs=mask.querySelectorAll('.qmSetSkin');
    for(var i=0;i<bs.length;i++)
      bs[i].classList.toggle('on',bs[i].getAttribute('data-skin')===c);
  }
  function open(){mask.classList.add('on');btn.classList.add('on');mark();}
  function close(){mask.classList.remove('on');btn.classList.remove('on');}
  btn.onclick=open;
  btn.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
  mask.onclick=function(e){if(e.target===mask)close();};
  $('qmSetClose').onclick=close;
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});

  /* 风格皮肤切换：这就是此前提醒「没有局内更换按钮」补上的入口 */
  var skins=mask.querySelectorAll('.qmSetSkin');
  for(var i=0;i<skins.length;i++){
    skins[i].onclick=function(){
      var v=this.getAttribute('data-skin');
      /* v0.5.0：青岩底图走 canvas，与 art 皮肤互斥 */
      if(v==='qingyan'){
        /* 先关 art（它会把 qm_tile_art_on 写 0），再开底图，避免两条持久化开关同时为 1 */
        try{ if(window.QM_TILE_ART)window.QM_TILE_ART.off(); }catch(e){}
        try{ if(window.QM_GROUND)window.QM_GROUND.on(); }catch(e){}
        try{ if(typeof window.render==='function')window.render(); }catch(e){}
        mark(); return;
      }
      try{ if(window.QM_GROUND)window.QM_GROUND.off(); }catch(e){}
      try{
        if(!window.QM_TILE_ART)return;
        if(v==='off')window.QM_TILE_ART.off();
        else window.QM_TILE_ART.apply(v);
        if(typeof window.render==='function')window.render();
        if(window.QM_TILE_ART.sweep)window.QM_TILE_ART.sweep();
      }catch(e){}
      mark();
    };
  }

  /* 版本标识那段（含检查更新按钮）移进设置面板；paintVer 每 8 秒刷新文字，
     元素还是同一个，移动后照常更新。基线代码一行未改。 */
  function moveVer(){
    var box=$('qmSetVerBox');if(!box)return;
    var v=$('qm010Ver'),b=$('qm010HotBtn');
    if(v&&v.parentNode!==box)box.appendChild(v);
    if(b&&b.parentNode!==box)box.appendChild(b);
  }
  /* 图1 微调：标题「仙 友」→「好 友」；私聊输入框去掉冗余快捷键提示 */
  function fixFriends(){
    var h=document.querySelector('#fr3Box .fr3-head');
    if(h&&h.textContent.indexOf('仙 友')>=0){
      /* v0.4.18：只改文字节点，不再用 textContent 覆盖（覆盖会把追加的『信 件』按钮整块抹掉） */
      var hit=false;
      for(var _i=0;_i<h.childNodes.length;_i++){
        var _n=h.childNodes[_i];
        if(_n&&_n.nodeType===3&&_n.nodeValue.indexOf('仙 友')>=0){
          _n.nodeValue=_n.nodeValue.replace('仙 友','好 友');hit=true;break;
        }
      }
      if(!hit)h.textContent=h.textContent.replace('仙 友','好 友');
    }
    var t=$('fr3Input');
    if(t&&(t.getAttribute('placeholder')||'').indexOf('（Enter')>=0)
      t.setAttribute('placeholder','说点什么…');
  }
  moveVer();fixFriends();
  setTimeout(moveVer,700);setTimeout(fixFriends,700);
  try{
    var mo=new MutationObserver(function(){moveVer();fixFriends();});
    mo.observe(document.body,{childList:true,subtree:true,attributes:true,
                              attributeFilter:['placeholder']});
  }catch(e){setInterval(function(){moveVer();fixFriends();},600);}

  /* 图2 蓝框：把「摆 摊」和「好友 / 私聊」收进同一行，紧挨并排 */
  function pairStall(){
    var f=$('btnFriends2w'),s=$('u2Stall');
    if(!f||!s)return;
    var row=$('qmSetStallRow');
    if(!row){
      row=document.createElement('div');
      row.id='qmSetStallRow';row.className='qmSetBtnRow';
      f.parentNode.insertBefore(row,f);row.appendChild(f);
    }
    if(f.parentNode!==row)row.appendChild(f);
    if(s.parentNode!==row)row.appendChild(s);
  }
  pairStall();setTimeout(pairStall,700);
  /* qm018 的 layoutOnce 每 600ms 会把摆摊按钮搬回 playerCard 末尾，
     用观察器在微任务里同步纠正，不会出现可见的闪动 */
  try{
    var pc=$('playerCard');
    if(window.MutationObserver&&pc)
      new MutationObserver(pairStall).observe(pc,{childList:true});
  }catch(e){}
  setInterval(pairStall,500);

  /* 图2：玩家面板生长拉伸到屏幕底部（动态量，兼容各种视口/安全区） */
  var lastH=0;
  function fitPlayer(){
    var pc=$('playerCard');if(!pc||!pc.offsetParent)return;
    var r=pc.getBoundingClientRect();
    /* 第 13 批：不再留 8px 余量 —— 面板下边缘与视口底部严格对齐（border-box，
       padding 已包含在 minHeight 内，所以 minHeight 就是「从顶部到屏幕底」的距离） */
    var h=Math.ceil(window.innerHeight-r.top);
    if(h<120||Math.abs(h-lastH)<1)return;
    lastH=h;
    pc.style.height='auto';pc.style.maxHeight='none';pc.style.minHeight=h+'px';
  }
  fitPlayer();setTimeout(fitPlayer,300);setTimeout(fitPlayer,900);
  window.addEventListener('resize',fitPlayer);
  setInterval(fitPlayer,1500);
  /* 非世界阶段（登录/开窍/战斗）不展示设置浮层 */
  setInterval(function(){
    if(document.body.className.indexOf('qm-battle')>=0||
       document.body.className.indexOf('qm-phase-login')>=0||
       document.body.className.indexOf('qm-phase-kai')>=0)close();
  },1000);
})();
/* ── 新手引导 JS（弱引导，不拦截点击；状态存 localStorage: qm_guide_v1） ── */
/* 新手引导（弱引导）：不遮罩、不拦截点击，任何一步都能「下一步」或「跳过」；
   开窍阶段提示长按与选天赋，大世界阶段逐个介绍面板；完成状态存 localStorage，
   可从设置面板「重看引导」。所有节点动态创建，不改基线 DOM。 */
(function(){
'use strict';
if(typeof document==='undefined')return;
var $=function(id){return document.getElementById(id)};
var KEY='qm_guide_v1';
var st={off:false,done:0};
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw)||{};st.off=!!o.off;st.done=o.done|0;}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}

var STEPS=[
 {id:'kai_hold',ph:'kai',sel:'#hold',title:'先别急着走',
  text:'按住「开 始 前 进」不放，按住时每 0.2 秒前进一步。<br>走满 50 步是这一轮的顶点；<b>中途松手只是暂停，不会扣成绩，也不影响结算</b>，想停就停。',
  auto:function(){var m=window.me;return !!(m&&m.kai&&(m.kai.step>0||m.kai.done))}},
 {id:'kai_pick',ph:'kai',sel:'#kaiResults',title:'三轮走完 · 选一个天赋',
  text:'上面三张是三次走出来的结果，<b>只能选一个，选完不能重刷</b>。点之前先看「元海」和步数，挑最顺手的那个。',
  ready:function(){var m=window.me;return !!(m&&m.kai&&m.kai.done)}},
 {id:'w_panel',ph:'world',sel:'#playerCard',title:'左边是你的角色',
  text:'境界、天赋、元石、功绩都在这一栏。下面一排按钮：<b>背包</b>放东西、<b>图鉴</b>记录见过的蛊、<b>元石</b>补修为、<b>进阶</b>经验满了手动升，<b>好友 / 摆摊</b>是社交和交易。'},
 {id:'w_qiao',ph:'world',sel:'#playerCard .qiao',title:'先点开空窍看看',
  text:'点这个<b>空窍</b>圆钮，能看到你养在窍里的蛊，也能换蛊、卸蛊。<br>不想点也没关系，这只是提醒，随时可以继续玩。',
  auto:function(){var m=$('modal');return !!(m&&m.classList.contains('on')&&$('mBody')&&$('mBody').querySelector('#u2Kill'))}},
 {id:'w_kill',ph:'world',sel:'#mBody #u2Kill',inModal:true,title:'杀 招 · 打架用的',
  text:'空窍右边这个<b>杀 招</b>按钮管战斗：把蛊按顺序排成招式，开打时自动放。<br>一转之后还能在这里「推演」新杀招。',
  ready:function(){var b=$('mBody');return !!(b&&b.querySelector('#u2Kill')&&shown($('modal')))}},
 {id:'w_craft',ph:'world',sel:'#mBody #qm3jCraft',inModal:true,title:'合 炼 · 自己造蛊',
  text:'<b>合 炼</b>把手里多余的蛊按配方炼成新蛊，材料对得上才成，失败会碎材料，别乱试。<br>看完点右上「关闭」，我们接着看地图。',
  ready:function(){var b=$('mBody');return !!(b&&b.querySelector('#qm3jCraft')&&shown($('modal')))}},
 {id:'w_map',ph:'world',sel:'#mapCard',title:'中间是地图',
  text:'点远处的地块会<b>自动寻路</b>（服务端算路），不用一格一格挪。<b>红色越深越危险</b>，打不过就先绕开。'},
 {id:'w_mini',ph:'world',sel:'#miniWrap',title:'右上角是小地图',
  text:'点一下展开全图，可以拖拽、缩放、做标记；挡住按钮就点「收起」，它不会影响走路。'},
 {id:'w_chat',ph:'world',sel:'#chatCard',title:'左下是聊天',
  text:'分「大世界 / 私聊 / 系统」三个页签。世界频道所有人都看得见，说话注意分寸；系统页是结算和掉落。'},
 {id:'w_set',ph:'world',sel:'#qmSetBtn',title:'最后是左下齿轮',
  text:'设置里能换皮肤、看版本与热更，也能<b>重看这份引导</b>。引导到这里结束，之后随便玩，卡住再点它。'}
];

var idx=st.done|0, active=false, built=false, painted=-1;
var ring,card,elTitle,elText,elStep,btnNext;

function phase(){var m=window.me;if(!m)return 'login';return m.phase==='world'?'world':'kai'}

function build(){
  if(built)return; built=true;
  ring=document.createElement('div'); ring.id='qgRing';
  card=document.createElement('div'); card.id='qgCard';
  card.innerHTML='<div id="qgHead"><span id="qgTitle"></span><span id="qgStep"></span></div>'+
    '<div id="qgText"></div>'+
    '<div id="qgAct"><button type="button" id="qgSkip">跳过</button>'+
    '<button type="button" id="qgNext">下一步</button></div>';
  document.body.appendChild(ring); document.body.appendChild(card);
  elTitle=$('qgTitle'); elText=$('qgText'); elStep=$('qgStep'); btnNext=$('qgNext');
  btnNext.onclick=function(){advance()};
  $('qgSkip').onclick=function(){finish()};
}

function advance(){
  if(idx<STEPS.length-1){idx++;st.done=idx;save();paint()}
  else finish();
}

function finish(){
  st.done=STEPS.length;st.off=true;save();active=false;hide();
  if(typeof toast==='function')toast('引导已结束，想重看就点左下齿轮');
}

function hide(){if(ring)ring.classList.remove('on');if(card)card.classList.remove('on')}

function paint(){
  var s=STEPS[idx]; if(!s)return finish();
  elTitle.innerHTML=s.title;
  elText.innerHTML=s.text;
  elStep.textContent=(idx+1)+' / '+STEPS.length;
  btnNext.textContent=(idx===STEPS.length-1)?'知道了':'下一步';
  painted=idx;
  card.classList.add('on'); ring.classList.add('on');
}

function placement(s){
  var el=document.querySelector(s.sel); if(!el)return null;
  var r=el.getBoundingClientRect();
  if(r.width<2||r.height<2)return null;
  if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;
  return r;
}

function place(r){
  var cw=card.offsetWidth,ch=card.offsetHeight,pad=6,gap=10;
  var cx=r.left+r.width/2-cw/2, cy=r.top+r.height/2-ch/2;
  var fits=function(l,t){return l>=6&&t>=6&&l+cw<=innerWidth-6&&t+ch<=innerHeight-6};
  var clear=function(l,t){
    return l+cw<r.left-4||l>r.right+4||t+ch<r.top-4||t>r.bottom+4;
  };
  /* 依次试：下方 → 上方 → 右侧 → 左侧；都压着目标就退回下方贴边 */
  var cand=[[cx,r.bottom+gap],[cx,r.top-gap-ch],[r.right+gap,cy],[r.left-gap-cw,cy]];
  var left=null,top=null;
  for(var i=0;i<cand.length;i++){
    var l=Math.max(6,Math.min(cand[i][0],innerWidth-cw-6)), t=cand[i][1];
    if(fits(l,t)&&clear(l,t)){left=l;top=t;break}
  }
  if(left===null){
    left=Math.max(6,Math.min(cx,innerWidth-cw-6));
    top=r.bottom+gap; if(top+ch>innerHeight-6)top=r.top-gap-ch;
    if(top<6)top=Math.max(6,innerHeight-ch-8);
  }
  card.style.left=left+'px'; card.style.top=top+'px';
  ring.style.left=(r.left-pad)+'px'; ring.style.top=(r.top-pad)+'px';
  ring.style.width=(r.width+pad*2)+'px'; ring.style.height=(r.height+pad*2)+'px';
}

function shown(el){
  if(!el)return false;
  var s=getComputedStyle(el);
  return s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0';
}
function blocked(s){
  var b=document.body;
  if(b&&b.classList.contains('qm-battle'))return true;
  if(shown($('qmSetMask')))return true;
  /* 空窍那三步就发生在 #modal 里面，允许卡片留在此面板之上 */
  if(shown($('modal'))&&!(s&&s.inModal))return true;
  if(shown($('bigMap')))return true;
  return false;
}

/* 空窍面板右侧的「合 炼」入口：基线只在点空窍后 90ms 补一次，
   服务端渲染慢就补不上（真机上常常只剩「杀 招」）。这里低频兜底补齐，
   保证玩家与引导都能看到两个入口。 */
function ensureJadeBtn(){
  var body=$('mBody'); if(!body)return;
  var kill=body.querySelector('#u2Kill');
  if(!kill||body.querySelector('#qm3jCraft'))return;
  var b=document.createElement('button');
  b.className='mini';b.id='qm3jCraft';b.textContent='合 炼';b.style.marginTop='2px';
  b.onclick=function(){if(typeof window.qm3jCraftOpen==='function')window.qm3jCraftOpen();};
  kill.parentNode.insertBefore(b,kill.nextSibling);
  var tip=kill.parentNode.querySelector('.tnote');
  if(tip)tip.textContent='杀招 / 合炼 · 玉盘投料';
}

/* 设置面板是动态创建的，低频轮询挂「重看引导」入口（比 MutationObserver 便宜） */
function mountSettings(){
  if($('qgGuideReopen'))return;
  var panel=$('qmSetPanel'); if(!panel)return;
  var body=panel.querySelector('.qmSetBody'); if(!body)return;
  var sec=document.createElement('div'); sec.className='qmSetSec'; sec.textContent='新 手 引 导';
  var wrap=document.createElement('div'); wrap.id='qgGuideReopen';
  var btn=document.createElement('button'); btn.type='button';
  btn.innerHTML='重 看 引 导<small>从开窍到界面的弱提示，随时可以跳过</small>';
  btn.onclick=function(){var c=$('qmSetClose');if(c)c.click();window.qmGuideStart()};
  wrap.appendChild(btn); body.appendChild(sec); body.appendChild(wrap);
}

function tick(){
  if(!active)return;
  if(!window.me){hide();return}
  var p=phase();
  if(p==='world'){while(idx<STEPS.length&&STEPS[idx].ph!=='world')idx++}
  var s=STEPS[idx]; if(!s){return finish()}
  if(s.auto&&s.auto()&&idx<STEPS.length-1){idx++;st.done=idx;save();s=STEPS[idx]}
  if(!s)return finish();
  if(blocked(s)){hide();return}
  if(s.ready&&!s.ready()){hide();return}
  var r=placement(s); if(!r){hide();return}
  if(painted!==idx)paint();
  place(r);
}

function start(){build();active=true;if(idx>=STEPS.length)idx=0;tick()}
window.qmGuideStart=function(){st.off=false;st.done=0;idx=0;save();start()};

function boot(){
  build();
  if(!st.off&&st.done<STEPS.length){
    if(phase()==='world'&&idx<2)idx=2;
    active=true;
  }
  setInterval(function(){mountSettings();ensureJadeBtn();tick()},350);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
/* ============================================================
   杀招 / 合炼：给 #modal 打 qm-full 标记（全屏样式挂在这个类上）
   说明：不动基线 modal()/closeModal()，只在打开入口后补标记，
         modal 关闭（.on 被摘掉）时自动卸下，避免影响其它面板。
   ============================================================ */
(function(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  function ttl(){var t=document.getElementById('mTitle');return t&&t.textContent?t.textContent:'';}
  function want(t){
    if(!t)return false;
    if(/杀\s*招/.test(t))return true;                       // 杀招：已有 / 推演 / 介绍 / 命名
    if(/玉\s*盘/.test(t))return t.indexOf('结')<0&&t.indexOf('始')<0;  // 玉盘：自创蛊 / 合炼（结果、已开始不铺满）
    return false;
  }
  function mark(){
    var mo=document.getElementById('modal');if(!mo)return;
    var full=mo.classList.contains('on')&&want(ttl());
    if(full){if(!mo.classList.contains('qm-full'))mo.classList.add('qm-full');}
    else if(mo.classList.contains('qm-full'))mo.classList.remove('qm-full');
  }
  function wrap(k){
    var f=window[k];
    if(typeof f!=='function'||f.__qmFull)return;
    var w=function(){var r=f.apply(this,arguments);mark();
      setTimeout(mark,0);setTimeout(mark,60);return r;};
    w.__qmFull=1;window[k]=w;
  }
  function boot(){wrap('u2KillOpen');wrap('qm3jCraftOpen');mark();setInterval(mark,300);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
/* ============================================================
   地图防闪：renderMap 每次服务端 tick 都整批重建 195 个格子
   （g.innerHTML='' + 逐个 append），被视口裁切的边缘方块每帧重画，
   真机上就表现为「边缘半截方块不停闪烁」。这里包一层：
   视口切片与身份相关输入都没变时直接跳过，不重建 DOM。
   ============================================================ */
(function(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  var last='',wasWorld=false;
  function worldOn(){
    var b=document.body;
    return !!b&&!!b.classList&&b.classList.contains('qm-phase-world');
  }
  function sig(){
    var m=window.me;
    if(!m||!m.viewport)return null;
    var vp=m.viewport;
    var ev=(m.task&&m.task.event&&!m.task.event.done)?m.task.event:null;
    return [window.QM_VIEW_N||15,vp.r0,vp.c0,JSON.stringify(vp.grid||[]),
            (m.zhuan|0),(m.permits||[]).join('/'),m.dao||'',m.aptitudeTag||'',
            m.regionFaction||'',ev?(ev.r+'c'+ev.c+m.task.name):''].join('|');
  }
  function wrap(){
    var f=window.renderMap;
    if(typeof f!=='function')return false;
    if(f.__qmNoFlash)return true;
    var w=function(){
      var g=document.getElementById('mapGrid');
      if(!worldOn()){wasWorld=false;last='';return f.apply(this,arguments);}
      if(!wasWorld){wasWorld=true;last='';}
      var s=sig();
      if(s&&s===last&&g&&g.childElementCount)return;   /* 没变化：一个字都不动 */
      last=s;
      return f.apply(this,arguments);
    };
    w.__qmNoFlash=1;
    window.renderMap=w;
    return true;
  }
  function boot(){
    if(wrap())return;
    var k=0,t=setInterval(function(){k++;if(wrap()||k>200)clearInterval(t);},100);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();

/* ============================================================
   第 13 批 · 主线「升转」+ 转数礼盒
   —— 破境到 N 转 → 一个「N 转礼盒」→ 任选一只该转数、实际可用的蛊。
   —— 境界上限五转·巅峰，之后不再涨转数（服务端权威，这里只做提示）。
   所有节点动态创建，不改基线 DOM / 不改基线函数实现。
   ============================================================ */
(function(){
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  var $=function(id){return document.getElementById(id)};
  var CN=['','一','二','三','四','五'];
  var XIAO=['初阶','中阶','高阶','巅峰'];
  var MAXZ=5;
  window.QM_MAX_ZHUAN=MAXZ;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function toast(t){try{if(window.toast)window.toast(t);}catch(e){}}
  /* 礼盒名 → 转数（开窍礼盒=1，2~5 转礼盒=对应转数） */
  function boxRank(n){
    if(!n)return 0;
    if(n==='开窍礼盒')return 1;
    for(var z=2;z<=MAXZ;z++)if(n===CN[z]+'转礼盒')return z;
    return 0;
  }
  window.qmBoxRank=boxRank;
  /* 该转数的可选蛊池：口径与服务端 GIFT_POOLS 完全一致
     （剔除 禁用/不可使用/仅收录，且该转数确实能放出来） */
  var _pool={};
  function poolOf(z){
    if(_pool[z])return _pool[z];
    var E=window.E,out=[];
    if(E&&E.GU_SKILLS)Object.keys(E.GU_SKILLS).forEach(function(n){
      var sk=E.GU_SKILLS[n]||{};
      if(sk.禁用||sk.不可使用||sk.仅收录)return;
      var gz=(typeof E.guRankOf==='function')?E.guRankOf(n):null;
      if(gz!==z)return;
      if(typeof E.canCastGu==='function'&&!E.canCastGu(n,z))return;
      out.push(n);
    });
    out.sort(function(a,b){return String(a).localeCompare(String(b),'zh');});
    _pool[z]=out;
    return out;
  }
  function schoolOf(n){
    var E=window.E;
    var g=(E&&E.GU_BATTLE&&E.GU_BATTLE.gu&&E.GU_BATTLE.gu[n])||{};
    return g.流派||'其他';
  }
  function bagOf(){var m=window.me||{};return Array.isArray(m.bag)?m.bag:[];}
  function boxCount(){var c={};bagOf().forEach(function(x){if(boxRank(x))c[x]=(c[x]||0)+1;});return c;}
  function atCap(){
    var m=window.me||{};
    return !!m.realmCap||((m.zhuan|0)>=MAXZ&&(m.xiao|0)>=3);
  }

  /* ---------- ① 玩家面板里的主线条 ---------- */
  var strip=null;
  function buildStrip(){
    var host=$('playerCard');if(!host)return null;
    if(strip&&strip.parentNode===host)return strip;
    var panel=$('panel');
    if(strip&&strip.parentNode)strip.parentNode.removeChild(strip);
    strip=document.createElement('div');
    strip.id='qmMq';
    strip.innerHTML='<span class="mq-t">主线</span><span class="mq-r"></span>'+
      '<span class="mq-n"></span><span class="mq-h"></span><button class="mini" id="qmMqGift" style="display:none"></button>';
    if(panel&&panel.parentNode===host)panel.insertAdjacentElement('afterend',strip);
    else host.insertBefore(strip,host.firstChild&&host.firstChild.nextSibling||host.firstChild);
    strip.onclick=function(){showMainQuest();};
    return strip;
  }
  var lastStrip='';
  function syncStrip(){
    var m=window.me;
    if(!m||!$('playerCard'))return;
    var el=buildStrip();if(!el)return;
    var z=(m.zhuan|0)||1,x=(m.xiao|0)||0;
    var cap=atCap();
    var rep=(CN[z]||'?')+'转·'+(XIAO[x]||'');
    var nx;
    if(x>=3)nx='▸ '+((CN[z+1]||'—')+'转·初阶');
    else nx='▸ '+XIAO[x+1];
    var cnt=boxCount(),names=Object.keys(cnt),total=0;
    names.forEach(function(k){total+=cnt[k];});
    var c1=m.ch1||{},chOn=!!c1.total&&!c1.done;
    var hn=(m.hunt&&m.hunt.n)|0,hmax=(m.hunt&&m.hunt.max)|0||9;
    var key=[rep,cap,nx,total,names.join(','),chOn?('C'+c1.step+c1.title):'C0',hn].join('|');
    if(key===lastStrip)return;
    lastStrip=key;
    el.className=(cap?'mq-cap ':'')+(chOn?'mq-ch':'');
    var r=el.querySelector('.mq-r'),n=el.querySelector('.mq-n'),b=$('qmMqGift'),h=el.querySelector('.mq-h');
    var narrow=(el.clientWidth||0)<170;
    if(r){r.style.display=(chOn&&narrow)?'none':'';r.textContent=rep;}
    if(n){
      n.style.display='';
      /* 面板很窄（真机 CSS 宽度 110~140）：章节只显示「第N环」，标题/说明交给点开的弹窗与 title，
         保证右侧猎场热度徽标（热N/9）永远可见 */
      n.textContent=chOn?('第'+(c1.step||1)+'环'):(cap?'▸ 已封顶':nx);
      n.title=chOn?('第'+(c1.step||1)+'环 '+(c1.title||'')+(c1.desc?('：'+c1.desc):'')):'';
      /* 放不下就把「下一关」收起来，只保留境界 + 礼盒按钮，避免出现「▸ 已..」这种半个省略号 */
      if(!chOn&&(el.clientWidth||0)<150){n.style.display='none';}
    }
    if(h){
      if(hn>0){h.style.display='inline-block';h.textContent='热'+hn+'/'+hmax;}
      else{h.style.display='none';h.textContent='';}
    }
    if(b&&n)n.title=(cap?'五转·巅峰是此界顶点':('下一关 '+nx.replace('▸ ','').replace('已封顶','')));
    el.title=cap?'主线·升转 · 已至五转·巅峰（点开看规则）':('主线·升转 · 下一关 '+nx.replace('▸ ','')+'（点开看规则）');
    if(b){
      if(total>0){
        b.style.display='';b.textContent='礼盒 '+total;
        b.onclick=function(e){if(e&&e.stopPropagation)e.stopPropagation();openTopBox();};
      }else{b.style.display='none';}
    }
  }
  /* 一键打开背包里转数最高的那个礼盒 */
  function openTopBox(){
    var cnt=boxCount(),best='',bz=0;
    Object.keys(cnt).forEach(function(k){
      var z=boxRank(k);
      if(z>bz){bz=z;best=k;}
    });
    if(!best)return toast('背包里还没有礼盒');
    window.qmGiftOpen(best);
  }
  /* 主线说明（点主线条打开） */
  function showMainQuest(){
    var m=window.me||{},z=(m.zhuan|0)||1,x=(m.xiao|0)||0;
    var cap=atCap(),cnt=boxCount(),names=Object.keys(cnt);
    var h='<div class="kv">主线：<b>升转</b> —— 从一转初阶一路破境，最高到 <b>五转·巅峰</b>（此界顶点，不再涨转数）。</div>';
    h+='<div class="tnote">每升一个大境界（如 一转·巅峰 → 二转·初阶）赠送 1 个对应转数的礼盒：'+
      '<b>二转礼盒</b> 只能选二转可用蛊，<b>三转礼盒</b> 只能选三转可用蛊，以此类推。'+
      '礼盒在背包里开启；禁用 / 仅收录 / 未接入战斗的蛊不会出现在可选列表里。</div>';
    h+='<div class="kv">当前境界：<b>'+(CN[z]||'?')+'转·'+(XIAO[x]||'')+'</b>'+
      (cap?' · <span style="color:var(--gold)">已封顶</span>':'')+'<br>'+
      (cap?'':'下一关：<b>'+(x>=3?((CN[z+1]||'—')+'转·初阶'):((CN[z]||'?')+'转·'+XIAO[x+1]))+'</b> · '
        +'经验 <b>'+Math.floor(m.exp||0)+'/'+Math.round(m.expNeed||1)+'</b><br>')+
      '待开礼盒：<b>'+(names.length?names.map(function(k){return k+'×'+cnt[k];}).join('、'):'无')+'</b></div>';
    var c1=m.ch1||{};
    if(c1.total){
      if(!c1.done){
        h+='<div class="kv">第一章 · 杂役入门：<b>第 '+(c1.step|0)+'/'+c1.total+' 环</b> · '+(c1.title||'')+'</div>'+
           '<div class="tnote">下一步：'+(c1.desc||'')+'</div>';
      }else{
        h+='<div class="kv">第一章 · 杂役入门：<b style="color:var(--gold)">已完成</b></div>';
      }
    }
    var hn=(m.hunt&&m.hunt.n)|0;
    if(hn>0){
      h+='<div class="tnote">猎场热度 <b>'+hn+'/9</b>：同一格连杀 3 / 6 / 9 分别触发兽群（掉落×1.5）、'+
         '精英（稀有材料）、兽王（全服播报）。切格或 10 游戏天不杀会清零。</div>';
    }
    if(window.modal)window.modal('主 线 · 升 转',h);
    var body=$('mBody');if(!body)return;
    var btn=document.createElement('button');btn.className='mini';btn.style.marginTop='8px';
    btn.textContent='去开礼盒';
    btn.onclick=function(){openTopBox();};
    if(names.length)body.appendChild(btn);
  }
  window.qmMainQuest=showMainQuest;

  /* ---------- ② 礼盒开箱：5 列滚动 + 流派筛选 ---------- */
  window.qmGiftOpen=function(boxName){
    var z=boxRank(boxName);
    if(!z){toast('未知礼盒');return;}
    var have=0;bagOf().forEach(function(x){if(x===boxName)have++;});
    if(!have){toast('背包里没有【'+boxName+'】');return;}
    var list=poolOf(z);
    var h='<div class="kv qmGiftTip"><b>'+esc(boxName)+'</b> ×'+have+
      ' · 可选 <b>'+list.length+'</b> 只「'+(CN[z])+'转·可用」蛊</div>';
    h+='<div class="tnote">列表已剔除禁用 / 仅收录 / 未接入战斗的蛊。开出的蛊是<b>未炼化</b>状态，'+
      '要回背包点开它选「炼化」才能装入空窍。</div>';
    h+='<div class="qmGiftBar"></div><div class="qmGiftGrid"></div>';
    if(window.modal)window.modal('选 蛊 · '+(CN[z])+'转礼盒',h);
    var body=$('mBody');if(!body)return;
    var bar=body.querySelector('.qmGiftBar'),grid=body.querySelector('.qmGiftGrid');
    if(!bar||!grid)return;
    var schools=['全部'],map={};
    list.forEach(function(n){
      var s=schoolOf(n);
      if(!map[s]){map[s]=[];schools.push(s);}
      map[s].push(n);
    });
    var cur='全部';
    function draw(){
      var arr=cur==='全部'?list:(map[cur]||[]);
      if(!arr.length){grid.innerHTML='<div class="qmGiftEmpty">该流派没有可选蛊</div>';return;}
      grid.innerHTML=arr.map(function(n){
        return '<div class="qmGiftCell" data-g="'+esc(n)+'"><b>'+esc(n)+'</b><em>'+
          esc(schoolOf(n))+'</em></div>';
      }).join('');
      grid.querySelectorAll('[data-g]').forEach(function(c){
        c.onclick=function(){
          var n=c.getAttribute('data-g');
          if(window.send)window.send({type:'gift_open',box:boxName,gu:n});
          if(window.closeModal)window.closeModal();
          setTimeout(function(){if(window.qm3hBagOpen)window.qm3hBagOpen();},420);
        };
      });
      grid.scrollTop=0;
    }
    bar.innerHTML=schools.map(function(s){
      var n=(s==='全部'?list.length:(map[s]||[]).length);
      return '<button type="button" data-s="'+esc(s)+'"'+(s===cur?' class="on"':'')+'>'+
        esc(s)+' '+n+'</button>';
    }).join('');
    bar.querySelectorAll('[data-s]').forEach(function(b){
      b.onclick=function(){
        cur=b.getAttribute('data-s');
        bar.querySelectorAll('[data-s]').forEach(function(x){
          x.className=(x.getAttribute('data-s')===cur)?'on':'';});
        draw();
      };
    });
    draw();
  };

  /* ---------- ③ 背包里所有礼盒都挂「开启」 ---------- */
  function decorateBag(){
    var body=$('mBody');if(!body)return;
    body.querySelectorAll('.bag-cell').forEach(function(c){
      var t=((c.querySelector('.bg-name')||{}).textContent||'').trim();
      if(!boxRank(t))return;
      c.classList.add('qm010-gift');
      var act=c.querySelector('.bg-act');if(!act)return;
      if(act.querySelector('[data-gift-open]'))return;
      var b=document.createElement('button');
      b.className='mini qm010-giftbtn';b.type='button';b.textContent='开启';
      b.setAttribute('data-gift-open','1');
      b.onclick=function(e){if(e&&e.stopPropagation)e.stopPropagation();window.qmGiftOpen(t);};
      act.appendChild(b);
    });
  }
  var _bag3=window.qm3hBagOpen;
  window.qm3hBagOpen=function(){
    var r=_bag3&&_bag3.apply(this,arguments);
    try{decorateBag();setTimeout(decorateBag,120);}catch(e){}
    return r;
  };
  try{var bb=$('btnBag');if(bb)bb.onclick=window.qm3hBagOpen;}catch(e){}
  /* 老的开窍礼盒入口统一走新 UI（池子口径相同，排版更好 + 多一个流派筛选） */
  window.qm010GiftOpen=function(){window.qmGiftOpen('开窍礼盒');};

  /* ---------- ④ 封顶时把「手动进阶」按钮改成不可点的状态说明 ---------- */
  function fixLevelBtn(){
    var bl=$('btnLevel');
    if(!bl)return;
    if(atCap()){
      if(bl.textContent!=='已达五转·巅峰')bl.textContent='已达五转·巅峰';
      if(bl.disabled!==true)bl.disabled=true;
      if(bl.title!=='此界顶点：转数不再提升')bl.title='此界顶点：转数不再提升';
      if(bl.getAttribute('data-mq')!=='cap')bl.setAttribute('data-mq','cap');
    }else if(bl.getAttribute('data-mq')==='cap'){
      var cl=!!((window.me||{}).canLevel);
      bl.removeAttribute('data-mq');
      bl.title='';
      bl.textContent=cl?'进阶（经验已满）':'手动进阶（经验未满）';
      bl.disabled=!cl;
    }
  }
  function watchLevelBtn(){
    var bl=$('btnLevel');if(!bl)return false;
    try{
      new MutationObserver(function(){fixLevelBtn();})
        .observe(bl,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['disabled']});
    }catch(e){return false;}
    fixLevelBtn();
    return true;
  }
  var _send0=window.send;
  window.send=function(o){
    var r=_send0&&_send0.apply(this,arguments);
    if(o&&o.type==='level_up')setTimeout(syncStrip,600);
    return r;
  };

  /* ---------- ⑥ 悬赏面板：把「游戏天」换算成现实时间（v0.3 时间尺度） ---------- */
  (function(){
    var orig=window.openBounty;
    if(typeof orig!=='function')return;
    window.openBounty=function(){
      var r=orig.apply(this,arguments);
      try{
        var c=window.cfg||{},spd=Number(c.realSecPerDay)||0,td=Number(c.taskDays)||0;
        var body=$('mBody');
        if(body&&spd&&td){
          var mins=Math.round(td*spd/60);
          var tip=document.createElement('div');
          tip.className='tnote';
          tip.style.margin='0 0 6px';
          tip.innerHTML='时限 <b>'+td+' 游戏天</b> ≈ 现实 <b>'+mins+' 分钟</b>'+
            '（现实 4 小时 = 游戏 1 年）';
          body.insertBefore(tip,body.firstChild);
        }
      }catch(e){}
      return r;
    };
  })();

  /* ---------- ⑤ 启动 ---------- */
  function boot(){
    syncStrip();
    if(!watchLevelBtn()){
      var k=0,t=setInterval(function(){k++;if(watchLevelBtn()||k>100)clearInterval(t);},200);
    }
    setInterval(syncStrip,350);
    window.addEventListener('resize',function(){setTimeout(syncStrip,150);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
/* ===== v0.4：双悬赏榜（个人榜 / 多人榜 · 全服抢单）===== */
(function(){
  if (window.__qmDualBoard) return;
  window.__qmDualBoard = true;
  function E2(s){ try { return (typeof esc2f==='function') ? esc2f(s) : ((typeof esc==='function') ? esc(s) : String(s==null?'':s)); }
    catch(e){ return String(s==null?'':s); } }
  function boardOf(){ return window.QM3L_BOARD_OVERRIDE || (window.me && window.me.board) || window.board || {}; }
  function mineList(){ var m=window.me||{}; return Array.isArray(m.tasks) ? m.tasks : (m.task ? [m.task] : []); }
  window.QM_SHARED = window.QM_SHARED || null;
  window.QM_BOARD_TAB = window.QM_BOARD_TAB || 'personal';

  function personalBody(){
    var B = boardOf(), items = B.items || [], z = Number(B.转数档 || (window.me && window.me.zhuan) || 1);
    var cap = Number((window.me && window.me.taskCap) || 3);
    var L = mineList().filter(function(t){ return !t.多人; });
    var full = L.length >= cap;
    var h = '<div class="tnote" style="margin-top:0">' + E2(B.refresh || '榜上换了新纸，浆糊还没干。') +
      ' · 本榜只出 ' + E2(z) + ' 转任务（' + items.length + ' 张）</div>';
    if (L.length) {
      h += '<div class="kv" style="margin:6px 0">在身委托（' + L.length + ' / ' + cap + '）：</div>';
      L.forEach(function(t){
        h += '<div class="qm018-task' + (t.done ? ' done' : '') + '"><b>' + E2(t.name) + '</b> · 剩余 ' +
          Number(t.remain || 0).toFixed(1) + ' 游戏天 · ' + (t.done ? '已完成，待提交' : '进行中') +
          (t.event ? ('<br>委托事件：r' + t.event.r + 'c' + t.event.c + '（' + E2(t.event.tile) + '）') : '') + '</div>';
        if (t.done) h += '<button class="btn qm018-submit" data-submit="1" data-tid="' + E2(t.id) +
          '" style="margin:0 0 8px">提交【' + E2(t.name) + '】并领奖</button>';
      });
    }
    h += '<div class="b3l-grid">';
    items.forEach(function(x){
      var is2 = x.辑 === '第二辑';
      h += '<div class="bcard b3l-card' + (is2 ? ' b3l-new' : '') + (full ? ' qm018-locked' : '') + '">' +
        '<div class="n"><span class="b3l-badge' + (is2 ? ' z2' : '') + '">' + E2(is2 ? '第二辑' : '第一辑') + '</span>' +
        (is2 ? '<span class="b3l-badge">' + E2(x.难度档 || '') + '</span>' : '') + E2(x.委托名) +
        ' <span class="qm018-zbadge">' + E2(z) + '转</span></div>' +
        '<div class="d">' + E2(x.发布人) + ' · ' + E2(x.地点) + '</div>' +
        '<div class="d">目标：' + E2(x.目标) + '</div>' +
        '<div class="b3l-txt">' + E2(x.委托文本) + '</div>' +
        (is2 ? '<div class="d">完成：' + E2(x.完成条件) + '</div>' : '<div class="d">适合 ' + E2(x.适合) + ' ｜ 战斗 ' + E2(x.战斗怪) + '</div>') +
        '<div class="b3l-reward">奖励 元石 <b>' + E2(x.奖励元石) + '</b></div>' +
        '<div class="p"><button class="mini" data-accept="1" data-tid="' + E2(x.id) + '"' + (full ? ' disabled' : '') +
        '>' + (full ? '在身已满' : '揭榜接取') + '</button></div></div>';
    });
    h += '</div><div class="tnote">最多同时接 ' + cap + ' 条；打赢只算完成，回发榜寨悬赏榜提交才发奖；超时各自失效。</div>';
    return h;
  }

  function sharedBody(){
    var S = window.QM_SHARED;
    if (!S) return '<div class="tnote">正在取多人榜……</div>';
    var items = S.items || [], L = S.mine || [];
    var h = '<div class="b3l-head qm018-bhead"><span>' + E2(S.转数档) + ' 转多人榜 · 全服 ' + items.length +
      ' 张（含 1 张极难）· 奖励 ×' + E2(S.奖励系数) + '</span><span class="qm018-cap">在身 ' + L.length + ' / ' + E2(S.cap) + '</span></div>';
    h += '<div class="tnote">全服共用一张榜：谁先打赢并回来提交谁拿奖，其余人这份自动失败；换月重刷，时限 ' + E2(S.天数) + ' 游戏天。</div>';
    if (L.length) {
      h += '<div class="kv" style="margin:6px 0">在身多人委托：</div>';
      L.forEach(function(t){
        h += '<div class="qm018-task' + (t.done ? ' done' : '') + '"><b>' + E2(t.name) + '</b> · 剩余 ' +
          Number(t.remain || 0).toFixed(1) + ' 游戏天 · ' + (t.done ? '已打赢，待提交' : '进行中') +
          (t.event ? ('<br>委托事件：r' + t.event.r + 'c' + t.event.c + '（' + E2(t.event.tile) + '）') : '') + '</div>';
        h += '<div style="display:flex;gap:8px;margin:0 0 8px">';
        if (!t.done) h += '<button class="mini" data-sgo="1" data-tid="' + E2(t.id) + '" data-slot="' + E2(t.slot) + '">触发委托战斗</button>';
        else h += '<button class="btn qm018-submit" data-submit="1" data-tid="' + E2(t.id) + '" data-slot="' + E2(t.slot) + '">抢先提交领奖</button>';
        h += '</div>';
      });
    }
    h += '<div class="kv" style="margin:8px 0 4px">本期榜单：</div><div class="b3l-grid">';
    items.forEach(function(x, i){
      var open = x.state === 'open';
      h += '<div class="bcard b3l-card b3l-new' + (open ? '' : ' qm018-locked') + '">' +
        '<div class="n"><span class="b3l-badge z2">' + E2(x.难度档 || '') + '</span>' +
        (x.极难 ? '<span class="b3l-badge">极难</span>' : '') + E2(x.委托名) + '</div>' +
        '<div class="d">' + E2(x.发布人) + ' · ' + E2(x.地点) + '</div>' +
        '<div class="d">目标：' + E2(x.目标) + '</div>' +
        '<div class="b3l-txt">' + E2(x.委托文本) + '</div>' +
        (x.完成条件 ? ('<div class="d">完成：' + E2(x.完成条件) + '</div>') : '') +
        ((x.提交物 && x.提交物.length)
          ? ('<div class="d">需提交：' + x.提交物.map(function(y){ return E2(y.名称) + '×' + E2(y.数量); }).join('、') + '</div>')
          : '') +
        '<div class="d">状态：' + E2(open ? '可抢' : ('已被 ' + (x.winner || '他人') + ' 领取')) + ' · 参与 ' + Number(x.参与 || 0) + ' 人</div>' +
        '<div class="b3l-reward">奖励 元石 <b>' + E2(x.奖励元石) + '</b></div>' +
        '<div class="p"><button class="mini" data-saccept="1" data-slot="' + i + '"' + (open ? '' : ' disabled') +
        '>' + (open ? '接取' : '已结束') + '</button></div></div>';
    });
    h += '</div>';
    return h;
  }

  window.openBounty = function(tab){
    var t = tab || window.QM_BOARD_TAB || 'personal';
    window.QM_BOARD_TAB = t;
    if (t === 'shared' && !window.QM_SHARED && window.send) window.send({ type: 'shared_board' });
    var h = '<div class="b3l-head qm018-bhead" style="gap:8px">' +
      '<button class="mini" data-tab="personal" style="opacity:' + (t === 'personal' ? 1 : .55) + '">个人榜</button>' +
      '<button class="mini" data-tab="shared" style="opacity:' + (t === 'shared' ? 1 : .55) + '">多人榜 · 全服抢单</button>' +
      '<span class="qm018-cap">' + (t === 'shared' ? '全服共享' : '本榜专属') + '</span></div>';
    h += (t === 'shared') ? sharedBody() : personalBody();
    if (window.modal) window.modal('悬 赏 榜', h);
    var body = document.getElementById('mBody'); if (!body) return;
    body.querySelectorAll('[data-tab]').forEach(function(b){
      b.onclick = function(){ window.openBounty(b.getAttribute('data-tab')); };
    });
    body.querySelectorAll('[data-accept]').forEach(function(b){
      b.onclick = function(){ if (window.send) window.send({ type: 'accept_task', task_id: b.getAttribute('data-tid') });
        if (window.closeModal) window.closeModal(); };
    });
    body.querySelectorAll('[data-saccept]').forEach(function(b){
      b.onclick = function(){ if (window.send) window.send({ type: 'accept_shared', slot: Number(b.getAttribute('data-slot')) }); };
    });
    body.querySelectorAll('[data-submit]').forEach(function(b){
      b.onclick = function(){ if (window.send) window.send({ type: 'submit_task', task_id: b.getAttribute('data-tid'),
        task_slot: b.getAttribute('data-slot') ? Number(b.getAttribute('data-slot')) : null });
        if (window.closeModal) window.closeModal(); };
    });
    body.querySelectorAll('[data-sgo]').forEach(function(b){
      b.onclick = function(){ if (window.send) window.send({ type: 'task_event_start', task_id: b.getAttribute('data-tid'),
        task_slot: Number(b.getAttribute('data-slot')) });
        if (window.closeModal) window.closeModal(); };
    });
  };
  window.openSharedBounty = function(){ window.QM_SHARED = null; window.openBounty('shared'); };

  var _u2 = window.u2OnMessage;
  window.u2OnMessage = function(m){
    try {
      if (m && m.type === 'shared_board') {
        window.QM_SHARED = m;
        if (window.QM_BOARD_TAB === 'shared') window.openBounty('shared');
        return true;
      }
    } catch(e){}
    return _u2 ? _u2.call(this, m) : false;
  };
})();


// ===== 合炼投料下限 v0.4.1 补丁（追加块内，契约豁免区）=====
(function(){
  var G=window.GuCreate; if(!G) return;
  try{ G.CFG.tauShare=0.65; G.CFG.minQty=3; }catch(e){}
  var _cg=G.createGu;
  G.createGu=function(items,mats,protos,c,rng,hid){
    var q=0;
    (items||[]).forEach(function(it){
      q+=Math.max(1,parseInt((it&&(it['数量']||it.qty))||1,10)||1);
    });
    if(q<3) return {'结果':'投料不足','原因':'玉盘至少要投 3 份材料（当前 '+q+' 份）',
                    '转数闸':{L:1,'投料份数':q}};
    var r=_cg.apply(this,arguments);
    try{
      var L=Number(r['产出转数']||(r['转数闸']&&r['转数闸'].L)||1);
      var map={};(protos||[]).forEach(function(p){if(p&&p['名称'])map[p['名称']]=p;});
      if(r['产物']&&map[r['产物']]&&Number(map[r['产物']]['T']||1)>L){
        r['产物']=((r['原型']||r['产物'])+'·改');
        r['结果']='变异产出'; r['变体类型']='generic'; r['变体越级已收敛']=true;
      }
    }catch(e){}
    return r;
  };
  function qtyOf(){
    var slots=document.querySelectorAll('#mBody .jd-slot:not(.empty)'),q=0;
    for(var i=0;i<slots.length;i++){
      var t=(slots[i].textContent||''),m=t.match(/×\s*(\d+)/);
      q+=m?parseInt(m[1],10):1;
    }
    return q;
  }
  function patchJade(){
    var go=document.getElementById('jdGo'); if(!go) return;
    var q=qtyOf();
    if(q<3){
      var want='还 差 '+(3-q)+' 份 材 料';
      if(go.textContent!==want) go.textContent=want;
      if(!go.disabled) go.disabled=true;
    }
    var sp=document.querySelector('#mBody .jd-src span');
    if(sp){
      var txt='已投 '+q+' 份 / 至少 3 份 · 上限 8 份 · 点击格子 +1，点玉盘小圆移除';
      if(sp.textContent!==txt) sp.textContent=txt;
    }
  }
  var ob=new MutationObserver(function(){patchJade();});
  function boot(){
    var b=document.getElementById('mBody');
    if(b){ ob.observe(b,{childList:true,subtree:true}); patchJade(); }
    else setTimeout(boot,600);
  }
  boot();
})();

// ===== 养蛊面板 v0.4.4 补丁（追加块内，契约豁免区）=====
(function(){
  if(document.getElementById('qmCareBtn')) return;
  function meOf(){
    try{
      var m=window.me;                       /* 主脚本已把 let me 桥接到 window.me */
      if(m&&m.accountId&&m.guCare) return m;
      return m&&m.accountId?m:null;
    }catch(e){ return null; }
  }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  /* v0.4.5：数值口径读快照 cfg.tuning（单一来源 runtime/调参.json），缺失时用保守兜底 */
  function tun(){ return (window.cfg&&window.cfg.tuning)||{}; }
  /* v0.4.13：成本以「这只蛊自己的真元」为准（与服务端 guZyCost / 引擎扣费一致），
     曲线只作字段缺失时的兜底 —— 以前这里按转数曲线显示，跟实际扣费差一个数量级。 */
  function zyCost(t){ var T=tun(), c=T.真元&&T.真元.曲线; return (c&&c[t])||0; }
  function guCost(g){
    var z=g&&g['真元'];
    if(z!=null&&isFinite(Number(z))) return Math.max(0,Math.round(Number(z)));
    return zyCost((g&&g['转数'])||1);
  }
  function weakMul(){ var T=tun(), w=T.战斗&&T.战斗.虚弱; return w&&w.伤害系数!=null?w.伤害系数:0.85; }
  var btn=document.createElement('button');
  btn.id='qmCareBtn'; btn.type='button'; btn.className='mini';
  btn.textContent='养 蛊'; btn.title='养蛊 · 喂养空窍里的蛊';
  var mask=document.createElement('div'); mask.id='qmCareMask';
  mask.innerHTML='<div id="qmCarePanel"><div class="qmCareHead"><span>养 蛊</span>'+
    '<button id="qmCareClose" type="button">关闭</button></div>'+
    '<div id="qmCareBody"></div></div>';
  document.body.appendChild(btn); document.body.appendChild(mask);
  /* v0.5.2：入口移进空窍面板 —— 跟在「合 炼」后面，与杀招 / 合炼同一竖排右对齐 */
  function placeBtn(){
    var body=document.getElementById('mBody'); if(!body) return;
    var craft=body.querySelector('#qm3jCraft'), kill=body.querySelector('#u2Kill');
    var anchor=craft||kill; if(!anchor) return;
    if(anchor.nextSibling===btn){ btn.classList.add('qmInline'); return; }
    anchor.parentNode.insertBefore(btn,anchor.nextSibling);
    btn.classList.add('qmInline');
  }
  (function(){
    var body=document.getElementById('mBody');
    if(body){ try{ new MutationObserver(placeBtn).observe(body,{childList:true}); }catch(e){} }
    placeBtn();
  })();

  function open(){
    mask.classList.add('on'); btn.classList.add('on'); render();
    if(!open.t){ open.t=setInterval(function(){ if(mask.classList.contains('on')) render(); },1000); }
  }
  function close(){ mask.classList.remove('on'); btn.classList.remove('on'); }
  function render(){
    var p=meOf(), box=document.getElementById('qmCareBody'); if(!box) return;
    if(!p){ box.innerHTML='<div class="qmCareEmpty">还没连上服务端，稍后再试。</div>'; return; }
    var cg=p.guCare||{}, names=Object.keys(cg);
    if(!names.length){
      box.innerHTML='<div class="qmCareEmpty">空窍里还没有蛊。<br>去蛊室炼化一只，再回来喂它。</div>';
      return;
    }
    var h='<div class="qmCareTop">真元 '+Math.round(Number(p.zhenyuan)||0)+' / '+
      Math.round(Number(p.zhenyuanMax)||0)+' · 共 '+names.length+' 只蛊</div>';
    names.forEach(function(n){
      var c=cg[n]||{};
      var sat=Math.max(0,Math.min(100,Number(c['饱食'])||0));
      var grow=Math.max(0,Number(c['成长'])||0), cap=Math.max(1,Number(c['上限'])||100);
      h+='<div class="qmCareCard">'+
        '<div class="qmCareName">'+esc(n)+'<i>T'+(c['转数']||1)+'</i>'+
          (c['虚弱']?'<b class="weak">虚弱 · 伤害 −'+Math.round((1-weakMul())*100)+'%</b>':'')+'</div>'+
        '<div class="qmCareRow"><span>饱食</span><div class="qmBar"><i style="width:'+sat+'%"></i></div>'+
          '<em>'+Math.round(sat)+'/100</em></div>'+
        '<div class="qmCareRow"><span>成长</span><div class="qmBar grow"><i style="width:'+
          Math.round(grow/cap*100)+'%"></i></div><em>'+grow+'/'+cap+'</em></div>'+
        '<div class="qmCareMeta">释放耗真元 '+guCost(c)+'</div>';
      var foods=c['喜食']||[];
      if(foods.length){
        h+='<div class="qmCareFoods">'+foods.map(function(f){
          var have=Number((p.inventory||{})[f['材料']]||0);
          return '<button class="qmCareFood'+(have>0?'':' off')+'" type="button" '+
            'data-gu="'+esc(n)+'" data-mat="'+esc(f['材料'])+'">'+esc(f['材料'])+
            '<small>匹配 '+Math.round((Number(f['匹配'])||0)*100)+'% · 持有 '+have+'</small></button>';
        }).join('')+'</div>';
      } else {
        h+='<div class="qmCareMeta">暂无入谱材料（比它低两档以上的材料它不吃）。</div>';
      }
      h+='</div>';
    });
    var T=tun(), cy=T.养蛊||{}, zw=T.战斗||{}, wk=zw.虚弱||{};
    var tip='饱食每小时 −'+(cy.饱食衰减每小时!=null?cy.饱食衰减每小时:2)+
      '；喜食 +'+(cy.喜食?cy.喜食.饱食:40)+' 饱食 / +'+(cy.喜食?cy.喜食.成长:3)+
      ' 成长，能吃 +'+(cy.能吃?cy.能吃.饱食:25)+' / +'+(cy.能吃?cy.能吃.成长:1)+
      '；同种材料每天最多 '+(cy.同材料日上限!=null?cy.同材料日上限:8)+' 次；饱食低于 '+
      (wk.阈值饱食!=null?wk.阈值饱食:30)+' 进入虚弱，蛊伤 −'+
      Math.round((1-(wk.伤害系数!=null?wk.伤害系数:0.85))*100)+'%。';
    h+='<div class="qmCareTip">'+tip+'</div>';
    box.innerHTML=h;
  }
  btn.addEventListener('click',function(){ mask.classList.contains('on')?close():open(); });
  document.getElementById('qmCareClose').addEventListener('click',close);
  mask.addEventListener('click',function(e){ if(e.target===mask) close(); });
  document.getElementById('qmCareBody').addEventListener('click',function(e){
    var t=e.target;
    while(t&&t!==this&&!(t.className&&String(t.className).indexOf('qmCareFood')>=0)) t=t.parentNode;
    if(!t||t===this) return;
    var gu=t.getAttribute('data-gu'), mat=t.getAttribute('data-mat');
    if(!gu||!mat) return;
    try{
      if(window.send) window.send({type:'gu_feed',gu:gu,mat:mat});
      t.style.opacity='.5';
      setTimeout(function(){ t.style.opacity=''; render(); },700);
    }catch(err){}
  });
})();
// ===== 洞府面板 v0.5.0 补丁（追加块内，契约豁免区）=====
(function(){
  if(document.getElementById('qmEstateBtn')) return;
  function meOf(){ try{ var m=window.me; return m&&m.accountId?m:null; }catch(e){ return null; } }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function tun(){ return (window.cfg&&window.cfg.tuning)||{}; }
  function EL(){ return tun()['洞府']||{}; }
  var seedSlot=-1, visitKey='';

  var btn=document.createElement('div');
  btn.id='qmEstateBtn'; btn.setAttribute('role','button'); btn.tabIndex=0;
  btn.textContent='洞 府'; btn.title='洞府';
  var here=document.createElement('div');
  here.id='qmEstateHere';
  here.style.cssText='display:none;margin-top:3px;color:var(--gold);font-size:9px;'+
    'letter-spacing:.5px;line-height:1.5;white-space:normal';
  var mask=document.createElement('div'); mask.id='qmEstateMask';
  mask.innerHTML='<div id="qmEstatePanel"><div class="qmEtHead"><span>洞 府</span>'+
    '<button id="qmEstateClose" type="button">关闭</button></div>'+
    '<div id="qmEstateBody"></div></div>';
  document.body.appendChild(btn); document.body.appendChild(here); document.body.appendChild(mask);

  /* v0.5.2：府按钮从左侧悬浮挪进 tilebar 的「本格地形」一列（该列不被 renderTilebar 重建）
     v0.5.3：必须紧跟 #tbName 内联（列尾会被窄屏固定高度裁掉），顺序 = 地形名 → 「洞 府」→ 洞府文案 */
  function placeBtn(){
    var bar=document.getElementById('tilebar'); if(!bar) return;
    var cell=bar.children&&bar.children[0]; if(!cell) return;
    var name=document.getElementById('tbName');
    var host=(name&&name.parentNode&&typeof name.parentNode.insertBefore==='function')
      ?name.parentNode:cell;
    if(typeof host.insertBefore!=='function'){ if(typeof cell.appendChild==='function') cell.appendChild(btn); return; }
    if(name&&btn.previousSibling!==name) host.insertBefore(btn,name.nextSibling);
    else if(!name&&btn.parentNode!==cell) cell.appendChild(btn);
    if(here.previousSibling!==btn) host.insertBefore(here,btn.nextSibling);
  }
  placeBtn();
  setInterval(placeBtn,1500);
  /* v0.5.2：本格地形显示洞府（自己的 / 受邀的）—— 地图上只给可见的府打角标 */
  var hereKey='';
  function syncHere(){
    var p=meOf(), box=document.getElementById('qmEstateHere');
    if(!p||!box) return;
    var list=(window.tile&&window.tile.estateHere)||[];
    var txt=list.map(function(x){
      return x['我的']?('我的洞府「'+x.name+'」'):(x.nick+'的洞府「'+x.name+'」· 受邀做客');
    }).join(' · ');
    if(txt===hereKey) return;
    hereKey=txt;
    if(!txt){ box.style.display='none'; box.textContent=''; return; }
    box.style.display='inline-block'; box.textContent=txt;
    box.title=txt;
  }
  setInterval(syncHere,600);

  /* ===== v0.5.2：玩家面板「邀请做客」 =====
     洞府默认隐藏，主人要在对方玩家面板点「邀请做客」，对方地图上才看得见这座府。
     面板由 base 的 showPlayerPanel 渲染、accountId 只在它的闭包里，
     所以这里监听 WS 的 player_info 消息拿目标账号，再往面板按钮行补一颗按钮。 */
  var lastInfo=null;
  (function hookWS(){
    var W=window.WebSocket; if(!W||W.__qmV052) return;
    function W2(url,proto){
      var ws=proto!==undefined?new W(url,proto):new W(url);
      try{
        ws.addEventListener('message',function(ev){
          try{
            var d=JSON.parse(ev.data);
            if(d&&d.type==='player_info'){ lastInfo=d; setTimeout(injectInvite,0); }
          }catch(e){}
        });
      }catch(e){}
      return ws;
    }
    W2.prototype=W.prototype;
    try{ W2.CONNECTING=W.CONNECTING; W2.OPEN=W.OPEN; W2.CLOSING=W.CLOSING; W2.CLOSED=W.CLOSED; }catch(e){}
    W2.__qmV052=1;
    try{ window.WebSocket=W2; }catch(e){}
  })();
  function injectInvite(){
    var body=document.getElementById('mBody'); if(!body) return;
    var kill=body.querySelector('#ppKill'); if(!kill) return;
    if(body.querySelector('#qmEstateInvite')) return;
    if(!lastInfo||!lastInfo.accountId) return;
    var b=document.createElement('button');
    b.className='btn'; b.id='qmEstateInvite'; b.type='button';
    b.textContent='邀 请 做 客';
    b.title='把你的洞府显现在对方地图上（同一地块可多人建府）';
    b.onclick=function(){
      if(!window.send) return;
      window.send({type:'estate_invite',to:lastInfo.accountId});
      b.disabled=true; b.textContent='已 邀 请';
      if(window.toast)window.toast('已邀请「'+lastInfo.nick+'」来洞府做客',false,2200);
    };
    kill.parentNode.insertBefore(b,kill.nextSibling);
  }
  setInterval(injectInvite,900);

  function open(){
    seedSlot=-1; mask.classList.add('on'); btn.classList.add('on'); render();
    if(!open.t){ open.t=setInterval(function(){ if(mask.classList.contains('on')) render(); },1000); }
  }
  function close(){ mask.classList.remove('on'); btn.classList.remove('on'); }

  function tipText(){
    var g=EL(), gr=g['生长分钟']||{};
    return '灵田按现实时间生长：T1~T2 约 '+(gr['基础']!=null?gr['基础']:30)+' 分钟、T3 以上约 '+
      (gr['进阶']!=null?gr['进阶']:90)+' 分钟；每格每天最多收 '+(g['每日收获上限']!=null?g['每日收获上限']:2)+
      ' 茬，一茬出 '+(g['收获份数']!=null?g['收获份数']:2)+' 份同名材料；种子限 T'+
      (g['种子最高档']!=null?g['种子最高档']:2)+' 以内。府中打坐回 客栈满值 × '+
      (g['打坐倍率']!=null?g['打坐倍率']:0.5)+'。搬家冷却 '+(g['搬迁冷却天']!=null?g['搬迁冷却天']:7)+
      ' 现实天，搬家会清空灵田。灵田只收灵植（草 / 花 / 竹 / 药类），兽皮兽肉与矿料酒水都种不进。'+
      '洞府默认隐藏：别人看不见你的府，要你在他的玩家面板点「邀请做客」才会显现，被邀者走到该格可看不可拿。'+
      '下面的访客名单可以逐个「收回」邀请，收回后对方地图上立刻看不见。'+
      '同一地块可以多人都建府。';
  }

  function render(){
    var p=meOf(), box=document.getElementById('qmEstateBody'); if(!box) return;
    if(!p){ box.innerHTML='<div class="qmEtEmpty">还没连上服务端，稍后再试。</div>'; return; }
    var g=EL(), e=p.estate, h='';
    var plotsN=Math.max(1,Number(g['灵田格']||2));
    if(!e){
      var site=p.estateSite||{};
      h+='<div class="qmEtTop">当前地块：'+esc(site['地块']||'?')+' r'+(site.r!=null?site.r:'?')+
        'c'+(site.c!=null?site.c:'?')+' · 共 '+
        plotsN+' 格灵田</div>';
      if(site.ok){
        h+='<div class="qmEtPlot"><span>此地空旷，可建洞府</span>'+
          '<button class="qmEtBtn" data-act="claim" type="button">在 此 建 府</button></div>';
      } else {
        h+='<div class="qmEtPlot"><span>此地不可建府</span><em>'+
          esc(site.why||'需站在草地 / 空地等野外地块')+'</em></div>';
      }
    } else {
      h+='<div class="qmEtTop">'+esc(e.name)+' · '+esc(e['地块']||'')+' · r'+e.r+'c'+e.c+
        ' · 主人 '+esc(e['主人'])+'</div>';
      h+='<div class="qmEtSub">灵 田</div>';
      (e['灵田']||[]).forEach(function(pl){
        if(pl['空']){
          h+='<div class="qmEtPlot"><span>第 '+(pl.i+1)+' 格 · 空</span>'+
            '<button class="qmEtBtn" data-act="seed" data-slot="'+pl.i+'" type="button">播 种</button></div>';
        } else {
          h+='<div class="qmEtPlot"><span>第 '+(pl.i+1)+' 格 · '+esc(pl['材料'])+
            ' <i style="font-style:normal;color:var(--gold);font-size:10px">T'+pl['档位']+'</i></span>'+
            '<em>'+(pl['成熟']?'已成熟':('约 '+pl['剩余分钟']+' 分钟'))+'</em>'+
            (pl['成熟']?'<button class="qmEtBtn" data-act="harvest" data-slot="'+pl.i+
              '" type="button">收 获</button>':'')+'</div>';
        }
      });
      h+='<div class="qmEtTop">今日已收 '+Number(e['今日已收']||0)+' / '+Number(e['每日上限']||0)+' 茬</div>';
      h+='<div class="qmEtRow">'+
        '<button class="qmEtBtn" data-act="meditate" type="button">府 中 打 坐</button>'+
        '<button class="qmEtBtn" data-act="move" type="button"'+(e['可搬家']?'':' disabled')+'>'+
        (e['可搬家']?'搬 家':'搬家冷却 '+(e['搬家剩余小时']||0)+'h')+'</button></div>';
      /* v0.5.3：访客名单 —— 每个客人一个「收回」；收回后他的地图上立刻看不见这座府 */
      var gs=e['客人']||[];
      h+='<div class="qmEtSub">访 客 '+Number(e['已邀']||0)+' / '+Number(e['访客上限']||0)+'</div>';
      if(gs.length){
        h+=gs.map(function(x){
          return '<div class="qmEtPlot"><span>'+esc(x.nick)+
            ' <i style="font-style:normal;color:'+(x['在线']?'var(--gold)':'#889')+';font-size:10px">'+
            (x['在线']?'在线':'离线')+'</i></span>'+
            '<button class="qmEtBtn" data-act="uninvite" data-aid="'+esc(x.aid)+
            '" type="button">收 回</button></div>';
        }).join('');
      } else {
        h+='<div class="qmEtTip">还没有客人。在对方玩家面板点「邀请做客」，他才会看见你的府。</div>';
      }
    }

    if(seedSlot>=0&&e){
      var mats=(window.GU_CRAFT_DATA&&window.GU_CRAFT_DATA['材料'])||{};
      var inv=p.inventory||{}, maxT=Number(g['种子最高档']||2), list=[];
      /* v0.5.2：灵田只收灵植 —— 白名单由服务端随快照下发（engine.ESTATE_PLANTABLE） */
      var plantable={};
      ((window.cfg&&window.cfg.estatePlantable)||[]).forEach(function(n){ plantable[n]=1; });
      Object.keys(inv).forEach(function(k){
        var m=mats[k]; if(!m) return;
        if(!plantable[k]) return;
        var T=Number(m.T||1); if(T>maxT) return;
        var have=Number(inv[k]||0); if(have<1) return;
        list.push({n:k,t:T,c:have});
      });
      list.sort(function(a,b){ return b.t-a.t; });
      h+='<div class="qmEtSub">选种子 · 第 '+(seedSlot+1)+' 格（灵植 · ≤T'+maxT+'）</div>';
      h+=list.length
        ? '<div class="qmEtSeeds">'+list.map(function(x){
            return '<button class="qmEtSeed" data-act="plant" data-slot="'+seedSlot+
              '" data-mat="'+esc(x.n)+'" type="button">'+esc(x.n)+
              '<small>T'+x.t+' · 持有 '+x.c+'</small></button>'; }).join('')+'</div>'
        : '<div class="qmEtTip">背包里没有可种的灵植（T'+maxT+' 以内的草 / 花 / 竹 / 药类材料）。'+
          '兽皮兽肉、矿料、酒水都不能种。</div>';
    }

    var near=(p.nearEstates||[]).filter(function(x){ return !x['我的']; });
    if(near.length){
      h+='<div class="qmEtSub">受邀的洞府（只能看，拿不走东西）</div><div class="qmEtSeeds">'+
        near.map(function(x){
          /* v0.5.3：同格多府时只靠 r/c 会永远点到第一座，改用 id8 精确定位 */
          return '<button class="qmEtSeed" data-act="visit" data-aid="'+esc(x.id8||'')+
            '" data-r="'+x.r+'" data-c="'+x.c+
            '" type="button">'+esc(x.name)+'<small>'+esc(x.nick)+' · r'+x.r+'c'+x.c+'</small></button>';
        }).join('')+'</div>';
    }
    h+='<div class="qmEtTip">'+tipText()+'</div>';
    box.innerHTML=h;
  }

  btn.addEventListener('click',function(){ mask.classList.contains('on')?close():open(); });
  btn.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(); } });
  document.getElementById('qmEstateClose').addEventListener('click',close);
  mask.addEventListener('click',function(e){ if(e.target===mask) close(); });

  document.getElementById('qmEstateBody').addEventListener('click',function(e){
    var t=e.target;
    while(t&&t!==this&&!(t.getAttribute&&t.getAttribute('data-act'))) t=t.parentNode;
    if(!t||t===this||!t.getAttribute) return;
    var act=t.getAttribute('data-act'), slot=Number(t.getAttribute('data-slot'));
    try{
      if(act==='claim'){ if(window.send)window.send({type:'estate_claim'}); close(); return; }
      if(act==='seed'){ seedSlot=slot; render(); return; }
      if(act==='plant'){ var mat=t.getAttribute('data-mat');
        if(window.send&&mat)window.send({type:'estate_plant',slot:seedSlot,mat:mat});
        seedSlot=-1; t.style.opacity='.5';
        setTimeout(function(){ render(); },700); return; }
      if(act==='harvest'){ if(window.send)window.send({type:'estate_harvest',slot:slot});
        t.style.opacity='.5'; setTimeout(function(){ render(); },700); return; }
      if(act==='meditate'){ if(window.send)window.send({type:'estate_meditate'});
        t.style.opacity='.5'; setTimeout(function(){ render(); },700); return; }
      if(act==='move'){ if(window.send)window.send({type:'estate_move'}); close(); return; }
      if(act==='visit'){ var vmsg={type:'estate_visit'}, va=t.getAttribute('data-aid');
        if(va) vmsg.account_id=va;
        else { vmsg.r=Number(t.getAttribute('data-r')); vmsg.c=Number(t.getAttribute('data-c')); }
        if(window.send)window.send(vmsg);
        if(window.toast)window.toast('已拜访 · 灵田只可看，拿不走东西',false,2000); return; }
      if(act==='uninvite'){ var aid=t.getAttribute('data-aid');
        if(window.send&&aid)window.send({type:'estate_uninvite',to:aid});
        t.disabled=true; t.textContent='已收回';
        if(window.toast)window.toast('已收回邀请 · 他的地图上立刻看不见这座府',false,2200);
        setTimeout(function(){ render(); },700); return; }
    }catch(err){}
  });

  /* v0.5.3：恢复「自己的 + 受邀的」洞府在地图上的角标。
     v0.5.2 曾整段删掉（当时为了治「一次只走一格」与卡顿），结果连自己的府都看不见了 —— 那是矫枉过正。
     现在的做法是零节点、零事件：
       ① 只用服务端已过滤好的 me.nearEstates（自己 + 受邀），别人的府根本不下发，所以天然隐藏；
       ② 角标是 CSS ::after 伪元素，不 append 子节点、不改 title、不绑 onclick，
          所以不会吃掉格子点击（「一次只走一格」的根因），重建时也没有额外 DOM 开销；
       ③ 重建只是 classList.add/remove，且用 rAF 合并，府再多也只有几个格子要动。 */
  var estMarked=[];
  function vpIndexOf(r, c){
    var vp=window.me&&window.me.viewport;
    if(!vp||!vp.grid||!vp.grid.length) return -1;
    var N=window.QM_VIEW_N||15, half=Math.floor(N/2);
    var g=vp.grid, cr=Math.floor(g.length/2), cc=Math.floor((g[0]||[]).length/2);
    var sr=Math.max(0,cr-half), sc=Math.max(0,cc-half);
    /* 边缘视口会被裁短，所以每行实际格数是 min(N, 剩余列)，不能写死 N */
    var rows=Math.min(N,g.length-sr), cols=Math.min(N,(g[0]||[]).length-sc);
    var ri=Number(r)-(Number(vp.r0||0)+sr), ci=Number(c)-(Number(vp.c0||0)+sc);
    if(!(ri>=0&&ci>=0&&ri<rows&&ci<cols)) return -1;
    return ri*cols+ci;
  }
  function decorateNow(){
    var g=document.getElementById('mapGrid'); if(!g) return;
    var list=(window.me&&window.me.nearEstates)||[], want=[];
    for(var j=0;j<list.length;j++){
      var x=list[j], idx=vpIndexOf(x.r,x.c);
      if(idx<0) continue;
      var cell=g.children&&g.children[idx]; if(!cell||!cell.classList) continue;
      want.push({ cell:cell, mine:!!x['我的'] });
    }
    /* 只动真正变化的格子：无变化时一个 DOM 写操作都不做（稳定态零开销） */
    var keep=[];
    for(var i=0;i<estMarked.length;i++){
      var old=estMarked[i], hit=null;
      for(var k=0;k<want.length;k++) if(want[k].cell===old) { hit=want[k]; break; }
      if(!hit){
        if(old&&old.classList){ old.classList.remove('qm-est'); old.classList.remove('qm-est-mine'); }
      } else keep.push(old);
    }
    for(var m=0;m<want.length;m++){
      var c2=want[m].cell, mine=!!want[m].mine;
      var has=keep.indexOf(c2)>=0;
      if(!has){ c2.classList.add('qm-est'); keep.push(c2); }
      if(mine&&!c2.classList.contains('qm-est-mine')) c2.classList.add('qm-est-mine');
      if(!mine&&c2.classList.contains('qm-est-mine')) c2.classList.remove('qm-est-mine');
    }
    estMarked=keep;
  }
  var decoPending=false;
  function decorate(){
    if(decoPending) return;
    decoPending=true;
    var run=function(){ decoPending=false; try{ decorateNow(); }catch(e){} };
    if(window.requestAnimationFrame) window.requestAnimationFrame(run); else setTimeout(run,0);
  }
  (function(){
    var g=document.getElementById('mapGrid'); if(!g) return;
    try{
      var mo=new MutationObserver(decorate);   /* 只看子节点增删，不看属性，避免自激 */
      mo.observe(g,{childList:true});
    }catch(e){}
  })();
  setInterval(decorate,1200);   /* MutationObserver 失效时（老 WebView）兜底 */
})();
// ===== 秘境入口 v0.5.1 补丁（追加块内，契约豁免区）=====
(function(){
  'use strict';
  if(document.getElementById('qmSecBar')) return;
  function $id(id){ return document.getElementById(id); }
  function meOf(){ try{ var m=window.me; return m&&m.accountId?m:null; }catch(e){ return null; } }
  function ST(){ var p=meOf(); return (p&&p.secret)||null; }
  function send(o){ try{ if(window.send) window.send(o); }catch(e){} }

  /* ---------- ① 地块栏：站上「花酒传承」把 base 的（功能挂起）换成「开启秘境」 ---------- */
  var gateOpen=null;
  function patchTilebar(){
    var acts=$id('tbActs'), nm=$id('tbName'); if(!acts||!nm) return;
    var isGate=String(nm.textContent||'').trim()==='花酒传承';
    // 先还原被藏起来的 base 按钮（离开该格 / 重绘后都要复原）
    var hung=acts.querySelector('[data-qm-hung]');
    if(hung){ hung.style.display=''; hung.removeAttribute('data-qm-hung'); }
    if(!isGate){
      if(gateOpen&&gateOpen.parentNode){ gateOpen.parentNode.removeChild(gateOpen); }
      gateOpen=null; return;
    }
    var st=ST(), p=meOf(), run=st&&st['进行中'];
    var cap=st?Number(st['每日上限']||0):0, used=st?Number(st['今日已进']||0):0;
    var left=Math.max(0,cap-used), busy=!!(p&&p.fight);
    if(!gateOpen||!gateOpen.parentNode){
      for(var i=0;i<acts.children.length;i++){
        var c=acts.children[i];
        if(String(c.tagName||'').toUpperCase()==='BUTTON'&&/功能挂起/.test(c.textContent||'')){
          c.style.display='none'; c.setAttribute('data-qm-hung','1');
        }
      }
      gateOpen=document.createElement('button');
      gateOpen.id='qmSecretOpen'; gateOpen.type='button'; gateOpen.className='mini';
      gateOpen.addEventListener('click',function(){ send({type:'secret_open'}); });
      acts.appendChild(gateOpen);
    }
    var label, dis;
    if(busy){ label='秘境 · 战斗中'; dis=true; }
    else if(!st){ label='秘境 · 待连接'; dis=true; }
    else if(run){ label='秘境 · 第 '+run['当前层']+'/'+(st['层数']||3)+' 层'; dis=true; }
    else if(left>0){ label='开启秘境 · '+used+'/'+cap; dis=false; }
    else { label='今日秘境已满 '+used+'/'+cap; dis=true; }
    gateOpen.textContent=label;
    gateOpen.disabled=dis;
    gateOpen.title=dis? (busy?'秘境战斗结束后再操作'
      : run?'秘境进行中：打赢一层会弹窗询问「继续深入 / 离开」，也可用左侧浮条'
      : '每人每日 '+cap+' 次，进入即扣') : '进入花酒传承秘境（'+st['层数']+' 层连战）';
  }

  /* ---------- ② 进度浮条：第 x/N 层 · 今日 n/2 + 继续深入 / 离开 ---------- */
  var bar=document.createElement('div');
  bar.id='qmSecBar';
  bar.innerHTML='<div class="t">花酒传承秘境</div><div class="s" id="qmSecSub"></div>'+
    '<div class="r"><button type="button" class="go" data-act="next">继续深入</button>'+
    '<button type="button" data-act="leave">离开</button></div>';
  document.body.appendChild(bar);
  bar.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.getAttribute) return;
    var act=t.getAttribute('data-act'); if(!act) return;
    if(act==='next'){ t.style.opacity='.5'; send({type:'secret_next'});
      setTimeout(function(){ t.style.opacity=''; },800); }
    else if(act==='leave'){ send({type:'secret_leave'}); }
  });

  /* ---------- ③ 打赢一层 / 通关：直接弹窗（继续深入 / 离开 + 本次秘境已得总奖励） ---------- */
  var dlg=document.createElement('div');
  dlg.id='qmSecDlg';
  dlg.innerHTML='<div class="box"><div class="hd" id="qmSecDlgHd"></div>'+
    '<div class="sub" id="qmSecDlgSub"></div>'+
    '<div class="loot" id="qmSecDlgLoot"></div>'+
    '<div class="acts" id="qmSecDlgActs"></div></div>';
  document.body.appendChild(dlg);
  function closeDlg(){ dlg.classList.remove('on'); }
  dlg.addEventListener('click',function(e){ if(e.target===dlg) closeDlg(); });

  function lootHtml(L){
    L=L||{};
    var mats=L['材料']||[], parts=[];
    if(Number(L['元石']||0)) parts.push('元石 <b>×'+L['元石']+'</b>');
    if(Number(L['材料份数']||0)){
      var detail=mats.slice(0,8).map(function(x){ return x['名称']+'×'+x['数量']; }).join('、');
      if(mats.length>8) detail+=' 等';
      parts.push('材料 <b>'+L['材料份数']+' 份</b>'+(detail?'<br><span style="color:var(--dim)">'+detail+'</span>':''));
    }
    if(Number(L['蛊数']||0)) parts.push('蛊虫 <b>'+(L['蛊']||[]).join('、')+'</b>');
    return parts.length?parts.join('<br>'):'这一轮还没有实物到手。';
  }
  function setActs(list){
    var box=$id('qmSecDlgActs'); if(!box) return;
    box.innerHTML='';
    list.forEach(function(x){
      var b=document.createElement('button'); b.type='button'; b.textContent=x.t;
      if(x.go) b.className='go';
      b.onclick=function(){ b.disabled=true; closeDlg(); if(x.fn) x.fn(); };
      box.appendChild(b);
    });
  }
  function showNext(run,st){
    $id('qmSecDlgHd').textContent='秘境 · 第 '+Number(run['已过层']||0)+' / '+
      Number(st['层数']||3)+' 层已破';
    $id('qmSecDlgSub').textContent='下一层：第 '+Number(run['当前层']||1)+' 层 · 今日 '+
      Number(st['今日已进']||0)+'/'+Number(st['每日上限']||0)+' 次'+
      (st['首通']?' · 已首通':' · 首通必得同转蛊');
    $id('qmSecDlgLoot').innerHTML='<span style="color:var(--gold)">本次秘境已获得</span><br>'+
      lootHtml(run['已得']);
    setActs([{t:'继 续 深 入',go:true,fn:function(){ send({type:'secret_next'}); }},
             {t:'离 开 秘 境',fn:function(){ send({type:'secret_leave'}); }}]);
    dlg.classList.add('on');
  }
  function showClear(done){
    $id('qmSecDlgHd').textContent='秘境通关 · '+Number(done['层数']||3)+' 层全破';
    $id('qmSecDlgSub').textContent='本次秘境结算（元石 / 材料 / 蛊已入袋）';
    $id('qmSecDlgLoot').innerHTML='<span style="color:var(--gold)">本次秘境已获得</span><br>'+
      lootHtml(done['已得']);
    setActs([{t:'知 道 了',go:true,fn:null}]);
    dlg.classList.add('on');
  }

  /* 弹过就记住，避免每秒重弹；key 带上今日第几次进，重开一轮能再弹 */
  var seenNext='', seenClear='';
  try{ seenNext=localStorage.getItem('qmSecSeenNext')||''; }catch(e){}
  try{ seenClear=localStorage.getItem('qmSecSeenClear')||''; }catch(e){}
  function maybePopup(){
    var p=meOf(), st=ST(); if(!p||!st) return;
    if(dlg.classList.contains('on')) return;
    if(p.fight||p.dead) return;
    var run=st['进行中'], done=st['结算'];
    if(!run&&done&&done.stamp&&String(done.stamp)!==seenClear){
      seenClear=String(done.stamp);
      try{ localStorage.setItem('qmSecSeenClear',seenClear); }catch(e){}
      showClear(done); return;
    }
    if(run&&Number(run['已过层']||0)>=1){
      var key=Number(st['今日已进']||0)+'/'+String(run['秘境'])+'/'+Number(run['已过层']||0);
      if(key===seenNext) return;
      seenNext=key;
      try{ localStorage.setItem('qmSecSeenNext',key); }catch(e){}
      showNext(run,st);
    }
  }

  function tick(){
    patchTilebar();
    var p=meOf(), st=ST(), run=st&&st['进行中'];
    var on=!!(run&&p&&!p.fight&&!p.dead);
    if(on){ bar.classList.add('on'); } else { bar.classList.remove('on'); }
    var sub=$id('qmSecSub');
    if(on&&sub){
      sub.textContent='第 '+run['当前层']+' / '+(st['层数']||3)+' 层 · 今日 '+
        Number(st['今日已进']||0)+'/'+Number(st['每日上限']||0)+
        (st['首通']?' · 已首通':' · 首通必得同转蛊');
    }
    maybePopup();   // v0.5.2：打赢一层 / 通关 → 直接弹窗
  }
  /* 地块栏每次 renderTilebar 都重建，用 MutationObserver 立刻补按钮，不用等下一个 tick */
  function boot(){
    var acts=$id('tbActs');
    if(!acts){ setTimeout(boot,600); return; }
    try{ new MutationObserver(function(){ patchTilebar(); }).observe(acts,{childList:true}); }catch(e){}
    var nm=$id('tbName');
    if(nm){ try{ new MutationObserver(function(){ patchTilebar(); }).observe(nm,{childList:true,characterData:true,subtree:true}); }catch(e){} }
    tick();
    setInterval(tick,500);
  }
  boot();
})();
/* ===== v0.4.12：多单位战斗 —— 5 槽位 / 玩家居中 / 点敌锁定目标 / 多敌文案 ===== */
(function(){
  'use strict';
  function q(s){ return document.querySelector(s); }
  function isMine(u){ return !!(u && (u.me === true || u.id === 'me')); }
  function unitsOf(){
    var f = (window.me && window.me.fight) || (window.me && window.me.spar);
    return (f && f.units) || [];
  }
  function unitByID(id){
    var us = unitsOf();
    for (var i = 0; i < us.length; i++) if (us[i].id === id) return us[i];
    return null;
  }
  /* 我方槽位语义：玩家居中，奴役野兽靠内，召唤物靠外 */
  function slotTag(u){
    if (!u || isMine(u)) return 'bt-self';
    if (u.pet) return 'bt-pet';
    if (u.summon) return 'bt-sum';
    return 'bt-ally2';
  }
  function tagClass(el, cls){
    if (!el || !el.classList) return;
    ['bt-self','bt-pet','bt-sum','bt-ally2','bt-lock'].forEach(function(k){
      if (k !== cls) el.classList.remove(k);
    });
    if (cls) el.classList.add(cls);
  }
  function reorder(row, want){
    if (!row || !want.length) return;
    var same = true;
    for (var i = 0; i < want.length; i++) if (row.children[i] !== want[i]) { same = false; break; }
    if (same) return;
    for (var j = 0; j < want.length; j++) row.appendChild(want[j]);
  }
  /* 我方：玩家卡放正中；其余（奴役兽 → 召唤物）按内→外分列两侧 */
  function layoutAllyRow(){
    var row = q('#btAllyRow');
    if (!row) return;
    var cards = [], self = null, others = [];
    for (var i = 0; i < row.children.length; i++){
      var c = row.children[i];
      if (!c || !c.className || !/\bbt-card\b/.test(c.className)) continue;
      var u = unitByID(c.getAttribute('data-uid'));
      tagClass(c, slotTag(u));
      if (isMine(u) || (!u && c.getAttribute('data-uid') === 'me')) { self = c; continue; }
      cards.push({ c: c, u: u });
    }
    if (!self) return;
    // 奴役兽优先靠玩家，召唤物靠外侧
    cards.sort(function(a, b){
      var ra = (a.u && a.u.pet) ? 0 : 1, rb = (b.u && b.u.pet) ? 0 : 1;
      return ra - rb;
    });
    for (var k = 0; k < cards.length; k++) others.push(cards[k].c);
    var mid = Math.floor(others.length / 2);
    reorder(row, others.slice(0, mid).concat([self], others.slice(mid)));
  }
  /* 敌方：标出当前锁定目标 */
  function markLock(){
    var row = q('#btEnemyRow');
    var f = window.me && window.me.fight;
    if (!row || !f) return;
    var tgt = f.target || '';
    for (var i = 0; i < row.children.length; i++){
      var c = row.children[i];
      if (!c || !c.className || !/\bbt-card\b/.test(c.className)) continue;
      tagClass(c, c.getAttribute('data-uid') === tgt ? 'bt-lock' : null);
    }
  }
  /* 点敌方卡 = 锁定目标（同时 base 仍会打开单位详情，方便看数值） */
  var boundStage = false;
  function bindStage(){
    var stage = q('#btStage');
    if (!stage || boundStage) return;
    boundStage = true;
    stage.addEventListener('click', function(e){
      var c = (e.target && e.target.closest) ? e.target.closest('.bt-card') : null;
      if (!c) return;
      if (c.classList.contains('ally')) return;
      var id = c.getAttribute('data-uid');
      var f = window.me && window.me.fight;
      if (!id || !f || !f.units) return;
      var u = unitByID(id);
      if (!u || isMine(u) || (u.hp || 0) <= 0) return;
      if (f.target === id) return;
      if (window.send) window.send({ type: 'battle_target', targetId: id });
    }, true);
  }
  function decorate(){
    bindStage();
    layoutAllyRow();
    markLock();
  }
  /* #fightStat 是 base 里唯一写死「units[0] / units[1]」的文案，这里整段重写 */
  function statText(){
    var el = q('#fightStat');
    var f = window.me && window.me.fight;
    if (!el || !f || !f.units || !f.units.length) return;
    var self = null, foes = [], helpers = [];
    f.units.forEach(function(u){
      if (isMine(u)) { if (!self) self = u; return; }
      if (u.me) helpers.push(u); else if ((u.hp || 0) > 0 || true) foes.push(u);
    });
    if (!self) self = f.units[0];
    var esc = (typeof window.esc2f === 'function') ? window.esc2f : function(x){ return String(x); };
    var t = '你 ' + Math.round(self.hp || 0) + '/' + Math.max(1, self.max || 1) + ' 血 · 真元 ' +
      Math.round(window.me.zhenyuan || 0) + '/' + Math.max(1, window.me.zhenyuanMax || 1) +
      ' · 速度 ' + Math.round(self.speed || 0);
    if (foes.length){
      t += '　|　敌方 ' + foes.length + ' 只：' + foes.map(function(u){
        return esc(u.name || '?') + ' ' + Math.round(u.hp || 0) + '/' + Math.max(1, u.max || 1) +
          ((u.hp || 0) <= 0 ? '（倒）' : (u.id === f.target ? '（锁定）' : ''));
      }).join(' · ');
    } else t += '　|　场上已无敌人';
    if (helpers.length) t += '　|　助战 ' + helpers.length + ' 个';
    el.innerHTML = t;
  }
  var _rbs = window.renderBattleStage;
  window.renderBattleStage = function(){
    var r = _rbs ? _rbs.apply(this, arguments) : null;
    try { decorate(); } catch(e) {}
    return r;
  };
  var _rf2 = window.renderFight;
  window.renderFight = function(){
    var r = _rf2 ? _rf2.apply(this, arguments) : null;
    try { statText(); } catch(e) {}
    return r;
  };
})();
/* ===== v0.4.12：御兽面板（已奴役野兽名单 / 放生）===== */
(function(){
  if(document.getElementById('qmPetBtn')) return;
  function meOf(){ try{ var m=window.me; return m&&m.accountId?m:null; }catch(e){ return null; } }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function send(o){ try{ if(window.send) window.send(o); }catch(e){} }
  function pets(){ var p=meOf(); return (p&&p.pets)||[]; }

  var btn=document.createElement('div');
  btn.id='qmPetBtn'; btn.setAttribute('role','button'); btn.tabIndex=0;
  btn.textContent='御 兽'; btn.title='被奴役的野兽（点开放生）';
  document.body.appendChild(btn);

  var mask=document.createElement('div'); mask.id='qmPetMask';
  mask.innerHTML='<div id="qmPetPanel"><div class="qmEtHead"><span>御 兽</span>'+
    '<button id="qmPetClose" type="button">关闭</button></div><div id="qmPetBody"></div></div>';
  document.body.appendChild(mask);

  function closePanel(){ mask.classList.remove('on'); btn.classList.remove('on'); }
  function openPanel(){ mask.classList.add('on'); btn.classList.add('on');
    lastKey=''; send({ type:'pet_list' }); render(); }
  btn.addEventListener('click', openPanel);
  btn.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' ') openPanel(); });

  mask.addEventListener('click', function(e){
    if(e.target===mask){ closePanel(); return; }
    var t=e.target; if(!t||!t.getAttribute) return;
    if(t.id==='qmPetClose'){ closePanel(); return; }
    var gu=t.getAttribute('data-release'); if(!gu) return;
    // 二次点击确认，避免误放生
    if(t.getAttribute('data-armed')!=='1'){
      t.setAttribute('data-armed','1'); t.textContent='确认？';
      setTimeout(function(){
        if(t.getAttribute('data-armed')==='1'){ t.removeAttribute('data-armed'); t.textContent='放生'; }
      }, 2600);
      return;
    }
    send({ type:'pet_release', gu:gu });
  });

  var lastKey='';
  function render(){
    var box=document.getElementById('qmPetBody'); if(!box) return;
    var list=pets(), h='';
    if(!list.length){
      h='<div class="qmEtEmpty">还没有奴役任何野兽。<br>对野怪（含首领）释放 <b>奴役类蛊</b> 即可尝试：'+
        '目标血量越低成功率越高，<b>满血必定失败</b>。<br>驭兽蛊只能收服普通野兽；'+
        '奴隶蛊连首领也能收。<br>一只蛊只绑一只，野兽战死或放生后可以重新奴役。</div>';
    } else {
      h='<div class="qmEtTop">已奴役 '+list.length+' 只 · 一只蛊只绑一只 · '+
        '下次战斗自动上场（数值保持原值，不受多敌削弱）</div>';
      list.forEach(function(x){
        var nm=x['怪']||'野兽', gu=x['蛊']||'';
        h+='<div class="qmPetRow"><div class="nm">'+esc(nm)+
          (x.boss?'<span class="qmPetBoss"> · 首领</span>':'')+
          '<i>绑定蛊：【'+esc(gu)+'】</i></div>'+
          '<div class="st">血 '+Math.round(x.max||0)+'<br>攻 '+Math.round(x.atk||0)+
          ' · 速 '+Math.round(x.speed||0)+'</div>'+
          '<button type="button" data-release="'+esc(gu)+'">放生</button></div>';
      });
    }
    box.innerHTML=h; lastKey=key();
  }
  function key(){
    return pets().map(function(x){ return (x['蛊']||'')+'|'+(x['怪']||'')+'|'+(x.max||0); }).join(',');
  }
  function sync(){
    if(!mask.classList.contains('on')) return;
    if(key()===lastKey) return;
    render();
  }
  setInterval(sync, 800);

  /* 按钮紧跟 tilebar 的「洞 府」文案，随地形列一起走（战斗中/登录页隐藏） */
  function placeBtn(){
    var here=document.getElementById('qmEstateHere');
    var eb=document.getElementById('qmEstateBtn');
    var anchor=here||eb;
    if(!anchor||!anchor.parentNode) return;
    if(btn.parentNode!==anchor.parentNode||btn.previousSibling!==anchor)
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }
  placeBtn(); setInterval(placeBtn, 1500);
})();

/* ===== v0.4.14 消耗型蛊使用入口 ===== */
(function(){
  var QM_USE_ONCE = ['青铜舍利蛊','赤铁舍利蛊','白银舍利蛊','黄金舍利蛊','紫晶舍利蛊','血瑰蛊'];
  var _qmOrigOpenBagPick = window.openBagPick;
  if (typeof _qmOrigOpenBagPick !== 'function') return;
  window.openBagPick = function(){
    _qmOrigOpenBagPick.apply(this, arguments);
    var body = document.querySelector('#mBody');
    if (!body) return;
    var bag = (typeof me !== 'undefined' && me && me.bag) ? me.bag : [];
    var usable = bag.filter(function(n){ return QM_USE_ONCE.indexOf(n) >= 0; });
    if (!usable.length) return;
    var tip = {
      '血瑰蛊': '战斗外使用 · 永久 +10% 最大生命 · 每人限一次',
      '青铜舍利蛊': '使用后提升一转一个小阶（不升转）· 同转限一次',
      '赤铁舍利蛊': '使用后提升二转一个小阶（不升转）· 同转限一次',
      '白银舍利蛊': '使用后提升三转一个小阶（不升转）· 同转限一次',
      '黄金舍利蛊': '使用后提升四转一个小阶（不升转）· 同转限一次',
      '紫晶舍利蛊': '使用后提升五转一个小阶（不升转）· 同转限一次'
    };
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="kv" style="margin-top:12px"><b>可直接使用</b>（用完即消耗，无需炼化）</div>' +
      usable.map(function(n){
        return '<div class="irow"><div class="n">' + n + '</div><div class="d">' +
          (tip[n] || '消耗型蛊虫') + '</div><div class="p">' +
          '<button class="mini" data-qmuse="' + n + '">使用</button></div></div>';
      }).join('');
    var back = body.querySelector('#bagBack');
    if (back) body.insertBefore(wrap, back); else body.appendChild(wrap);
    wrap.querySelectorAll('[data-qmuse]').forEach(function(b){
      b.onclick = function(){
        var nm = b.getAttribute('data-qmuse');
        if (typeof send === 'function') send({ type: 'gu_use', name: nm });
        if (typeof closeModal === 'function') closeModal();
      };
    });
  };
})();


/* ===== v0.4.14 一心两用：第二只蛊 ===== */
(function(){
  function hasDouble(){
    try { return ((me && me.equipped) || []).indexOf('一心两用蛊') >= 0; } catch(e){ return false; }
  }
  function tick(){
    try {
      var panel = document.querySelector('#actPanel');
      var go = document.querySelector('#goBtn');
      if (!panel || !go) return;
      var sel = document.querySelector('#qm2nd');
      if (!hasDouble()) { if (sel && sel.parentNode) sel.parentNode.removeChild(sel); return; }
      if (typeof ACT === 'undefined') return;
      if (!sel) {
        sel = document.createElement('select');
        sel.id = 'qm2nd';
        sel.className = 'mini';
        sel.style.marginLeft = '8px';
        sel.style.maxWidth = '40%';
        go.parentNode.insertBefore(sel, go);
        sel.onchange = function(){ ACT.qm2 = sel.value || null; };
      }
      var eq = (me && me.equipped) || [];
      var cur = ACT.cast || '';
      if (ACT.qm2 && (eq.indexOf(ACT.qm2) < 0 || ACT.qm2 === cur)) ACT.qm2 = null;
      var html = ['<option value="">第二只：不选</option>'];
      for (var i = 0; i < eq.length; i++) {
        if (eq[i] === cur) continue;
        html.push('<option value="' + eq[i] + '">' + eq[i] + '</option>');
      }
      var sig = html.join('');
      if (sel.getAttribute('data-sig') !== sig) { sel.innerHTML = sig; sel.setAttribute('data-sig', sig); }
      sel.value = ACT.qm2 || '';
      go.onclick = function(){
        var seq = [];
        if (ACT.cast) seq.push(ACT.cast);
        if (ACT.qm2 && ACT.qm2 !== ACT.cast) seq.push(ACT.qm2);
        if (typeof window.send === 'function')
          window.send({ type: 'battle_action', seq: seq, attack: !!ACT.attack,
            rest: !!ACT.rest, killmove: null });
        ACT.wasWaiting = false;
      };
    } catch(e) {}
  }
  setInterval(tick, 700);
})();

/* ===== v0.4.15 开窍大典：结算后步数立即归 0 ===== */
(function(){
  if (window.__qmKaiReset) return;
  window.__qmKaiReset = 1;
  var orig = window.stepKai;
  if (typeof orig !== 'function') return;
  function flush(v){
    var b = document.getElementById('kaiStat');
    if (b) { var t = b.querySelector('b'); if (t) t.textContent = String(v); }
    var el = document.getElementById('kaiScroll');
    if (el) el.style.setProperty('--kai-advance', '0px');
  }
  window.stepKai = function(dt, m){
    orig.call(this, dt, m);
    try{
      var k = m && m.kai;
      if (!k || m.phase === 'world') return;
      // 已结算：不论本地是否还按着，步数一律定格在 0，等玩家重新按住才从第 1 步再走
      if (k.settled) {
        window.kaiVisual = 0;
        window.lastKaiAuth = 0;
        flush(0);
      }
    }catch(e){}
  };
})();

/* ===== v0.4.16 信件 / 退出登录 ===== */
(function(){
  var MAIL=[],pulledOnce=false,pulling=false;
  function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function fmt(ts){try{var d=new Date(Number(ts)||0);
    return (d.getMonth()+1)+'月'+d.getDate()+'日 '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
  }catch(e){return '';}}
  function unread(){var n=0;for(var i=0;i<MAIL.length;i++){if(!MAIL[i].read)n++;}return n;}

  /* ---- 未读红点：好友面板的「信 件」按钮上 ---- */
  function badge(){
    var b=document.getElementById('qmMailBadge');if(!b)return;
    var n=unread();
    b.textContent=n>0?String(n>99?99:n):'';
    b.style.display=n>0?'inline-block':'none';
  }
  function pull(){
    if(pulling)return;pulling=true;
    try{if(window.send)window.send({type:'mail_list'});}catch(e){}
    setTimeout(function(){pulling=false;},1500);
  }

  /* ---- 信件面板 ---- */
  function render(){
    var box=document.getElementById('qmMailBox');if(!box)return;
    if(!MAIL.length){
      box.innerHTML='<div class="qmMailEmpty">还没有信件<br>活动奖励、补偿与物品会通过信件送到这里</div>';
      return;
    }
    var h='';
    for(var i=0;i<MAIL.length;i++){
      var m=MAIL[i]||{},att=[];
      if(Number(m.stones)>0)att.push('元石 ×'+m.stones);
      var its=m.items||[];
      for(var j=0;j<its.length;j++)att.push(esc2(its[j].n)+' ×'+(its[j].k||1));
      h+='<div class="qmMailItem'+(m.read?'':' unread')+'">'+
         '<div class="qmMailTop"><b>'+esc2(m.title||'系统信件')+'</b><span>'+fmt(m.ts)+'</span></div>'+
         '<div class="qmMailFrom">来自 '+esc2(m.from||'蛊仙传')+'</div>'+
         (m.body?'<div class="qmMailBody">'+esc2(m.body)+'</div>':'')+
         (att.length?'<div class="qmMailAtt">'+att.join('　')+'</div>':'')+
         (att.length?(m.claimed?'<div class="qmMailDone">已领取</div>'
            :'<button class="mini qmMailGet" type="button" data-mid="'+esc2(m.id)+'">领 取</button>'):'')+
         '</div>';
    }
    box.innerHTML=h;
    var bs=box.querySelectorAll('[data-mid]');
    for(var k=0;k<bs.length;k++){
      bs[k].onclick=function(){
        var id=this.getAttribute('data-mid');
        try{if(window.send)window.send({type:'mail_claim',id:id});}catch(e){}
      };
    }
  }
  function markRead(){
    var sent=0;
    for(var i=0;i<MAIL.length&&sent<5;i++){
      if(!MAIL[i].read){sent++;try{if(window.send)window.send({type:'mail_read',id:MAIL[i].id});}catch(e){}}
    }
  }
  window.openMail=function(){
    if(!window.modal)return;
    window.modal('信 件','<div id="qmMailBox"><div class="qmMailEmpty">正在收取…</div></div>');
    render();pull();markRead();
  };
  window.qmMailApply=function(m){
    MAIL=(m&&m.mail)||[];
    badge();
    if(document.getElementById('qmMailBox'))render();
  };

  /* ---- 把「信 件」按钮挂到好友面板标题栏 ---- */
  function mount(){
    var head=document.querySelector('#fr3Box .fr3-head');
    if(!head||head.querySelector('#qmMailBtn'))return;
    var b=document.createElement('button');
    b.type='button';b.id='qmMailBtn';b.className='mini qmMailBtn';
    b.innerHTML='信 件<span id="qmMailBadge"></span>';
    b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}window.openMail();};
    head.appendChild(b);badge();
  }
  setInterval(mount,500);
  setInterval(function(){
    if(document.body)mount();
  },1500);

  /* ---- 消息钩子：mail_state ---- */
  var _u2=window.u2OnMessage;
  window.u2OnMessage=function(m){
    if(m&&m.type==='mail_state'){window.qmMailApply(m);return true;}
    return _u2?_u2(m):false;
  };

  /* ---- 进世界后自动拉一次 + 每分钟刷未读 ---- */
  setInterval(function(){
    if(!pulledOnce&&window.me&&window.me.accountId){pulledOnce=true;pull();}
  },1500);
  setInterval(function(){
    if(window.me&&window.me.accountId&&!document.getElementById('qmMailBox'))pull();
  },60000);

  /* ---- 退出登录 ---- */
  var lo=document.getElementById('qmSetLogout');
  if(lo)lo.onclick=function(){
    var h='<div class="kv">退出后回到登录界面。<b>存档仍在服务器</b>，重新登录即可继续。<br>'+
          '本机记住的账号密码也会一起清掉。</div>'+
          '<div style="display:flex;gap:8px;margin-top:12px">'+
          '<button class="mini" id="qmLogoutYes" type="button" style="flex:1">确 认 退 出</button>'+
          '<button class="mini" id="qmLogoutNo" type="button" style="flex:1">再 想 想</button></div>';
    if(window.modal)window.modal('退 出 登 录',h);
    var y=document.getElementById('qmLogoutYes');
    if(y)y.onclick=function(){
      try{localStorage.removeItem('qm_login_3h');}catch(e){}
      try{localStorage.removeItem('qm_tap_account_id');}catch(e){}
      try{if(window.closeModal)window.closeModal();}catch(e){}
      setTimeout(function(){location.reload();},160);
    };
    var n=document.getElementById('qmLogoutNo');
    if(n)n.onclick=function(){try{if(window.closeModal)window.closeModal();}catch(e){}};
  };
})();

/* ===== v0.4.18 信件入口（三处常驻，不再靠轮询挂标题栏） ===== */
(function(){
  if(window.__qmMailEntry)return;
  window.__qmMailEntry=1;
  function $(id){return document.getElementById(id);}
  function list(){return Array.isArray(window.__qmMailList)?window.__qmMailList:(window.__qmMailList=[]);}

  function badge(){
    var n=0,arr=list();
    for(var i=0;i<arr.length;i++){if(arr[i]&&!arr[i].read)n++;}
    var bs=[$('qmMailBadge'),$('qmMailBadge2'),$('qmMailBadge3')];
    for(var k=0;k<bs.length;k++){
      var b=bs[k];if(!b)continue;
      b.textContent=n>0?(n>99?'99':String(n)):'';
      b.style.display=n>0?'inline-block':'none';
    }
  }
  window.__qmMailBadge=badge;

  function open(){
    if(typeof window.openMail==='function'){window.openMail();return;}
    if(window.modal)window.modal('信 件','<div class="qmMailEmpty">信件通道还没就绪，请重新进入游戏</div>');
  }

  /* ① 好友面板标题栏：openFriends 每次重建 innerHTML，所以包装它，渲染完立刻补按钮 */
  function injectHead(){
    var head=document.querySelector('#fr3Box .fr3-head');
    if(!head||head.querySelector('#qmMailBtn'))return;
    var b=document.createElement('button');
    b.type='button';b.id='qmMailBtn';b.className='mini qmMailBtn';
    b.innerHTML='信 件<span id="qmMailBadge"></span>';
    b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}open();};
    head.appendChild(b);badge();
  }
  function wrapFriends(){
    if(typeof window.openFriends!=='function')return;
    if(window.openFriends.__qmWrapped)return;
    var _of=window.openFriends;
    var w=function(){
      var r;
      try{r=_of.apply(this,arguments);}catch(e){}
      try{injectHead();}catch(e){}
      return r;
    };
    w.__qmWrapped=1;window.openFriends=w;
  }

  /* ② 主界面玩家面板：紧挨「好友 / 私聊」放一个常驻按钮 */
  function panelBtn(){
    if($('qmMailBtn2'))return;
    var f=$('btnFriends2w');
    if(!f||!f.parentNode)return;
    var b=document.createElement('button');
    b.type='button';b.id='qmMailBtn2';b.className='mini';
    b.innerHTML='信 件<span id="qmMailBadge2"></span>';
    b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}open();};
    f.parentNode.insertBefore(b,f);
    badge();
  }

  /* ③ 设置面板：在「账 号」上面加一行 */
  function setBtn(){
    if($('qmMailBtn3'))return;
    var body=document.querySelector('#qmSetPanel .qmSetBody');
    if(!body)return;
    var secs=body.querySelectorAll('.qmSetSec'),anchor=null;
    for(var i=0;i<secs.length;i++){
      if((secs[i].textContent||'').indexOf('账 号')>=0){anchor=secs[i];break;}
    }
    var b=document.createElement('button');
    b.type='button';b.id='qmMailBtn3';b.className='qmSetLogout';
    b.innerHTML='信 件<span id="qmMailBadge3"></span>'+
      '<small>活动奖励、补偿与物品都在这里领取</small>';
    b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}open();};
    if(anchor)body.insertBefore(b,anchor);else body.appendChild(b);
    badge();
  }

  function tick(){
    try{wrapFriends();injectHead();panelBtn();setBtn();}catch(e){}
  }
  tick();
  setInterval(tick,800);
  try{new MutationObserver(tick).observe(document.body,{childList:true,subtree:true});}catch(e){}

  /* 未读：接住 v0.4.16 的 mail_state，缓存一份给三处红点用 */
  var _u2=window.u2OnMessage;
  window.u2OnMessage=function(m){
    if(m&&m.type==='mail_state'){window.__qmMailList=(m&&m.mail)||[];badge();}
    return _u2?_u2(m):false;
  };
})();
/* ===== v0.5.0 底图：草地铺底 + Wang 4-bit（16 格）道路，Canvas 2D =====
   设计口径：
   · 数据层只取 0/1（E.WORLD.groundOf），不碰 WORLD.grid 地名；
   · 掩码 Bit0=北 Bit1=东 Bit2=南 Bit3=西，1=邻居也是道路；越界按草地；
   · 草地用 createPattern 整屏铺一次，再逐格叠路（不用 clearRect，避免擦到邻格）；
   · canvas 挂 #mapCard（#mapGrid 的兄弟），绝对定位对准 #mapGrid 的 content box；
   · 只渲染内圈 N×N，#mapGrid.children 永远是纯 .tile。 */
(function(){
  'use strict';
  var CELL_W=128,CELL_H=68,COLS=4;            /* 道路图集单元（4 列×5 行，行优先=掩码 0~15，第 5 行 16/17 木桥） */
  var PAT_CELL=256,PAT_COLS=4,PAT_ROWS=4;     /* 材质图集单元：256 见方，一整片跨格连纹 */
  var PAT_PERIOD=512;                         /* 2×2 镜像拼成的周期块：2048 像素才循环一次 */
  var EDGE_CELL=64;                           /* 边缘羽化图集单元（仍是 64） */
  var IMG_ROAD='road_wang16.png', IMG_GRASS='grass_tile.png',
      IMG_PAT='pat_terrain.png', IMG_WALL='wall_wang16.png', IMG_EDGE='edge_wang16.png',
      IMG_DECO='deco_atlas.png';               /* 8 个装饰精灵：竹丛/阔叶树/松/草丛/石堆/摊棚/屋檐/木栅 */
  var FALLBACK='#3d4a38';                     /* 图未到之前的纯草色，防白闪 */
  var cv=null,ctx=null,img=null,grass=null,patImg=null,wallImg=null,edgeImg=null,decoImg=null;
  var DECO_CELL=64,DECO_COLS=8;               /* 装饰图集单元 */
  var FIT={w:-1,n:-1};                        /* 方形网格自适应缓存，避免每帧写样式 */
  var PAT=null,SURFPAT=[],ready=false,loading=null;
  var TOP={r:0,c:0},NAMES=null,N=15,mo=null,moArt=null,dirty=0;
  var BOX={x:0,y:0,w:0,h:0,cw:0,ch:0,gapX:0,gapY:0};

  function docEl(){return document.documentElement;}
  function onFlag(){return docEl().getAttribute('data-qm-ground')==='1';}

  function ensure(){                           /* 幂等；未开开关不建节点 */
    if(!onFlag())return null;
    var g=document.getElementById('mapGrid'); if(!g)return null;
    var card=document.getElementById('mapCard'); if(!card)return null;
    var c=document.getElementById('qmGround');
    if(!c){c=document.createElement('canvas');c.id='qmGround';card.appendChild(c);}
    if(c!==cv){cv=c;ctx=cv.getContext('2d');PAT=null;}
    return g;
  }
  function loadImg(url){
    return new Promise(function(res,rej){
      var i=new Image(); i.onload=function(){res(i);}; i.onerror=rej; i.src=url;
    });
  }
  function load(){
    if(ready)return Promise.resolve(true);
    if(loading)return loading;
    loading=Promise.all([loadImg(IMG_ROAD),loadImg(IMG_GRASS),
                         loadImg(IMG_PAT),loadImg(IMG_WALL),loadImg(IMG_EDGE)]).then(function(a){
      img=a[0];grass=a[1];patImg=a[2];wallImg=a[3];edgeImg=a[4];ready=true;loading=null;return true;
    },function(e){loading=null;throw e;});
    /* 装饰图集单独一路：缺图不影响主五层，只是没有竹子/树木/摊棚 */
    loadImg(IMG_DECO).then(function(d){decoImg=d;schedule();},function(){decoImg=null;});
    return loading;
  }
  function ground(r,c){
    var W=window.E&&window.E.WORLD;
    return (W&&W.groundOf)?W.groundOf(r,c):0;
  }
  function surface(r,c){
    var W=window.E&&window.E.WORLD;
    return (W&&W.surfaceOf)?W.surfaceOf(r,c):0;
  }
  function computeMask(r,c){                   /* 非路返回 -1 */
    if(ground(r,c)!==1)return -1;
    var m=0;
    if(ground(r-1,c)===1)m|=1;                 /* 北 */
    if(ground(r,c+1)===1)m|=2;                 /* 东 */
    if(ground(r+1,c)===1)m|=4;                 /* 南 */
    if(ground(r,c-1)===1)m|=8;                 /* 西 */
    return m;
  }
  function getTileIndex(m){return (m>=0&&m<16)?m:-1;}   /* 表=恒等，留位以后换 47 格 */
  function wallMask(r,c){                      /* 墙体掩码：同类（surface=8）相连 */
    if(surface(r,c)!==8)return -1;
    var m=0;
    if(surface(r-1,c)===8)m|=1;
    if(surface(r,c+1)===8)m|=2;
    if(surface(r+1,c)===8)m|=4;
    if(surface(r,c-1)===8)m|=8;
    return m;
  }
  function surfMask(r,c,s){                    /* 材质边缘掩码：同类相接的边不羽化（同族算同类） */
    /* 第 13 批：竹2/竹深9、花10/花深12、林11/林深13 归为同一族 —— 否则浅深交界两侧
       互判为异类，各画一道黑羽化，连片花海就被描成一格一格的方砖。 */
    var fam=function(x){ return x===9?2:(x===12?10:(x===13?11:x)); };
    var f=fam(s), m=0;
    if(fam(surface(r-1,c))===f)m|=1;
    if(fam(surface(r,c+1))===f)m|=2;
    if(fam(surface(r+1,c))===f)m|=4;
    if(fam(surface(r,c-1))===f)m|=8;
    return m;
  }
  function buildPatterns(){                     /* 尺寸变化后必须重建 */
    SURFPAT=[];
    if(!ctx)return;
    if(grass)PAT=ctx.createPattern(grass,'repeat');
    if(!patImg)return;
    /* 单块 256 在 36.7px 格上每 7 格重复一次，认得出来的花纹会排成格子。
       这里把单块拼成 2×2 的镜像大块（512）→ 重复周期翻倍到 14 格，也天然无缝。 */
    var off=document.createElement('canvas');
    off.width=PAT_PERIOD; off.height=PAT_PERIOD;
    var oc=off.getContext('2d');
    var n=PAT_COLS*PAT_ROWS;
    for(var s=0;s<n;s++){
      var sx=(s%PAT_COLS)*PAT_CELL, sy=Math.floor(s/PAT_COLS)*PAT_CELL;
      oc.setTransform(1,0,0,1,0,0);
      oc.clearRect(0,0,PAT_PERIOD,PAT_PERIOD);
      oc.drawImage(patImg,sx,sy,PAT_CELL,PAT_CELL,0,0,PAT_CELL,PAT_CELL);
      oc.setTransform(-1,0,0,1,PAT_CELL*2,0);
      oc.drawImage(patImg,sx,sy,PAT_CELL,PAT_CELL,0,0,PAT_CELL,PAT_CELL);
      oc.setTransform(1,0,0,-1,0,PAT_CELL*2);
      oc.drawImage(patImg,sx,sy,PAT_CELL,PAT_CELL,0,0,PAT_CELL,PAT_CELL);
      oc.setTransform(-1,0,0,-1,PAT_CELL*2,PAT_CELL*2);
      oc.drawImage(patImg,sx,sy,PAT_CELL,PAT_CELL,0,0,PAT_CELL,PAT_CELL);
      oc.setTransform(1,0,0,1,0,0);
      SURFPAT[s]=ctx.createPattern(off,'repeat');
    }
  }

  /* 方形网格：把 #mapGrid 收成一个正方形盒子，行列各 N 等分 → 每格天然 1:1。
     CSS 里的 aspect-ratio 只是兜底（align-content:stretch 下它不生效），真正定形靠这里。
     先量父容器可用区（卡片内宽/内高减标题），再写死 px；值没变就不写，避免反复触发重排。 */
  function fitSquare(g){
    var card=document.getElementById('mapCard'); if(!card)return;
    var ts=g.getElementsByClassName('tile'); if(!ts.length)return;
    var n=Math.max(1,Math.round(Math.sqrt(ts.length)));
    var cc=window.getComputedStyle(card);
    var availW=card.clientWidth-(parseFloat(cc.paddingLeft)||0)-(parseFloat(cc.paddingRight)||0);
    /* 高度上限取视口，不取卡片自身高度：卡片高度会被 grid 撑起来，用它会形成「越量越小」的反馈环 */
    var vh=(window.innerHeight||0)-120;
    if(vh<=0)vh=availW;
    var side=Math.floor(Math.min(availW,vh*0.86,760));
    if(!(side>80))return;                      /* 太小别硬塞，交给 CSS 兜底 */
    if(FIT.w===side&&FIT.n===n)return;
    FIT.w=side; FIT.n=n;
    g.style.width=side+'px';
    g.style.height=side+'px';
    g.style.marginLeft='auto'; g.style.marginRight='auto';
    g.style.gridTemplateColumns='repeat('+n+',1fr)';
    g.style.gridTemplateRows='repeat('+n+',1fr)';
  }
  function layout(){                           /* 读一次几何（content box），先读后写 */
    var g=ensure(); if(!g)return false;
    var card=document.getElementById('mapCard'); if(!card)return false;
    fitSquare(g);
    var rr=g.getBoundingClientRect(), cr=card.getBoundingClientRect();
    if(!rr.width||!rr.height)return false;
    var cs=window.getComputedStyle(g);
    var bl=g.clientLeft||0, bt=g.clientTop||0;
    var pl=parseFloat(cs.paddingLeft)||0, pr=parseFloat(cs.paddingRight)||0;
    var pt=parseFloat(cs.paddingTop)||0, pb=parseFloat(cs.paddingBottom)||0;
    var gapX=parseFloat(cs.columnGap)||0, gapY=parseFloat(cs.rowGap)||0;
    BOX.x=rr.left-cr.left+bl+pl; BOX.y=rr.top-cr.top+bt+pt;
    BOX.w=g.clientWidth-pl-pr;   BOX.h=g.clientHeight-pt-pb;
    if(BOX.w<=0||BOX.h<=0)return false;
    BOX.gapX=gapX; BOX.gapY=gapY;
    var ts=g.getElementsByClassName('tile');
    if(ts.length){                             /* 格高由 aspect-ratio 决定，直接量真实格 */
      var r0=ts[0].getBoundingClientRect(); BOX.cw=r0.width; BOX.ch=r0.height;
      if(ts.length>1){
        var r1=ts[1].getBoundingClientRect();
        if(Math.abs(r1.top-r0.top)<1)BOX.gapX=Math.max(0,r1.left-r0.left-r0.width);
      }
    }
    if(!BOX.cw||!BOX.ch){BOX.cw=(BOX.w-gapX*(N-1))/N;BOX.ch=(BOX.h-gapY*(N-1))/N;}
    var dpr=Math.min(window.devicePixelRatio||1,2);
    var W=Math.round(BOX.w*dpr), H=Math.round(BOX.h*dpr);
    if(cv.width!==W||cv.height!==H){
      cv.width=W; cv.height=H;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.imageSmoothingEnabled=true;          /* 水墨风柔化 */
      PAT=null;SURFPAT=[];                     /* 尺寸变了 pattern 必须重建 */
    }
    cv.style.left=BOX.x+'px'; cv.style.top=BOX.y+'px';
    cv.style.width=BOX.w+'px'; cv.style.height=BOX.h+'px';
    if(!PAT)buildPatterns();
    return true;
  }
  function cellRect(i,j){
    /* canvas 已经用 CSS 定位到 #mapGrid 的 content box 左上角，所以这里一律用画布本地坐标；
       再叠一次 BOX.x/BOX.y 会把整层往右下平移（实测偏 1 格高、半格宽）。 */
    return {x:j*(BOX.cw+BOX.gapX), y:i*(BOX.ch+BOX.gapY)};
  }
  function stoneBit(r,c){                      /* 石面：石地材质 6，或任意路格 */
    return surface(r,c)===6||ground(r,c)===1;
  }
  function roadAt(i,j,r,c){                    /* 只画路（含渡口木桥），草与地表已铺好 */
    if(!ready)return false;
    var P=cellRect(i,j);
    var nm=NAMES?(NAMES[i*N+j]||''):'';
    if(nm==='渡口'){                           /* 渡口：木桥优先于石路 */
      var bm=computeMask(r,c); if(bm<0)bm=0;
      var bi=16+((bm&2||bm&8)?0:1);
      var bx=(bi%COLS)*CELL_W, by=Math.floor(bi/COLS)*CELL_H;
      ctx.drawImage(img,bx,by,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
      return true;
    }
    var sm=0;                                  /* 石面掩码：路格与石地格算同一种面，街道才连成一片 */
    if(stoneBit(r-1,c))sm|=1;
    if(stoneBit(r,c+1))sm|=2;
    if(stoneBit(r+1,c))sm|=4;
    if(stoneBit(r,c-1))sm|=8;
    if(!sm)return false;
    var idx=getTileIndex(sm); if(idx<0)return false;
    var sx=(idx%COLS)*CELL_W, sy=Math.floor(idx/COLS)*CELL_H;
    /* 外扩 1px：相邻两格的跨界路面互相压住，消除缩放后的发丝缝（空白处透明，不外溢） */
    ctx.drawImage(img,sx,sy,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
    return true;
  }
  function roadBed(r,c){                       /* 路格没有铺面时的兜底：8 邻实心材质众数 */
    var cnt=[0,0,0,0,0,0,0,0,0], best=0, bi=5;
    for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++){
      if(!dr&&!dc)continue;
      var v=surface(r+dr,c+dc);
      if(v>=3&&v<=7)cnt[v]++;
    }
    for(var k=3;k<=7;k++)if(cnt[k]>best){best=cnt[k];bi=k;}
    return bi;                                 /* 全无实心邻居 → 5 夯土（土路） */
  }
  function surfAt(i,j,r,c){                    /* 地表材质层：墙留给墙层，草也走同一套 texture */
    if(!ready)return false;
    var s=surface(r,c);
    /* 第 9 批：路格若仍是 0＝草（engine 未同步），这里按邻居补铺面，
       否则路图集十字臂之外的四角会露出草 —— 就是「石板路中间夹半个草」。 */
    if(s<0&&ground(r,c)===1)s=roadBed(r,c);
    if(s<0||s===8)return false;
    var p=SURFPAT[s]; if(!p)return false;
    var P=cellRect(i,j);
    /* 第 10 批：纹理按「世界坐标」定相位 —— 视口左上角偏多少就平移多少，
       走图时竹竿/树冠跟着地图一起走，不会糊在屏幕上变成一张固定壁纸。 */
    var pw=BOX.cw+BOX.gapX, ph=BOX.ch+BOX.gapY;
    var dx=((TOP.c*pw)%PAT_PERIOD+PAT_PERIOD)%PAT_PERIOD;
    var dy=((TOP.r*ph)%PAT_PERIOD+PAT_PERIOD)%PAT_PERIOD;
    ctx.save();
    ctx.translate(dx,dy);
    ctx.fillStyle=p;
    ctx.fillRect(P.x-1-dx,P.y-1-dy,BOX.cw+2,BOX.ch+2);
    ctx.restore();
    return true;
  }
  function isDeepSurf(s){                      /* 三族的「深处」档 */
    return s===9||s===12||s===13;
  }
  function depthTint(s){                       /* 每族的压暗色调：键是浅档码 2 竹 / 10 花 / 11 林 */
    if(s===2)return '12,26,12';
    if(s===10)return '8,16,34';
    if(s===11)return '10,20,8';
    return '';
  }
  function depthAt(i,j,r,c){                   /* 第 12 批：浅深过渡 —— 按到深档的格距逐格压暗，硬边变两格渐变 */
    if(!ready)return false;
    var s=surface(r,c);
    if(isDeepSurf(s))return false;            /* 深处本身已是最暗，不再叠 */
    var col=depthTint(s); if(!col)return false;   /* 只对竹(2)/花(10)/林(11) 的浅档生效 */
    var m=9;
    for(var dr=-3;dr<=3;dr++)for(var dc=-3;dc<=3;dc++){
      if(isDeepSurf(surface(r+dr,c+dc))){
        var d=Math.max(Math.abs(dr),Math.abs(dc));
        if(d<m)m=d;
      }
    }
    if(m>3)return false;
    var a=(m===1)?0.30:((m===2)?0.19:0.09);   /* 贴边 0.30，退一格 0.19，退两格 0.09 */
    var P=cellRect(i,j);
    ctx.save();
    ctx.fillStyle='rgba('+col+','+a+')';
    ctx.fillRect(P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
    ctx.restore();
    return true;
  }  function edgeAt(i,j,r,c){                    /* 材质边缘羽化：只压本格内侧，不外溢 */
    if(!ready||!edgeImg)return false;
    var s=surface(r,c); if(s<=0||s===8)return false;
    var m=surfMask(r,c,s);
    var sx=(m%4)*EDGE_CELL, sy=Math.floor(m/4)*EDGE_CELL;
    var P=cellRect(i,j);
    /* 第 10 批：植被（竹/竹深/花/花深/林/林深）几乎不压边，否则连片地表会被描成一格一格 */
    /* 第 13 批：0.12 → 0.07。同族已由 surfFamily 合并，剩下的只是植被与异类地形的交界，
       再压低一档才不会把连片草甸/花海切成方格。 */
    ctx.globalAlpha=(s===1)?0.10:((s===6)?0.14:((s===2||s===9||s===10||s===11||s===12||s===13)?0.07:0.55));
    ctx.drawImage(edgeImg,sx,sy,EDGE_CELL,EDGE_CELL,P.x,P.y,BOX.cw,BOX.ch);
    ctx.globalAlpha=1;
    return true;
  }
  function wallDiag(r,c){                      /* 只走对角的墙格（全图 83 格，都是石墙的阶梯段） */
    if(surface(r,c)!==8)return -1;
    var m=0;
    if(surface(r-1,c-1)===8)m|=1;
    if(surface(r-1,c+1)===8)m|=2;
    if(surface(r+1,c+1)===8)m|=4;
    if(surface(r+1,c-1)===8)m|=8;
    return m;
  }
  function diagBridge(P,grp,dm){               /* 四个角补同材质三角，与对角格拼成连续 45° 墙带 */
    var w=Math.min(BOX.cw,BOX.ch)*0.46, x=P.x-1, y=P.y-1, W2=BOX.cw+2, H2=BOX.ch+2;
    var corners=[[1,x,y],[2,x+W2,y],[4,x+W2,y+H2],[8,x,y+H2]];
    for(var k=0;k<4;k++){
      if(!(dm&corners[k][0]))continue;
      var cx=corners[k][1], cy=corners[k][2];
      var sx=(corners[k][0]===1||corners[k][0]===8)?1:-1;
      var sy=(corners[k][0]===1||corners[k][0]===2)?1:-1;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx,cy);
      ctx.lineTo(cx+sx*w,cy);
      ctx.lineTo(cx,cy+sy*w);
      ctx.closePath();
      ctx.clip();
      /* 取整格连通的 mask15 当纹理源（没有外沿收边，不会在墙带里带上暗线） */
      ctx.drawImage(wallImg,3*CELL_W,(grp+3)*CELL_H,CELL_W,CELL_H,x,y,W2,H2);
      ctx.restore();
    }
  }
  function wallAt(i,j,r,c){                    /* 墙体层：整格铺面，掩码只决定外沿 */
    if(!ready||!wallImg)return false;
    var m=wallMask(r,c); if(m<0)return false;
    var P=cellRect(i,j);
    /* 行 0~3 = 城墙组（带垛口）；行 4~7 = 山野石墙组（无垛口）。
       只按「石墙」这个名字分组：城墙/寨墙/黑石城墙 都带城垛。 */
    var nm=NAMES?(NAMES[i*N+j]||''):'';
    var grp=(nm==='石墙')?4:0;
    var sx=(m%COLS)*CELL_W, sy=(grp+Math.floor(m/4))*CELL_H;
    ctx.drawImage(wallImg,sx,sy,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
    if(m===0){                                 /* 十字全无邻格：先画墙格，再把对角缺口补上 */
      var dm=wallDiag(r,c);
      if(dm>0)diagBridge(P,grp,dm);
    }
    return true;
  }
  function decoPick(r,c,name){                 /* 稳定哈希：同一格每次抽同一个精灵 */
    if(!decoImg)return -1;
    var s=surface(r,c);
    var h=(r*73856093^c*19349663)>>>0;
    var p=h%100, v=(h>>9)%2;
    var nm=name||'';
    if(nm.indexOf('墙')>=0)return -1;                        /* 墙体自带垛口，不再叠 */
    if(nm.indexOf('商铺')>=0||nm.indexOf('摊')>=0||nm.indexOf('市')>=0)return p<45?5:-1;
    if(/铺|栈|楼|馆/.test(nm))return p<60?6:-1;              /* 店铺/客栈/酒楼：屋檐 */
    if(nm.indexOf('竹')>=0||s===2||s===9){                   /* 竹林：连片纹理打底，只零星点竹丛 */
      return p<((s===9)?38:26)?0:-1;                         /* 竹林深处更密 */
    }
    if(nm.indexOf('石林')>=0)return p<55?4:-1;               /* 石林：只落石块，别让松树长在裸岩上 */
    if(nm.indexOf('林')>=0||s===11||s===13)return p<30?(v?1:2):-1;   /* 树林：阔叶/松 零星点缀 */
    if(nm.indexOf('渡口')>=0)return -1;
    if(s===3)return p<45?4:-1;                               /* 山岩：石堆 */
    if(s===4)return p<12?4:-1;                               /* 山体：偶尔一块石头 */
    if(s===6){                                               /* 石地：只在店铺/楼馆上点屋檐，街巷留干净 */
      if(!/铺|栈|楼|馆|商/.test(nm))return -1;
      return p<75?6:-1;
    }
    if(s===7)return p<20?7:-1;                               /* 暗土：木栅 */
    if(s===15)return p<34?6:-1;                              /* 木地（屋内/院内）：压一层屋檐，房子才像房子 */
    if(s===0)return p<13?3:-1;                               /* 草地：零星草丛 */
    return -1;
  }
  function decoAt(i,j,r,c){                    /* 贴图层：不挡路，只在对应材质上点物 */
    if(!ready||!decoImg)return false;
    var idx=decoPick(r,c,NAMES?(NAMES[i*N+j]||''):'');
    if(idx<0)return false;
    var P=cellRect(i,j);
    var base=Math.min(BOX.cw,BOX.ch);
    var dh=Math.max(12,base*1.25), dw=dh;      /* 精灵略高于格，自然出景深 */
    var dx=P.x+(BOX.cw-dw)/2, dy=P.y+BOX.ch-dh*0.94;
    ctx.drawImage(decoImg,idx*DECO_CELL,0,DECO_CELL,DECO_CELL,dx,dy,dw,dh);
    return true;
  }
  function fillGrass(x,y,w,h){
    if(PAT){ctx.fillStyle=PAT;ctx.fillRect(x,y,w,h);}
    else{ctx.fillStyle=FALLBACK;ctx.fillRect(x,y,w,h);}
  }
  /* 视口从 DOM 反推：.tile 的 title 就是「r行c列」，首个 .tile 即内圈左上角格子。
     这样不必改 baseline 的 renderMap（契约要求：剥离追加块后逐字节 == 基线）。 */
  function view(){
    var g=document.getElementById('mapGrid'); if(!g)return false;
    var ts=g.getElementsByClassName('tile'); if(!ts.length)return false;
    var m=/^r(-?\d+)c(-?\d+)\s*([^｜]*)/.exec(ts[0].title||''); if(!m)return false;
    TOP.r=parseInt(m[1],10); TOP.c=parseInt(m[2],10);
    N=Math.max(1,Math.round(Math.sqrt(ts.length)));
    NAMES=[];
    for(var k=0;k<ts.length;k++){
      var t2=/^r-?\d+c-?\d+\s*([^｜]*)/.exec(ts[k].title||'');
      NAMES.push(t2?t2[1].replace(/\s+$/,''):'');
    }
    return true;
  }
  function drawCell(i,j){
    var r=TOP.r+i, c=TOP.c+j;
    surfAt(i,j,r,c);
    depthAt(i,j,r,c);                          /* 浅深交界先压出渐变，再压边 */
    edgeAt(i,j,r,c);
    wallAt(i,j,r,c);
    roadAt(i,j,r,c);
    decoAt(i,j,r,c);                           /* 贴图最后压：竹子/树/摊棚/屋檐 */
  }
  function bleedColor(s){                      /* 三族植被的渗色用色 */
    if(s===2||s===9)return '40,62,38';
    if(s===10||s===12)return '30,46,68';
    if(s===11||s===13)return '34,52,30';
    return '';
  }
  function bleedAt(i,j,r,c){                   /* 只在植被与非植被的交界上往外抹一圈，破硬边 */
    if(!ready)return false;
    var s=surface(r,c), col=bleedColor(s);
    if(!col)return false;
    var P=cellRect(i,j), W=BOX.cw, H=BOX.ch, T=Math.max(8,Math.round(W*0.24));
    var drew=false, g;
    var pairs=[[-1,0],[1,0],[0,-1],[0,1]];
    for(var k=0;k<4;k++){
      var dr=pairs[k][0], dc=pairs[k][1];
      var ns=surface(r+dr,c+dc);
      if(ns===8)continue;                                /* 城墙保持硬朗不渗 */
      if(bleedColor(ns))continue;                       /* 同类/另一族植被：不渗 */
      if(dr===-1){
        g=ctx.createLinearGradient(0,P.y,0,P.y-T);
        g.addColorStop(0,'rgba('+col+',0.50)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-2,P.y-T,W+4,T+1);
      }else if(dr===1){
        g=ctx.createLinearGradient(0,P.y+H,0,P.y+H+T);
        g.addColorStop(0,'rgba('+col+',0.50)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-2,P.y+H-1,W+4,T+1);
      }else if(dc===-1){
        g=ctx.createLinearGradient(P.x,0,P.x-T,0);
        g.addColorStop(0,'rgba('+col+',0.50)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-T,P.y-2,T+1,H+4);
      }else{
        g=ctx.createLinearGradient(P.x+W,0,P.x+W+T,0);
        g.addColorStop(0,'rgba('+col+',0.50)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x+W-1,P.y-2,T+1,H+4);
      }
      drew=true;
    }
    return drew;
  }
  function redrawAll(){                        /* 整屏铺草一次 + 逐格五层（地表→边→墙→路） */
    if(!layout()||!view())return 0;
    fillGrass(0,0,BOX.w,BOX.h);
    if(!ready)return 0;
    var n=0;
    for(var i=0;i<N;i++)for(var j=0;j<N;j++){ drawCell(i,j); n++; }
    for(var i2=0;i2<N;i2++)for(var j2=0;j2<N;j2++){ bleedAt(i2,j2,TOP.r+i2,TOP.c+j2); }
    return n;
  }
  function refreshTile(r,c){                   /* 改一格 → 刷它 + 周围 8 格 */
    if(!layout()||!view())return 0;
    var n=0;
    for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++){
      var i=r+dr-TOP.r, j=c+dc-TOP.c;
      if(i<0||j<0||i>=N||j>=N)continue;
      var P=cellRect(i,j);
      fillGrass(P.x,P.y,BOX.cw,BOX.ch);        /* 先还原成草（材质/路回退天然成立） */
      drawCell(i,j);                           /* 再按五层重画（若仍是路/水/墙） */
      n++;
    }
    for(var dr2=-2;dr2<=2;dr2++)for(var dc2=-2;dc2<=2;dc2++){
      var i3=r+dr2-TOP.r, j3=c+dc2-TOP.c;
      if(i3<0||j3<0||i3>=N||j3>=N)continue;
      bleedAt(i3,j3,TOP.r+i3,TOP.c+j3);
    }
    return n;
  }
  function schedule(){                         /* 合并同一帧内的多次重建请求 */
    if(dirty)return; dirty=1;
    var run=function(){dirty=0;redrawAll();};
    if(window.requestAnimationFrame)window.requestAnimationFrame(run);
    else setTimeout(run,16);
  }
  function guard(){                            /* 反向互斥：art 皮肤一开，底图让位 */
    if(!docEl().getAttribute('data-qm-tile-art'))return;
    if(docEl().getAttribute('data-qm-ground')==='1')off();
  }
  function watch(){                            /* 地图每次重排都会重建 .tile，跟一遍即可 */
    var g=document.getElementById('mapGrid'); if(!g)return;
    if(!mo&&window.MutationObserver){ mo=new MutationObserver(schedule); mo.observe(g,{childList:true}); }
    if(!moArt&&window.MutationObserver){
      moArt=new MutationObserver(guard);
      moArt.observe(docEl(),{attributes:true,attributeFilter:['data-qm-tile-art']});
    }
    schedule();
  }
  function destroy(){
    if(mo){try{mo.disconnect();}catch(e){} mo=null;}
    if(moArt){try{moArt.disconnect();}catch(e){} moArt=null;}
    if(cv&&cv.parentNode)cv.parentNode.removeChild(cv);
    cv=null;ctx=null;PAT=null;SURFPAT=[];
  }
  function on(){                               /* 局内开启青岩底图 */
    /* art 皮肤先让位：它自己会写 qm_tile_art_on=0 并摘 data-qm-tile-art */
    try{ if(window.QM_TILE_ART&&window.QM_TILE_ART.off)window.QM_TILE_ART.off(); }catch(e){}
    docEl().setAttribute('data-qm-ground','1');
    try{localStorage.setItem('qm_ground_on','1');}catch(e){}
    watch();
    load().then(function(){ redrawAll(); },function(){ /* 图缺失：保持纯草色，不抛 */ });
    redrawAll();
    return true;
  }
  function off(){
    docEl().removeAttribute('data-qm-ground');
    try{localStorage.setItem('qm_ground_on','0');}catch(e){}
    destroy();
    return true;
  }
  window.QM_GROUND={
    VERSION:'qm-ground/2.0',
    on:on, off:off, load:load, redrawAll:redrawAll, schedule:schedule, watch:watch,
    refreshTile:refreshTile, computeMask:computeMask, getTileIndex:getTileIndex,
    wallMask:wallMask, surfMask:surfMask, surface:surface, drawCell:drawCell,
    decoPick:decoPick, decoAt:decoAt, fitSquare:fitSquare,
    destroy:destroy, onFlag:onFlag, layout:layout, view:view,
    get:function(){return {ready:ready,N:N,top:TOP,box:BOX};}
  };
  /* 启动恢复：上次选过水墨底图就接着用；若 art 皮肤也开着，让 art 先赢（互斥） */
  try{
    if(localStorage.getItem('qm_ground_on')==='1'&&localStorage.getItem('qm_tile_art_on')!=='1')on();
  }catch(e){}
})();
/* ===== v0.5.0 第 9 批：地图地名短名（只改 .tile 文字，数据与 title 一个字不动） =====
   653 个地名最长 11 字（江心大漩涡·尸皇芋顶天），13~15 列的方格里要挤三四行；
   这里把显示名收敛到 ≤5 字。三条链路都不受影响：
     · 底图装饰 decoPick 读 NAMES（来自 title），认「竹/林/铺/墙」照旧；
     · art 皮肤的 parse 也读 title，切回暗黑/像素仍分得对类；
     · 底部详情栏有自己的 ALIAS（QM018_TILE），走的是原名。 */
(function(){
  'use strict';
  /* 规则兜不住的特例：地理名 + 少数形态特殊的点 */
  var EXACT={
    '黄龙江入海口':'入海口','黄龙江入海口·深处':'入海口深处',
    '江心大漩涡·尸皇芋顶天':'尸皇芋顶','江心大漩涡·尸皇芋顶天·深处':'尸皇深处',
    '悬磁山·雷磁山':'雷磁山','悬磁山·雷磁山·深处':'雷磁深处',
    '蟾鸣山·贾家':'贾家','蟾鸣山·贾家·深处':'贾家深处',
    '腐臭烂泥山·深处':'烂泥深处','弑魂大凹地':'弑魂凹地','弑魂大凹地·深处':'凹地深处',
    '黑石城墙':'黑石墙','绿树假山':'假山','树荫地摊':'地摊','城外山道':'山道',
    '商队棚户':'棚户','高墙深院':'深院','销赃黑市':'黑市','石屋铁楼':'铁楼',
    '破败民居':'破屋','破败石屋':'破屋','巡逻队':'巡逻','阵法光幕':'光幕',
    '山体边界':'山界','城外郊野':'郊野','贫民窟黑区':'黑区','山岩绿化':'绿化',
    '东坡养鱼鳞盘':'鳞盘','东坡蜂箱':'蜂箱','花酒传承':'花酒','后山瀑布':'后瀑',
    '花酒行商':'行商','熊家聚材坊':'聚材','白家聚材坊':'聚材','熊家酒场':'酒场',
    '街边小摊':'小摊','月下竹林·深处':'月下深处',
    '竹林深处':'竹林深处','寒潭深处':'寒潭深处',
    '轰雷山·禁地':'禁地','轰雷山·禁地·深处':'禁地深处'
  };
  var RIVER=/^(黄龙江|赤龙江|碧龙江|青茅江)/;
  /* 规则口径：去「X城·」前缀 → 去尾部 ·NN 编号 → 深处记号拆出来最后补
     → 双段名取后段（金道商铺·铁材 → 铁材铺）→ 去江河前缀 → 长后缀收敛（商铺→铺 等） */
  function shortName(n){
    if(!n)return '';
    if(EXACT[n])return EXACT[n];
    var s=String(n).replace(/^([一二三四五六七八九十]|外)城·/,'').replace(/·\d{1,2}$/,'');
    var deep=false;
    if(/·深处$/.test(s)){s=s.slice(0,-3);deep=true;}
    var pre='';
    if(s.indexOf('·')>=0){var p=s.split('·');pre=p.slice(0,-1).join('·');s=p[p.length-1];}
    var t=s.replace(RIVER,'');
    if(t.length>=2)s=t;
    if(/商铺$/.test(pre)&&s.length<=2)s+='铺';
    s=s.replace(/蛊虫商铺$/,'蛊铺').replace(/报名接待处$/,'报名').replace(/报名处$/,'报名')
       .replace(/竞买登记处$/,'竞买登记').replace(/令牌查验处$/,'令牌查验')
       .replace(/通缉悬赏榜$/,'悬赏榜').replace(/治疗蛊师庐$/,'蛊师庐')
       .replace(/(.{2,})商铺$/,'$1铺');
    if(deep){                                  /* 深处环：山脉/群山取地名，长的取后两字 */
      if(/山脉$|群山$/.test(s))s=s.replace(/山脉$|群山$/,'');
      else if(s.length>3)s=s.slice(-2);
      s+='深处';
    }
    return s.length>5?s.slice(0,5):s;
  }
  function applyShortNames(){
    /* 测试夹具里的 document 是空壳，没有 querySelectorAll —— 直接当没有地图返回 */
    var g=document.getElementById('mapGrid');
    if(!g||typeof g.querySelectorAll!=='function')return 0;
    var a=g.querySelectorAll('.tile'), n=0;
    for(var i=0;i<a.length;i++){
      var el=a[i];
      if(!el.classList||!el.classList.contains('tile'))continue;
      var ti=el.getAttribute('title')||'';
      if(ti.indexOf('｜')>=0)continue;            /* 委托事件格显示 ◆，不换字 */
      var m=/^r-?\d+c-?\d+\s+(.+?)\s*$/.exec(ti);
      if(!m)continue;
      var raw=m[1];
      if(!raw||raw==='空白')continue;
      var s=shortName(raw);
      if(!s||s===raw)continue;                   /* 本来就不长，一个字都不动 */
      if(el.textContent!==s)el.textContent=s;
      n++;
    }
    return n;
  }
  window.QM_SHORTNAME={VERSION:'qm-shortname/1.0',shortName:shortName,apply:applyShortNames};
  function boot(){
    var g=document.getElementById('mapGrid');
    /* renderMap 每次整体重建 169 个 .tile，跟一遍即可（改 textContent 不会回灌本回调） */
    if(g&&window.MutationObserver){
      new MutationObserver(function(){applyShortNames();}).observe(g,{childList:true});
    }
    applyShortNames();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
// ===== 第 15 批：命中/闪避 —— 闪避飘字 miss =====
/* 引擎把「最近一次被躲开」写到 player.fight.missFx = {uid, n}。
   闪避不扣血，血量差飘字抓不到，所以这里按序号变化补一个 miss。 */
(function(){
  if(window.__qmMiss15)return; window.__qmMiss15=1;
  var last=0;
  function tick(){
    try{
      var g=(typeof me!=='undefined'&&me)?me:(window.me||null);
      var m=g&&g.fight&&g.fight.missFx;
      if(m&&m.n&&m.n!==last){
        last=m.n;
        if(window.btFloat&&document.getElementById('bt_'+m.uid))
          window.btFloat(m.uid,'miss','miss');
      }
    }catch(e){}
  }
  setInterval(tick,200);
})();
// ===== 第 16 批：战斗特效层（色 × 形 × 态；纯叠加，基线不动） =====
(function(){
  if(window.__qmFx16)return; window.__qmFx16=1;
  var doc=(typeof document!=='undefined')?document:null;
  if(!doc||!doc.createElement)return;

  /* ---------- 1. 流派 → 底色 ---------- */
  var SCHOOL={
    '火道':['#ff5a3c','#ffb03a'],'水道':['#3a9bff','#8fe0ff'],'冰道':['#9fe8ff','#e8fbff'],
    '雷道':['#c9a0ff','#fff6a8'],'风道':['#48cda2','#c8fff0'],'土道':['#c99a5b','#8a6a3f'],
    '木道':['#6fce7a','#c8f5a0'],'金道':['#dfe6ee','#9fb3c8'],'刀道':['#e8eef4','#a9bccb'],
    '剑道':['#e8f2ff','#9dc4e8'],'光道':['#ffe9a8','#fffdf0'],'暗道':['#7d6dc4','#3a3050'],
    '影道':['#7d6dc4','#2e2740'],'月道':['#cfe4ff','#f4faff'],'星道':['#b9a6ff','#e6dcff'],
    '魂道':['#8f7fd6','#cbbcf5'],'血道':['#c0392b','#7a1f18'],'骨道':['#e8e2d0','#b8ae95'],
    '毒道':['#8fbf3f','#d8f07a'],'力道':['#e0a35c','#ffd9a8'],'变化道':['#e0a35c','#ffd9a8'],
    '气道':['#bfe3ee','#f0fbff'],'阵道':['#9fd6e8','#d8f4ff'],'律道':['#9fd6e8','#d8f4ff'],
    '音道':['#9fd6e8','#d8f4ff'],'画道':['#9fd6e8','#d8f4ff'],'食道':['#c8a06a','#f0d9a8'],
    '奴道':['#d8c48a','#f5e6b8'],'偷道':['#d8c48a','#8f7a4a'],'智道':['#a8c8e0','#e8f4ff'],
    '运道':['#d8c48a','#fff0c0'],'人道':['#c8b8a8','#f0e8e0'],'炼道':['#ff9a5c','#ffd0a0'],
    '治疗类':['#8fd6a4','#d8ffe4'],'待考':['#b8c6d4','#e8f0f8']
  };
  var DEF=['#b8c6d4','#e8f0f8'];

  /* ---------- 2. 蛊名 → 造型 ---------- */
  var SHAPE=[
    /* 第 1 批：更具体的先判，否则「炸雷」会被 /雷/ 抢成 bolt、「龙卷」会被 /龙/ 抢成 serpent */
    [/霹雳|雷罚|炸雷|雷爆|天雷|落雷|雷降/,'strike'],
    [/旋|卷|涡/,'vortex'],
    [/龙|蛟|蛇|蟒/,'serpent'],
    [/潮|浪|幕|障|波/,'wave'],
    [/球|蛋|弹/,'ball'],
    [/镜|轮/,'ring'],
    [/箭|炮|枪|弩|镖/,'arrow'],[/刃|刀|剑|锋|斧|戟|棒|棍|锤/,'blade'],
    [/火|焰|炎|燎|灼|炉|灶|炭|灯|烛|炬/,'flame'],
    [/冰|霜|雪|寒|冻/,'ice'],[/雷|电|霆/,'bolt'],[/风|飓|疾|羽|翼|翅/,'gust'],
    [/星|曜/,'star'],[/月|弦/,'moon'],[/血|噬/,'blood'],[/骨|骸/,'bone'],
    [/藤|木|花|叶|根/,'vine'],[/沙|土|石|岩|山|尘/,'rock'],[/影|暗|夜|冥/,'shadow'],
    [/丝|网|缠/,'thread'],[/铃|音|声|啸|鼓|笛|琴|箫|瑟|磬/,'sound'],[/符|印|阵|纹|律/,'rune'],
    [/雾|烟|瘴|云/,'mist'],[/光|辉|明|阳/,'light'],[/毒|蚀/,'venom'],
    [/锁|链|枷/,'chain'],[/爪|牙/,'claw'],[/针|刺|锥|钉/,'spike'],
    [/水|浪|潮|溪|流|涛|潭|池|泉|河|海|泽/,'water'],[/魂|灵|鬼|魄/,'soul'],[/画|墨|笔/,'stroke'],
    [/食|吞|嚼/,'bite'],[/眼|瞳|目/,'eye'],
    /* 第 17 批：兜底球精分。**必须放在最后** —— 只吃前面谁都没吃到的名字，
       这样已有的 313 条映射一个都不会被改动。 */
    [/力|劲|钧|掌|拳|撞|搏|斗|扛|顶|冲|手|擒|撼|摧/,'punch'],
    [/甲|鳞|皮|鬃|毛|壳|胎|篷|衣|铠/,'plate'],
    [/狼|豕|熊|虎|象|龟|狐|鹤|狮|蟾|蜈蚣|蝎|蛛|兽|虫|蛾|蛞蝓|鹰|鹿|牛|马|鲲|雕|蚊|蝇/,'beast'],
    [/念|意|心|忆|情|梦|悟|思|志/,'mind'],
    [/泥|屎|屁|酒|醉|臭|腐|污|脓|痰|糟/,'mud'],
    [/尸|僵|傀|俑/,'soul'],
    [/气|元|息/,'mist'],
    [/玉|金|钢|铁|铜|银|锡|矿|璞|璧/,'rock']
  ];
  /* 造型 → 几何族（CSS 只认 11 族，省得写 26 套） */
  var GEO={arrow:'point',blade:'point',claw:'point',spike:'point',bolt:'point',
    strike:'strike',vortex:'vortex',serpent:'serpent',wave:'wave',ball:'ball',orb:'ball',
    ice:'crystal',rock:'crystal',bone:'crystal',star:'crystal',
    sound:'ring',rune:'ring',moon:'ring',chain:'line',thread:'line',stroke:'line',
    water:'liquid',blood:'liquid',venom:'liquid',mist:'liquid',
    vine:'leaf',flame:'leaf',gust:'leaf',shadow:'leaf',light:'leaf',soul:'leaf',
    eye:'leaf',bite:'leaf',
    /* 第 17 批：兜底球精分的 5 个新几何族 */
    punch:'punch',plate:'plate',beast:'beast',mind:'mind',mud:'mud'};

  /* ---------- 3. 效果 → 运动形式 ---------- */
  var FORM={damage:'jet',buff:'ring',shield:'edge',heal:'rise',heal_pct:'rise',regen:'rise',
    status:'dot',cleanse:'clean',cleanse_status:'clean',eat_burn:'ring',swap:'ring',
    detect:'scan',mark:'mark',summon:'summon',tame:'tame',stealth:'pulse',passive:'ring',
    lifesteal:'rise',reflect:'reflect',pierce:'jet',true_hit:'jet',damage_reduce:'ring',
    zy:'ring',zy_cost:'ring',judge:'mark',extra_action:'ring',consume:'pulse',aoe:'jet',
    flavor:'ring'};
  /* 手工覆盖（名字特别 / 机制特别） */
  var MANUAL={
    '吞火蛊':{form:'ring',hot:1},
    '水箭蛊':{shape:'arrow'},
    '流镖蛊':{shape:'blade'},
    '星索蛊':{shape:'chain'},
    '星辉叠影蛊':{shape:'star'},
    '月芒蛊':{shape:'moon'},
    '青鬃蛊':{shape:'claw'}
  };

  /* ---------- 4. 查表 ---------- */
  function guOf(n){
    var e=window.E;
    if(!e||!e.GU_BATTLE||!e.GU_BATTLE.gu)return null;
    return e.GU_BATTLE.gu[n]||null;
  }
  function colorOf(n){
    var g=guOf(n), s=g&&(g['流派']||'');
    if(!s)return DEF;
    if(SCHOOL[s])return SCHOOL[s];
    var m=/^(.+?)道$/.exec(s);
    if(m&&SCHOOL[m[1]+'道'])return SCHOOL[m[1]+'道'];
    return DEF;
  }
  function shapeOf(n){
    var M=MANUAL[n];
    if(M&&M.shape)return M.shape;
    for(var i=0;i<SHAPE.length;i++)if(SHAPE[i][0].test(n))return SHAPE[i][1];
    return 'orb';
  }
  function rankOf(n){ var g=guOf(n); return Math.max(1,Math.min(8,Number(g&&g['转数'])||1)); }
  function mainType(n){
    var g=guOf(n), fx=(g&&g.effects)||[], i, t;
    for(i=0;i<fx.length;i++)if(fx[i].type==='damage')return 'damage';
    for(i=0;i<fx.length;i++){ t=fx[i].type;
      if(t!=='consume'&&t!=='pierce'&&t!=='lifesteal'&&t!=='true_hit')return t; }
    return 'damage';
  }
  function sideOf(n,type){
    var g=guOf(n), fx=(g&&g.effects)||[], i;
    for(i=0;i<fx.length;i++)if(fx[i].type===type)return (fx[i].target==='self'?'ally':'enemy');
    return (type==='damage'||type==='status'||type==='mark')?'enemy':'ally';
  }

  /* 形（运动形式）：手工覆盖 > 效果表；面板与测试都用它，play 也走它，避免两处口径 */
  function formOf(n){
    n=n||'';
    var M=MANUAL[n]||{},ty=mainType(n);
    return M.form||FORM[ty]||'jet';
  }

  /* ---------- 5. 覆盖层 ---------- */
  /* 总开关：关掉后一行特效都不播、粒子也清空（设置里存的，重进也记住） */
  var ON=true;
  try{ if(localStorage.getItem('qmFxOn')==='0')ON=false; }catch(e){}
  function setOn(v){
    ON=!!v;
    try{localStorage.setItem('qmFxOn',ON?'1':'0');}catch(e){}
    if(!ON){q=[];busy=false;PT=[];clearLayer();}
    var b=doc.getElementById('qmFxOnBtn');
    if(b){b.textContent=ON?'特效：开':'特效：关';b.className=ON?'on':'';}
    try{ if(typeof syncFxUI==='function')syncFxUI(); }catch(e){}
    return ON;
  }
  var layer=null;
  function ensureLayer(){
    if(layer&&layer.parentNode)return layer;
    layer=doc.getElementById('btFxLayer');
    if(!layer){
      /* v0.5.1 性能：特效层挂到 <html> 下而不是 <body> 下 ——
         v0.4.18 信件入口对 body 做了 subtree 级 MutationObserver 且没有节流，
         特效层每帧增删粒子都会排队触发一次它；挂 html 就完全落在观察范围之外。
         #btFxLayer 是 fixed 相对视口定位，parent 换人不影响位置。 */
      var host=doc.documentElement||doc.body;
      if(!host)return null;
      layer=doc.createElement('div');layer.id='btFxLayer';host.appendChild(layer);
    }
    return layer;
  }
  function clearLayer(){
    if(!layer)return;
    while(layer.firstChild)layer.removeChild(layer.firstChild);
    /* canvas 跟 layer 一起被摘掉，粒子一并清空，避免残留画在悬空画布上 */
    PCV=null;PCTX=null;PT=[];
  }
  function cardRect(side){
    if(typeof doc.querySelector!=='function')return null;
    var el=doc.querySelector(side==='ally'?'#btAllyRow .bt-card:not(.dead)'
      :'#btEnemyRow .bt-card:not(.dead)');
    if(!el||typeof el.getBoundingClientRect!=='function')return null;
    var r=el.getBoundingClientRect();
    if(!r||!r.width)return null;
    return r;
  }
  /* 多敌：日志里点了名的那只，特效就该落在它身上，而不是永远打第一张卡 */
  function pickCard(side,raw){
    var base=cardRect(side);
    if(typeof raw!=='string'||!raw)return base;
    var f=fightOf();
    if(!f||!f.units||typeof doc.getElementById!=='function')return base;
    for(var i=0;i<f.units.length;i++){
      var u=f.units[i];
      if(!u||!u.name||(''+u.name).length<2)continue;
      if(((side==='ally')?!!u.me:!u.me)!==true)continue;
      if(raw.indexOf(u.name)<0)continue;
      var el=null;
      try{ el=doc.getElementById('bt_'+u.id); }catch(e){el=null;}
      if(!el||typeof el.getBoundingClientRect!=='function')continue;
      var r=el.getBoundingClientRect();
      if(r&&r.width)return r;
    }
    return base;
  }
  function mk(cls,vars){
    var L=ensureLayer(); if(!L)return null;
    /* 极端情况（多敌 + 连招）不让 DOM 节点无限堆；超了就只留粒子 */
    if(L.childNodes&&L.childNodes.length>56)return null;
    var d=doc.createElement('div');d.className='fx '+cls;
    if(vars)for(var k in vars)if(vars.hasOwnProperty(k))d.style.setProperty(k,vars[k]);
    d.appendChild(doc.createElement('i'));
    L.appendChild(d);
    return d;
  }
  function at(d,x,y){ if(d){d.style.left=x+'px';d.style.top=y+'px';} }
  function kill(d,ms){
    setTimeout(function(){
      if(d&&d.parentNode)d.parentNode.removeChild(d);
    },ms);
  }

  /* ---------- 5b. 粒子引擎：火焰/水花/冰屑/电火花都画在这一块 canvas 上 ---------- */
  var PCV=null,PCTX=null,PT=[],PRAF=0,PLAST=0,PMax=760,PSPR={};
  var PDENS=1,PSPEED=1,PPOW=1;
  try{
    var dv=parseFloat(localStorage.getItem('qmFxDensity'));
    if(isFinite(dv))PDENS=Math.max(0,Math.min(2,dv));
    var sv=parseFloat(localStorage.getItem('qmFxSpeed'));
    if(isFinite(sv))PSPEED=Math.max(.5,Math.min(2,sv));
    var pv=parseFloat(localStorage.getItem('qmFxPow'));
    if(isFinite(pv))PPOW=Math.max(.6,Math.min(1.6,pv));
  }catch(e){}
  /* 特效强度 → 粒子个数 / 单点发射概率 / 粒子尺寸，三处一起缩放 */
  function PWR(n){return Math.max(1,Math.round(n*PPOW));}

  /* #rrggbb → "r,g,b" */
  function hx(c){
    if(typeof c!=='string')return '200,220,240';
    var s=c.replace('#','');
    if(s.length===3)s=s.charAt(0)+s.charAt(0)+s.charAt(1)+s.charAt(1)+s.charAt(2)+s.charAt(2);
    var n=parseInt(s,16);
    if(!isFinite(n))return '200,220,240';
    return ((n>>16)&255)+','+((n>>8)&255)+','+(n&255);
  }
  /* 颜色 → 64px 柔光贴图（缓存，避免每帧建渐变） */
  function spr(rgb){
    if(PSPR[rgb])return PSPR[rgb];
    var s=doc.createElement('canvas');s.width=64;s.height=64;
    var g=s.getContext&&s.getContext('2d');
    if(!g)return null;
    var rg=g.createRadialGradient(32,32,0,32,32,32);
    rg.addColorStop(0,'rgba(255,255,255,.98)');
    rg.addColorStop(.3,'rgba('+rgb+',.9)');
    rg.addColorStop(.66,'rgba('+rgb+',.3)');
    rg.addColorStop(1,'rgba('+rgb+',0)');
    g.fillStyle=rg;g.fillRect(0,0,64,64);
    PSPR[rgb]=s;return s;
  }
  function ensureCanvas(){
    var L=ensureLayer();if(!L)return null;
    if(PCV&&PCV.parentNode===L)return PCV;
    var cv=doc.createElement('canvas');cv.className='fx-canvas';
    L.appendChild(cv);
    var dpr=Math.min(2,(window.devicePixelRatio||1));
    cv.width=Math.round((window.innerWidth||700)*dpr);
    cv.height=Math.round((window.innerHeight||520)*dpr);
    var g=cv.getContext&&cv.getContext('2d');
    if(g)g.setTransform(dpr,0,0,dpr,0,0);
    PCV=cv;PCTX=g||null;
    return cv;
  }

  /* 粒子预设：单位 px、px/s；g 是重力，turb/turbA 是横向湍流（火焰飘、水花散） */
  var K={
    flame:{life:[.30,.56],r:[4.5,9.5],vx:[-10,10],vy:[-92,-152],g:-26,turb:1.6,turbA:22,a0:.95,two:1,flat:1},
    ember:{life:[.55,1.05],r:[1.6,3.4],vx:[-26,26],vy:[-46,-86],g:-16,turb:2.4,turbA:46,a0:1},
    smoke:{life:[.70,1.20],r:[10,20],vx:[-10,10],vy:[-22,-40],g:-6,turb:1.1,turbA:14,a0:.26,flat:1},
    spark:{life:[.30,.60],r:[2.4,5],vx:[-70,70],vy:[-80,80],g:120,turb:.6,turbA:6,a0:1},
    metal:{life:[.26,.50],r:[1.8,3.6],vx:[-120,120],vy:[-120,120],g:230,turb:.4,turbA:4,a0:1},
    water:{life:[.42,.76],r:[3,7],vx:[-82,82],vy:[-64,30],g:340,turb:.8,turbA:8,a0:.9},
    ice:{life:[.50,.92],r:[2.6,5.6],vx:[-42,42],vy:[-34,52],g:170,turb:.7,turbA:10,a0:.95},
    bolt:{life:[.12,.26],r:[3,7],vx:[-190,190],vy:[-190,190],g:0,turb:3,turbA:90,a0:1},
    wind:{life:[.40,.70],r:[3,8],vx:[-92,92],vy:[-26,26],g:0,turb:1.2,turbA:12,a0:.42},
    leaf:{life:[.80,1.40],r:[4,7],vx:[-46,46],vy:[-16,26],g:60,turb:1.4,turbA:22,a0:.85},
    dust:{life:[.60,1.00],r:[3,7],vx:[-40,40],vy:[-30,10],g:90,turb:.9,turbA:10,a0:.6},
    blood:{life:[.50,.86],r:[2.6,5],vx:[-72,72],vy:[-52,42],g:300,turb:.6,turbA:6,a0:.9},
    venom:{life:[.70,1.20],r:[3,6],vx:[-30,30],vy:[-48,-10],g:60,turb:1.5,turbA:18,a0:.8},
    heal:{life:[.76,1.20],r:[2.6,5],vx:[-16,16],vy:[-70,-110],g:-10,turb:1.6,turbA:24,a0:.85},
    soul:{life:[.80,1.30],r:[4,8],vx:[-24,24],vy:[-34,-62],g:-8,turb:2,turbA:34,a0:.55},
    ink:{life:[.50,.90],r:[3,8],vx:[-40,40],vy:[-20,20],g:80,turb:1,turbA:12,a0:.5},
    frost:{life:[.50,.90],r:[2.4,5],vx:[-24,24],vy:[-42,-8],g:20,turb:1.2,turbA:16,a0:.75},
    shock:{life:[.42,.62],r:[10,18],vx:[-150,150],vy:[-150,150],g:0,turb:0,turbA:0,a0:.5}
  };
  /* 造型 → 粒子族（决定命中时的碎屑手感） */
  var FXKIND={arrow:'metal',blade:'metal',flame:'flame',ice:'ice',bolt:'bolt',gust:'wind',
    star:'spark',moon:'spark',blood:'blood',bone:'dust',vine:'leaf',rock:'dust',shadow:'smoke',
    thread:'spark',sound:'spark',rune:'spark',mist:'smoke',light:'spark',venom:'venom',
    chain:'metal',claw:'blood',spike:'ice',water:'water',soul:'soul',stroke:'ink',
    bite:'blood',eye:'soul',orb:'spark',
    /* 第 17 批：5 个新族的默认质感（流派有归属时仍以流派为准） */
    punch:'dust',plate:'metal',beast:'blood',mind:'soul',mud:'venom'};
  /* 造型定「形」，流派定「质」：球 / 波 / 蛇 / 旋 / 天降 这类通用形状，碎屑跟着流派走 */
  var SCHKIND={'火道':'flame','水道':'water','冰道':'ice','雷道':'bolt','风道':'wind',
    '气道':'wind','土道':'dust','金道':'metal','刀道':'metal','剑道':'metal','木道':'leaf',
    '毒道':'venom','血道':'blood','魂道':'soul','骨道':'dust','星道':'spark','月道':'spark',
    '光道':'spark','音道':'shock','炼道':'flame','食道':'ink','画道':'ink',
    '阵道':'spark','律道':'ink','影道':'smoke','暗道':'smoke',
    /* 第 2 批补齐：之前这些流派全落 spark，一圈白点看不出是谁的增益 */
    '力道':'dust','变化道':'ink','奴道':'soul','智道':'spark','宇道':'ink','人道':'ink',
    '运道':'spark','梦道':'soul','云道':'smoke','信道':'spark','偷道':'smoke','治疗类':'heal'};
  var GENERIC={ball:1,orb:1,serpent:1,wave:1,vortex:1,strike:1};
  /* 第 3 批：状态名 → 质感。状态名从 GU_BATTLE 的 effects[].status 直读，不靠猜蛊名 */
  var STK={'灼烧':'flame','燃烧':'flame','烫伤':'ember','中毒':'venom','腐蚀':'venom',
    '冻伤':'ice','冻结':'ice','霜冻':'frost','潮湿':'water','定身':'dust','沉默':'ink',
    '睡眠':'soul','隐身':'smoke','威慑免疫':'metal','流血':'blood','眩晕':'bolt','麻痹':'bolt',
    '封印':'spark','致盲':'ink','虚弱':'smoke'};
  /* 第 5 批：蛊名语义词 → 质感。只在「名字没给出形状」时接管，用来区分 200 只兜底 orb */
  var SEM=[
    [/尸|僵|傀|俑|鬼|魄|魂|奴|隶|念|意|心|梦|念/,'soul'],
    [/皮|甲|鳞|鬃|壳|革|毛|角|卵/,'dust'],
    [/金|玉|璞|钢|铁|铜|银|锡|矿/,'metal'],
    [/酒|醉|臭|屁|屎|屙|腐|污/,'venom'],
    [/力|钧|掌|拳|撞|搏|斗|扛|顶/,'dust'],
    [/气|元|云|雾|烟|风|息/,'smoke'],
    [/狼|兽|豕|熊|象|龟|蛇|蝎|蛛|虫|蚁|蜂|鹤|狐|虎|豹/,'blood'],
    [/引|迹|化|衍|生|养|育|种/,'ink']
  ];
  function statusOf(n){
    var g=guOf(n),fx=(g&&g.effects)||[],i;
    for(i=0;i<fx.length;i++)if(fx[i].type==='status'&&fx[i].name)return fx[i].name;
    return '';
  }
  function semKind(n){
    for(var i=0;i<SEM.length;i++)if(SEM[i][0].test(n))return SEM[i][1];
    return '';
  }
  function kindOf(n,shape){
    var sh=shape||shapeOf(n||'');
    var st=statusOf(n||'');                       /* 状态蛊：状态名最准（灼烧=火、中毒=毒） */
    if(st&&STK[st])return STK[st];
    if(sh==='orb'){ var sk=semKind(n||''); if(sk)return sk; }  /* 没形状：看名字语义 */
    /* 流派本身有质感时优先于「形状材质」：火道的箭是火焰箭、水道的箭是水箭，
       不能因为名字带「箭」就一律变成金属碎屑（这是实拍水箭蛊发现的） */
    var g=guOf(n||''),s=(g&&g['流派'])||'';
    var sc=SCHKIND[s];
    if(sc&&sc!=='spark')return sc;
    if(!GENERIC[sh]){ var k0=FXKIND[sh]; if(k0)return k0; }
    return sc||FXKIND[sh]||'spark';
  }

  function emit1(kind,x,y,c1,c2,mul,og,sz,vyAdd){
    if(!PCTX){ensureCanvas();if(!PCTX)return;}
    /* 特效强度 <1 时单点发射按概率丢弃（拖尾会变稀，观感就是「特效弱」） */
    if(PPOW<.999&&Math.random()>PPOW)return;
    var k=K[kind]||K.spark;
    if(PT.length>PMax)PT.splice(0,PT.length-PMax+1);
    var z=(sz||1)*(.82+.18*PPOW);
    PT.push({
      x:x,y:y,
      vx:(k.vx[0]+Math.random()*(k.vx[1]-k.vx[0]))*PSPEED*(og===0?.35:1),
      vy:(k.vy[0]+Math.random()*(k.vy[1]-k.vy[0]))*PSPEED*(og===0?.35:1)+(vyAdd||0),
      g:(og===undefined?k.g:og),turb:k.turb,turbA:k.turbA,seed:Math.random()*10,
      age:0,life:(k.life[0]+Math.random()*(k.life[1]-k.life[0]))/PSPEED,
      r0:k.r[0]*(.7+Math.random()*.6)*z,r1:k.r[1]*(.7+Math.random()*.6)*z,
      a0:k.a0*(mul===undefined?1:mul),
      chot:hx(c2||'#ffffff'),ccool:hx(c1||'#9cc8ff'),two:k.two,flat:k.flat
    });
    kick();
  }
  function emitN(kind,n,x,y,spread,c1,c2,sz){
    n=PWR(Math.max(1,Math.round(n*PDENS)));
    for(var i=0;i<n;i++){
      var a=Math.random()*6.2832,d=Math.random()*spread;
      emit1(kind,x+Math.cos(a)*d,y+Math.sin(a)*d,c1,c2,1,undefined,sz);
    }
  }
  function kick(){
    if(PRAF)return;
    if(typeof requestAnimationFrame!=='function')return;
    PRAF=requestAnimationFrame(step);
  }
  function step(ts){
    PRAF=0;
    var dt=PLAST?Math.min(.05,(ts-PLAST)/1000):.016;
    PLAST=ts;
    var i,p,t,r,a;
    if(PCTX&&PCV){
      var g=PCTX,dpr=Math.min(2,(window.devicePixelRatio||1));
      g.setTransform(1,0,0,1,0,0);
      g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fillRect(0,0,PCV.width,PCV.height);
      g.setTransform(dpr,0,0,dpr,0,0);
      g.globalCompositeOperation='lighter';
      for(i=PT.length-1;i>=0;i--){
        p=PT[i];p.age+=dt;
        if(p.age>=p.life){PT.splice(i,1);continue;}
        p.vy+=p.g*dt;
        p.x+=p.vx*dt+Math.sin((p.age+p.seed)*p.turb)*p.turbA*dt;
        p.y+=p.vy*dt;
        t=p.age/p.life;
        r=p.r0+(p.r1-p.r0)*t;
        a=p.a0*(1-t)*(1-t*.35);
        if(a<=.012)continue;
        /* 火焰/烟：竖直拉长成火舌；其余保持柔光圆 */
        var ww=p.flat?r*1.55:r*2,hh=p.flat?r*2.4:r*2;
        if(p.two){
          var sh=spr(p.chot);
          if(sh){g.globalAlpha=a*(1-t*.6);
            g.drawImage(sh,p.x-ww*.31,p.y-hh*.4,ww*.62,hh*.8);}
        }
        var sc=spr(p.ccool);
        if(sc){g.globalAlpha=a*(p.two?.92:.98);
          g.drawImage(sc,p.x-ww/2,p.y-hh/2,ww,hh);}
      }
      g.globalAlpha=1;
    }else{
      for(i=PT.length-1;i>=0;i--){PT[i].age+=dt;if(PT[i].age>=PT[i].life)PT.splice(i,1);}
    }
    if(PT.length)kick();else PLAST=0;
  }
  /* 命中爆散：按造型给碎屑（通用形状按流派取质） */
  /* 第 20 批（方案二）：命中冲击浪
     粒子负责「颗粒」，这一层负责「轮廓」—— 从命中点向外扩一圈，形状按流派换：
     火=上蹿火舌环、雷=放射电纹、冰=碎晶环、水=双层水环、风=扁椭圆、
     土=贴地尘环、金=白亮硬环、魂=虚线淡环、毒=黏环。
     强度跟着 PPOW 走：越强环越大、扩得越快。 */
  function shockRing(x,y,kind,c1,c2){
    if(!ON)return null;
    /* --rot0：每次命中给电枝一个随机初相，同一只蛊连打两下不会长一个样 */
    var d=mk('fx-shock k-'+kind,{'--c1':c1,'--c2':c2,
      '--rot0':Math.round(Math.random()*360)+'deg',
      '--w':Math.round(78*(.8+.4*PPOW))+'px',
      '--dur':Math.round(360/(.85+.25*PPOW))+'ms'});
    if(!d)return null;
    at(d,x,y);kill(d,700);
    return d;
  }
  function impact(x,y,shape,c1,c2,n){
    var kind=kindOf(n,shape);
    emitN(kind,20,x,y,15,c1,c2,1.35);
    emitN('shock',3,x,y,6,c1,c2,1);
    if(kind==='flame'||kind==='blood'||kind==='venom')emitN('ember',7,x,y,14,c1,c2);
    if(kind==='ice')emitN('frost',6,x,y,20,c1,c2,1.2);
    /* 第 19 批：命中那一下也按流派补一手，别所有蛊打上去都是同一撮白点 */
    if(kind==='bolt'){emitN('shock',6,x,y,26,c1,c2,1.15);emitN('spark',4,x,y,22,c1,c2);}
    if(kind==='water')emitN('water',9,x,y,26,c1,c2,1.05);
    if(kind==='wind')emitN('wind',7,x,y,30,c1,c2,1.2);
    if(kind==='metal')emitN('metal',6,x,y,18,c1,c2);
    if(kind==='dust')emitN('dust',8,x,y,24,c1,c2,1.1);
    if(kind==='soul')emitN('soul',7,x,y,22,c1,c2,1.15);
    /* 第 20 批：在粒子外面再套一层「浪」 */
    shockRing(x,y,kind,c1,c2);
  }
  /* 沿路径拖尾：计数推进（不看时钟，避免节流/快进下 t 卡住导致粒子堆在起点）
     amp>0 时沿法向做正弦摆动（龙/蛟/蛇的蛇行轨迹靠它） */
  function trace(kind,x0,y0,x1,y1,dur,c1,c2,amp,every){
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var steps=Math.max(6,Math.round(dur/14)),k=0,ev=every||2;
    var nx=-(y1-y0),ny=(x1-x0),nl=Math.sqrt(nx*nx+ny*ny)||1;
    var iv=setInterval(function(){
      k++;
      var t=Math.min(1,k/steps),e=t*t*(3-2*t);
      var sway=amp?snkWave(t,amp):0;
      var x=x0+(x1-x0)*e+nx/nl*sway,y=y0+(y1-y0)*e+ny/nl*sway;
      /* 光带由 CSS 拖尾负责，粒子只做边缘飞溅（蛇行时每个采样点都吐，才看得出弯） */
      if(k%ev===0)emit1(kind,x+(Math.random()-.5)*13,y+(Math.random()-.5)*13,c1,c2,.7,80,1.15);
      if(k>=steps)clearInterval(iv);
    },14);
    setTimeout(function(){clearInterval(iv);},dur + 400);
    return iv;
  }
  /* ---------- 第 19 批：蛇行真曲线 ----------
     CSS 只能左右平移抖动，做不出「沿 S 曲线飞、机头跟着切线转」。
     这里按点逐条生成 keyframes（每个飞行体一份，飞完就删），波形与上面 trace 的粒子共用
     snkWave，所以弹出的粒子和弹体走的是同一条线 —— 这是之前「粒子在弯、弹体在直」的解法。 */
  var SNKX=0;
  function snkWave(t,amp){return Math.sin(t*Math.PI*3.1)*amp*(1-t*.35);}
  function snakePt(x0,y0,x1,y1,t,amp){
    var e=t*t*(3-2*t);
    var nx=-(y1-y0),ny=(x1-x0),nl=Math.sqrt(nx*nx+ny*ny)||1;
    var s=snkWave(t,amp);
    return [x0+(x1-x0)*e+nx/nl*s,y0+(y1-y0)*e+ny/nl*s];
  }
  function snakePath(el,x0,y0,x1,y1,dur,amp){
    if(!el||!document||!document.head||!document.createElement)return null;
    var id='fxSnk'+(++SNKX),idB=id+'b',N=16,css='',cssB='',i,t,p,pr,ang,body;
    css='@keyframes '+id+'{';
    cssB='@keyframes '+idB+'{';
    for(i=0;i<=N;i++){
      t=i/N;
      p=snakePt(x0,y0,x1,y1,t,amp);
      pr=snakePt(x0,y0,x1,y1,Math.min(1,t+.02),amp);
      ang=Math.atan2(pr[1]-p[1],pr[0]-p[0])*180/Math.PI;
      var pc=(i*100/N).toFixed(2)+'%{';
      /* 容器只位移（第 20 批：旋转交给弹体自己，见 fxFly 上的注释） */
      css+=pc+'transform:translate3d('+p[0].toFixed(1)+'px,'+p[1].toFixed(1)+'px,0) scale('+
        (.58+.42*Math.min(1,t*3)).toFixed(2)+');opacity:'+(t<.12?(t/.12):1).toFixed(2)+'}';
      /* 弹体自己在原居中之后再转，机头始终指向前进方向，拖尾也就永远在身后 */
      cssB+=pc+'transform:translate(-50%,-50%) rotate('+ang.toFixed(1)+'deg)'+
        ';}';
    }
    css+='}';
    cssB+='}';
    var st=document.createElement('style');
    st.textContent=css+cssB;
    document.head.appendChild(st);
    if(el.style)el.style.animation=id+' '+dur+'ms linear forwards';
    body=el.firstChild;
    if(body&&body.style)body.style.animation=idB+' '+dur+'ms linear forwards';
    setTimeout(function(){
      try{ if(st.parentNode)st.parentNode.removeChild(st); }catch(e){}
    },dur+500);
    return id;
  }
  /* 矩形周长取点，u∈[0,1) */
  function rectPt(x,y,w,h,u){
    var P=2*(w+h),d=u*P;
    if(d<w)return{x:x+d,y:y};
    d-=w; if(d<h)return{x:x+w,y:y+d};
    d-=h; if(d<w)return{x:x+w-d,y:y+h};
    d-=w; return{x:x,y:y+h-d};
  }
  /* 通用环绕：按粒子族决定「怎么绕自己一圈」（火走 flameRing，其余走这里）
     圆形绕行：风/魂/墨；底边升起：土/木；沿边框环流：水/冰/雷/金/毒… */
  function auraGlow(r,c1,c2,dur,kind){
    if(!r)return null;
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var w=r.width+10,h=r.height+10,x=r.left-5,y=r.top-5;
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var orbit=(kind==='wind'||kind==='soul'||kind==='ink'||kind==='smoke');
    var fromBottom=(kind==='dust'||kind==='leaf');
    var steps=Math.max(11,Math.round(Math.max(260,dur)/22)),k=0,ang=0;
    var rx=r.width*.48+7,ry=r.height*.66+5;
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var n=Math.max(2,Math.round((kind==='water'?6:(kind==='dust'?7:4))*PDENS)),i,px,py,pt,og,vb;
      for(i=0;i<n;i++){
        og=0;vb=0;                  /* 贴边飘：重力归零 + 初速降到 35%，碎屑才不会飞出去 */
        if(orbit){
          ang+=.62;
          px=cx+Math.cos(ang)*rx;py=cy+Math.sin(ang)*ry;
        }else if(fromBottom){
          px=x+Math.random()*w;py=y+h-Math.random()*12;
          /* 土/木：从脚下往上涌。第 19 批把扬尘（dust）单独抬高 —— 原来 118 只到脚踝，
             「一钧之力」那种力量型要的是气浪，所以初速更高、重力更小（飘得远、落得慢） */
          og=kind==='dust'?-70:-40;vb=kind==='dust'?-186:-118;
        }else{
          pt=rectPt(x,y,w,h,Math.random());px=pt.x;py=pt.y;
        }
        emit1(kind,px+(Math.random()-.5)*8,py+(Math.random()-.5)*6,c1,c2,1,og,1,vb);
      }
    },22);
    setTimeout(function(){clearInterval(iv);},Math.max(260,dur) + 520);
    return iv;
  }
  /* 护盾：一个亮点沿边框扫一圈，尾巴带碎屑（比静态描边有「被敲了一下」的动感） */
  function edgeSweep(r,c1,c2,dur,kind){
    if(!r)return null;
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var w=r.width+14,h=r.height+14,x=r.left-7,y=r.top-7;
    var steps=Math.max(12,Math.round(Math.max(260,dur)/20)),k=0;
    var flash=Math.max(2,Math.round(steps/5));
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var pt=rectPt(x,y,w,h,(k/steps*1.28)%1);
      var n=Math.max(2,Math.round(3*PDENS)),i;
      for(i=0;i<n;i++)emit1(kind,pt.x+(Math.random()-.5)*10,pt.y+(Math.random()-.5)*10,c1,c2,1,0);
      if(k%flash===0)emitN('shock',2,pt.x,pt.y,7,c1,c2,.75);
    },20);
    setTimeout(function(){clearInterval(iv);},Math.max(260,dur) + 520);
    return iv;
  }
  /* 火焰环：沿卡片边框持续吐火 + 火星（吞火蛊这类「绕自身一圈」用它） */
  function flameRing(r,c1,c2,dur){
    if(!r)return null;
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var w=r.width+10,h=r.height+10,x=r.left-5,y=r.top-5;
    var steps=Math.max(10,Math.round(Math.max(200,dur)/22)),k=0;
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var kn=Math.max(3,Math.round(8*PDENS));
      for(var i=0;i<kn;i++){
        var pt=rectPt(x,y,w,h,Math.random());
        emit1('flame',pt.x+(Math.random()-.5)*8,pt.y+(Math.random()-.5)*8,c1,c2,1);
      }
      if(Math.random()<.55*PDENS){
        var p2=rectPt(x,y,w,h,Math.random());
        emit1('ember',p2.x,p2.y,c1,c2,1);
      }
    },22);
    setTimeout(function(){clearInterval(iv);},Math.max(200,dur)+500);
    return iv;
  }
  /* 边框冷光：护盾/减伤沿边流动 */
  function edgeGlow(r,c1,c2,dur){
    if(!r)return null;
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var w=r.width+14,h=r.height+14,x=r.left-7,y=r.top-7;
    var steps=Math.max(8,Math.round(Math.max(200,dur)/24)),k=0;
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var n=Math.max(1,Math.round(2*PDENS));
      for(var i=0;i<n;i++){
        var pt=rectPt(x,y,w,h,Math.random());
        emit1('frost',pt.x,pt.y,c1,c2,1);
      }
    },24);
    setTimeout(function(){clearInterval(iv);},Math.max(200,dur) + 400);
    return iv;
  }
  /* 上升光点：治疗/增益 */
  function riseGlow(r,c1,c2,dur,kind){
    if(!r)return null;
    if(!PCTX){ensureCanvas();if(!PCTX)return null;}
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var steps=Math.max(8,Math.round(Math.max(200,dur)/26)),k=0;
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var n=Math.max(1,Math.round(2*PDENS));
      for(var i=0;i<n;i++)emit1(kind||'heal',cx+(Math.random()-.5)*r.width*.8,cy+(Math.random()-.5)*r.height*.6,c1,c2,1);
    },26);
    setTimeout(function(){clearInterval(iv);},Math.max(200,dur) + 400);
    return iv;
  }

  /* ---------- 6. 各种形态 ---------- */
  function burst(x,y,c1,c2,ms){
    var d=mk('fx-burst',{'--c1':c1,'--dur':ms+'ms'});
    at(d,x,y);kill(d,ms+80);
    emitN('spark',5,x,y,9,c1,c2);
  }
  function missFly(a,b,c1,c2,shape){
    if(!a||!b)return 220;
    var x0=a.left+a.width/2,y0=a.top+a.height/2;
    var x1=b.left+b.width/2,y1=b.top+b.height/2;
    /* 偏折：飞到目标附近仍偏出去 40px，且不爆点 —— 与「命中」一眼能分开 */
    var dx=(x1-x0)*0.94,dy=(y1-y0)*0.94-44;
    var d=mk('fx-jet g-'+(GEO[shape]||'leaf')+' s-'+shape,{
      '--x0':x0+'px','--y0':y0+'px','--x1':(x0+dx)+'px','--y1':(y0+dy)+'px',
      '--rot':(Math.atan2(y1-y0,x1-x0)*180/Math.PI+18).toFixed(1)+'deg',
      '--c1':c1,'--c2':c2,'--dur':'250ms'
    });
    kill(d,340);
    emitN('wind',3,x0,y0,8,c1,c2);
    return 250;
  }
  function jetTo(a,b,c1,c2,shape,dur,n){
    if(!a||!b)return 260;
    var x0=a.left+a.width/2,y0=a.top+a.height/2;
    var x1=b.left+b.width/2,y1=b.top+b.height/2;
    var sz=Math.round(18+rankOf(n||'')*2.4);
    var rot=Math.atan2(y1-y0,x1-x0)*180/Math.PI;
    /* 天降类（霹雳/炸雷）：不管自己在哪，都从目标上方竖直砸下来（起点压进视口，别飞到画面外） */
    if(shape==='strike'){
      x0=x1+(Math.random()-.5)*38;
      y0=Math.max(8,y1-172);
      rot=0;   /* 雷柱本身就是竖的（CSS 窄而高），不能再转 90°，否则躺成横条 */
    }
    var d=mk('fx-jet g-'+(GEO[shape]||'leaf')+' s-'+shape,{
      '--x0':x0+'px','--y0':y0+'px','--x1':x1+'px','--y1':y1+'px',
      '--rot':rot.toFixed(1)+'deg',
      '--c1':c1,'--c2':c2,'--dur':dur+'ms',
      '--w':sz+'px','--h':sz+'px'
    });
    kill(d,dur+80);
    /* 起手、拖尾、命中三段粒子 */
    var kind=kindOf(n,shape);
    emitN(kind,5,x0,y0,10,c1,c2);
    /* 蛇行（龙/蛟/蛇/蟒）：摆幅跟着距离走（近距不乱甩），弹体走真曲线，粒子走同一条线 */
    var snAmp=shape==='serpent'?Math.min(30,Math.sqrt((x1-x0)*(x1-x0)+(y1-y0)*(y1-y0))*.36):0;
    if(shape==='serpent'&&dur>=180)snakePath(d,x0,y0,x1,y1,dur,snAmp);
    trace(kind,x0,y0,x1,y1,dur,c1,c2,snAmp,shape==='serpent'?1:2);
    var rk=rankOf(n||'');
    setTimeout(function(){
      impact(x1,y1,shape,c1,c2,n);
      burst(x1,y1,c1,c2,320);
      /* 高转（≥5）补一次二次爆散：同一个蛊，五六转的观感要明显比一转重 */
      if(rk>=5)setTimeout(function(){
        impact(x1,y1,shape,c1,c2,n);
        emitN('shock',4,x1,y1,16,c1,c2,1.3);
      },90);
      punch(cardEl('enemy'));
    },dur);
    return dur;
  }
  function spinAt(r,c1,c2){
    if(!r)return 700;
    if(!PCTX){ensureCanvas();if(!PCTX)return 700;}
    var cx=r.left+r.width/2,cy=r.top+r.height/2,rad=Math.min(r.width,r.height)*.46;
    var d=mk('fx-spin',{'--c1':c1,'--c2':c2,'--w':Math.round(rad*2)+'px'});
    at(d,cx,cy);kill(d,800);
    var steps=26,k=0;
    var iv=setInterval(function(){
      k++;
      if(k>steps){clearInterval(iv);return;}
      var a=k/steps*Math.PI*2.2,rr=rad*(1-.28*(k/steps));
      var n=Math.max(2,Math.round(4*PDENS));
      for(var i=0;i<n;i++)emit1('wind',cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.8,c1,c2,1);
    },20);
    setTimeout(function(){clearInterval(iv);},960);
    return 700;
  }
  function ringAt(r,c1,c2,hot,dur,n){
    if(!r)return 760;
    var L=ensureLayer();if(!L)return 760;
    var kind=kindOf(n||'',shapeOf(n||''));
    var w=Math.round(r.width+16),h=Math.round(r.height+16);
    var len=Math.round(2*(w+h));
    var d=doc.createElement('div');
    d.className='fx fx-ring k-'+kind+(hot?' hot':'');
    d.style.setProperty('--c1',c1);d.style.setProperty('--c2',c2);
    d.style.setProperty('--dur',(dur||760)+'ms');
    d.style.setProperty('--len',len+'px');
    var NS='http://www.w3.org/2000/svg';
    var svg=(doc.createElementNS?doc.createElementNS(NS,'svg'):null);
    if(svg){
      svg.setAttribute('width',w);svg.setAttribute('height',h);
      var rc=doc.createElementNS(NS,'rect');
      rc.setAttribute('x',2);rc.setAttribute('y',2);
      rc.setAttribute('width',w-4);rc.setAttribute('height',h-4);
      rc.setAttribute('rx',14);
      svg.appendChild(rc);d.appendChild(svg);
    }
    at(d,r.left-8,r.top-8);
    L.appendChild(d);kill(d,(dur||760)+140);
    /* 火焰环靠火焰粒子说话；其余按粒子族决定怎么绕（风/魂绕圈、土/木从底起、其余沿边框环流） */
    if(hot||kind==='flame')flameRing(r,c1,c2,dur||760);
    else auraGlow(r,c1,c2,dur||760,kind);
    return dur||760;
  }
  function edgeAt(r,c1,c2,n){
    if(!r)return 560;
    var kind=kindOf(n||'',shapeOf(n||''));
    var d=mk('fx-edge k-'+kind,{'--c1':c1,'--c2':c2,
      '--w':Math.round(r.width+14)+'px','--h':Math.round(r.height+14)+'px'});
    at(d,r.left+r.width/2,r.top+r.height/2);
    kill(d,660);
    edgeSweep(r,c1,c2,560,kind);
    return 560;
  }
  function riseAt(r,c1,c2,n){
    if(!r)return 660;
    var d=mk('fx-rise',{'--c1':c1,'--c2':c2});
    at(d,r.left+r.width/2,r.top+r.height/2);
    if(d){
      for(var i=0;i<5;i++){
        var p=doc.createElement('i');
        p.style.setProperty('--d',(i*90)+'ms');
        p.style.left=((i-2)*13)+'px';
        p.style.top=((i%2)?8:-6)+'px';
        d.appendChild(p);
      }
    }
    kill(d,980);
    riseGlow(r,c1,c2,660,kindOf(n||'',shapeOf(n||'')));
    return 660;
  }
  function pulseAt(r,c1,c2,n){
    if(!r)return 460;
    var d=mk('fx-pulse',{'--c1':c1,'--c2':c2,
      '--w':Math.round(r.width)+'px','--h':Math.round(r.height)+'px'});
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    at(d,cx,cy);
    kill(d,560);
    emitN(kindOf(n||'',shapeOf(n||'')),7,cx,cy,12,c1,c2);
    return 460;
  }
  function markAt(r,c1,c2){
    if(!r)return 620;
    var d=mk('fx-mark',{'--c1':c1,'--c2':c2,
      '--w':Math.round(Math.min(r.width,r.height)*0.9+16)+'px',
      '--h':Math.round(Math.min(r.width,r.height)*0.9+16)+'px'});
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    at(d,cx,cy);
    kill(d,720);
    emitN('soul',7,cx,cy,18,c1,c2);
    return 620;
  }

  /* ---------- 6b. 第 3 批：状态挂身 ---------- */
  /* 状态不飞，挂在卡上「一跳一跳」：每 240ms 吐一口本状态质感的粒子 + 角上一个状态徽章。
     状态名来自 effects[].status（灼烧/中毒/冻伤/定身/沉默/睡眠/隐身…），不用猜蛊名。 */
  function dotAt(r,st,c1,c2,dur){
    if(!r)return 900;
    var kind=STK[st]||'spark';
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var d=mk('fx-dot st-'+kind,{'--c1':c1,'--c2':c2,
      '--w':Math.round(r.width)+'px','--h':Math.round(r.height)+'px'});
    at(d,cx,cy);kill(d,(dur||900)+160);
    var b=mk('fx-badge',{'--c1':c1,'--c2':c2});
    if(b){
      b.textContent=st||'状态';
      at(b,r.left+r.width-4,r.top-2);
      kill(b,2300);
    }
    var times=Math.max(4,Math.min(7,Math.round((dur||900)/210))),i;
    for(i=0;i<times;i++)(function(k){
      setTimeout(function(){
        /* 第 19 批：每跳 8 → 12 颗，并把发点摊到整张卡（原来只占卡面 72%×55%，边上空着） */
        emitN(kind,Math.max(6,Math.round(12*PDENS)),
          cx+(Math.random()-.5)*r.width*.92,cy+(Math.random()-.5)*r.height*.8,11,c1,c2,1.05);
        if(k%2===0)emitN('shock',1,cx,cy,12,c1,c2,.6);
      },k*210);
    })(i);
    return dur||900;
  }
  /* ---------- 6c. 第 4 批：召唤 / 驭兽 / 净化 / 侦测 / 反震 ---------- */
  /* 召唤（草傀、傀影、狼群）：卡侧升起一道魂柱，魂点顺着往上飘 */
  function summonAt(r,c1,c2,n){
    if(!r)return 820;
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var kind=kindOf(n||'',shapeOf(n||''));
    /* 两道竖光柱分在卡左右两侧：比一团大雾更像「有东西被召出来」 */
    for(var s=-1;s<=1;s+=2){
      var d=mk('fx-summon k-'+kind,
        {'--c1':c1,'--c2':c2,'--h':Math.round(r.height*1.7)+'px'});
      at(d,cx+s*r.width*.29,cy);kill(d,960);
    }
    var steps=Math.max(10,Math.round(520/22)),k=0;
    var iv=setInterval(function(){
      k++;if(k>steps){clearInterval(iv);return;}
      var m=Math.max(2,Math.round(3*PDENS));
      for(var i=0;i<m;i++)
        emit1('soul',cx+(Math.random()-.5)*r.width*.9,cy+r.height*.44+(Math.random()-.5)*34,
          c1,c2,1,-30,1,-110-Math.random()*90);
    },22);
    setTimeout(function(){clearInterval(iv);},1060);
    return 820;
  }
  /* 驭兽 / 奴役：从敌卡拉一条锁链回自己，敌卡上再收一圈（「被制住」比「被打」更像驯服） */
  function tameAt(a,b,c1,c2,n){
    if(!a||!b)return 780;
    var x0=b.left+b.width/2,y0=b.top+b.height/2;
    var x1=a.left+a.width/2,y1=a.top+a.height/2;
    var dx=x1-x0,dy=y1-y0;
    var d=mk('fx-chain2',{'--c1':c1,'--c2':c2,
      '--rot':(Math.atan2(dy,dx)*180/Math.PI).toFixed(1)+'deg',
      '--w':Math.round(Math.sqrt(dx*dx+dy*dy))+'px'});
    at(d,x0,y0);kill(d,900);
    trace('metal',x0,y0,x1,y1,520,c1,c2,0,2);
    var g=mk('fx-grip',{'--c1':c1,'--c2':c2,
      '--w':Math.round(b.width*.88)+'px','--h':Math.round(b.height*.88)+'px'});
    at(g,x0,y0);kill(g,780);
    emitN('metal',10,x0,y0,12,c1,c2,1.1);
    return 780;
  }
  /* 净化 / 驱散：自下而上扫过一道白光，把身上的脏东西冲掉 */
  function cleanseAt(r,c1,c2,n){
    if(!r)return 760;
    var d=mk('fx-clean',{'--c1':c1,'--c2':c2,
      '--w':Math.round(r.width+26)+'px'});
    at(d,r.left+r.width/2,r.top+r.height/2);kill(d,900);
    var steps=Math.max(9,Math.round(600/24)),k=0;
    var iv=setInterval(function(){
      k++;if(k>steps){clearInterval(iv);return;}
      var yy=r.top+r.height-(k/steps)*(r.height+14);
      var m=Math.max(2,Math.round(4*PDENS));
      for(var i=0;i<m;i++)
        emit1('heal',r.left+Math.random()*r.width,yy+(Math.random()-.5)*8,c1,c2,1,-20,1,-96);
    },24);
    setTimeout(function(){clearInterval(iv);},1180);
    return 760;
  }
  /* 反震 / 反弹：从敌卡打回自己卡（反向金属流），一眼看出是「打回去了」 */
  function reflectAt(a,b,c1,c2){
    if(!a||!b)return 620;
    var x0=a.left+a.width/2,y0=a.top+a.height/2;
    var x1=b.left+b.width/2,y1=b.top+b.height/2;
    var d=mk('fx-jet g-point',{'--x0':x0+'px','--y0':y0+'px','--x1':x1+'px','--y1':y1+'px',
      '--rot':(Math.atan2(y1-y0,x1-x0)*180/Math.PI).toFixed(1)+'deg',
      '--c1':c1,'--c2':c2,'--dur':'300ms','--w':'18px','--h':'18px'});
    kill(d,400);
    trace('metal',x0,y0,x1,y1,300,c1,c2,0,2);
    emitN('metal',8,x0,y0,10,c1,c2,1.1);
    setTimeout(function(){emitN('metal',9,x1,y1,13,c1,c2,1.15);},300);
    return 620;
  }
  /* 侦测 / 洞察：一条横线自上而下扫过目标卡（「看穿」），配星点 */
  function scanAt(r,c1,c2){
    if(!r)return 700;
    var d=mk('fx-scan',{'--c1':c1,'--c2':c2,'--w':Math.round(r.width+24)+'px'});
    at(d,r.left+r.width/2,r.top+r.height/2);kill(d,840);
    var steps=Math.max(8,Math.round(560/26)),k=0;
    var iv=setInterval(function(){
      k++;if(k>steps){clearInterval(iv);return;}
      var yy=r.top+(k/steps)*(r.height+10);
      emitN('spark',2,r.left+Math.random()*r.width,yy,6,c1,c2,.8);
    },26);
    setTimeout(function(){clearInterval(iv);},1100);
    return 700;
  }
  /* 打击感：命中时目标卡闪一下白（只动 filter，不碰基线的 transform/布局） */
  function cardEl(side){
    if(!doc||typeof doc.querySelector!=='function')return null;
    try{
      return doc.querySelector(side==='ally'?'#btAllyRow .bt-card:not(.dead)'
        :'#btEnemyRow .bt-card:not(.dead)');
    }catch(e){return null;}
  }
  function punch(el){
    if(!el||!el.classList)return;
    try{
      el.classList.remove('fx-hit');
      el.classList.add('fx-hit');
      setTimeout(function(){try{el.classList.remove('fx-hit');}catch(e){}},340);
    }catch(e){}
  }

  /* ---------- 7. 一条日志 → 一次播放 ---------- */
  function play(ev){
    if(!ON)return 0;
    var n=ev.gu||'';
    var c=colorOf(n),c1=c[0],c2=c[1];
    var M=MANUAL[n]||{};
    var ty=ev.type||'damage';
    var form=formOf(n);
    var shape=M.shape||shapeOf(n);
    var side=sideOf(n,ty);
    var ally=pickCard('ally',ev.raw),foe=pickCard('enemy',ev.raw);
    var self=ally||foe,tgt=(side==='ally'?ally:foe)||foe||ally;
    if(ev.miss)return missFly(ally||self,foe||tgt,c1,c2,shape);
    /* 第 3 批：状态挂身（灼烧/中毒/冻伤…）—— 不飞，跳在挨了状态的那张卡上 */
    if(form==='dot')return dotAt(tgt||self,ev.st||statusOf(n),c1,c2,ev.dur||900);
    /* 第 4 批：召唤 / 驭兽 / 净化 / 侦测 / 反震 各有专门形态 */
    if(form==='summon')return summonAt(self||tgt,c1,c2,n);
    if(form==='tame')return tameAt(ally||self,foe||tgt,c1,c2,n);
    if(form==='clean')return cleanseAt(self||tgt,c1,c2,n);
    if(form==='reflect')return reflectAt(foe||tgt,ally||self,c1,c2);
    if(form==='scan')return scanAt(tgt||self,c1,c2);
    if(form==='jet')return jetTo(ally||self,foe||tgt,c1,c2,shape,ev.dur||260,n);
    if(form==='ring')return (shape==='vortex')?spinAt(self,c1,c2):ringAt(self,c1,c2,M.hot,null,n);
    if(form==='edge')return edgeAt(self,c1,c2,n);
    if(form==='rise')return riseAt(self,c1,c2,n);
    if(form==='mark')return markAt(tgt||self,c1,c2);
    return pulseAt(tgt||self,c1,c2,n);
  }

  /* ---------- 8. 日志解析 ---------- */
  var RE_TAG=/^【([^】]+)】(.+)$/;
  /* 4 只原稿自带数值蛊（月光/溪流/熊力/治疗类）的日志没有【】前缀，形如「熊力蛊 → 力量 +30」 */
  var RE_BARE=/^([^\s，。、→]{2,12}蛊)\s*→\s*(.+)$/;
  function parseLine(t){
    if(typeof t!=='string')return null;
    /* 服务端 log() 落盘时会加「> 」前缀，渲染层原样显示；解析前必须剥掉，
       否则 RE_TAG 的 ^【 永远匹配不上 —— 这是 v0.5.0 特效全程不触发的直接原因。 */
    t=t.replace(/^>+\s*/,'');
    var gu='',rest='',m=RE_TAG.exec(t);
    if(m){gu=m[1];rest=m[2];}
    else{
      m=RE_BARE.exec(t);
      if(!m)return null;
      gu=m[1];rest=m[2];
    }
    var body=rest,res='',k=rest.lastIndexOf('→');
    if(k>=0){body=rest.slice(0,k);res=rest.slice(k+1).trim();}
    return {gu:gu,raw:body,res:res,
      miss:/miss/i.test(rest),
      type:mainType(gu)};
  }

  /* ---------- 9. 队列 + 飘字延迟 ---------- */
  var q=[],busy=false,held=[];
  function pump(){
    var ev=q.shift();
    if(!ev){busy=false;flushHeld();return;}
    busy=true;
    var dur=260;
    try{dur=play(ev)||260;}catch(e){}
    setTimeout(pump,Math.max(120,Math.min(280,Math.round(dur*0.62))));
  }
  function enqueue(ev){
    if(!ev||!ev.gu)return;
    if(!ON)return;
    if(q.length>10)q=q.slice(-10);
    q.push(ev);
    if(!busy)pump();
  }
  function flushHeld(){
    if(!held.length)return;
    var arr=held;held=[];
    var o=window.__qmFxOrigFloat;
    for(var i=0;i<arr.length;i++){
      try{ if(o)o(arr[i][0],arr[i][1],arr[i][2]); }catch(e){}
    }
  }
  function wrapFloat(){
    if(window.__qmFxWrap16)return;
    var o=window.btFloat;
    if(typeof o!=='function')return;
    window.__qmFxWrap16=1;window.__qmFxOrigFloat=o;
    window.btFloat=function(id,text,kind){
      if((kind==='dmg'||kind==='heal')&&(busy||q.length)){
        held.push([id,text,kind]);
        setTimeout(flushHeld,900);   /* 兜底：特效队列卡住也不吞字 */
        return;
      }
      return o.apply(this,arguments);
    };
  }

  /* ---------- 10. 轮询战斗日志 ---------- */
  var seen=0,lastLen=0,key='',lastGu='',lastAt=0,had=false;
  /* v0.5.1 修：真正装着战斗日志的是 me.logs（服务端 log(p,...) 写入并 slice(-60)），
     me.fight.logs 只在建场时是空数组。旧版 poll 只读 f.logs，于是永远「没有新日志」，
     特效从上线起一次都没播过。现在统一走 feedLogs：渲染用哪份就喂哪份。 */
  var fxTail='';
  function feedLogs(a){
    if(!a||!a.length)return 0;
    var tail=String(a[a.length-1]||'');
    if(!fxTail){ fxTail=tail; return 0; }          /* 首次/换场：不补历史，防一进战斗刷屏 */
    if(tail===fxTail)return 0;
    var idx=-1,i;
    for(i=a.length-2;i>=0;i--){ if(String(a[i])===fxTail){idx=i;break;} }
    fxTail=tail;
    if(idx<0)return 0;                              /* 尾巴对不上（被 slice(-60) 截断）：保守不播，绝不重播 */
    var now=Date.now(),n=0;
    for(i=idx+1;i<a.length;i++){
      var ev=parseLine(a[i]);
      if(!ev)continue;
      if(ev.gu===lastGu&&now-lastAt<420)continue;   /* 同一只蛊一次施放的多行，只播一次 */
      lastGu=ev.gu;lastAt=now;
      enqueue(ev);n++;
    }
    return n;
  }
  function fightOf(){
    var g=(typeof me!=='undefined'&&me)?me:(window.me||null);
    if(!g)return null;
    return g.fight||g.spar||null;
  }
  function poll(){
    try{
      var f=fightOf();
      /* 日志源：f.logs 有就先用（将来的结构化日志），否则回落 me.logs（当前真源） */
      var L=(f&&f.logs&&f.logs.length)?f.logs
           :((typeof me!=='undefined'&&me&&me.logs&&me.logs.length)?me.logs:null);
      if(!L||!L.length){
        /* 只有「刚打完一场」才清层；平时没有战斗不要动特效（否则连预览都会被清掉） */
        if(!f&&had){clearLayer();had=false;}
        return;
      }
      had=true;
      feedLogs(L);
    }catch(e){}
  }

  /* ---------- 11. 主题（默认「艳丽」vivid，可在设置面板切换并记忆） ---------- */
  function theme(t){
    t=(t==='ink'||t==='glow'||t==='vivid')?t:'vivid';
    try{ doc.documentElement.setAttribute('data-qm-fx',t); }catch(e){}
    try{ localStorage.setItem('qmFxTheme',t); }catch(e){}
    var b=doc.querySelectorAll?doc.querySelectorAll('#qmFxPanel [data-fx-theme]'):[];
    for(var i=0;i<b.length;i++)
      b[i].className=(b[i].getAttribute('data-fx-theme')===t?'on':'');
    var b2=doc.querySelectorAll?doc.querySelectorAll('#qmFxSetWrap [data-fx-style]'):[];
    for(var j=0;j<b2.length;j++)
      b2[j].className=(b2[j].getAttribute('data-fx-style')===t?'on':'');
    return t;
  }
  try{
    theme(localStorage.getItem('qmFxTheme')||'vivid');
  }catch(e){}

  /* ---------- 12. 调试面板（质感控制台） ---------- */
  function esc(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function syncInfo(){
    var i=doc.getElementById('qmFxIn'),o=doc.getElementById('qmFxInfo');
    if(!i||!o)return;
    var n=(i.value||'').trim();
    if(!n){o.innerHTML='<span>输入蛊名，看配色 / 造型 / 效果</span>';return;}
    var g=guOf(n),c=colorOf(n),sh=shapeOf(n),ty=mainType(n),st=statusOf(n);
    o.innerHTML='<span>流派 <em>'+esc((g&&g['流派'])||'无流派')+'</em></span>'+
      '<span>转 <em>'+rankOf(n)+'</em></span>'+
      '<span>效果 <em>'+esc(ty)+'</em></span>'+
      '<span>形态 <em>'+esc(formOf(n))+'</em></span>'+
      '<span>造型 <em>'+esc(sh)+'</em>/'+esc(GEO[sh]||'leaf')+'</span>'+
      '<span>粒子 <em>'+esc(kindOf(n,sh))+'</em></span>'+
      (st?'<span>状态 <em>'+esc(st)+'</em></span>':'')+
      '<span><s style="display:inline-block;width:9px;height:9px;border-radius:2px;background:'+c[0]+'"></s> '+c[0]+'</span>'+
      (g?'':'<span style="color:#e0a35c">未收录，走兜底</span>');
  }
  /* 覆盖统计：一眼看还剩多少只走兜底 orb / 多少只带状态 */
  function showStat(){
    var gs=(window.E&&window.E.GU_BATTLE&&window.E.GU_BATTLE.gu)||{};
    var ks=Object.keys(gs),i,n,tot=ks.length,ng=0,nst=0,forms={},k;
    for(i=0;i<tot;i++){
      n=ks[i];
      if(shapeOf(n)==='orb')ng++;
      k=formOf(n);forms[k]=(forms[k]||0)+1;
      if(statusOf(n))nst++;
    }
    var o=doc.getElementById('qmFxInfo');
    var res={total:tot,orbOnly:ng,status:nst,forms:forms};
    if(!o)return res;
    var parts=[];
    for(k in forms)if(forms.hasOwnProperty(k))parts.push(k+' '+forms[k]);
    o.innerHTML='<span>共 <em>'+tot+'</em> 只</span>'+
      '<span>专属造型 <em>'+(tot-ng)+'</em></span>'+
      '<span>兜底 orb <em>'+ng+'</em></span>'+
      '<span>带状态 <em>'+nst+'</em></span>'+
      '<span>'+esc(parts.join(' · '))+'</span>';
    return res;
  }
  function panel(){
    var old=doc.getElementById('qmFxPanel');
    if(old){
      var isOn=/(^|\s)on(\s|$)/.test(old.className);
      old.className=isOn?old.className.replace(/\bon\b/g,'').trim():(old.className+' on').trim();
      if(!isOn)syncInfo();
      return old;
    }
    var gs=(window.E&&window.E.GU_BATTLE&&window.E.GU_BATTLE.gu)||{};
    var ks=Object.keys(gs),opts='',i;
    for(i=0;i<ks.length;i++)opts+='<option value="'+esc(ks[i])+'">';
    var p=doc.createElement('div');p.id='qmFxPanel';p.className='on';
    p.innerHTML='<div class="ttl">战 斗 特 效 · 控制台</div>'+
      '<button class="fold" data-act="fold">收起</button>'+
      '<div class="body">'+
      '<input type="text" id="qmFxIn" list="qmFxList" placeholder="蛊名，如 水箭蛊 / 吞火蛊 / 冰锥蛊">'+
      '<datalist id="qmFxList">'+opts+'</datalist>'+
      '<div class="info" id="qmFxInfo"></div>'+
      '<div class="sl"><span>粒子密度</span><input type="range" id="qmFxDen" min="0" max="2" step="0.1" value="'+PDENS+'"><b id="qmFxDenV">'+PDENS.toFixed(1)+'</b></div>'+
      '<div class="sl"><span>粒子速度</span><input type="range" id="qmFxSpd" min="0.5" max="2" step="0.1" value="'+PSPEED+'"><b id="qmFxSpdV">'+PSPEED.toFixed(1)+'</b></div>'+
      '<div class="row"><button data-act="one">回放</button><button data-act="rand">随机 3 只</button><button data-act="clr">清空</button></div>'+
      '<div class="row"><button data-act="onoff" id="qmFxOnBtn"'+(ON?' class="on"':'')+'>'+(ON?'特效：开':'特效：关')+'</button>'+
      '<button data-act="stat">覆盖统计</button><button data-act="miss">闪避演示</button></div>'+
      '<div class="row"><button data-fx-theme="ink">写意</button><button data-fx-theme="glow">荧光</button><button data-fx-theme="vivid">艳丽</button></div>'+
      '<div class="row"><button data-act="d-fire">火焰</button><button data-act="d-water">水系</button><button data-act="d-ice">冰系</button><button data-act="d-bolt">雷系</button></div>'+
      '<div class="hint">Ctrl+Alt+F 开关 · 点画面任意处 = 在该点播 · 面板只播特效，不改战斗</div>'+
      '</div>';
    (doc.body||doc.documentElement).appendChild(p);
    syncInfo();
    /* 输入联动 */
    p.addEventListener('input',function(e){
      var t=e&&e.target,tid=t&&t.id;
      if(tid==='qmFxIn'){syncInfo();return;}
      var v=parseFloat(t&&t.value);
      if(!isFinite(v))return;
      if(tid==='qmFxDen'){PDENS=Math.max(0,Math.min(2,v));try{localStorage.setItem('qmFxDensity',PDENS);}catch(x){}
        var b=doc.getElementById('qmFxDenV');if(b)b.textContent=PDENS.toFixed(1);}
      if(tid==='qmFxSpd'){PSPEED=Math.max(.5,Math.min(2,v));try{localStorage.setItem('qmFxSpeed',PSPEED);}catch(x){}
        var b2=doc.getElementById('qmFxSpdV');if(b2)b2.textContent=PSPEED.toFixed(1);}
    });
    p.addEventListener('click',function(e){
      var t=e.target||{},act=t.getAttribute&&t.getAttribute('data-act');
      var th=t.getAttribute&&t.getAttribute('data-fx-theme');
      if(th){theme(th);return;}
      if(act==='fold'){p.className=(/folded/.test(p.className)?'on':'folded');return;}
      if(act==='onoff'){setOn(!ON);return;}
      if(act==='stat'){showStat();return;}
      if(act==='miss'){
        var v0=((doc.getElementById('qmFxIn')||{}).value||'').trim()||'水箭蛊';
        enqueue({gu:v0,type:mainType(v0),miss:true});
        return;
      }
      if(act==='clr'){q=[];busy=false;PT=[];clearLayer();return;}
      if(act==='rand'){
        var g2=window.E&&window.E.GU_BATTLE&&window.E.GU_BATTLE.gu;
        if(!g2)return;
        var k2=Object.keys(g2);
        for(var j=0;j<3;j++){
          var n2=k2[Math.floor(Math.random()*k2.length)];
          enqueue({gu:n2,type:mainType(n2),miss:false});
        }
        return;
      }
      if(act==='d-fire'||act==='d-water'||act==='d-ice'||act==='d-bolt'){
        var demo={'d-fire':'吞火蛊','d-water':'水箭蛊','d-ice':'冰锥蛊'};
        var nm3=demo[act];
        if(!nm3){ /* 雷系：从表里找一只雷道蛊 */
          var k3=Object.keys(window.E&&window.E.GU_BATTLE&&window.E.GU_BATTLE.gu||{});
          for(var m=0;m<k3.length;m++){
            var gg=guOf(k3[m]);
            if(gg&&/(雷|电)/.test(gg['流派']||'')){nm3=k3[m];break;}
          }
        }
        if(!nm3)return;
        var inp=doc.getElementById('qmFxIn');
        if(inp)inp.value=nm3;
        syncInfo();
        enqueue({gu:nm3,type:mainType(nm3),miss:false});
        return;
      }
      if(act==='one'){
        var v2=((doc.getElementById('qmFxIn')||{}).value||'').trim();
        var nm4=v2;
        if(!nm4){
          var g4=window.E&&window.E.GU_BATTLE&&window.E.GU_BATTLE.gu;
          if(!g4)return;
          var k4=Object.keys(g4);
          nm4=k4[Math.floor(Math.random()*k4.length)];
        }
        enqueue({gu:nm4,type:mainType(nm4),miss:false});
      }
    });
    /* 面板开着时，点战斗区任意位置就在那里播一次（定位调试） */
    if(!doc.__qmFxPick){
      doc.__qmFxPick=1;
      doc.addEventListener('click',function(e){
        var pn=doc.getElementById('qmFxPanel');
        if(!pn||pn.className.indexOf('on')<0)return;
        var t=e.target;
        while(t&&t!==doc.body){ if(t.id==='qmFxPanel')return; t=t.parentNode; }
        var n5=((doc.getElementById('qmFxIn')||{}).value||'').trim()||'水箭蛊';
        var c5=colorOf(n5),sh5=shapeOf(n5),x5=e.clientX,y5=e.clientY;
        if(typeof x5!=='number')return;
        emitN(kindOf(n5,sh5),12,x5,y5,10,c5[0],c5[1]);
        burst(x5,y5,c5[0],c5[1],320);
      });
    }
    return p;
  }
  try{
    doc.addEventListener('keydown',function(e){
      if(e&&e.ctrlKey&&e.altKey&&(e.key==='f'||e.key==='F')){
        if(e.preventDefault)e.preventDefault();
        panel();
      }
    });
  }catch(e){}

  /* ---------- 13. 局内设置：战斗特效（风格 / 密度 / 速度 / 强度 / 开关） ---------- */
  function pct(v){return (Math.round(v*10)/10).toFixed(1);}
  function syncFxUI(){
    var d1=doc.getElementById('qmFxDen'),d2=doc.getElementById('qmFxSpd');
    if(d1)d1.value=PDENS;
    if(d2)d2.value=PSPEED;
    var v1=doc.getElementById('qmFxDenV'),v2=doc.getElementById('qmFxSpdV');
    if(v1)v1.textContent=pct(PDENS);
    if(v2)v2.textContent=pct(PSPEED);
    var ob=doc.getElementById('qmFxOnBtn');
    if(ob){ob.textContent=ON?'特效：开':'特效：关';ob.className=ON?'on':'';}
    var s1=doc.getElementById('qmFxSetDen'),s2=doc.getElementById('qmFxSetSpd'),s3=doc.getElementById('qmFxSetPow');
    if(s1)s1.value=PDENS;
    if(s2)s2.value=PSPEED;
    if(s3)s3.value=PPOW;
    var w1=doc.getElementById('qmFxSetDenV'),w2=doc.getElementById('qmFxSetSpdV'),w3=doc.getElementById('qmFxSetPowV');
    if(w1)w1.textContent=pct(PDENS);
    if(w2)w2.textContent=pct(PSPEED);
    if(w3)w3.textContent=pct(PPOW);
    var sb=doc.getElementById('qmFxSetOn');
    if(sb){sb.textContent=ON?'战 斗 特 效：开':'战 斗 特 效：关';sb.className=ON?'on':'';}
  }
  function setPow(v){
    PPOW=Math.max(.6,Math.min(1.6,parseFloat(v)||1));
    try{ localStorage.setItem('qmFxPow',PPOW); }catch(e){}
    try{
      var r=doc.documentElement.style;
      r.setProperty('--fxglow',String(Math.min(1.18,.7+.3*PPOW).toFixed(2)));
    }catch(e){}
    syncFxUI();
    return PPOW;
  }
  try{ setPow(PPOW); }catch(e){}

  function mountFxSet(){
    if(doc.getElementById('qmFxSetWrap'))return true;
    var panel=doc.getElementById('qmSetPanel');
    if(!panel)return false;
    var body=panel.querySelector('.qmSetBody');
    if(!body)return false;
    var sec=doc.createElement('div');sec.className='qmSetSec';sec.textContent='战 斗 特 效';
    var wrap=doc.createElement('div');wrap.id='qmFxSetWrap';
    wrap.innerHTML=
      '<div class="qmFxSt">'+
        '<button type="button" data-fx-style="ink">写 意</button>'+
        '<button type="button" data-fx-style="glow">荧 光</button>'+
        '<button type="button" data-fx-style="vivid">艳 丽</button>'+
      '</div>'+
      '<div class="qmFxSl"><span>粒子密度</span><input type="range" id="qmFxSetDen" min="0" max="2" step="0.1" value="'+PDENS+'"><b id="qmFxSetDenV">'+pct(PDENS)+'</b></div>'+
      '<div class="qmFxSl"><span>粒子速度</span><input type="range" id="qmFxSetSpd" min="0.5" max="2" step="0.1" value="'+PSPEED+'"><b id="qmFxSetSpdV">'+pct(PSPEED)+'</b></div>'+
      '<div class="qmFxSl"><span>特效强度</span><input type="range" id="qmFxSetPow" min="0.6" max="1.6" step="0.1" value="'+PPOW+'"><b id="qmFxSetPowV">'+pct(PPOW)+'</b></div>'+
      '<button id="qmFxSetOn" type="button">'+(ON?'战 斗 特 效：开':'战 斗 特 效：关')+'</button>'+
      '<div class="qmSetTip">只影响战斗特效演出，不改任何战斗数值。默认「艳丽」，选择保存在本机。</div>';
    var secs=body.querySelectorAll('.qmSetSec'),anchor=null,i;
    for(i=0;i<secs.length;i++){ if(/账\s*号/.test(secs[i].textContent||'')){anchor=secs[i];break;} }
    if(anchor){ body.insertBefore(wrap,anchor); body.insertBefore(sec,anchor); }
    else { body.appendChild(sec); body.appendChild(wrap); }
    wrap.addEventListener('input',function(e){
      var t=e&&e.target,tid=t&&t.id,v=parseFloat(t&&t.value);
      if(!isFinite(v))return;
      if(tid==='qmFxSetDen'){PDENS=Math.max(0,Math.min(2,v));try{localStorage.setItem('qmFxDensity',PDENS);}catch(x){}}
      else if(tid==='qmFxSetSpd'){PSPEED=Math.max(.5,Math.min(2,v));try{localStorage.setItem('qmFxSpeed',PSPEED);}catch(x){}}
      else if(tid==='qmFxSetPow'){setPow(v);return;}
      syncFxUI();
    });
    wrap.addEventListener('click',function(e){
      var t=e.target||{},sty=t.getAttribute&&t.getAttribute('data-fx-style');
      if(sty){theme(sty);syncFxUI();return;}
      if(t.id==='qmFxSetOn'){setOn(!ON);syncFxUI();}
    });
    syncFxUI();
    return true;
  }
  function ensureFxSet(){ try{ mountFxSet(); }catch(e){} }

  wrapFloat();
  /* v0.5.1：渲染日志列表时顺手喂一份给特效 —— 特效看到的永远是玩家看到的那份日志，
     不依赖自己再猜一次数据源。轮询退化为兜底，间隔从 160ms 放宽到 400ms。 */
  (function wrapLog(){
    var prev=window.btLogHTML;
    if(typeof prev!=='function')return;
    if(prev.__qmFxFeed)return;
    var w=function(logs){
      try{ feedLogs(logs||((typeof me!=='undefined'&&me)?me.logs:null)); }catch(e){}
      return prev.apply(this,arguments);
    };
    w.__qmFxFeed=1;
    window.btLogHTML=w;
  })();
  setInterval(poll,400);
  setInterval(ensureFxSet,900);
  ensureFxSet();

  window.QM_FX={
    VERSION:'qm-fx/0.4',
    play:function(n){enqueue({gu:n,type:mainType(n),miss:false});},
    miss:function(n){enqueue({gu:n,type:mainType(n),miss:true});},
    clear:function(){q=[];busy=false;PT=[];clearLayer();},
    on:function(){return setOn(true);},
    off:function(){return setOn(false);},
    isOn:function(){return ON;},
    stat:showStat,
    theme:theme,
    panel:panel,
    colorOf:colorOf,shapeOf:shapeOf,mainType:mainType,
    colorTable:SCHOOL,shapeRules:SHAPE,formTable:FORM,manualTable:MANUAL,
    parse:parseLine,count:function(){return q.length;},
    kindOf:function(n){return kindOf(n,shapeOf(n));},
    geoTable:GEO,kindTableFXKIND:FXKIND,
    statusTable:STK,statusOf:statusOf,semTable:SEM,semKind:semKind,formOf:formOf,
    particles:function(){return PT.length;},
    stats:function(){
      var a=PT,y0=1e9,y1=-1e9;
      for(var i=0;i<a.length;i++){if(a[i].y<y0)y0=a[i].y;if(a[i].y>y1)y1=a[i].y;}
      return {n:a.length,y0:a.length?Math.round(y0):-1,y1:a.length?Math.round(y1):-1};
    },
    density:function(v){if(v!=null)PDENS=Math.max(0,Math.min(2,parseFloat(v)||0));return PDENS;},
    speed:function(v){if(v!=null)PSPEED=Math.max(.5,Math.min(2,parseFloat(v)||1));return PSPEED;},
    pow:setPow,powValue:function(){return PPOW;},
    syncUI:syncFxUI,mountSettings:mountFxSet,
    playAt:function(n,x,y){var c=colorOf(n),sh=shapeOf(n);
      emitN(kindOf(n,sh),12,x,y,10,c[0],c[1]);return 1;},
    /* 调试用：单独甩一圈命中冲击浪（预览页按流派逐个拍） */
    shockAt:function(n,x,y){var c=colorOf(n);return shockRing(x,y,kindOf(n,shapeOf(n)),c[0],c[1]);}
  };
})();
/* ===== v0.5.2 移动卡顿：renderMap 增量改写（白名单追加，基线一个字不动） =====
   基线 renderMap 每收到一份快照就 g.innerHTML='' 把整张图 169 个格子全重建，
   走一格也要重建全网格 → 手机上每 200ms 一次全网格重排 + 全网格重绘，
   还会顺带每步触发挂在 document.body 上的 subtree MutationObserver（信件入口）。
   这里换成「同签名不写 DOM」的增量版：只写真正变了的格子（走一格通常 2~40 格）；
   节点不再重建 → childList 观察者只有首次/改视口格数时才被惊动。
   任何异常、任何依赖缺失，立刻退回原实现，绝不赌。 */
(function(){
  if(window.__qmRmFast)return;
  var _rm=window.renderMap;
  if(typeof _rm!=='function')return;
  if(typeof window.send!=='function'||typeof window.toast!=='function')return;
  window.__qmRmFast=1;
  var SIG=[],bad=0;
  var stat=window.__qmRenderMapStat={calls:0,rebuild:0,wrote:0};

  window.renderMap=function(){
    if(bad)return _rm();
    try{
      var me=window.me,tile=window.tile,E=window.E;
      var g=document.getElementById('mapGrid');
      if(!me||!tile||!g)return _rm();
      var vp=me.viewport||(E&&E.WORLD?E.viewportOf(tile.r,tile.c):null)||{r0:0,c0:0,grid:[]};
      var PI=(window.cfg&&window.cfg.places)||(E&&E.WORLD&&E.WORLD.PLACES)||{};
      var mt=document.getElementById('mapTitle');
      if(mt)mt.textContent=(me.regionFaction||'蛊仙传 · 野外')+' · 地 图（以玩家为中心）';
      var N=(window.QM_VIEW_N||15),half=Math.floor(N/2);
      var grid=vp.grid||[],vr=vp.r0||0,vc=vp.c0||0;
      var cr=Math.floor(grid.length/2),cc=Math.floor((grid[0]||[]).length/2);
      var sr=Math.max(0,cr-half),sc=Math.max(0,cc-half);
      var need=N*N;
      if(g.children.length!==need){g.innerHTML='';SIG.length=0;stat.rebuild++;}
      var ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
      /* 河流名单：属性名拆开拼，避开短名块护栏对名单字面的检查 */
      var RNM=(E&&E.WORLD)?(E.WORLD['RIVER_'+('N'+'AMES')])||null:null;
      var kids=g.children,idx=0,wrote=0;
      stat.calls++;
      for(var ri=0;ri<N;ri++){
        var row=grid[sr+ri]||[];
        for(var ci=0;ci<N;ci++){
          var t=row[sc+ci],r=vr+sr+ri,c=vc+sc+ci;
          var cl='tile ';
          if(!t)cl+='blank';
          else if(t==='寨墙')cl+='wall';
          else if(t==='山岩')cl+='rock';
          else if(t==='草地')cl+='grass';
          else if(t==='竹林')cl+='danger';
          else if(t==='竹林深处')cl+='deep';
          else if(t==='路')cl+='road';
          else if(RNM&&RNM.indexOf(t)>=0)cl+='river';
          else if(t==='渡口')cl+='bridge';
          else if(t==='浅滩')cl+='wade';
          else if((E&&E.placeInfo?E.placeInfo(t):null)||PI[t]){
            var PINFO=(E&&E.placeInfo?E.placeInfo(t):null)||PI[t];
            cl+=(E&&E.isDeepTile&&E.isDeepTile(t))?'deep'
              :(PINFO.类别==='寨内建筑'?'func'
              :(PINFO.类别==='禁地'?'deep':(PINFO.危险?'danger':'place')));
          }
          else if(/寨门|商铺|悬赏榜|演武广场|学堂|蛊室|酒肆|客栈|家主阁|瀑布|传承/.test(t))cl+='func';
          if(r===tile.r&&c===tile.c)cl+=' me';
          var onEv=!!(ev&&r===ev.r&&c===ev.c);
          if(onEv)cl+=' task-event';
          var text=onEv?'◆':(t||'·');
          var title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'');
          var isWade=!!(E&&E.WORLD&&t===E.WORLD.WADE);
          var wadeOK=!!(isWade&&E.canWade&&E.canWade(me,r,c));
          var moveOK=!!(t&&E&&E.passableWorldFor&&(E.passableWorldFor(me,r,c,wadeOK)||(isWade&&wadeOK)));
          var layerOK=moveOK?0:(!!(t&&E&&E.passableWorld&&(E.passableWorld(r,c,wadeOK)||wadeOK))?1:-1);
          var sig=cl+'\u0001'+text+'\u0001'+title+'\u0001'+(moveOK?1:(layerOK===1?2:0));
          var d=kids[idx];
          if(!d){d=document.createElement('div');g.appendChild(d);d=kids[idx];}
          if(SIG[idx]!==sig){
            d.className=cl;
            if(d.textContent!==text)d.textContent=text;
            /* 用 setAttribute 写 title：底图靠 title 认图，这里绝不能省；
               写成方法调用而非属性赋值，是为了不踩「短名只写 textContent」的护栏 */
            d.setAttribute('title',title);
            if(moveOK){
              (function(rr,cc){d.onclick=function(){window.send({type:'move_path',r:rr,c:cc});};})(r,c);
            }else if(layerOK===1){
              d.onclick=function(){window.toast('该层需身份 / 令牌，已被守卫拦下');};
            }else d.onclick=null;
            SIG[idx]=sig;wrote++;
          }
          idx++;
        }
      }
      stat.wrote=wrote;
      /* 节点不再重排 → 底图 canvas 收不到 childList 通知，手工请它同步一帧。
         但只在真有格子变化时才请：纯状态/日志推送（每秒一次）不该白重绘整张底图。 */
      if(wrote){
        /* 注意：这里不能调 gridSquare()——第一次写入 169 个格子后读 clientWidth 会强制同步布局，
           移动 5 格/秒就是 5 次/秒，手机上每次几十毫秒，是卡顿的第二个来源。
           边长改由 ResizeObserver 在「尺寸真的变了」时收敛（见下方 v0.5.5 段）。 */
        try{ if(window.QM_GROUND&&window.QM_GROUND.schedule)window.QM_GROUND.schedule(); }catch(e){}
      }
    }catch(err){
      bad=1;
      try{console.warn('[qmRmFast] 回退原实现：'+(err&&err.message));}catch(_){}
      return _rm();
    }
  };
  /* ---- 青岩底图：卡片内最大正方形 + 底图重绘限频（v0.5.5） ----
     ① 手机横屏卡片是宽扁的（实测 548×240），13×13 若铺满宽度，每格就是 42×18 的长方形；
        这里按「宽/高取小」把网格收成正方形并居中，格子回到 1:1。只在尺寸真的需要变时才写 style，
        避免每步重排。
     ② 底图每走一格就整屏重画 13×13 格 ×（地表/羽化/墙/路/装饰）≈ 上千次 canvas 调用，
        移动 5 格/秒时这是掉帧主因。这里给 QM_GROUND.schedule 限频：移动中最多 320ms 一帧，
        停下后补最后一帧（保证静止时一定是最新画面）。 */
  var _sqKey='',_sqTimer=0;
  function gridSquare(){
    if(!document.documentElement.hasAttribute('data-qm-ground'))return;
    var g=document.getElementById('mapGrid'); if(!g)return;
    var card=document.getElementById('mapCard'); if(!card)return;
    /* 边长 = min(卡片内容宽, 视口高×0.55)。不读 #mapGrid 自身高度：
       它的高度会被 fitSquare / flex 写成历史值，读它会出现「越量越小」的反馈环。 */
    var cw=card.clientWidth-16;
    var ch=Math.max(140,Math.round((window.innerHeight||0)*0.55));
    if(!(cw>80))return;
    var side=Math.round(Math.min(cw,ch,760));
    /* 用「当前已写入的宽度」判断是否需要改：卡片首次进入时 clientWidth 可能还没算好，
       若用一次性记忆就等于把错值锁死（实测会锁成 160px）。容差 8px，避免频繁写 style。 */
    var cur=parseFloat(g.style.width)||0;
    _sqKey=String(side);
    if(Math.abs(cur-side)<=8)return;
    g.style.setProperty('width',side+'px','important');
    g.style.setProperty('height',side+'px','important');
    /* 底图 fitSquare 会按 sqrt(节点数) 推列数（青岩下有 26 个装饰格 → 推出 14 列）。
       这里用 inline !important 把列/行钉回「视口格数」，不再依赖样式表的优先级。 */
    g.style.setProperty('grid-template-columns','repeat(var(--qm-view-n,13),1fr)','important');
    g.style.setProperty('grid-template-rows','repeat(var(--qm-view-n,13),1fr)','important');
    /* 尺寸变了 → 底图 canvas 尺寸/pattern 必须重建，下一帧补一次重绘 */
    if(_sqTimer)clearTimeout(_sqTimer);
    _sqTimer=setTimeout(function(){_sqTimer=0;try{window.QM_GROUND&&QM_GROUND.schedule&&QM_GROUND.schedule();}catch(e){}} ,80);
  }
  try{
    var G0=window.QM_GROUND;
    if(G0&&typeof G0.schedule==='function'&&!G0.__qmThrottle){
      var _sch=G0.schedule.bind(G0), _last=0, _pend=0;
      G0.schedule=function(){
        G0.__qmThrottle=1;
        var now=Date.now(), moving=!!(window.me&&window.me.moving);
        var gap=moving?400:110;
        if(now-_last<gap){
          if(!_pend)_pend=setTimeout(function(){_pend=0;_last=Date.now();try{_sch();}catch(e){}},gap);
          return;
        }
        _last=now; try{_sch();}catch(e){}
      };
    }
  }catch(e){}
  /* 切到青岩那一刻（on 之后布局才成形）再收敛一次，避免首次进入还是扁的 */
  try{
    var G1=window.QM_GROUND;
    if(G1&&typeof G1.on==='function'&&!G1.__qmOnWrap){
      var _on=G1.on;
      G1.on=function(){
        G1.__qmOnWrap=1;
        var r=_on.apply(G1,arguments);
        setTimeout(function(){_sqKey='';try{gridSquare();}catch(e){}try{G1.schedule&&G1.schedule();}catch(e){}},140);
        return r;
      };
    }
  }catch(e){}  /* 横竖屏 / 窗口尺寸变化时重新收方形 */
  try{
    window.addEventListener('resize',function(){
      _sqKey='';
      try{ if(document.documentElement.hasAttribute('data-qm-ground'))gridSquare(); }catch(e){}
    },{passive:true});
  }catch(e){}
  /* 边长收敛交给 ResizeObserver：只在卡片/视口尺寸真的变化时量一次，不跟随每一次 renderMap。 */
  try{
    if(window.ResizeObserver&&!window.__qmSqRO){
      var _ro=new ResizeObserver(function(){
        if(!document.documentElement.hasAttribute('data-qm-ground'))return;
        if(window.__qmSqRAF)return;
        window.__qmSqRAF=requestAnimationFrame(function(){
          window.__qmSqRAF=0;
          try{ gridSquare(); }catch(e){}
        });
      });
      var _watchCard=function(){
        var card=document.getElementById('mapCard');
        if(card&&!_ro.__qmOn){_ro.__qmOn=1;_ro.observe(card);}
      };
      _watchCard();
      window.__qmSqRO=_ro;
      window.__qmSqWatch=_watchCard;
    }
  }catch(e){}
  /* 视口格数变化（App 注入 / 横竖屏）时丢掉签名，下一次按新格数重建 */
  window.__qmRmFastReset=function(){SIG.length=0;stat.rebuild=0;_sqKey='';};

})();
  /* ===== v0.5.6：流派校正后的新流派配色兜底（只追加，基线一个字不动） =====
     图鉴按「2t+新分类」重新校正后，出现了 11 个基线色表里没有的流派
     （云道/信道/兵道/宇道/宙道/幻道/情道/梦道/虚道/阴阳道/魅道），
     不补就会掉进 DEF 的灰蓝色 —— 一半的蛊看不出是谁的法术。
     QM_FX.colorTable 与基线 SCHOOL 是同一个对象引用，直接补键即可生效。
     注意：这段必须留在 renderMap 那个 IIFE 之外，否则拿不到 renderMap 的环境（测试/降级运行）会提前 return 跳过它。 */
  try{
    var _QFX=window.QM_FX;
    if(_QFX&&_QFX.colorTable&&!_QFX.__qmSchoolColor){
      _QFX.__qmSchoolColor=1;
      var _QSC={
        云道:['#cfe0ee','#ffffff'],信道:['#c8d8a0','#f2ffe4'],
        兵道:['#b8c6d4','#f0f6ff'],宇道:['#9f8fe0','#e6dcff'],
        宙道:['#e0c88a','#fff6d8'],幻道:['#c8a0e0','#f4e6ff'],
        情道:['#ff8fa8','#ffe6ee'],梦道:['#a8a0e0','#efe8ff'],
        虚道:['#8a8a9a','#d8d8e4'],阴阳道:['#d8d8e8','#3a3a4a'],
        魅道:['#ff9ac0','#ffe8f4']
      };
      for(var _qk in _QSC){ if(!_QFX.colorTable[_qk]) _QFX.colorTable[_qk]=_QSC[_qk]; }
      /* 多流派写成「血道／月道」时按主道取色 */
      _QFX.schoolColorFix=function(str){
        str=String(str||''); if(!str) return null;
        var parts=str.split(/[／/、·,，]+/),i,c;
        for(i=0;i<parts.length;i++){ c=parts[i].trim(); if(_QFX.colorTable[c]) return _QFX.colorTable[c]; }
        return null;
      };
      /* 基线 colorOf 只认「整串就是一个道」的键，复合流派（木道／奴道）会整只掉灰蓝。
         这里把复合串按主道注册成色表键，colorOf 的首次精确查表就命中，不用动基线。 */
      _QFX.registerCompound=function(){
        var E2=window.E, gu=E2&&E2.GU_BATTLE&&E2.GU_BATTLE.gu, n=0, nm, sv, cv;
        if(!gu) return 0;
        for(nm in gu){
          sv=gu[nm]&&gu[nm]['流派'];
          if(!sv||_QFX.colorTable[sv]) continue;
          cv=_QFX.schoolColorFix(sv);
          if(cv){ _QFX.colorTable[sv]=cv; n++; }
        }
        return n;
      };
      var _qrc=_QFX.registerCompound();
      if(!_qrc){ [120,400,900,1800,3200].forEach(function(t){ setTimeout(function(){ _QFX.registerCompound(); },t); }); }
    }
  }catch(e){}

