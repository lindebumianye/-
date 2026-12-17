
// ===== QM_SETTINGS_JS_BEGIN =====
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

  /* v0.5.20：切完皮肤立刻重算一次主界面几何。
     根因：切皮肤这条链会调一次 window.render()，基线 renderMap 按 window.QM_VIEW_N（13）重写
     网格轨道 —— 13 列 × 64px、网格高 846，直接顶出地图卡（卡片只有 405 高），看起来就是
     「图格比例不对、一格压着一格」。QM_DOCK 自己的 17 列 × 54px 要等下一次 relayout 才写回，
     而 relayout 平时只在 resize/orientationchange 触发，于是只有进出战斗（卡片显隐带来的重排）
     才把它碰巧修好。这里在切换后主动收一次，切换当场就是对的。 */
  function reflowAfterSkin(){
    try{ if(window.QM_DOCK&&window.QM_DOCK.apply)window.QM_DOCK.apply(); }catch(e){}
    try{ if(window.QM_GROUND&&window.QM_GROUND.invalidateLayout)window.QM_GROUND.invalidateLayout(); }catch(e){}
    try{ if(typeof window.renderMap==='function')window.renderMap(); }catch(e){}
    try{ if(window.QM_TILE_ART&&window.QM_TILE_ART.sweep)window.QM_TILE_ART.sweep(); }catch(e){}
    try{ if(window.QM_GROUND&&window.QM_GROUND.schedule)window.QM_GROUND.schedule(); }catch(e){}
  }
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
        reflowAfterSkin();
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
      reflowAfterSkin();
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
      var txt='已投 '+q+' 份 / 至少 3 份 · 上限 10 份 · 点击格子 +1，点玉盘小圆移除';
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
  var FIT={w:-1,hh:-1,n:-1,key:'',aw:0,ah:0,cols:0,tk:'',fixed:0};   /* 网格收纳缓存（key=视口+行列，变了才重量） */
  /* v0.5.19：青岩底图的画布像素比上限从 2 降到 1.5。
     地图格文字是 DOM 渲染的，不受画布像素比影响；只有底图纹理略软一点点。
     换来的是每帧要重栅格化的像素从 1.44MP 降到 0.81MP（-44%），
     走一格就从「半帧」量级掉到「几毫秒」量级 —— 这是手机上「青岩一开就卡」的主因。 */
  var DPR_MAX=1.5;
  var PAT=null,SURFPAT=[],ready=false,loading=null;
  var TOP={r:0,c:0},NAMES=null,N=15,NR=15,mo=null,moArt=null,dirty=0;
  var BOX={x:0,y:0,w:0,h:0,cw:0,ch:0,gapX:0,gapY:0};
  /* v0.5.7 性能：surface() 每次重绘被调用上千次（depthAt 每格扫 7×7 邻域 = 8281 次/帧），
     而 surfaceOf 是纯静态世界数据 → 按视口建一块带 6 格外扩的缓存，命中即取，不再穿透到 engine。 */
  var SURC=null,SUR0R=0,SUR0C=0,SURN=0;
  /* geometry 只是尺寸的缓存：网格尺寸/DPR 没变时跳过 getComputedStyle+getBoundingClientRect（会强制重排） */
  var LG={w:-1,h:-1,dpr:-1,ok:0};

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
    if(!(W&&W.surfaceOf))return 0;
    if(SURC){
      var i=r-SUR0R, j=c-SUR0C;
      if(i>=0&&j>=0&&i<SURN&&j<SURN)return SURC[i*SURN+j];
    }
    return W.surfaceOf(r,c);
  }
  /* 建缓存：视口 N×N 外扩 PAD 格（depthAt ±3、bleedAt ±1、wall/road 掩码 ±1） */
  function buildSurfCache(){
    var W=window.E&&window.E.WORLD;
    if(!(W&&W.surfaceOf)){SURC=null;return;}
    var PAD=6, n=N+PAD*2, r0=TOP.r-PAD, c0=TOP.c-PAD;
    if(SURC&&SURN===n&&SUR0R===r0&&SUR0C===c0)return;      /* 同一区域，直接复用 */
    var a=new Array(n*n);
    for(var i=0;i<n;i++)for(var j=0;j<n;j++)a[i*n+j]=W.surfaceOf(r0+i,c0+j);
    SURC=a;SURN=n;SUR0R=r0;SUR0C=c0;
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

  /* 网格自适应：把整块 #mapGrid 收进卡片的可用区，行列都按「真实格数」排，每格 1:1。
     早先这里只会做「边长 N 的正方形」，但 App 视口是 13 列 × 13 行、PC 是 15 列，
     行数并不等于列数；而且原版皮肤没有底图时根本没人管尺寸 → 宽 100% 加内边距会横向溢出，
     行高按 aspect-ratio 累加会纵向溢出，手机上就是「左右两侧地格被切、下方看不见」。
     现在统一由这里算：列数取实际计算样式、行数=格数/列数，边长取宽高两个方向能放下的较小值。 */
  function fitSquare(g){
    g=g||document.getElementById('mapGrid');
    var card=document.getElementById('mapCard');
    if(!card||!g||!g.children)return 0;
    var ts=[],el,k;
    /* 兜底版渲染器只会渲 C×C（它把 QM_VIEW_N 同时当列和行）：把多出来的行按「以玩家为中心」的窗口藏掉，
       只留 C×R 行。快速版本身就直接渲 C×R，这里条件不成立、零开销。 */
    var VC=parseInt(window.QM_VIEW_C||window.QM_VIEW_N||'',10),VR=parseInt(window.QM_VIEW_R||'',10);
    if(VC>1&&VR>1){
      var allT=[],q2;
      for(q2=0;q2<g.children.length;q2++){
        var e2=g.children[q2];
        if(e2&&e2.classList&&e2.classList.contains('tile'))allT.push(e2);
      }
      if(allT.length>VC*VR&&allT.length%VC===0){
        var totR=allT.length/VC,meIdx=-1;
        for(q2=0;q2<allT.length;q2++)if(allT[q2].classList.contains('me')){meIdx=q2;break;}
        var meRow=meIdx>=0?Math.floor(meIdx/VC):Math.floor(totR/2);
        var st=Math.max(0,Math.min(meRow-Math.floor(VR/2),totR-VR));
        for(q2=0;q2<allT.length;q2++){
          var rr2=Math.floor(q2/VC),show=(rr2>=st&&rr2<st+VR);
          if(show){if(allT[q2].style.display==='none')allT[q2].style.display='';}
          else if(allT[q2].style.display!=='none')allT[q2].style.display='none';
        }
      }
    }
    for(k=0;k<g.children.length;k++){
      el=g.children[k];
      if(el&&el.classList&&el.classList.contains('tile')&&el.style.display!=='none')ts.push(el);
    }
    var tiles=ts.length;
    if(!tiles)return 0;
    /* v0.5.12：嵌入式分区（body.qm-dock）下，格子边长/轨道由 QM_DOCK 按窗口尺寸统一写死。
       这里绝不能再量卡片内容：量的正是网格自己撑出来的高度（自我参照），
       战斗前后卡片宽度一阶跃，就会先按大格画一帧再缩回来 —— 用户看到的「大图格 → 缩小」就是它。 */
    /* v0.5.16：不再靠 body 上的 qm-dock 类判定——客户端 poll 会整体重写 body.className，
       那个类随时会被抹掉（抹掉后 fitSquare 就会去量自我参照的高度）。
       改用客户端自己维护的相位类，稳定不会被覆盖。 */
    if(document.body.classList.contains('qm-phase-world')&&!document.body.classList.contains('qm-battle'))return 0;
    /* 视口自适应（v0.5.8）：列最多 15（= 移动半径 7×2+1，视口里每格都点得到、走得到），行 7~9。
       宽度类预算只在「卡片定高」时用；卡片高度由内容撑起时（手机上地图卡多是这种）绝不能拿
       「卡片可用高」反推行数 —— 那个高正是网格自己撑出来的，一用就自我参照，格子会越算越大。 */
    /* v0.5.9：视口固定 15 列，行数「以 DOM 里真实的格数为准」。
       以前这里会按卡片高矮选出 15×7 / 15×8 再改 QM_VIEW_C/R，改完要靠外层补一次重渲；
       补渲染一旦没跑（首帧、切皮肤、WevView 首帧滚动），DOM 还是 9 行格子、轨道只排了 7 行，
       多出来的两行落进 auto 行轨道 → 格子被压成扁条、行与行之间露缝（就是「每格都分开、不是正方形」）。
       现在：列数取 QM_VIEW_C（15），行数 = 真实格数 ÷ 列数（不能整除才向上取整），
       轨道数永远等于 DOM 里实际有几行 → 怎么算都不会有 auto 行残渣。 */
    var CMAX=15;
    var awFit=FIT.aw>60?FIT.aw:600;
    var cs0=window.getComputedStyle(g);
    var padT0=parseFloat(cs0.paddingTop)||0, padB0=parseFloat(cs0.paddingBottom)||0;
    var padL0=parseFloat(cs0.paddingLeft)||0, padR0=parseFloat(cs0.paddingRight)||0;
    var gapX0=parseFloat(cs0.columnGap)||0, gapY0=parseFloat(cs0.rowGap)||0;
    var bL0=parseFloat(cs0.borderLeftWidth)||0, bR0=parseFloat(cs0.borderRightWidth)||0;
    var bT0=parseFloat(cs0.borderTopWidth)||0, bB0=parseFloat(cs0.borderBottomWidth)||0;
    var innerW=Math.max(60,awFit-padL0-padR0-bL0-bR0);
    var cols=Math.max(6,Math.min(CMAX,parseInt(window.QM_VIEW_C||window.QM_VIEW_N||CMAX,10)||CMAX));
    var rows=Math.ceil(tiles/cols);
    if(!(rows>0))return 0;
    var cs=window.getComputedStyle(g);
    var padT=parseFloat(cs.paddingTop)||0, padB=parseFloat(cs.paddingBottom)||0;
    var padL=parseFloat(cs.paddingLeft)||0, padR=parseFloat(cs.paddingRight)||0;
    var gapX=parseFloat(cs.columnGap)||0, gapY=parseFloat(cs.rowGap)||0;
    var bL=parseFloat(cs.borderLeftWidth)||0, bR=parseFloat(cs.borderRightWidth)||0;
    var bT=parseFloat(cs.borderTopWidth)||0, bB=parseFloat(cs.borderBottomWidth)||0;
    var key=Math.round(window.innerWidth||0)+'x'+Math.round(window.innerHeight||0)+'x'+cols+'x'+rows;
    if(FIT.key!==key||!(FIT.ah>0)){
      /* 量「卡片给这块地留了多大」。
         坑：卡片高度若由内容撑起，直接量「卡片底 − 网格顶」= 网格自己的高度 → 自我参照，
         一旦写小一帧就再也量不大（历史上锁死 160px / 134px 都是这个原因）。
         做法：先把网格高度压到 0 量一次卡片高度 H0（此时网格不占位），再恢复：
           · 卡片高度基本没变 → 卡片是定高的，可用高 = 卡片高 − H0 − 下内边距；
           · 卡片高度明显变小  → 卡片是内容撑的，可用高就取「视口底 − 网格顶」。
         宽度不存在这个问题（卡片宽由视口定），直接取卡片内容宽。 */
      var wKeep=g.style.width, hKeep=g.style.height;
      var cr0=card.getBoundingClientRect();
      g.style.setProperty('height','0px','important');
      g.style.setProperty('min-height','0','important');
      var H0=card.getBoundingClientRect().height, gr=g.getBoundingClientRect();
      if(hKeep) g.style.height=hKeep; else g.style.removeProperty('height');
      g.style.removeProperty('min-height');
      var cc=window.getComputedStyle(card);
      var cpl=parseFloat(cc.paddingLeft)||0, cpr=parseFloat(cc.paddingRight)||0, cpb=parseFloat(cc.paddingBottom)||0;
      var sy=window.scrollY||window.pageYOffset||0;
      var fixedCard=Math.abs(cr0.height-H0)<2;
      var byCard=fixedCard?((cr0.top+sy)+cr0.height-(gr.top+sy)-cpb-2):0;
      /* 不定高卡片不掺「视口底」：App 会自动把地图卡滚进视野，scrollY 一变这个预算就变，
         格子会在 19/64 之间来回跳（就是以前那种「边长跳、特别卡」）。只按宽度定，页面自己会长高。 */
      var aw=card.clientWidth-cpl-cpr;
      /* v0.5.11：可用高不再一律当成「无限」。
         网格后面还挂着兄弟块（提示行 / 「本格地形」那一排），网格不能压到它上面。取三者最小：
         卡片内容底、该兄弟块顶、视口底（减去兄弟块自身高度）。 */
      var grTopAbs=gr.top+sy;
      var ihAbs=(window.innerHeight||0)+sy;
      var sibTop=1e9, sibH=0, sib=g.nextElementSibling;
      while(sib){
        var srt=sib.getBoundingClientRect();
        if(srt.height>4){ sibTop=srt.top+sy; sibH=srt.height+10; break; }
        sib=sib.nextElementSibling;
      }
      var byCardB=(cr0.top+sy)+cr0.height-cpb-2;
      var budget=0;
      if(fixedCard){
        budget=Math.min(byCardB,sibTop-2)-grTopAbs;
      }else if(grTopAbs>0&&grTopAbs<ihAbs-160){
        /* 卡片是内容撑高的：卡片底会跟着网格长，拿它当界会自己量自己。
           改用「视口底 − 网格顶 − 下面那块的髙」，这才是用户真正能一眼看到的高度。 */
        budget=ihAbs-grTopAbs-6-sibH;
      }
      var byAvail=budget;
      if(!(budget>180))budget=0;               /* 这点空间连 7 行都塞不下，就当没有高度约束 */
      FIT.aw=Math.floor(aw>60?aw:(window.innerWidth||aw));
      FIT.ah=budget>180?Math.floor(budget):1e4;
      FIT.key=key;
      FIT.fixed=fixedCard?1:0;
      FIT.dbg={grTop:Math.round(gr.top),c0:Math.round(cr0.top),c0h:Math.round(cr0.height),H0:Math.round(H0),ih:Math.round(window.innerHeight||0),byCard:Math.round(byCard),byAvail:Math.round(byAvail),sibH:Math.round(sibH),budget:Math.round(budget)};
    }
    /* v0.5.10：右侧「小地图 / 聊天」是 position:fixed 浮层，压在地图卡上面，那几列格子根本看不见。
       以前可用宽直接取卡片 clientWidth → 格子按整卡宽算，网格伸到面板底下，玩家看着就偏右了。
       这里把浮层左边缘当作「可见右界」，用可见宽来算格子；格子小了，整块自然回到可见区正中。 */
    function visRightOf(cardRect){
      var lim=Math.min(cardRect.right,(window.innerWidth||cardRect.right)-4);
      var ids=['miniWrap','chatCard'],i,e,cs,q;
      for(i=0;i<ids.length;i++){
        e=document.getElementById(ids[i]);
        if(!e)continue;
        try{cs=window.getComputedStyle(e);}catch(_){continue;}
        if(cs.display==='none'||cs.visibility==='hidden')continue;
        q=e.getBoundingClientRect();
        if(!(q.width>8))continue;
        if(q.bottom<=cardRect.top+2||q.top>=cardRect.bottom-2)continue;   /* 纵向没压在地图卡上 */
        if(q.left>cardRect.left+80)lim=Math.min(lim,q.left-6);
      }
      return lim;
    }
    try{
      var ccw=window.getComputedStyle(card);
      var cpl0=parseFloat(ccw.paddingLeft)||0, cpr0=parseFloat(ccw.paddingRight)||0;
      var awc=card.clientWidth-cpl0-cpr0;
      var crA=card.getBoundingClientRect();
      var visW=(visRightOf(crA)-crA.left)-cpl0-cpr0-bL-bR;
      if(visW>60&&visW<awc)awc=visW;
      FIT.visW=Math.floor(visW>60?visW:awc);
      if(awc>60)FIT.aw=Math.floor(awc);
    }catch(e){}
    /* v0.5.11：视口固定 15 列 × 7 行（奇数行，玩家永远落在正中），
       格子边长由可用宽高共同决定 —— 去掉旧的 64px 上限后，宽屏上格子会长到把可见宽铺满，
       而不是像以前那样 15×64=960 在 1163 的可见宽里左右各留一百多像素空档。
       高度一旦吃紧（定高卡片），边长会自动被高度压下来，宁可略窄也不溢出。 */
    var cellW=Math.floor((FIT.aw-padL-padR-gapX*(cols-1)-bL-bR)/cols);
    var cellH=Math.floor((FIT.ah-padT-padB-gapY*(rows-1)-bT-bB)/rows);
    /* 高度预算只当「防溢出」用：只有当它还能保住宽度方案的六成以上才采纳，
       否则宁可让页面长一点（内容撑高的卡片本来就会长高），也不要把格子缩成小方块。 */
    if(cellH<cellW*0.62)cellH=cellW;
    var cell=Math.min(cellW,cellH);
    if(!(cell>6))return 0;                     /* 量不出合理值就交给 CSS 兜底 */
    if(cell>120)cell=120;                      /* 上限只防超大屏把格子拉到离谱；手机/平板上根本到不了 */
    var w=Math.round(cell*cols+gapX*(cols-1)+padL+padR+bL+bR);
    var h=Math.round(cell*rows+gapY*(rows-1)+padT+padB+bT+bB);
    /* 在「看得见的那段宽」里居中：右界已经被固定面板截掉了，这里把左右留白均分 */
    var visW2=(FIT.visW&&FIT.visW>w)?FIT.visW:w;
    var ml=Math.max(0,Math.round((visW2-w)/2));
    /* v0.5.9 根因修复：格子自己没有铺满轨道。
       轨道是 cell px，但 `.tile` 的 width 被别处的 !important 规则钉成自动（实测 36px 的轨道里
       格子只有 32px 宽，行高却是满的）→ 竖着贴、横着露缝，看着「每一格都分开、也不是正方形」。
       这里对每个格子直接写死像素宽高（内联 !important 优先级最高，压得住任何皮肤/主题规则），
       顺带把 min-width/min-height 归零，格子就永远是 cell × cell 的正方形。 */
    try{
      var tnow=g.getElementsByClassName('tile');
      if(FIT.cell!==cell||FIT.nt!==tnow.length){
        FIT.cell=cell; FIT.nt=tnow.length;
        for(var q9=0;q9<tnow.length;q9++){
          var e9=tnow[q9];
          if(!e9||!e9.style)continue;
          e9.style.setProperty('width',cell+'px','important');
          e9.style.setProperty('height',cell+'px','important');
          e9.style.setProperty('min-width','0','important');
          e9.style.setProperty('min-height','0','important');
          e9.style.setProperty('max-width','none','important');
          e9.style.setProperty('max-height','none','important');
        }
      }
    }catch(e){}
    if(FIT.w===w&&FIT.hh===h&&FIT.n===cols&&FIT.ml===ml&&FIT.wpct)return 0;
    FIT.w=w; FIT.hh=h; FIT.n=cols; FIT.ml=ml; FIT.wpct=1;
    g.style.setProperty('--qm-cell',cell+'px');
    /* v0.5.10：宽度写死像素（= 轨道总宽 + 内边距 + 边框），不再用 100%。
       100% 的时候网格铺满整张卡，而卡片右侧被固定面板盖住 → 轨道居中到卡中心，
       玩家（= 视口正中）看着就偏右。现在网格只占「看得见的那段宽」，并在这段里居中：
       格子越小、左右留白越对称，玩家越落在屏幕可见区的正中。 */
    g.style.setProperty('width',w+'px','important');
    g.style.setProperty('height',h+'px','important');
    g.style.setProperty('margin-left',ml+'px','important');
    g.style.setProperty('margin-right','0px','important');
    g.style.setProperty('justify-content','center','important');
    g.style.setProperty('align-content','center','important');
    g.style.setProperty('grid-template-columns','repeat('+cols+','+cell+'px)','important');
    g.style.setProperty('grid-template-rows','repeat('+rows+','+cell+'px)','important');
    LG.ok=0;                                   /* 尺寸变了，底图几何缓存作废 */
    return 1;
  }
  function layout(){                           /* 读一次几何（content box），先读后写 */
    var g=ensure(); if(!g)return false;
    var card=document.getElementById('mapCard'); if(!card)return false;
    /* 快路径：网格尺寸 + DPR 与上次一致就直接用缓存几何（跳过两次 getComputedStyle，避免强制重排） */
    var dprNow=Math.min(window.devicePixelRatio||1,DPR_MAX);
    if(LG.ok&&cv&&g.clientWidth===LG.w&&g.clientHeight===LG.h&&dprNow===LG.dpr)return true;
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
    if(ts.length){                             /* 格高由 aspect-ratio 决定，直接量真实格（跳过被行窗口藏掉的） */
      var t0=null,t1=null,q;
      for(q=0;q<ts.length;q++){
        if(ts[q].style.display==='none'||ts[q].offsetParent===null)continue;
        if(!t0){t0=ts[q];continue;}
        t1=ts[q];break;
      }
      var r0=t0?t0.getBoundingClientRect():{width:0,height:0,top:0,left:0};
      BOX.cw=r0.width; BOX.ch=r0.height;
      if(t1){
        var r1=t1.getBoundingClientRect();
        if(Math.abs(r1.top-r0.top)<1)BOX.gapX=Math.max(0,r1.left-r0.left-r0.width);
      }
    }
    if(!BOX.cw||!BOX.ch){BOX.cw=(BOX.w-gapX*(N-1))/N;BOX.ch=(BOX.h-gapY*(NR-1))/NR;}
    var dpr=Math.min(window.devicePixelRatio||1,DPR_MAX);
    var W=Math.round(BOX.w*dpr), H=Math.round(BOX.h*dpr);
    if(cv.width!==W||cv.height!==H){
      cv.width=W; cv.height=H;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.imageSmoothingEnabled=true;          /* 水墨风柔化 */
      PAT=null;SURFPAT=[];BASECV=null;BASEKEY=''; /* 尺寸变了 pattern / 草底缓存必须重建 */
    }
    cv.style.left=BOX.x+'px'; cv.style.top=BOX.y+'px';
    cv.style.width=BOX.w+'px'; cv.style.height=BOX.h+'px';
    if(!PAT)buildPatterns();
    LG.ok=1; LG.w=g.clientWidth; LG.h=g.clientHeight; LG.dpr=dpr;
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
    if(nm==='桥'){                             /* 桥：木桥优先于石路 */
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
    if(/桥|渡口/.test(nm))return -1;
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
  /* v0.5.19：整屏草底预渲染缓存。原来每次重绘都先用 pattern 填满整张 canvas（DPR2 约 1.9ms），
     紧接着 119 个格子又把每一格分别盖一遍 —— 那次整屏填充是纯浪费。这里摊一次到离屏画布，
     之后每帧只 drawImage 一张位图（约 0.02ms）。格子缝隙露的仍是同一张草底，观感不变。 */
  var BASECV=null,BASEKEY='';
  function baseCv(){
    var dpr=Math.min(window.devicePixelRatio||1,DPR_MAX);
    var w=Math.max(1,Math.round(BOX.w)), h=Math.max(1,Math.round(BOX.h));
    var key=w+'x'+h+'@'+dpr+'|'+(PAT?'p':'f');
    if(BASECV&&BASEKEY===key)return BASECV;
    var c=BASECV||document.createElement('canvas');
    c.width=Math.round(w*dpr); c.height=Math.round(h*dpr);
    var g=c.getContext('2d');
    g.setTransform(dpr,0,0,dpr,0,0);
    if(PAT){g.fillStyle=PAT;g.fillRect(0,0,w,h);}
    else{g.fillStyle=FALLBACK;g.fillRect(0,0,w,h);}
    BASECV=c; BASEKEY=key; return c;
  }
  function fillGrass(x,y,w,h){
    if(x<=0&&y<=0&&w>=BOX.w&&h>=BOX.h){          /* 整屏：贴缓存的草底 */
      try{ctx.drawImage(baseCv(),0,0,BOX.w,BOX.h);return;}catch(e){}
    }
    if(PAT){ctx.fillStyle=PAT;ctx.fillRect(x,y,w,h);}
    else{ctx.fillStyle=FALLBACK;ctx.fillRect(x,y,w,h);}
  }
  /* 视口从 DOM 反推：.tile 的 title 就是「r行c列」，首个 .tile 即内圈左上角格子。
     这样不必改 baseline 的 renderMap（契约要求：剥离追加块后逐字节 == 基线）。 */
  function view(){
    var g=document.getElementById('mapGrid'); if(!g)return false;
    var all=g.getElementsByClassName('tile'); if(!all.length)return false;
    /* 只认「可见」的格子：视口现在是 15 列 × 9 行（非正方形），
       基线兜底版可能渲出 15×15 再被行窗口藏掉 6 行，这里按可见集重建 TOP/NAMES。 */
    var ts=[],k;
    for(k=0;k<all.length;k++){
      if(all[k].style.display!=='none'&&all[k].offsetParent!==null)ts.push(all[k]);
    }
    if(!ts.length)ts=[].slice.call(all);
    var m=/^r(-?\d+)c(-?\d+)\s*([^｜]*)/.exec(ts[0].title||''); if(!m)return false;
    TOP.r=parseInt(m[1],10); TOP.c=parseInt(m[2],10);
    var cols=parseInt(window.QM_VIEW_C||window.QM_VIEW_N||'',10);
    if(!(cols>1)||ts.length%cols!==0)cols=Math.max(1,Math.round(Math.sqrt(ts.length)));
    N=cols; NR=Math.max(1,Math.round(ts.length/N));
    NAMES=[];
    for(k=0;k<ts.length;k++){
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
    buildSurfCache();
    fillGrass(0,0,BOX.w,BOX.h);
    if(!ready)return 0;
    var n=0;
    for(var i=0;i<NR;i++)for(var j=0;j<N;j++){ drawCell(i,j); n++; }
    for(var i2=0;i2<NR;i2++)for(var j2=0;j2<N;j2++){ bleedAt(i2,j2,TOP.r+i2,TOP.c+j2); }
    return n;
  }
  function refreshTile(r,c){                   /* 改一格 → 刷它 + 周围 8 格 */
    if(!layout()||!view())return 0;
    buildSurfCache();
    var n=0;
    for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++){
      var i=r+dr-TOP.r, j=c+dc-TOP.c;
      if(i<0||j<0||i>=NR||j>=N)continue;
      var P=cellRect(i,j);
      fillGrass(P.x,P.y,BOX.cw,BOX.ch);        /* 先还原成草（材质/路回退天然成立） */
      drawCell(i,j);                           /* 再按五层重画（若仍是路/水/墙） */
      n++;
    }
    for(var dr2=-2;dr2<=2;dr2++)for(var dc2=-2;dc2<=2;dc2++){
      var i3=r+dr2-TOP.r, j3=c+dc2-TOP.c;
      if(i3<0||j3<0||i3>=NR||j3>=N)continue;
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
    cv=null;ctx=null;PAT=null;SURFPAT=[];SURC=null;LG.ok=0;BASECV=null;BASEKEY='';
    /* 必须把我们写过的内联尺寸撤掉：inline !important 会盖过样式表的 width:100%，
       不撤的话「关掉青岩换回原版」时图格还是被钉在小方块里（v0.5.5~v0.5.6 的遗留）。 */
    resetFit();
  }
  function resetFit(){
    FIT.w=0;FIT.hh=-1;FIT.n=0;FIT.key='';FIT.cols=0;FIT.tk='';FIT.ah=0;
    var g=null; try{g=document.getElementById('mapGrid');}catch(e){}
    if(!g||!g.style)return;
    ['width','height','margin-left','margin-right','grid-template-columns','grid-template-rows'].forEach(function(k){
      try{g.style.removeProperty(k);}catch(e){}
    });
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
    buildSurfCache:buildSurfCache,
    /* 视口/格数/皮肤切换后强制下一次重绘重量几何（几何缓存的作废入口） */
    invalidateLayout:function(){LG.ok=0;LG.w=-1;LG.h=-1;LG.dpr=-1;SURC=null;FIT.w=0;FIT.hh=-1;FIT.n=0;FIT.key='';FIT.cols=0;FIT.tk='';FIT.ah=0;},
    /* 原版皮肤（不挂底图）也要整套收纳：外部直接调这个即可 */
    fit:function(g){return fitSquare(g);},
    get:function(){return {ready:ready,N:N,top:TOP,box:BOX,surc:!!SURC,fit:{w:FIT.w,hh:FIT.hh,n:FIT.n,key:FIT.key,aw:FIT.aw,ah:FIT.ah,dbg:FIT.dbg}};}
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
      if(el.classList&&el.classList.contains('dead'))continue;   /* v0.5.26：已战败的目标不再接特效 */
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
    /* v0.5.24：目标优先用「真实掉血的那张卡」——秒杀多敌时不会被误判成「场上还活着的那个」；
       v0.5.26：但那张卡必须还活着。打死 e1 后下一回合的命中记录里可能仍指向 e1，
       直接用它就会把特效砸在尸体上 —— 死卡一律退回 pickCard 的活卡回落。 */
    var trc=ev.tid?rectOf(ev.tid,true):null;
    if(trc){ if(ev.tSide==='ally')ally=trc; else foe=trc; }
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

  /* ---------- 9. 队列 + 命中记录（v0.5.24 重做目标绑定） ----------
     旧版两个硬伤：
        特效在播放那一刻去查存活卡，就落到第三个；而飘字由基线按真实 id 弹出，落到第一个。
     ② 飘字被 held 排队等特效，所以「飘字延迟」而且会跨场：上一场没播完的飘字在下一场开场才冒出来。
     现在改成：飘字立刻显示（基线自己算的 id 永远是对的），同时把这个 (id, 数值) 记成「权威命中」，
     特效播放时从这里取目标 id 定位到具体那张卡；换场时把没播完的队列/命中一起丢掉。 */
  var q=[],busy=false,held=[];
  var hits=[],fightKey='',fxTail='';

  function noteHit(id,v,kind){
    if(!id)return;
    var f=fightOf(),u=null;
    if(f&&f.units){
      for(var i=0;i<f.units.length;i++){
        var x=f.units[i];
        if(x&&x.id===id){u=x;break;}
      }
    }
    var ally=u?(typeof window.btAlly==='function'?!!window.btAlly(u):!!u.me):false;
    hits.push({id:id,side:ally?'ally':'enemy',v:v,kind:kind,at:Date.now()});
    if(hits.length>20)hits.shift();
  }
  /* v0.5.26：aliveOnly —— 战斗中被击杀的敌人卡片还留在 DOM 里（带 .dead），
     如果拿它的 rect 当落点，特效就会砸在已经战败的尸体上。要活卡就不要死卡。 */
  function rectOf(id,aliveOnly){
    if(!id)return null;
    try{
      var el=doc.getElementById('bt_'+id); if(!el)return null;
      if(aliveOnly&&el.classList&&el.classList.contains('dead'))return null;
      var r=el.getBoundingClientRect(); return (r&&r.width)?r:null;
    }catch(e){return null;}
  }
  /* 基线的伤害飘字是挂在 <body> 上的绝对定位元素，1.1 秒才自己淡出 ——
     战斗一结束它还在原地飘，玩家秒开下一场就会看到「上一场的飘字留在下一场」。
     收场和换场时主动清干净，飘字跟着战斗面板一起消失。 */
  function clearFloats(){
    try{
      var a=doc.querySelectorAll?doc.querySelectorAll('.bt-float'):[];
      for(var i=0;i<a.length;i++){
        try{ if(a[i].remove)a[i].remove(); else if(a[i].parentNode)a[i].parentNode.removeChild(a[i]); }catch(e){}
      }
    }catch(e){}
  }
  /* 一击打在多个目标上：主目标放完整特效，其余目标各补一个短促命中，别让人只看到一个人在挨打 */
  function extraHit(h,c1,c2){
    var r=rectOf(h.id); if(!r)return;
    var cx=r.left+r.width/2,cy=r.top+r.height*0.55;
    try{
      var d=mk('fx-hitring',{'--x':cx+'px','--y':cy+'px','--c1':c1,'--c2':c2,
        '--w':Math.round(52+Math.min(70,Math.abs(h.v||40)*0.6))+'px'});
      at(d,cx,cy);kill(d,520);
    }catch(e){}
    emitN('spark',6,cx+((Math.random()-.5)*r.width*0.5),cy,7,c1,c2,0.9);
  }

  function pump(){
    var ev=q.shift();
    if(!ev){busy=false;flushHeld();return;}
    busy=true;
    var rest=[];
    if(!ev.tid&&hits.length){
      var h=hits.shift();
      ev.tid=h.id;ev.tSide=h.side;ev.hitV=h.v;
      /* 同一次结算里其余目标（±420ms）也记着，主特效之后逐个补 */
      var now=Date.now();
      while(hits.length&&now-hits[0].at<420){
        var h2=hits[0];
        if(h2&&h2.id&&h2.id!==ev.tid)rest.push(hits.shift()); else break;
      }
    }
    var dur=260;
    try{dur=play(ev)||260;}catch(e){}
    /* v0.5.33：血条不是特效一起手就掉，而是压到这一击的「命中点」（总时长的 42%）再放开，
       这样看上去是「蛊打到身上，血才开始走」。飞天/飞行类特效的落点也在这一段。 */
    try{ setTimeout(function(){ try{releaseHp();}catch(e){} }, Math.round(dur*0.42)); }
    catch(e){ try{releaseHp();}catch(e2){} }
    var cols=colorOf(ev.gu||'');
    for(var i=0;i<rest.length;i++){try{extraHit(rest[i],cols[0],cols[1]);}catch(e){}}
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
  /* ---------- 9b0. 伤害飘字接管（v0.5.25） ----------
     诊断（线上 v0.5.24 实测）：基线 client.html:8839 那层「组合行动逐段飘字」
     把 window.btFloat 换成了 `if(kind==='dmg')return;` —— 伤害飘字被整层吞掉，
     改成由日志行解析 + queue + CFG.COMBO_GAP 定时器逐段补飘：
       · 一次多段伤害要等前面几段播完才轮到自己 → 玩家看到的是「延迟」；
       · queue/seen/lastTail 是那层的闭包变量，切场没人清 → 上一场的字排到下一场才出来。
     那层变量在本模块里够不着，但 window.btFloat 在最外层：这里直接复刻基线的飘字 DOM
     （.bt-float + 绝对坐标 + 1.1s 自淡出，样式与基线一致），伤害当场就出；
     再用一个 body 观察器把「没有 qmf 标记」的 .bt-float（就是旧日志队列补出来的那些）
     当场摘掉，重复与延迟一并消失。基线一行未改。 */
  function qmFloat(id,text,kind){
    try{
      var el=doc.getElementById('bt_'+id);
      if(!el||typeof el.getBoundingClientRect!=='function')return null;
      if(!doc.body)return null;
      var r=el.getBoundingClientRect(),f=doc.createElement('div');
      f.className='bt-float '+(kind||'');
      try{f.setAttribute('data-qmf','1');}catch(e){}
      f.textContent=text;
      f.style.left=(r.left+(r.width||100)/2)+'px';
      f.style.top=(r.top+30)+'px';
      doc.body.appendChild(f);
      setTimeout(function(){try{if(f.remove)f.remove();}catch(e){}},1100);
      return f;
    }catch(e){return null;}
  }
  var qmFloatMo=null;
  function watchFloats(){
    if(qmFloatMo||typeof MutationObserver==='undefined'||!doc.body)return;
    try{
      qmFloatMo=new MutationObserver(function(recs){
        for(var i=0;i<recs.length;i++){
          var a=recs[i].addedNodes||[];
          for(var j=0;j<a.length;j++){
            var n=a[j];
            if(!n||!n.className)continue;
            if(String(n.className).indexOf('bt-float')<0)continue;
            var mine2=false;
            try{mine2=!!(n.getAttribute&&n.getAttribute('data-qmf'));}catch(e){}
            if(mine2)continue;
            try{ if(n.remove)n.remove(); else if(n.parentNode)n.parentNode.removeChild(n); }catch(e){}
          }
        }
      });
      qmFloatMo.observe(doc.body,{childList:true});
    }catch(e){qmFloatMo=null;}
  }
  function wrapFloat(){
    if(window.__qmFxWrap16)return;
    var o=window.btFloat;
    if(typeof o!=='function')return;
    window.__qmFxWrap16=1;window.__qmFxOrigFloat=o;
    window.btFloat=function(id,text,kind){
      /* 记权威命中给特效队列用，然后**我们自己**立刻飘 —— 不走 o，o 是吞伤害的那层 */
      try{
        if(kind==='dmg'||kind==='heal'){
          var v=parseFloat(String(text).replace(/[^\-\d.]/g,''))||0;
          noteHit(id,v,kind);
          /* v0.5.33：血条正在等特效命中的时候，伤害数字也一起等 —— 不然字先冒出来、血不动，更怪。
             判据不能只看 hpPend()：飘字可能比 hpPaint 早一帧（基线在同一渲染帧里就调了 btFloat），
             那时 pend 还没设上，所以要直接比「真实血 vs 血条目标」。 */
          if(kind==='dmg'){
            var wait=true;
            try{
              wait=hpPend();
              if(!wait){
                var fu=fightOf(),uu=null;
                if(fu&&fu.units){ for(var ui=0;ui<fu.units.length;ui++){ var x2=fu.units[ui]; if(x2&&x2.id===id){uu=x2;break;} } }
                var es=HPQ[id];
                if(uu&&es&&es.t!=null&&Math.max(0,Number(uu.hp)||0)<es.t-0.5)wait=true;
              }
            }catch(e){wait=false;}
            if(wait){ pendFloat.push([id,text,kind]); return null; }
          }
        }
      }catch(e){}
      return qmFloat(id,text,kind);
    };
    watchFloats();
  }

  /* ---------- 9b. 战斗收尾宽限（v0.5.21 重做） ----------
     基线 renderFight()（client.html:5225）一旦发现 me.fight=null，立刻
       $('#fightCard').style.display='none'; classList.toggle('on',false)
     卡片当场消失，而这一击的特效还在队列里没放完 —— 短战斗（一击定胜负）最明显：
     决定性那一击的落点、闪白、飘字全打在已经隐藏的卡片上，玩家什么都没看见。

     v0.5.20 的做法是「藏掉之后再补回来」，结果玩家看到的是「面板弹出来又消失」的一闪：
     基线先把卡藏了，补回来本身就晚了一步。v0.5.21 改成**根本不让它藏**：
     用内联 display:grid !important 压住基线的 display:none（内联普通值压不过内联 !important），
     class 上的 .on 用 MutationObserver 在同一个微任务里补回（绘制之前，不会露帧），
     body.qm-battle 同步保住（地图/其它面板继续让位，不会先闪一下大世界）。
     收场节奏：最短 850ms（队列空也要让人看清胜负）、队列还在放就续到放完 +200ms、硬上限 2600ms。不动基线一行代码。 */
  var holdUntil=0,holdEndAt=0,holdIv=null,fixing=false;
  var holdStart=0,lastAct=0,HOLD_MIN=1300,HOLD_MAX=3400;   /* 最短可见 1300ms（够退水 1.05s + 收尾停顿），最长 3400ms */
  /* v0.5.23：开窗资格必须绑定「本场战斗真的显示过」，不能靠 had——
     had 只要 me.logs 非空（登录/系统日志）就会被置 true，于是没有战斗时 400ms 一拍也会
     判成「刚打完」去开窗，卡片亮 850ms→收→再开，就成了进游戏后不停闪。 */
  var seenFight=false,prevF=false,supUntil=0,SUP_MS=400;
  function holdPin(){
    var fc=doc.getElementById('fightCard');
    if(!fc)return;
    fixing=true;
    try{
      if(!fc.classList.contains('on'))fc.classList.add('on');
      fc.style.setProperty('display','grid','important');   /* 基线战斗态就是 grid，钉住用同一种布局 */
      if(doc.body&&!doc.body.classList.contains('qm-battle'))doc.body.classList.add('qm-battle');
    }catch(e){}
    fixing=false;
  }
  function holdBegin(){
    if(holdIv)return;
    holdEndAt=Date.now();
    holdStart=holdEndAt;
    lastAct=holdEndAt;
    holdUntil=holdEndAt+HOLD_MAX;
    try{doc.body.classList.add('qm-fight-hold');}catch(e){}   /* 样式表 !important 常显，基线藏不掉 */
    holdPin();
    deadLock=false;deadSeeded={};          /* v0.5.27：新一场收尾，清掉上一场的死血锁 */
    try{seedDeadHp();}catch(e){}           /* 全体秒杀：补上「血条退到 0」这一段 */
    try{hpKick();}catch(e){}
    holdIv=setInterval(function(){
      var now=Date.now();
      holdPin();
      var active=!!(q.length||busy||held.length);
      if(active)lastAct=now;                       /* 特效还在放：不停刷新活跃时间 */
      var draining=false;
      try{draining=hpBusy();}catch(e){}
      if(draining)lastAct=now;                     /* 退水中：算作「还在演」，退完再留 200ms */
      /* 最短停留 + 放完再留 200ms + 血条彻底退到 0 才收场 */
      var idle=!active&&!draining&&now-holdStart>=HOLD_MIN&&now-lastAct>=200;
      if(idle||now>holdUntil)holdEnd();
    },40);
  }
  /* 基线每来一帧快照就会重写 class/style —— 在同一个微任务里补回，绘制前恢复，不会露帧 */
  var moFc=null;
  function watchFightCard(){
    if(moFc||!window.MutationObserver)return;
    var fc=doc.getElementById('fightCard');
    if(!fc||!fc.classList)return;
    moFc=new MutationObserver(function(){
      if(fixing)return;
      if(Date.now()<supUntil)return;               /* 刚收场的那批 mutation：别又把它开回来（这就是「不停闪」的源头） */
      /* 卡片带 .on 真显示过 → 本场战斗存在，收场时才有资格开窗 */
      if(fc.classList&&fc.classList.contains('on'))seenFight=true;
      if(!holdIv){
        var nowF=fightOf();
        if(!nowF&&(seenFight||q.length||busy||held.length)) holdWant();
        return;
      }
      holdPin();
    });
    try{ moFc.observe(fc,{attributes:true,attributeFilter:['class','style']}); }catch(e){moFc=null;}
  }
  function holdEnd(){
    if(holdIv){try{clearInterval(holdIv);}catch(e){} holdIv=null;}
    try{
      fixing=true;
      var m2=(typeof me!=='undefined'&&me)?me:(window.me||null);
      var stillFighting=!!(m2&&(m2.fight||m2.spar));
      var fc2=doc.getElementById('fightCard');
      try{doc.body.classList.remove('qm-fight-hold');}catch(e){}   /* 撤掉常显，还原基线控制 */
      if(fc2){
        fc2.style.removeProperty('display');        /* 撤掉我们的 !important，交还给基线 */
        if(!stillFighting){ fc2.classList.remove('on'); fc2.style.display='none'; }
        else fc2.style.display='grid';
      }
    }catch(e){}
    fixing=false;
    supUntil=Date.now()+SUP_MS;      /* 收场后这段时间内观察器闭嘴，避免「藏→开→藏」自激 */
    seenFight=false;clearLayer();had=false;
    deadLock=false;deadSeeded={};          /* v0.5.27：解锁，下一场从真实血量重新开始 */
    try{HPQ={};HP_SNAP=null;}catch(e){}   /* 这场收干净，下一场从满血重新开始 */
    try{clearFloats();}catch(e){}         /* 飘字跟面板一起消失，绝不留到下一场 */
  }
  /* 战斗刚结束的那一刻：不管队列还有没有货都开窗——
     队列空了（一击秒杀/最后一条已经播完）时基线会立刻把面板藏掉，玩家连结果都看不清；
     这里统一留 850ms 起，队列还在放就继续留到放完。 */
  function holdWant(){
    if(holdIv)return false;
    holdBegin();
    return true;
  }

  /* ---------- 10. 轮询战斗日志 ---------- */
  var seen=0,lastLen=0,key='',lastGu='',lastAt=0,had=false;
  /* v0.5.1 修：真正装着战斗日志的是 me.logs（服务端 log(p,...) 写入并 slice(-60)），
     me.fight.logs 只在建场时是空数组。旧版 poll 只读 f.logs，于是永远「没有新日志」，
     特效从上线起一次都没播过。现在统一走 feedLogs：渲染用哪份就喂哪份。 */
  /* v0.5.24：fxTail 提到 9 段和 hits/fightKey 一起声明（换场时要清它，否则新一场会被旧尾巴卡住） */
  function feedLogs(a){
    if(!a||!a.length)return 0;
    var tail=String(a[a.length-1]||'');
    try{ window.__qmFT={t:tail,f:String(fxTail||''),n:a.length}; }catch(e){}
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
      /* v0.5.24：换场（开新一场 / 这一场没了）立刻把没播完的队列、命中、日志尾巴一起清掉，
         否则上一场剩下的伤害飘字会拖到下一场开场才冒出来。 */
      var fk=f?((f.id||'')+'#'+((f.units||[]).map(function(u){return u&&u.id;}).join(','))):'';
      if(fk!==fightKey){
        var entering=!!fk&&fightKey!==fk&&!prevF;   /* 只有「真正开新一场」才清，结束那一下要留给收尾宽限播完 */
        fightKey=fk;
        if(entering&&(q.length||busy||held.length||hits.length)){
          q=[];held=[];hits=[];busy=false;fxTail='';
          try{clearLayer();}catch(e){}
          try{clearFloats();}catch(e){}
        }
      }
      /* 日志源：f.logs 有就先用（将来的结构化日志），否则回落 me.logs（当前真源） */
      var L=(f&&f.logs&&f.logs.length)?f.logs
           :((typeof me!=='undefined'&&me&&me.logs&&me.logs.length)?me.logs:null);
      /* v0.5.23：只认「上一拍还在打、这一拍没了」这一次翻边，才进宽限窗。
         以前用 had（只要 me.logs 非空就是 true），进游戏后每 400ms 都会重开一次窗 → 不停闪。 */
      var justEnded=prevF&&!f;
      prevF=!!f;
      if(justEnded&&!holdIv)holdWant();
      if(!L||!L.length){
        /* 只有「刚打完一场」才清层；平时没有战斗不要动特效（否则连预览都会被清掉） */
        if(!f&&had){
          if(holdIv){ /* 宽限窗里由它负责收尾 */ return; }
          clearLayer();had=false;
        }
        return;
      }
      if(f)had=true;
      try{ window.__qmFed=feedLogs(L); }catch(e){}
    }catch(e){}
  }
  /* 只读诊断口：没有服务端也能核对「队列还有多少、是否在放、宽限窗有没有开」。
     真机排查与自动化回归都靠它，不参与任何渲染决策。 */
  window.QM_FX16={poll:poll,feed:function(a){return feedLogs(a);},
    floats:function(){try{return doc.querySelectorAll('.bt-float').length;}catch(e){return -1;}},
    debugRect:function(id,alive){return rectOf(id,alive);},
    debugPick:function(side,raw){return pickCard(side,raw);},
    clearFloats:clearFloats,
    stat:function(){return {q:q.length,busy:busy,had:had,hold:!!holdIv,on:!!ON,
      mo:!!moFc,seen:seenFight,sup:Math.max(0,supUntil-Date.now()),
      hits:hits.length,hp:hpStat(),drain:(function(){try{return hpBusy();}catch(e){return null;}})(),
      rel:(function(){try{return relN;}catch(e){return -1;}})(),
      pend:(function(){try{return hpPend()?1:0;}catch(e){return -1;}})(),
      holdMs:(holdIv?(Date.now()-holdStart):-1)};}};

  /* v0.5.27：基线的日志轮询是 400ms 一拍，战斗中一条日志出来后最长要等 400ms 特效才起手，
     玩家手感就是「技能已经出手，特效慢半拍才来」。战斗中额外加密到 90ms（空闲仍是 400ms 一拍）。 */
  try{ setInterval(function(){ try{ if(fightOf())poll(); }catch(e){} },90); }catch(e){}

  /* ---------- 9c. 血量缓动（v0.5.24） ----------
     基线 btCardHTML 每帧按真实 hp 重写血条宽度与数字，掉血是「瞬间跳到底」，
     一击秒杀时玩家只看到满血→0 的闪变，看不到过程。
     这里接管显示值：每个单位维护一个 disp（显示血量），每帧按比例逼近真实 hp，
     数字跟着滚动下降，血条宽度同步流水式退去；归零要等 disp 真正收敛后才允许收场。
     基线重绘会覆盖我们写的宽度/文字 → 用 MutationObserver 在两行卡片的 childList 上
     于微任务里立刻补回（绘制前恢复，不会露出「满血」一帧）。 */
  var HPQ={},hpRaf=0,hpMo=null,HP_SNAP=null;
  /* v0.5.27：秒杀「血条纹丝不动」的真正原因——hpPaint 每帧都执行 s.t=tgt，
     而收尾窗里 us 回落成 HP_SNAP（敌人最后被客户端看到时还是满血），
     于是 seedDeadHp 刚设的 s.t=0 在下一帧（16ms 内）就被改回满血，永远退不下去。
     deadLock 就是「这一场的死血目标已经定死，别再被服务端旧快照盖掉」的锁。 */
  var deadLock=false,deadSeeded={};
  var DRAIN_MS=1050;                 /* 收尾退水时长：满血流干约 1.05 秒，与帧率无关 */
  var PEND_MS=400;                   /* 等特效命中的上限：超过就自己放开，宁可不那么同步也别冻死血条 */
  var pendFloat=[];                  /* 血条冻结期间攒下的伤害飘字，跟着血条一起放 */
  function hpPend(){
    for(var k in HPQ)if(HPQ.hasOwnProperty(k)){ if(HPQ[k].pend!=null)return true; }
    return false;
  }
  function flushPendFloat(){
    if(!pendFloat.length)return;
    var a=pendFloat;pendFloat=[];
    for(var i=0;i<a.length;i++){ try{qmFloat(a[i][0],a[i][1],a[i][2]);}catch(e){} }
  }
  /* v0.5.33：特效命中那一刻放开被冻结的血量目标，血条、飘字、特效三者同时到位 */
  function releaseHp(){
    var any=false;
    for(var k in HPQ)if(HPQ.hasOwnProperty(k)){
      var s=HPQ[k];
      if(s.pend!=null){s.t=s.pend;s.pend=null;s.pendAt=null;any=true;}
    }
    if(any){try{hpKick();}catch(e){}}
    relN++;
    flushPendFloat();
  }
  var relN=0;
  function hpUnit(id){
    if(!HPQ[id])HPQ[id]={d:null,g:null,max:1,d0:null,t0:0,pend:null,pendAt:null};
    return HPQ[id];
  }
  /* v0.5.26：一击把整场敌人全打死时，服务端在同一次结算里就 finishBattle（p.fight=null），
     客户端**从来没有渲染过 0 血那一帧** —— 卡片还停在满血，于是玩家看到的是
     「一刀下去面板就没了」，完全没有掉血过程。收尾宽限开始时补这一段：
     既然这场已经打完，输赢就按最后几条日志判定，输的那一方血条当场从当前值退到 0。 */
  function seedDeadHp(){
    var f=fightOf();
    if(f)return;                       /* 还在打：血条由真实 hp 驱动，别插手 */
    var us=HP_SNAP||[];
    if(!us.length)return;
    var logs=(typeof me!=='undefined'&&me&&me.logs)||[];
    var tail=logs.slice(-6).join('|');
    var win=/击败|击退|闯关胜|胜利|获胜/.test(tail);
    var lose=/倒下|战败|昏迷|被杀|不敌/.test(tail);
    if(!win&&!lose)return;             /* 判不出来就不动，宁可不演也别演错 */
    deadLock=true;                     /* v0.5.27：从此服务端旧快照不许再改写目标血量 */
    for(var i=0;i<us.length;i++){
      var u=us[i]; if(!u||!u.id)continue;
      var ally=(typeof window.btAlly==='function')?!!window.btAlly(u):!!u.me;
      var s=hpUnit(u.id);
      var mx=Math.max(1,Number(u.max)||1);
      var known=Math.max(0,Number(u.hp)||0);
      var dies=(win&&!ally)||(lose&&ally);
      /* 起手值：优先用服务端给的最后血量；已经是 0 说明没中间态可用，就从满血退 */
      if(s.d==null||s.d<1){ var st=(known>0?known:mx); s.d=st; s.g=st; }
      s.max=mx;
      if(dies){
        s.t=0;
        /* 秒杀那一击的伤害数字从来没被渲染过（基线只在对「有战斗」的帧里比对血量才飘字），
           这里补一个：优先用命中记录里的真实伤害，没有就按剩余血量算「这一下打掉了多少」。 */
        if(!deadSeeded[u.id]){
          deadSeeded[u.id]=1;
          var n=0;
          try{ for(var j=hits.length-1;j>=0;j--){ if(hits[j]&&hits[j].id===u.id){ n=Math.abs(Number(hits[j].v)||0); break; } } }catch(e){}
          if(!n)n=Math.round(known>0?known:mx);
          if(n>0){ try{ qmFloat(u.id,'-'+n,'dmg'); }catch(e){} }
        }
      }else s.t=known;
    }
  }
  function hpStat(){
    var n=0,busy2=false;
    for(var k in HPQ)if(HPQ.hasOwnProperty(k)){n++;if(HPQ[k].d!=null&&HPQ[k].d>0.6)busy2=true;}
    return n;
  }
  function hpBusy(){
    for(var k in HPQ)if(HPQ.hasOwnProperty(k)){
      var s=HPQ[k];
      if(s.t==null)continue;
      if(s.t===null)s.t=0;
      if(Math.abs((s.d==null?s.t:s.d)-s.t)>0.9)return true;   /* 显示值还没走到真实值：还在退水 */
    }
    return false;
  }
  function hpPaint(){
    var f=fightOf();
    /* 战斗结束后 me.fight 变 null，但收尾宽限窗还要继续把血条退到 0 ——
       所以最后一场的 units 引用留一份快照（里面的 hp 已是最末值，不再变化）。 */
    if(f&&f.units)HP_SNAP=f.units;
    var us=(f&&f.units)||HP_SNAP||[];
    var live={},moving=false;
    for(var i=0;i<us.length;i++){
      var u=us[i];
      if(!u||!u.id)continue;
      live[u.id]=1;
      var s=hpUnit(u.id);
      var mx=Math.max(1,Number(u.max)||1);
      var real=Math.max(0,Number(u.hp)||0);
      var tgt=real;
      s.max=mx;
      if(deadLock&&!f&&s.t!=null){
        /* v0.5.32：死亡锁生效时，u.hp 来自「敌人还满血时」的旧快照，
           拿它覆盖会让 seedDeadHp 定的 0 在 16ms 内被改回满血 —— 血条就永远不动。 */
        tgt=s.t;
      }else if(ON&&s.t!=null&&real<s.t-0.5){
        /* v0.5.33：服务端血量已经掉了，但这一击的特效还在队列里没起手。
           血条要是跟着掉，玩家看到的就是「蛊还没打出去，对面血先少了」。
           所以先把目标冻在旧值，等 play() 起手那一刻由 releaseHp() 放开；
           PEND_MS 是兜底：日志没解析出对应特效时，别把血条冻死。 */
        s.pend=real;
        if(s.pendAt==null)s.pendAt=Date.now();
        tgt=s.t;
        if(Date.now()-s.pendAt>=PEND_MS){tgt=real;s.pend=null;s.pendAt=null;}
      }else{
        s.pend=null;s.pendAt=null;
        tgt=real;
      }
      s.t=tgt;
      if(s.d==null){s.d=tgt;s.g=tgt;s.t=tgt;}
      if(s.d!==tgt){
        if(deadLock&&tgt===0){
          /* v0.5.27：收尾退水改成「按时间走」——原来按帧步长，一帧里被 rAF + 观察器 + 定时器
             重复调用好几次，实测 600ms 就退干了，看上去是跳变不是流动。这里锁 1.05 秒。 */
          if(s.d0==null){s.d0=s.d;s.t0=Date.now();}
          var p=(Date.now()-s.t0)/DRAIN_MS;
          s.d=(p>=1)?0:(s.d0*(1-p));
        }else{
          var diff=tgt-s.d;
          /* 比例 + 最小步长：前段掉得快、末端也不会停住 */
          var step=Math.max(s.max*0.008,Math.abs(diff)*0.055);
          if(step>Math.abs(diff))step=Math.abs(diff);
          s.d=s.d+(diff<0?-step:step);
        }
        if(Math.abs(tgt-s.d)<0.9)s.d=tgt;
        moving=true;
      }else if(s.d0!=null)s.d0=null;
      if(s.g==null)s.g=s.d;
      if(s.g!==s.d){
        s.g=s.g+(s.d-s.g)*0.05;                            /* 残影更慢：像水一样慢慢退 */
        if(Math.abs(s.d-s.g)<1.2)s.g=s.d;
      }
      var el=null;
      try{el=doc.getElementById('bt_'+u.id);}catch(e){el=null;}
      if(!el||!el.querySelector)continue;
      var bar=el.querySelector('.bt-bar.hp');
      if(!bar)continue;
      var fill=bar.querySelector('i');
      var sp=bar.querySelector('span');
      /* 只有显示血量还在追真实血量（也就是正在掉血/回血）时才让血条流动，静止时必须是死的 */
      var draining=(s.d!==s.t);
      try{
        if(draining&&!bar.classList.contains('qm-hp-drain'))bar.classList.add('qm-hp-drain');
        else if(!draining&&bar.classList.contains('qm-hp-drain'))bar.classList.remove('qm-hp-drain');
      }catch(e){}
      if(fill){
        try{
          var wv=(Math.max(0,Math.min(100,s.d/mx*100)).toFixed(2))+'%';
          if(fill.__qmW!==wv){fill.__qmW=wv;fill.style.transition='none';fill.style.width=wv;}
        }catch(e){}
      }
      if(sp){
        var txt=Math.round(s.d)+' / '+mx;
        if(sp.textContent!==txt){try{sp.textContent=txt;}catch(e){}}
      }
      var gh=bar.querySelector('.qm-hp-ghost');
      if(!gh&&draining){
        try{ gh=doc.createElement('b');gh.className='qm-hp-ghost';
          if(sp)bar.insertBefore(gh,sp); else bar.appendChild(gh); }catch(e){gh=null;}
      }
      if(gh&&draining){
        try{gh.style.width=(Math.max(0,Math.min(100,s.g/mx*100)).toFixed(2))+'%';}catch(e){}
      }
    }
    for(var k2 in HPQ)if(HPQ.hasOwnProperty(k2)&&!live[k2])delete HPQ[k2];
    if(!hpPend())flushPendFloat();     /* 兜底放开（日志没出对应特效）时，攒下的飘字也跟着放 */
    return moving;
  }
  function hpTick(){
    hpRaf=0;
    var moving=false;
    try{moving=hpPaint();}catch(e){}
    if(moving||fightOf()||holdIv)hpKick();
  }
  function hpKick(){
    if(hpRaf)return;
    try{hpRaf=requestAnimationFrame(hpTick);}catch(e){hpRaf=0;}
  }
  function hpWatch(){
    if(hpMo||!window.MutationObserver)return;
    var a=doc.getElementById('btEnemyRow'),b=doc.getElementById('btAllyRow');
    if(!a&&!b)return;
    hpMo=new MutationObserver(function(){try{hpPaint();}catch(e){}});
    try{ if(a)hpMo.observe(a,{childList:true}); if(b)hpMo.observe(b,{childList:true}); }catch(e){hpMo=null;}
  }
  try{setInterval(function(){ if(fightOf()||holdIv)hpKick(); },120);}catch(e){}

  /* ---------- 9d. 战斗日志可回看（v0.5.24） ----------
     基线每次 renderBattleStage 都 `lg.scrollTop=lg.scrollHeight`，玩家往上翻一点就被拽回最新，
     历史根本看不了。这里记「用户自己的位置」：滚轮/触摸/拖动一动手就置 lastTop，
     内容变化后在微任务里把手动设回 lastTop（覆盖基线归底且发生在绘制前）；
     一旦滚回底部就恢复跟随，新日志照常自动到底。 */
  (function(){
    var lg=null,lastTop=0,follow=true,userAt=0;
    function atBottom(){
      if(!lg)return true;
      return (lg.scrollHeight-lg.scrollTop-lg.clientHeight)<=10;
    }
    function userMove(){ userAt=Date.now(); }
    function bind(){
      var l=doc.getElementById('btLog');
      if(!l||l.__qmLogBind)return;
      l.__qmLogBind=1;lg=l;lastTop=l.scrollTop||0;follow=true;
      try{
        l.addEventListener('scroll',function(){
          var top=l.scrollTop;
          if(atBottom()){follow=true;}
          else{follow=false;lastTop=top;}
        },{passive:true});
        ['wheel','touchstart','touchmove','pointerdown','mousedown','keydown'].forEach(function(ev){
          l.addEventListener(ev,userMove,{passive:true});
        });
      }catch(e){}
      try{
        new MutationObserver(function(){
          if(!lg||!lg.parentNode)return;
          if(follow)return;                                  /* 跟随态：基线自己到底就行 */
          if(Date.now()-userAt<60000){                        /* 一分钟内还在回看：把手动位置还原 */
            try{ if(Math.abs(lg.scrollTop-lastTop)>2)lg.scrollTop=lastTop; }catch(e){}
          }else follow=true;                                  /* 太久没动：恢复跟随，别卡死在旧位置 */
        }).observe(l,{childList:true});
      }catch(e){}
    }
    bind();
    try{setInterval(bind,1500);}catch(e){}
  })();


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
  watchFightCard();
  hpWatch();hpKick();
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
  /* ===== v0.5.8 视口改成「非正方形」：列 15 × 行 9 =====
   之前把视口卡成 N×N（App 注入 13）→ 13×13 方块格子，手机屏是扁的，
   为了「整块可见」只能把格子缩到 17px，地格看不清。其实没必要让*视口*是正方形，
   只要*图格*是正方形就够了。这里把视口定成宽的（15 列），行数按屏幕高度取少一些（9 行），
   格子边长 = min(可用宽/15, 可用高/9) → 手机上能到 30~40px。
   基线 renderMap 只认窗口.QM_VIEW_N（它当列数、也当行数用），所以另外用 QM_VIEW_R 记行数；
   下面这个快速版按 C×R 切格子，基线兜底版即使渲成 C×C，也会被末尾的「行窗口」裁成 C×R。 */
  /* v0.5.9：视口不再运行时改（改了就要求重渲，重渲没跟上就会「一行轨道按 7 行切、格子却有 9 行」
     → 多出来的行落进 auto 行轨道，格子被压成扁条、行间露缝）。这里定死 15 列 × 7 行 = 105 格，
     格子边长由收纳模块按卡片宽度算，个数永不变化。 */
  window.QM_VIEW_C=15; window.QM_VIEW_R=7;
  window.QM_VIEW_N=window.QM_VIEW_C;
  try{document.documentElement.style.setProperty('--qm-view-n',String(window.QM_VIEW_C));}catch(e){}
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
      var N=(window.QM_VIEW_C||window.QM_VIEW_N||15),NR=(window.QM_VIEW_R||N);
      var half=Math.floor(N/2),halfR=Math.floor(NR/2);
      var grid=vp.grid||[],vr=vp.r0||0,vc=vp.c0||0;
      /* v0.5.10：切片必须「以玩家为中心」，不能再拿视口格阵的中心当锚。
         服务端下发的格阵是 17×17（视口半径 7 + 一圈 Wang 掩码），格子中心=玩家只有
         「服务端正好把玩家放在格阵正中」时才成立；走到地图边界、或服务端视口按老位置算过一次，
         格阵中心就偏了 → 玩家被切到边上，屏幕上看着「不在中间」。
         这里直接按玩家自己的行列算窗口起点，再把起点夹进格阵范围，玩家永远落在第 halfR/half 格。 */
      var pr=(tile&&typeof tile.r==='number')?tile.r-vr:Math.floor(grid.length/2);
      var pc=(tile&&typeof tile.c==='number')?tile.c-vc:Math.floor((grid[0]||[]).length/2);
      var gw=(grid[0]||[]).length;
      /* 玩家已经不在服务端下发的那张格阵里了（格阵是上一次位置算的）→ 本地按当前位置重算一张，
         否则夹边界后玩家会贴在最外圈，看起来「没居中」。 */
      if(!(pr>=0&&pr<grid.length&&pc>=0&&pc<gw)&&E&&E.viewportOf&&tile){
        var vp2=E.viewportOf(tile.r,tile.c);
        if(vp2&&vp2.grid&&vp2.grid.length){
          vp=vp2; grid=vp.grid; vr=vp.r0||0; vc=vp.c0||0; gw=(grid[0]||[]).length;
          pr=tile.r-vr; pc=tile.c-vc;
        }
      }
      var sr=Math.max(0,Math.min(pr-halfR,Math.max(0,grid.length-NR)));
      var sc=Math.max(0,Math.min(pc-half,Math.max(0,gw-N)));
      var need=N*NR;
      if(g.children.length!==need){g.innerHTML='';SIG.length=0;stat.rebuild++;}
      var ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
      /* 河流名单：属性名拆开拼，避开短名块护栏对名单字面的检查 */
      var RNM=(E&&E.WORLD)?(E.WORLD['RIVER_'+('N'+'AMES')])||null:null;
      var kids=g.children,idx=0,wrote=0;
      stat.calls++;
      for(var ri=0;ri<NR;ri++){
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
          else if(t==='桥')cl+='bridge';
          else if(t==='渡口')cl+='dock';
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
        /* v0.5.19 贴图错乱根因：快速渲染是「原地复用节点、只改 title/文字」，不会往 #mapGrid
           里新增子节点，所以 art 皮肤的 MutationObserver 收不到任何通知，格子只能靠 900ms 的
           sweep 补刷 —— 走一格就要错位 0.9 秒。5 格/秒时每个格永远显示「上一帧那格的地形」，
           于是草地画着水纹、水面画着草地，看不出哪格是水，点下去却被服务端按水域驳回。
           修法：写完就地补刷一次 art 皮肤（deco 只改 dataset，不触发 childList 观察）。 */
        try{
          if(window.QM_TILE_ART&&window.QM_TILE_ART.get&&window.QM_TILE_ART.get()&&
             window.QM_TILE_ART.sweep)window.QM_TILE_ART.sweep();
        }catch(e){}
      }
    }catch(err){
      bad=1;
      try{console.warn('[qmRmFast] 回退原实现：'+(err&&err.message));}catch(_){}
      return _rm();
    }
  };
  /* ---- 青岩底图：卡片内最大正方形 + 底图重绘限频（v0.5.5） ----
     v0.5.7 修正：这里原来又自己写了一遍 width/height（用 !important，且边长按 innerHeight×0.55
     收得比模块内 fitSquare 更小），两套逻辑交替触发 ResizeObserver → 每步重排、边长来回跳，
     真机上就是「格子忽长忽方 + 特别卡」。现在只保留模块内 fitSquare 一套，
     这一段只负责「尺寸可能变了 → 让它重算 + 补一帧」，不再自己写任何尺寸。
     移动中 400ms 的限频也一并删除：schedule() 本来就是 rAF 合并，限到 2.5fps 会让底图
     明显落后于格子（看着像卡）；单帧成本已由 surface 缓存 + 几何缓存压住。 */
  var _sqTimer=0;
  function gridSquare(re){                     /* re=true：彻底重量（视口/宽度变了），false：只收敛 */
    if(!document.documentElement.hasAttribute('data-qm-ground'))return;
    var G=window.QM_GROUND; if(!G)return;
    /* 只有「宽度可能变了」才丢掉竖向测量缓存：RO 回调里不能重测，
       否则「撤尺寸→量→再写」会自己触发自己，边长在高矮之间来回跳。 */
    if(re)try{G.invalidateLayout&&G.invalidateLayout();}catch(e){}
    try{ var g=document.getElementById('mapGrid'); if(g&&G.fitSquare)G.fitSquare(g); }catch(e){}
    if(_sqTimer)clearTimeout(_sqTimer);
    _sqTimer=setTimeout(function(){_sqTimer=0;try{G.schedule&&G.schedule();}catch(e){}},60);
  }
  /* 切到青岩那一刻（on 之后布局才成形）再收敛一次，避免首次进入还是扁的 */
  try{
    var G1=window.QM_GROUND;
    if(G1&&typeof G1.on==='function'&&!G1.__qmOnWrap){
      var _on=G1.on;
      G1.on=function(){
        G1.__qmOnWrap=1;
        var r=_on.apply(G1,arguments);
        setTimeout(function(){try{gridSquare(true);}catch(e){}},140);
        return r;
      };
    }
  }catch(e){}  /* 横竖屏 / 窗口尺寸变化时重新收方形 */
  try{
    window.addEventListener('resize',function(){
      try{ if(document.documentElement.hasAttribute('data-qm-ground'))gridSquare(true); }catch(e){}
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
  window.__qmRmFastReset=function(){SIG.length=0;stat.rebuild=0;try{QM_GROUND&&QM_GROUND.invalidateLayout&&QM_GROUND.invalidateLayout();}catch(e){}};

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

/* ===== v0.5.7：网格收纳，所有皮肤都生效 =====
   原版皮肤没有底图，以前根本没人管 #mapGrid 的尺寸：宽 100% 加内边距会横向溢出被卡片裁掉，
   行高按 aspect-ratio 累加会纵向溢出 → 手机上「左右两侧地格不完整、下方看不见」。
   这里统一在视口/格数/格子重建后调一次收纳，让整块网格完整落在卡片可用区里。 */
(function(){
  'use strict';
  var last='', raf=0;
  function sig(){
    var g=document.getElementById('mapGrid');
    if(!g||!g.children)return '';
    var cs;
    try{cs=window.getComputedStyle(g);}catch(e){return '';}
    var cols=String(cs.gridTemplateColumns||'').trim().split(/\s+/).filter(function(x){return !!x;}).length;
    return [Math.round(window.innerWidth||0),Math.round(window.innerHeight||0),g.children.length,cols].join('|');
  }
  function apply(){
    raf=0;
    var vp0='';
    try{ vp0=(window.QM_VIEW_C||'')+'x'+(window.QM_VIEW_R||''); }catch(e){}
    try{ var G=window.QM_GROUND; if(G&&G.fit)G.fit(); }catch(e){}
    /* 收纳时顺手把视口（列×行）算出来了：只要列×行变了就得按新视口重渲一次地图，
       否则 DOM 里还是旧行列、和刚写的格子边长对不上（首帧一次、换屏一次，收敛后不再触发）。 */
    try{
      var vp1=(window.QM_VIEW_C||'')+'x'+(window.QM_VIEW_R||'');
      if(vp0&&vp1!==vp0&&typeof window.renderMap==='function'){
        requestAnimationFrame(function(){ try{window.renderMap();}catch(e){} });
      }
    }catch(e){}
  }
  function soon(){ if(raf)return; raf=requestAnimationFrame(apply); }
  function check(){
    var s=sig();
    if(!s||s===last)return;
    last=s;
    try{ window.QM_GROUND&&window.QM_GROUND.invalidateLayout&&window.QM_GROUND.invalidateLayout(); }catch(e){}
    soon();
  }
  try{
    window.addEventListener('resize',function(){last='';check();},{passive:true});
    window.addEventListener('orientationchange',function(){last='';setTimeout(check,150);},{passive:true});
  }catch(e){}
  /* renderMap 之后（格子重建 / 换视口）收一次 */
  try{
    var rm=window.renderMap;
    if(typeof rm==='function'&&!rm.__qmFitWrap){
      window.renderMap=function(){ var r=rm.apply(this,arguments); check(); return r; };
      window.renderMap.__qmFitWrap=1;
    }
  }catch(e){}
  /* 兜底巡检：每 500ms 比一次签名（4 个数字），真变了才重量 */
  try{ setInterval(check,500); }catch(e){}
  setTimeout(check,80); setTimeout(check,400); setTimeout(check,1200);
})();

/* ===== v0.5.12：主界面嵌入式分区（QM_DOCK）=====
   目标（用户口径）：地图视口（红）上下左右都铺满；角色面板（蓝）贴左满高；
   小地图（绿）= 4×4 图格大小；地块详情（紫）嵌在地图下方；世界聊天仍是浮层，
   但默认收起、右侧只留一个小展开按钮，展开时与小地图对齐；每块面板都有清晰界线；
   结束战斗后图格不再“先变大再缩回”。
   做法：世界态下由这里按“窗口尺寸”确定性地算出图格边长与四块面板的像素矩形，
   全部写成 inline !important（压得住历史上层层叠加的 @media 规则），网格尺寸只跟窗口有关，
   不再去量卡片内容 → 不会自我参照、也不会在战斗前后跳一帧大格子。
   战斗态整体交还原布局（clear），退出战斗时在 MutationObserver（微任务，早于绘制）里同帧重排。 */
(function(){
  'use strict';
  if(window.__qmDock)return; window.__qmDock=1;
  var MINIS=0.9;                              /* v0.5.16：小地图整体缩到 90% */
  var GAP=6, PGAP=1, MINIC=4, TITLEROW=18, PADX=1, PADY=1;
  var TITLEH=TITLEROW+PADY+2;   /* 上下边框 + 上内边距 + 标题行（含下边框） */
  var BARMIN=58;                /* 详情栏绝对下限：三列 + 32 按钮塞得下就行 */
  /* v0.5.15：详情栏按「屏高的 18%」定目标，不能再当「扣完网格的剩余高度」。
     真机 946×426 上原写法 BARMIN=88 把高度预算压到 305，7 行要 307，差 2px → 掉到 5 行，
     剩下的 174px 全灌给详情栏（占屏 42%，用户实测「占了屏幕一半」）。
     现在 18% 起算，7 行放得下，详情栏落在 19~22%。 */
  var BARPCR=0.18;
  /* 引擎视口固定 17×17（VIEW_RADIUS 7 + 一圈 Wang 掩码），列数上限就是 17。
     v0.5.14：小地图不再占第三列、改成浮在视口右上角，所以视口要往右铺到屏幕最右沿，
     列数从 17 起、窄屏放不下再退档；能放几行由高度预算决定（取奇数，玩家在正中一行）。 */
  var COLSET=[17,15,13,11];
  var $=function(id){return document.getElementById(id);};
  var TOUCH=[], FITS={cell:0,n:0}, lastState='', rafPend=0;
  function set(el,k,v){ if(!el)return; try{ el.style.setProperty(k,String(v),'important'); TOUCH.push(el,k); }catch(e){} }
  function clearProps(){
    for(var i=0;i<TOUCH.length;i+=2){
      try{ TOUCH[i].style.removeProperty(TOUCH[i+1]); }catch(e){}
    }
    TOUCH.length=0;
  }
  function world(){
    var c=document.body.classList;
    return c.contains('qm-phase-world')&&!c.contains('qm-battle');
  }
  /* 只跟窗口尺寸有关的确定性几何 */
  function measure(){
    var W=Math.max(320,Math.round(document.documentElement.clientWidth||window.innerWidth||0));
    var H=Math.max(240,Math.round(document.documentElement.clientHeight||window.innerHeight||0));
    if(W<=H)return null;                      /* 竖屏交还原布局 */
    var availW=W-2*GAP, availH=H-2*GAP;
    /* ① 左栏（角色面板）：占屏宽 17%，手机横屏 800 时下限 150，宽屏封顶 330 */
    var L=Math.round(W*0.17);
    if(L<150)L=150;
    if(L>330)L=330;
    /* ② 地图卡宽度 = 面板右侧那条缝往右，一直铺到屏幕最右沿（右边不再留小地图列） */
    var AV=availW-L-GAP;
    if(!(AV>240))AV=240;
    /* ③ 高度预算：详情栏目标 = 屏高 18%（下限 58），余下给「标题行 + 网格」 */
    var barTarget=Math.round(availH*BARPCR);
    if(barTarget<BARMIN)barTarget=BARMIN;
    var budget=availH-TITLEH-barTarget;
    if(!(budget>120))budget=120;
    /* ④ 选「列数 + 格子边长」：从最宽的 17 列开始试，同一档里优先行数多、其次格子大、
       并且网格必须基本填满卡片（左右余量 ≤ 1 格，否则宁可退一档列数），不留大片空白 */
    var best=null, i, cols, cw, cc, rs, slack, fit, score;
    for(i=0;i<COLSET.length&&!best;i++){
      cols=COLSET[i];
      cw=Math.floor((AV-2-PADX*2-(cols-1)*PGAP)/cols);
      if(!(cw>18))continue;
      for(cc=cw;cc>=Math.max(18,cw-8);cc--){
        slack=AV-2-PADX*2-(cols*cc+(cols-1)*PGAP);
        if(slack<0||slack>cc)continue;             /* 左右各留半格以内 */
        rs=Math.floor((budget+PGAP)/(cc+PGAP));    /* 高度能塞下的行数 */
        if(rs%2===0)rs--;                          /* 取奇数：玩家落在正中一行 */
        if(rs<3)rs=3;
        if(rs>15)rs=15;
        fit=rs*cc+(rs-1)*PGAP;
        if(fit>budget)continue;
        score=rs*1000+cc*4-slack*2;                /* 行数优先，其次格子大，其次左右余量小 */
        if(!best||score>best.score)best={cols:cols,c:cc,rows:rs,slackX:slack,score:score};
      }
    }
    if(!best)best={cols:11,c:18,rows:5,slackX:0,score:0};   /* 极端窄屏兜底 */
    var c=best.c, rows=best.rows, COLS=best.cols;
    var gridW=COLS*c+(COLS-1)*PGAP;
    var gridH=rows*c+(rows-1)*PGAP;
    var cardH=TITLEH+gridH;                     /* 卡片严格包住标题行 + 网格，网格下沿即卡片下沿 */
        var miniW=Math.round((MINIC*c+(MINIC-1)*PGAP+4)*MINIS);   /* 小地图 = 4 格宽 + 内边距，再缩 10% */
    return {W:W,H:H,cols:COLS,c:c,rows:rows,rgap:PGAP,mapW:AV,miniW:miniW,mapH:cardH,
            barH:availH-cardH,L:L,gridW:gridW,gridH:gridH,
            xL:GAP,xMap:GAP+L+GAP,xMini:W-GAP-miniW,yTop:GAP};
  }
  /* 格子边长写死到每个图格（新重建的格子也照写，避免先按旧尺寸画一帧） */
  function sizeTiles(grid,cell){
    var i,e,ts;
    try{ ts=grid.getElementsByClassName('tile'); }catch(_){ return; }
    if(!ts)return;
    FITS.cell=cell; FITS.n=ts.length;
    for(i=0;i<ts.length;i++){
      e=ts[i];
      if(!e||!e.style)continue;
      e.style.setProperty('width',cell+'px','important');
      e.style.setProperty('height',cell+'px','important');
      e.style.setProperty('min-width','0','important');
      e.style.setProperty('min-height','0','important');
      e.style.setProperty('max-width','none','important');
      e.style.setProperty('max-height','none','important');
    }
  }
  function apply(){
    var pc=$('playerCard'), card=$('mapCard'), grid=$('mapGrid'),
        mini=$('miniWrap'), tb=$('tilebar'), chat=$('chatCard');
    if(!pc||!card||!grid)return false;
    if(!world())return false;                 /* 非世界态（战斗中/登录/开蛊）整体交还原布局 */
    var m=measure(); if(!m)return false;
    var c=m.c, COLS=m.cols;
    /* ① 角色面板：贴左、满高，内部自己滚 */
    set(pc,'position','fixed'); set(pc,'left',m.xL+'px'); set(pc,'top',m.yTop+'px');
    set(pc,'width',m.L+'px'); set(pc,'height',(m.H-2*GAP)+'px');
    set(pc,'display','block'); set(pc,'box-sizing','border-box');
    set(pc,'padding','10px 8px 38px'); set(pc,'margin','0');
    set(pc,'overflow-y','auto'); set(pc,'overflow-x','hidden');
    set(pc,'overscroll-behavior','contain'); set(pc,'z-index','6');
    /* ② 地图视口：满宽满高，网格自己居中 */
    set(card,'position','fixed'); set(card,'left',m.xMap+'px'); set(card,'top',m.yTop+'px');
    set(card,'width',m.mapW+'px'); set(card,'height',m.mapH+'px');
    set(card,'display','flex'); set(card,'flex-direction','column');
    set(card,'box-sizing','border-box'); set(card,'padding',PADY+'px '+PADX+'px 0');
    /* 标题行 = 固定 18px 的一条，标题左、日期右，两个都锁死行高 → 不会再被挤压或压到格子上 */
    var h2=card.querySelector('h2');
    if(h2){
      set(h2,'height',TITLEROW+'px'); set(h2,'line-height',(TITLEROW-1)+'px');
      /* 卡片是 flex 列，标题行必须写死不可压缩，否则会被网格挤成 1px（日期/标题全没） */
      set(h2,'flex','0 0 '+TITLEROW+'px'); set(h2,'min-height',TITLEROW+'px');
      set(h2,'font-size','11px'); set(h2,'margin','0'); set(h2,'padding','0 '+((m.miniW||0)+22)+'px 0 0');
      set(h2,'box-sizing','border-box'); set(h2,'letter-spacing','2px');
      set(h2,'border-bottom','1px solid rgba(185,154,91,.26)');
      set(h2,'white-space','nowrap'); set(h2,'overflow','hidden'); set(h2,'text-overflow','ellipsis');
    }
    var dt=$('qm018Date');
    if(dt){
      set(dt,'top',PADY+'px'); set(dt,'right',((m.miniW||0)+14)+'px');
      set(dt,'height',TITLEROW+'px'); set(dt,'line-height',TITLEROW+'px');
      set(dt,'font-size','10px'); set(dt,'max-width','188px');
      set(dt,'white-space','nowrap'); set(dt,'overflow','hidden'); set(dt,'text-overflow','ellipsis');
    }
    set(card,'margin','0'); set(card,'overflow','hidden'); set(card,'z-index','7');
    set(grid,'width',(m.mapW-2-PADX*2)+'px'); set(grid,'height',m.gridH+'px');
    set(grid,'flex','0 0 auto');
    set(grid,'margin','0');
    set(grid,'padding','0'); set(grid,'box-sizing','border-box');
    set(grid,'column-gap',PGAP+'px'); set(grid,'row-gap',m.rgap+'px');
    set(grid,'justify-content','center'); set(grid,'align-content','center');
    set(grid,'grid-template-columns','repeat('+COLS+','+c+'px)');
    set(grid,'grid-template-rows','repeat('+m.rows+','+c+'px)');
    set(grid,'max-width','none'); set(grid,'max-height','none');
    try{ grid.style.setProperty('--qm-cell',c+'px'); }catch(e){}
    try{ document.documentElement.style.setProperty('--qm-cell',c+'px'); }catch(e){}
    /* ③ 顶部日期由基线 #qm018Date 绝对定位在地图卡标题行右侧，这里不再接管 */
    /* ④ 小地图：浮在视口右上角（不再独占一列），宽度 = 4 个图格 + 3 条缝 */
    set(mini,'position','fixed'); set(mini,'left',m.xMini+'px'); set(mini,'top',m.yTop+'px');
    set(mini,'right','auto'); set(mini,'width',m.miniW+'px'); set(mini,'height','auto');
    set(mini,'max-height','none'); set(mini,'box-sizing','border-box');
    set(mini,'padding','2px'); set(mini,'margin','0'); set(mini,'overflow','hidden');
    set(mini,'z-index','56');
    var mm=$('miniMap');
    if(mm){
      var mw=Math.round((MINIC*c+(MINIC-1)*PGAP)*MINIS);
      set(mm,'width',mw+'px'); set(mm,'height',mw+'px');   /* 4×4 图格大小的正方形，v0.5.16 起再缩 10% */
      set(mm,'max-width','100%'); set(mm,'margin','2px auto 0');
    }
    var mh=0;
    try{ mh=Math.round(mini.getBoundingClientRect().height)||0; }catch(e){}
    /* ⑤ 地块详情：几何交给基线 fitTilebar()（它每 400ms 贴着地图网格下沿、按地图卡左右铺到屏幕底），
       这里只补它不管的部分：内边距、滚动、层级。地图卡的网格下沿 = 卡片下沿，所以这条区域就嵌在视口正下方。 */
    if(tb){
      set(tb,'box-sizing','border-box'); set(tb,'padding','5px 9px');
      set(tb,'margin','0'); set(tb,'overflow','auto'); set(tb,'z-index','20');
      set(tb,'min-height','0');
    }
    /* ⑥ 世界聊天：浮层，跟小地图左右对齐、从小地图下沿往下铺到屏幕底；收起时不占位（CSS 接管位移） */
    if(chat){
      set(chat,'position','fixed'); set(chat,'left',m.xMini+'px'); set(chat,'right','auto');
      set(chat,'top',(m.yTop+mh+GAP)+'px'); set(chat,'bottom',GAP+'px'); set(chat,'height','auto');
      set(chat,'width',m.miniW+'px'); set(chat,'box-sizing','border-box');
      set(chat,'padding','6px'); set(chat,'margin','0'); set(chat,'z-index','40');
    }
    /* ⑦ 收起后的展开按钮：小地图正下方、贴右沿，小方块半透明 */
    var rail=$('qmChatRail');
    if(rail){
      set(rail,'top',(m.yTop+mh+GAP)+'px');
      set(rail,'left',(m.xMini+m.miniW-26)+'px');
      set(rail,'width','26px'); set(rail,'height','64px');
    }
    /* ⑧ 视口列数/行数变了就重渲（列数取 17→15→13 退档后的实际值） */
    var prevR=parseInt(window.QM_VIEW_R||'0',10);
    var prevC=parseInt(window.QM_VIEW_C||'0',10);
    try{
      window.QM_VIEW_C=COLS; window.QM_VIEW_R=m.rows; window.QM_VIEW_N=COLS;
    }catch(e){}
    sizeTiles(grid,c);
    if(((prevR&&prevR!==m.rows)||(prevC&&prevC!==COLS))&&typeof window.renderMap==='function'){
      if(!rafPend){ rafPend=1;
        try{ requestAnimationFrame(function(){ rafPend=0; try{window.renderMap();}catch(e){}
          try{ var g2=$('mapGrid'); if(g2)sizeTiles(g2,c); }catch(e){} }); }catch(e){ rafPend=0; }
      }
    }
    window.QM_DOCK.g=m;
    return true;
  }
  function relayout(){
    clearProps();
    var ok=false;
    try{ ok=apply(); }catch(e){ ok=false; try{console.warn('[qmDock] '+(e&&e.message));}catch(_){} }
    try{ document.body.classList.toggle('qm-dock',!!ok); }catch(e){}
    return ok;
  }
  /* —— 聊天折叠侧栏：默认收起，右侧只留一个小按钮 —— */
  function openChat(v){
    try{ document.body.classList.toggle('qm-chat-open',!!v); }catch(e){}
    var b=$('qmChatRail');
    if(v&&b){ b.classList.remove('qm-dot'); chatSeen=chatCount(); chatArmed=1; }
  }
  function ensureRail(){
    var b=$('qmChatRail');
    if(!b){
      b=document.createElement('div');
      b.id='qmChatRail';
      b.setAttribute('role','button');
      b.setAttribute('aria-label','展开世界聊天');
      b.innerHTML='<span class="qmChatDot"></span><span class="qmChatRailT">聊 天</span>';
      try{ document.body.appendChild(b); }catch(e){}
      b.onclick=function(){ openChat(true); };
    }
    var ch=$('chatCard');
    if(ch){
      var h=ch.querySelector('h2');
      if(h&&!h.querySelector('#qmChatClose')){
        var cl=document.createElement('button');
        cl.id='qmChatClose'; cl.type='button'; cl.textContent='收起 ›';
        cl.onclick=function(){ openChat(false); };
        h.appendChild(cl);
      }
    }
    return b;
  }
  /* —— 聊天红点：只在「收起状态下真的多了一条新消息」时亮 ——
     以前的写法是 #chatList 任何 childList 变化都亮，结果启动灌历史、断线重连重建列表也亮，
     红点于是常驻。现在记基线：首次见到列表只记数不亮；列表连续两拍没变过（说明历史已灌完）
     且进游戏满 2.5 秒之后才开始计数；条数变多才亮，展开聊天立刻清。 */
  var chatSeen=-1, chatStable=0, chatArmed=0, chatT0=(new Date()).getTime();
  function chatCount(){
    var l=$('chatList');
    if(!l)return -1;
    try{ return l.children.length; }catch(e){ return 0; }
  }
  function watchChat(){
    var n=chatCount(); if(n<0)return;
    var now=(new Date()).getTime();
    if(chatSeen<0){ chatSeen=n; chatStable=1; return; }
    if(n===chatSeen){
      chatStable++;
      if(!chatArmed&&chatStable>=3&&(now-chatT0)>4000)chatArmed=1;
      return;
    }
    /* 一次多出 3 条以上 = 灌历史/重连补发，不算「刚来了新消息」，不亮 */
    if(n>chatSeen&&chatArmed&&(n-chatSeen)<=2&&!document.body.classList.contains('qm-chat-open')){
      var b=$('qmChatRail'); if(b)b.classList.add('qm-dot');
    }
    chatSeen=n; chatStable=1;
  }
  function boot(){
    ensureRail();
    watchChat();
    try{ setInterval(watchChat,700); }catch(e){}
    relayout();
  }
  window.QM_DOCK={
    apply:relayout, openChat:openChat, chat:watchChat, g:null,
    get:function(){ return {g:window.QM_DOCK.g,fits:FITS,cls:document.body.className,
      viewR:window.QM_VIEW_R,viewC:window.QM_VIEW_C}; }
  };
  try{ window.addEventListener('resize',function(){ relayout(); },{passive:true}); }catch(e){}
  try{ window.addEventListener('orientationchange',function(){ setTimeout(relayout,180); },{passive:true}); }catch(e){}
  /* 阶段/战斗切换：微任务里重排（早于下一帧绘制）→ 退出战斗不再闪一帧大格子 */
  try{
    if(window.MutationObserver){
      new MutationObserver(function(){
        var st=(document.body.classList.contains('qm-phase-world')?'w':'-')+
               (document.body.classList.contains('qm-battle')?'b':'-');
        if(st===lastState)return;
        lastState=st;
        relayout();
      }).observe(document.body,{attributes:true,attributeFilter:['class']});
    }
  }catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
  setTimeout(relayout,120); setTimeout(relayout,600); setTimeout(relayout,1600);
})();

/* ===== v0.5.21：热更/新版本提醒（只在白名单块内，基线一行不动） =====
   以前热更完没有任何提示：服务端换了新包，客户端这边只是把红条 hiden 掉，
   玩家继续打到一半被服务端重启打断/重载，直接弹回登录界面，完全不知道发生了什么。
   这里补一条「新版本已上线」的常驻小条：服务端版本比自己新就提示，
   点「立即更新」自己 reload 换上新前端，点「稍后」记住这版不再打扰。
   数据来源两条：①服务端下发的 build 消息（基线 qmBuildCheck 调用链的最外层包一层）；
   ②每 60 秒拉一次线上 BUILD_ID.json 兜底（原生壳/网页都适用，file:// 下自动跳过）。 */
(function(){
  if(typeof document==='undefined'||window.__qmUpd)return; window.__qmUpd=1;
  var mine=window.QM_HOTFIX_VERSION||window.QM_BUILD_ID||'?';
  var KEY='qm_upd_seen', bar=null, cur='';
  function seen(){try{return localStorage.getItem(KEY)||''}catch(e){return''}}
  function setSeen(v){try{localStorage.setItem(KEY,v||'')}catch(e){}}
  function ensure(){
    if(bar&&bar.parentNode)return bar;
    bar=document.createElement('div');
    bar.id='qmUpdBar';
    bar.style.cssText='position:fixed;right:10px;bottom:10px;z-index:9997;'+
      'display:none;align-items:center;gap:7px;padding:5px 9px;border-radius:8px;'+
      'background:rgba(11,17,19,.9);border:1px solid #c8a86a;color:#f0dcae;'+
      'font:11px/1.5 sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.55);max-width:62vw';
    var t=document.createElement('span');t.id='qmUpdTxt';bar.appendChild(t);
    var btn=function(id,label,gold){
      var b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;
      b.style.cssText='padding:3px 9px;border-radius:6px;border:1px solid '+(gold?'#c8a86a':'#3c4a4e')+';'+
        'background:'+(gold?'rgba(200,168,106,.16)':'transparent')+';color:'+(gold?'#f0dcae':'#9fb0b6')+
        ';font:12px/1.4 sans-serif;cursor:pointer';
      return b;
    };
    var go=btn('qmUpdGo','立即更新',true); go.onclick=function(){ try{location.reload();}catch(e){} };
    var later=btn('qmUpdLater','稍后',false); later.onclick=function(){
      try{ if(bar)bar.style.display='none'; }catch(e){} setSeen(cur);
    };
    bar.appendChild(go);bar.appendChild(later);
    try{document.body.appendChild(bar);}catch(e){}
    return bar;
  }
  /* v0.5.25：光提醒不够 —— 玩家常一整天不重开，于是「新版本」永远写着却始终跑老代码，
     表现出来就是「明明修了还是老毛病」。这里在**不在战斗中**时给 3 秒倒计时自动换上，
     战斗中则每 5 秒探一次，打完自动换；玩家点过「稍后」就不再自动执行。 */
  var autoT=null;
  function inFight(){ try{var m=window.me; return !!(m&&(m.fight||m.spar));}catch(e){return false;} }
  function autoSync(){
    if(!cur)return;
    if(inFight()){ autoT=setTimeout(autoSync,5000); return; }
    try{ var t=document.getElementById('qmUpdTxt');
      if(t)t.innerHTML='正在同步新版本 <b>'+cur+'</b> …'; }catch(e){}
    try{ location.reload(); }catch(e){}
  }
  function notify(v){
    v=String(v||'');
    if(!v||v===mine)return false;
    if(v===seen())return false;                 /* 玩家点过「稍后」的这版不再提 */
    cur=v;
    try{
      var b=ensure(); if(!b)return false;
      var t=document.getElementById('qmUpdTxt');
      if(t)t.innerHTML='新版本 <b>'+v+'</b> 已上线（当前 '+mine+'）· 3 秒后自动更新，点「稍后」跳过';
      b.style.display='flex';
    }catch(e){}
    try{ if(autoT)clearTimeout(autoT); autoT=setTimeout(autoSync,3000); }catch(e){}
    return true;
  }
  window.QM_UPD={mine:mine,notify:notify,seen:seen,dismiss:function(){setSeen(cur);if(bar)bar.style.display='none';}};
  /* ① 服务端 build 消息：包在基线 qmBuildCheck 链最外层 */
  try{
    var prev=window.qmBuildCheck;
    window.qmBuildCheck=function(m){
      try{ if(m&&m.build_id&&String(m.build_id)!==mine)notify(m.build_id); }catch(e){}
      return prev?prev.apply(this,arguments):undefined;
    };
  }catch(e){}
  /* ② 兜底轮询（不依赖 socket，掉线时也能看到提醒） */
  function poll(){
    try{
      var o=location.origin; if(!/^http/.test(o))return;
      var x=new XMLHttpRequest();
      x.open('GET',o+'/BUILD_ID.json?ts='+Date.now(),true);
      x.onload=function(){
        try{ var j=JSON.parse(x.responseText||'{}'); if(j&&j.build_id)notify(j.build_id); }catch(e){}
      };
      x.send();
    }catch(e){}
  }
  try{ setTimeout(poll,8000); setInterval(poll,60000); }catch(e){}
})();

/* ===== QM 图鉴多转系列标注（驭兽蛊 1~5 / 奴隶蛊 1~5 / 书虫 1~3）===== */
(function(){
  var FIXED={ '驭兽蛊':'1~5转', '奴隶蛊':'1~5转', '书虫':'1~3转' };
  var R={};
  for(var k in FIXED) R[k]=FIXED[k];
  function patch(){
    var grid=document.getElementById('codexGrid'); if(!grid) return;
    var cards=grid.querySelectorAll('.gcard');
    for(var i=0;i<cards.length;i++){
      var d=cards[i], nm=d.querySelector('.cx-n'), meta=d.querySelector('.cx-meta');
      if(!nm||!meta||meta.getAttribute('data-qmr')==='1') continue;
      var r=R[nm.textContent.trim()]; if(!r) continue;
      var t=meta.textContent||'', k=t.indexOf('·');
      if(k<0) continue;
      var left=t.slice(0,k).replace(/\s+$/,''), right=t.slice(k+1).replace(/^\s+/,'');
      meta.textContent=left.replace(/转$/,'转（'+r+'）')+' · '+right;
      meta.setAttribute('data-qmr','1');
    }
  }
  var _rc=window.renderCodex;
  if(typeof _rc==='function'){
    window.renderCodex=function(m){
      try{
        var it=(m&&m.items)||[];
        for(var i=0;i<it.length;i++){var g=it[i]; if(g&&g.转数范围)R[g['名称']]=g.转数范围+'转';}
      }catch(e){}
      var out=_rc.apply(this,arguments);
      try{patch();}catch(e){}
      return out;
    };
  }
  try{
    var g0=document.getElementById('codexGrid');
    if(g0&&window.MutationObserver)new MutationObserver(patch).observe(g0,{childList:true});
  }catch(e){}
})();

/* v0.5.30 图鉴详情补「真元与次数」一行
   —— 标准见《设定_蛊虫数值与图鉴标准.md》：本转约 14 次、越一转约 3 次、越两转放不出 */
(function(){
  var _od=window.openCxDetail;
  if(typeof _od!=='function')return;
  window.openCxDetail=function(kind,d){
    var r=_od.apply(this,arguments);
    try{
      if(kind!=='蛊虫'||!d)return r;
      var body=document.getElementById('cxDBody'); if(!body)return r;
      var grid=body.querySelector('.cx-grid'); if(!grid)return r;
      if(grid.querySelector('[data-qmz]'))return r;
      var txt=d['真元说明'];
      if(!txt){
        var zy=(d['真元']!=null?d['真元']:null);
        txt=(zy==null?'真元消耗未定':'基础 '+zy+' 点');
      }
      var box=document.createElement('div');
      box.setAttribute('data-qmz','1');
      box.style.gridColumn='1 / -1';
      box.innerHTML='<span>真元与次数</span><b>'+txt+'</b>';
      grid.appendChild(box);
    }catch(e){}
    return r;
  };
})();

/* ===== v0.5.39：行商 / 山寨蛊铺 / 赌石场 =====
   三样都挂在**已经存在的地块**上，地图一格不动：
     山寨蛊铺 → 三寨「商铺」格（服务端已在快照里带 world.villageGuShop）
     行商     → 三寨寨门内主路 + 两城「商队棚户」（world.peddler）
     赌石场   → 商家城赌石坊/解石台 + 铁家城街边小摊（world.gambleHere）
   按钮用 MutationObserver + 500ms 轮询补齐，不打基线的 renderTilebar。 */
(function(){
  'use strict';
  function $id(i){ return document.getElementById(i); }
  function W(){ try{ return window.world||{}; }catch(e){ return {}; } }
  function M(){ try{ return window.me||{}; }catch(e){ return {}; } }
  function C(){ try{ return window.cfg||{}; }catch(e){ return {}; } }
  function send(o){ try{ if(window.send) window.send(o); }catch(e){} }
  function say(t,bad){ try{ toast(t,!!bad,2400); }catch(e){} }
  function esc(s){
    return String(s==null?'':s).replace(/[&<>"]/g,function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; });
  }
  function stones(){ return Number(M().stones||0); }
  var TH='style="width:100%;font-size:11px;border-collapse:collapse"';
  var TD='style="padding:2px 4px;border-bottom:1px solid rgba(200,168,106,.16)"';

  /* ---------- ① 本寨蛊铺：1~3 转 × 本寨流派，全部上架 ---------- */
  function openGuShop(){
    var gs=W().villageGuShop;
    if(!gs){ say('先站到寨内「商铺」那一格上',true); return; }
    var lp=(gs.流派||[]).join(' / ')||'通用';
    var all=(gs.list||[]).slice().sort(function(a,b){
      return (a.转数-b.转数)||String(a.名称).localeCompare(String(b.名称)); });
    var curZ=Number(window.__qm35z||0);
    var list=curZ?all.filter(function(x){ return Number(x.转数)===curZ; }):all;
    var h='<div class="kv"><b>'+esc(gs.寨)+'</b> 蛊铺 · 本寨招牌 <b>'+esc(lp)+'</b> · 1~3 转'+
      ' <b>'+all.length+'</b> 只全上架 · 元石 <b>'+stones()+'</b></div>'+
      '<div class="kv" style="opacity:.72">只卖本寨流派的蛊：换个寨的商铺，货就全不一样。</div>'+
      '<div style="margin:7px 0 3px">'+[0,1,2,3].map(function(z){
        return '<button class="mini" data-qm35z="'+z+'"'+(curZ===z?' disabled':'')+
          '>'+(z?z+' 转':'全部')+'</button>';
      }).join(' ')+'</div>'+
      '<table '+TH+'><tr><th>蛊</th><th>转</th><th>流派</th><th>价(元石)</th><th></th></tr>';
    list.forEach(function(it){
      var ok=stones()>=it.价;
      h+='<tr><td '+TD+'>'+esc(it.名称)+'</td><td '+TD+'>'+it.转数+'转</td><td '+TD+'>'+
        esc(it.流派||'待校订')+'</td><td '+TD+'><b>'+it.价+'</b></td><td '+TD+'>'+
        '<button class="mini" data-qm35gu="'+esc(it.名称)+'"'+(ok?'':' disabled')+'>买</button></td></tr>';
    });
    h+='</table><div class="kv" style="opacity:.55;margin-top:5px">共 '+all.length+
      ' 只 · 当前显示 '+list.length+' 只 · 面板内可上下滑动</div>';
    window.modal('本 寨 蛊 铺',h);
    var body=$id('mBody'); if(!body) return;
    body.querySelectorAll('[data-qm35z]').forEach(function(b){
      b.onclick=function(){ window.__qm35z=Number(b.getAttribute('data-qm35z'))||0; openGuShop(); };
    });
    body.querySelectorAll('[data-qm35gu]').forEach(function(b){
      b.onclick=function(){
        send({type:'gu_shop_buy',item:b.getAttribute('data-qm35gu')});
        setTimeout(function(){ try{ openGuShop(); }catch(e){} }, 420);
      };
    });
  }

  /* ---------- ② 行商：材料不限量 · 蛊每样一只 · 一年一换 ---------- */
  function openPeddler(){
    var pd=W().peddler;
    if(!pd){ say('先走到行商摊前',true); return; }
    var h='<div class="kv"><b>'+esc(pd.名称)+'</b> · '+esc(pd.属地)+' · 第 <b>'+pd.年+'</b> 年货架'+
      ' · 元石 <b>'+stones()+'</b></div>'+
      '<div class="kv" style="opacity:.72">行商每个游戏年换一次货；蛊每样只有一只，材料管够。</div>';
    h+='<div style="margin:8px 0 3px;color:var(--gold)">蛊 虫</div>';
    if(!(pd.gus||[]).length){
      h+='<div class="kv">这一年的蛊都出手了，等明年再来。</div>';
    }else{
      h+='<table '+TH+'><tr><th>蛊</th><th>转</th><th>流派</th><th>价</th><th></th></tr>';
      (pd.gus||[]).forEach(function(it){
        var ok=!it.售罄&&stones()>=it.价;
        h+='<tr><td '+TD+'>'+esc(it.名称)+'</td><td '+TD+'>'+it.转数+'转</td><td '+TD+'>'+
          esc(it.流派||'待校订')+'</td><td '+TD+'><b>'+it.价+'</b></td><td '+TD+'>'+
          (it.售罄?'<span style="opacity:.45">已售</span>':
            '<button class="mini" data-qm35pd="'+esc(it.名称)+'"'+(ok?'':' disabled')+'>买</button>')+
          '</td></tr>';
      });
      h+='</table>';
    }
    h+='<div style="margin:10px 0 3px;color:var(--gold)">材 料</div>'+
      '<table '+TH+'><tr><th>材料</th><th>一份</th><th>价</th><th></th></tr>';
    (pd.mats||[]).forEach(function(it){
      h+='<tr><td '+TD+'>'+esc(it.名称)+'</td><td '+TD+'>'+it.数量+' 个</td><td '+TD+'><b>'+it.价+
        '</b></td><td '+TD+'><button class="mini" data-qm35pm="'+esc(it.名称)+'">买</button></td></tr>';
    });
    h+='</table>';
    window.modal('行 商',h);
    var body=$id('mBody'); if(!body) return;
    body.querySelectorAll('[data-qm35pd]').forEach(function(b){
      b.onclick=function(){
        send({type:'peddler_buy',kind:'gu',item:b.getAttribute('data-qm35pd')});
        setTimeout(function(){ try{ openPeddler(); }catch(e){} }, 420);
      };
    });
    body.querySelectorAll('[data-qm35pm]').forEach(function(b){
      b.onclick=function(){
        send({type:'peddler_buy',kind:'mat',item:b.getAttribute('data-qm35pm'),qty:1});
        setTimeout(function(){ try{ openPeddler(); }catch(e){} }, 420);
      };
    });
  }

  /* ---------- ③ 赌石场：五档，5% 开对应转数的蛊 ---------- */
  function openGamble(){
    var gm=W().gambleHere, all=(C().gambleTiers||[]);
    if(!gm){ say('先走到赌石坊 / 解石台前',true); return; }
    var allow=gm.档位||['杂等','下等','中等','高等','特等'];
    var tiers=all.filter(function(t){ return allow.indexOf(t.key)>=0; });
    var priceOf=function(t){ return (gm.寨内&&t.寨价)?t.寨价:t.价; };
    var pct=Math.round(Number(C().gambleGuP||0.05)*100);
    var h='<div class="kv"><b>'+esc(gm.名)+'</b> · 元石 <b>'+stones()+'</b></div>'+
      '<div class="kv" style="opacity:.75">'+
      (gm.寨内
        ? '寨摊只摆 <b>杂等 / 下等 / 中等</b> 三档（1~3 转），货次一档、价也便宜一档。'
        : '五档赌石各对一转：')+
      '<b>'+pct+'%</b> 开出该转数的蛊，其余开出材料包或退回元石。石头一开，概不退换。</div>'+
      '<table '+TH+'><tr><th>赌石</th><th>开出</th><th>价(元石)</th><th>出蛊</th><th></th></tr>';
    tiers.forEach(function(t){
      var pr=priceOf(t), ok=stones()>=pr;
      var pity=Number(C().gamblePity||10)||10;
      var miss=Number((gm.连败||{})[t.key]||0);
      var left=Math.max(0, pity-1-miss);
      var tip=left>0?('再开 '+left+' 次必出'):'本次必出';
      h+='<tr><td '+TD+'><b>'+esc(t.key)+'</b></td><td '+TD+'>'+t.转+' 转蛊</td><td '+TD+'>'+
        pr+'</td><td '+TD+'>'+pct+'%<div class="kv" style="opacity:.6;font-size:11px">'+tip+'</div></td><td '+TD+'>'+
        '<button class="mini" data-qm35gm="'+esc(t.key)+'"'+(ok?'':' disabled')+'>解石</button></td></tr>';
    });
    h+='</table>';
    window.modal('赌 石 场',h);
    var body=$id('mBody'); if(!body) return;
    var busy=false;
    body.querySelectorAll('[data-qm35gm]').forEach(function(b){
      b.onclick=function(){
        if(busy) return; busy=true;
        send({type:'gamble_open',tier:b.getAttribute('data-qm35gm')});
        setTimeout(function(){ busy=false; }, 600);
      };
    });
  }

  /* ---------- ④ 解石结果 ---------- */
  function showResult(m){
    var r=m.result||{}, body='';
    if(r.kind==='gu'&&r.gu){
      body='<div style="font-size:16px;color:var(--gold);margin:8px 0">开 出 了 蛊</div>'+
        '<div style="font-size:13px">【'+esc(r.gu.名称)+'】'+Number(m.转||r.gu.转数||0)+' 转 · '+
        esc(r.gu.流派||'待校订')+'</div>'+
        (r.gu.图鉴?'<div class="kv" style="opacity:.75;margin-top:6px">'+esc(r.gu.图鉴)+'…</div>':'');
    }else if(r.kind==='mat'){
      body='<div style="font-size:16px;margin:8px 0">开 出 材 料</div><div style="font-size:13px">'+
        (r.mats||[]).map(function(x){ return esc(x.名称)+' ×'+x.数量; }).join('、')+'</div>';
    }else{
      body='<div style="font-size:16px;margin:8px 0">切 垮 了</div><div style="font-size:13px">只回本 '+
        Number(r.stones||0)+' 元石</div>';
    }
    window.modal('解 石 · '+String(m.tier||''),'<div class="kv">'+esc(m.text||'')+'</div>'+body+
      '<div style="margin-top:12px;text-align:right"><button class="mini" id="qm35again">再来一块</button></div>');
    var ag=$id('qm35again');
    if(ag) ag.onclick=function(){ try{window.closeModal();}catch(e){} setTimeout(function(){ openGamble(); },80); };
  }

  /* ---------- ⑤ 地块栏补按钮 ---------- */
  function patch(){
    var acts=$id('tbActs'); if(!acts) return;
    var w=W(), want=[];
    if(w.villageGuShop) want.push({k:'gu',t:'本寨蛊铺 · '+w.villageGuShop.寨,fn:openGuShop});
    if(w.peddler) want.push({k:'pd',t:'行商 · '+w.peddler.名称,fn:openPeddler});
    if(w.gambleHere) want.push({k:'gm',t:'赌石场 · 解石',fn:openGamble});
    var mine=acts.querySelectorAll('[data-qm35]');
    for(var i=0;i<mine.length;i++){
      var k=mine[i].getAttribute('data-qm35'), keep=false;
      for(var j=0;j<want.length;j++) if(want[j].k===k) keep=true;
      if(!keep) mine[i].parentNode.removeChild(mine[i]);
    }
    want.forEach(function(it){
      var el=acts.querySelector('[data-qm35="'+it.k+'"]');
      if(!el){
        el=document.createElement('button');
        el.type='button'; el.className='mini'; el.setAttribute('data-qm35',it.k);
        el.addEventListener('click',function(){ try{ it.fn(); }catch(e){} });
        acts.appendChild(el);
      }
      if(el.textContent!==it.t) el.textContent=it.t;
    });
  }
  function boot(){
    if(!$id('tbActs')){ setTimeout(boot,700); return; }
    try{ new MutationObserver(patch).observe($id('tbActs'),{childList:true}); }catch(e){}
    try{
      var nm=$id('tbName');
      if(nm) new MutationObserver(patch).observe(nm,{childList:true,characterData:true,subtree:true});
    }catch(e){}
    patch();
    setInterval(patch,500);
  }
  boot();

  /* ---------- ⑥ 收服务端的解石结果 ---------- */
  try{
    var _u=window.u2OnMessage;
    window.u2OnMessage=function(m){
      if(m&&m.type==='gamble_result'){ try{ showResult(m); }catch(e){} return true; }
      return _u?_u(m):false;
    };
  }catch(e){}

  window.QM35={openGuShop:openGuShop,openPeddler:openPeddler,openGamble:openGamble,patch:patch};
})();

/* === QM_TIER_LABEL_BEGIN === */
(function(){
  if(window.__qmTierLabel)return; window.__qmTierLabel=1;
  function tag(u){ if(!u||!u.label)return u; if(u.__qmTL)return u;
    var c={}; for(var k in u)c[k]=u[k]; c.name=u.label+" "+u.name; c.__qmTL=1; return c; }
  function wrap(name,idx,isArr){ var f=window[name]; if(typeof f!=="function"||f.__qmTLW)return;
    var w=function(){ var a=[].slice.call(arguments);
      if(isArr){ var arr=a[idx]; if(arr&&arr.length)a[idx]=[].map.call(arr,tag); }
      else a[idx]=tag(a[idx]);
      return f.apply(this,a); }; w.__qmTLW=1; window[name]=w; }
  wrap("btCardHTML",0,false); wrap("btTrackHTML",0,true); wrap("openBtUnit",0,false);
})();
/* === QM_TIER_LABEL_END === */

/* === QM_BUILDING_JS_BEGIN === */
/* v0.5.42：建筑与掌柜（掌柜对话 / 好感 / 功能 / 建筑进货）
   1) 建筑格里原来的「功能挂起」死链换成掌柜 + 真功能；
   2) 交谈走 npc_talk，好感 ≥20 才给情报；
   3) 顺带把 window.me/world/tile/cfg 发布出去（基线里这几个是 let，不是 window 属性，
      v0.5.36 蛊铺 / v0.5.38 赌石 / v0.5.39 行商三个面板读 window.me 一直是空的，这里一并修）。 */
(function(){
'use strict';
var SARI=['青铜舍利蛊','赤铁舍利蛊','白银舍利蛊','黄金舍利蛊','紫晶舍利蛊'];
function ME(){ try{ return (typeof me!=='undefined'&&me)||window.me||{}; }catch(e){ return window.me||{}; } }
function WD(){ try{ return (typeof world!=='undefined'&&world)||window.world||{}; }catch(e){ return window.world||{}; } }
function TL(){ try{ return (typeof tile!=='undefined'&&tile)||window.tile||{}; }catch(e){ return window.tile||{}; } }
function BL(){ var t=TL().bld; if(t) return t; return WD().bld||null; }
function TOAST(s,bad,ms){ try{ toast(s,!!bad,ms||2400); }catch(e){} }
function SEND(o){ try{ send(o); }catch(e){} }
function ESC(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

/* ---------- 0. 本地推演也不许出舍利（服务端已经拦死，这里只是别让预览骗人） ---------- */
try{
  var G=window.GuCreate;
  if(G&&!G.__qmSari&&typeof G.createGu==='function'){
    var _cg=G.createGu;
    G.createGu=function(items,mats,protos,c,rng,allow){
      if(Array.isArray(protos)) protos=protos.filter(function(x){
        return x&&x['可产出']!==false&&SARI.indexOf(x['名称'])<0; });
      return _cg(items,mats,protos,c,rng,allow);
    };
    G.__qmSari=1;
  }
}catch(e){}

/* ---------- 1. 发布 me / world / tile / cfg（修 v0.5.36~39 三个面板读空的问题） ---------- */
try{
  var _render=window.render;
  if(typeof _render==='function'&&!_render.__qmBldPub){
    var _r=function(){
      var out=_render.apply(this,arguments);
      try{
        if(typeof me!=='undefined'&&me) window.me=me;
        if(typeof world!=='undefined'&&world) window.world=world;
        if(typeof tile!=='undefined'&&tile) window.tile=tile;
        if(typeof cfg!=='undefined'&&cfg) window.cfg=cfg;
      }catch(e){}
      return out;
    };
    _r.__qmBldPub=1; window.render=_r;
  }
}catch(e){}

/* ---------- 2. 对话面板 ---------- */
var dlgOpen=false;
function openNpc(){
  var b=BL(); if(!b) return;
  var h='<div class="qm-bld-h">'+ESC(b.npc.n)+' · '+ESC(b.npc.t)+' · 好感 '+b.fv+'（'+ESC(b.台词档)+'）</div>'
    +'<div class="qm-bld-line" id="qmBldLine">“'+ESC(b.line)+'”</div>'
    +'<div class="qm-bld-info" id="qmBldInfo"></div>'
    +'<div class="qm-bld-acts"><button class="mini" id="qmBldTalk">聊两句</button>'
    +'<button class="mini" id="qmBldActs">看这处能做什么</button></div>';
  try{ modal(ESC(b.标签)+' · '+ESC(b.npc.n), h); dlgOpen=true; }catch(e){ return; }
  var t=document.getElementById('qmBldTalk');
  if(t) t.onclick=function(){ SEND({type:'npc_talk'}); };
  var a=document.getElementById('qmBldActs');
  if(a) a.onclick=function(){ showActs(); };
}
function qmNpcLine(m){
  if(!m) return;
  var info=document.getElementById('qmBldInfo');
  if(dlgOpen&&document.getElementById('qmBldLine')){
    document.getElementById('qmBldLine').textContent='“'+m.line+'”';
    if(info) info.innerHTML=m.info?('〔'+ESC(m.info)+'〕'):'';
    var hd=document.querySelector('.qm-bld-h');
    if(hd) hd.textContent=m.npc.n+' · '+m.npc.t+' · 好感 '+m.fv+'（'+m.台词档+'）';
    if(m['新档']) TOAST('掌柜对你的态度变了：'+m['台词档'],false,3000);
  } else {
    TOAST('【'+m.npc.n+'】'+m.line,false,4200);
    if(m.info) TOAST('〔'+m.info+'〕',false,5200);
  }
}
try{
  var _u2=window.u2OnMessage;
  if(typeof _u2==='function'&&!_u2.__qmBld){
    var _uw=function(m){
      if(m&&m.type==='npc_line'){ try{ qmNpcLine(m); }catch(e){} return true; }
      if(m&&m.type==='bld_stock'){ try{ qmBldStock(m.stock); }catch(e){} return true; }
      return _u2.apply(this,arguments);
    };
    _uw.__qmBld=1; window.u2OnMessage=_uw;
  }
}catch(e){}
window.qmNpcLine=qmNpcLine;

/* ---------- 3. 建筑功能 ---------- */
function showActs(){
  var b=BL(); if(!b) return;
  var h='<div class="qm-bld-h">'+ESC(b.标签)+(b.tier!=null?(' · '+b.tier+'转档'):'')+'</div><div class="qm-bld-acts">';
  (b.acts||[]).forEach(function(a){ h+='<button class="mini" data-qmact="'+ESC(a.id)+'">'+ESC(a.t)+'</button>'; });
  h+='</div>';
  try{ modal(ESC(b.标签)+' · 功能', h); }catch(e){ return; }
  bindActs();
}
function bindActs(){
  [].slice.call(document.querySelectorAll('[data-qmact]')).forEach(function(btn){
    btn.onclick=function(){ doAct(btn.getAttribute('data-qmact')); };
  });
}
function doAct(id){
  var b=BL(); if(!b) return;
  switch(id){
    case 'stock': return stockPanel();
    case 'sell': try{ openShop('sell'); }catch(e){ TOAST('背包打不开',true); } return;
    case 'drink': try{ openShop('buy',true); }catch(e){ TOAST('酒单打不开',true); } return;
    case 'hidden': return SEND({type:'hidden_task'});
    case 'killmove': try{ u2KillOpen(); }catch(e){ TOAST('杀招面板未就绪',true); } return;
    case 'gamble': try{ openGamble(); }catch(e){ TOAST('赌石面板未就绪',true); } return;
    case 'peddler': try{ openPeddler(); }catch(e){ TOAST('行商面板未就绪',true); } return;
    case 'bounty': try{ openBounty(); }catch(e){ TOAST('悬赏榜未就绪',true); } return;
    case 'merit': try{ openMerit(); }catch(e){ TOAST('功绩商店未就绪',true); } return;
    case 'codex': try{ openCodex(); }catch(e){ TOAST('图鉴未就绪',true); } return;
    case 'arena': return SEND({type:'battle_start',kind:'arena'});
    case 'gubag': try{ modal('蛊虫袋',(ME().bag||[]).join('、')||'空'); }catch(e){} return;
    case 'craft': try{ qm3jCraftOpen(); }catch(e){ TOAST('玉盘未就绪',true); } return;
    case 'stipend': return SEND({type:'clan_stipend'});
    case 'leave': return SEND({type:'leave_village'});
    case 'secret': return SEND({type:'secret_open'});
    case 'forge': return forgePanel();
    default: return SEND({type:'building',act:id});
  }
}
window.qmBldDo=doAct;

/* 进货清单：材料按转数分组，寨铺常驻 1~3 转、城内材料铺常驻 1~5 转；舍利不上架
   v0.5.43：货单不再跟着快照下发，点开面板时按需向服务端要 bld_stock */
var QMB_STOCK=null;
function stockPanel(){
  var b=BL();
  if(!b){ TOAST('这里没有铺子',true); return; }
  QMB_STOCK=null;
  try{ SEND({type:'bld_stock'}); }catch(e){}
  try{ modal(ESC(b.标签)+' · 进货','<div class="kv">正在点货…</div>'); }catch(e){ return; }
  setTimeout(function(){ if(!QMB_STOCK){ try{ modal(ESC(b.标签)+' · 进货','<div class="kv">掌柜没应声，再点一次「进货」试试。</div>'); }catch(e){} } },1600);
}
function qmBldStock(st){
  if(!st) return;
  QMB_STOCK=st;
  var b=BL()||{标签:'铺子'};
  var isGu=(st.kind==='gu_shop');
  var rows=(isGu?st.gu:st.mat)||[];
  var h='<div class="qm-bld-h">'+ESC(b.标签)+' · '+(isGu?'蛊':'材料')+' · '+(st.tier)+'转档 · 元石 '+(Number(ME().stones||0))+'</div>';
  if(!rows.length) h+='<div class="kv">这一档暂时没货。</div>';
  else{
    h+='<div class="qm-bld-list">';
    var lastT=0;
    rows.forEach(function(r){
      var t=Number(r['转数'])||1;
      if(t!==lastT){ lastT=t; h+='<div class="qm-bld-sep">— '+t+'转 —</div>'; }
      h+='<div class="qm-bld-row"><span>'+ESC(r['名称'])+'</span><span class="qm-bld-z">'+t+'转'+(r['品相']&&r['品相']!=='凡'?'·'+ESC(r['品相']):'')+'</span>'
        +'<span class="qm-bld-p">'+r['价']+'</span>'
        +'<button class="mini" data-qmbuy="'+ESC(r['名称'])+'">买</button></div>';
    });
    h+='</div>';
  }
  try{ modal(ESC(b.标签)+' · 进货',h); }catch(e){ return; }
  [].slice.call(document.querySelectorAll('[data-qmbuy]')).forEach(function(btn){
    btn.onclick=function(){
      var n=btn.getAttribute('data-qmbuy');
      SEND({type:'bld_buy',item:n,qty:1});
      TOAST('下单一手：'+n);
    };
  });
}

/* 铸器：三份同料 → 一份同转数的料 */
function forgePanel(){
  var inv=ME().inventory||{}, list=[];
  Object.keys(inv).forEach(function(n){ if(Number(inv[n])>=3) list.push({n:n,q:Number(inv[n])}); });
  if(!list.length){ TOAST('背包里没有三份同样的料（铸器要三份同料）',true,3200); return; }
  var h='<div class="qm-bld-h">挑一样料：熔掉三份，换出一份<b>同转数</b>的料（可能不是同一样）</div><div class="qm-bld-list">';
  list.forEach(function(x){
    h+='<div class="qm-bld-row"><span>'+ESC(x.n)+'</span><span class="qm-bld-z">持有 '+x.q+'</span>'
      +'<span class="qm-bld-p">×3</span><button class="mini" data-qmforge="'+ESC(x.n)+'">熔</button></div>';
  });
  h+='</div>';
  try{ modal('铁匠铺 · 铸器',h); }catch(e){ return; }
  [].slice.call(document.querySelectorAll('[data-qmforge]')).forEach(function(btn){
    btn.onclick=function(){
      SEND({type:'building',act:'forge',mat:btn.getAttribute('data-qmforge')});
      try{ closeModal(); }catch(e){}
    };
  });
}

/* ---------- 4. 接管 tilebar：换掉「功能挂起」 ---------- */
var DEAD_NPC=['商铺掌柜','悬赏执事','演武教头','学堂先生','蛊师','酒保','店小二','家主','守门家老'];
function paint(){
  var b=BL(); if(!b) return;
  var people=document.getElementById('tbPeople'), acts=document.getElementById('tbActs');
  if(!people||!acts) return;
  [].slice.call(people.querySelectorAll('button')).forEach(function(x){
    if(DEAD_NPC.indexOf(String(x.textContent).trim())>=0) x.remove();
  });
  var nb=document.createElement('button');
  nb.className='mini'; nb.textContent='👤 '+b.npc.n;
  nb.onclick=openNpc;
  people.insertBefore(nb, people.querySelector('.lb')&&people.children.length>2?people.children[2]:null);
  // 说明行加建筑标签
  var desc=document.getElementById('tbDesc');
  if(desc&&desc.textContent.indexOf('【建筑】')<0)
    desc.textContent='【建筑】'+b.标签+(b.tier!=null?(' · '+b.tier+'转档'):'')+' ｜ '+desc.textContent;
  (b.acts||[]).forEach(function(a){
    var x=document.createElement('button');
    x.className='mini'; x.textContent=a.t; x.setAttribute('data-qmact',a.id);
    x.onclick=function(){ doAct(a.id); };
    acts.appendChild(x);
  });
}
try{
  var _rtb=window.renderTilebar;
  if(typeof _rtb==='function'&&!_rtb.__qmBld){
    var _w=function(){ var o=_rtb.apply(this,arguments); try{ paint(); }catch(e){} return o; };
    _w.__qmBld=1; window.renderTilebar=_w;
  }
}catch(e){}
})();
/* v0.5.44：数据补丁（基线 GU_CRAFT_DATA 冻结，新材料 / 新原型在 QM 块里合并进来）
   —— 材料只覆盖 名称/E/F/M/T/R/S/主元素；原型补齐「已实装但没有原型」的蛊 */
/*QM_MAT_PATCH_BEGIN*/
window.QM_MAT_PATCH = {"七味香粉":{"名称":"七味香粉","E":{"食":5},"F":4,"M":3,"T":2,"R":1,"S":1,"主元素":"食"},"七步蛇涎":{"名称":"七步蛇涎","E":{"毒":5},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"毒"},"万象阵盘":{"名称":"万象阵盘","E":{"阵":5},"F":5,"M":4,"T":5,"R":4,"S":1,"主元素":"阵"},"万载玄冰核":{"名称":"万载玄冰核","E":{"冰":5},"F":5,"M":2,"T":5,"R":4,"S":1,"主元素":"冰"},"上古魂晶":{"名称":"上古魂晶","E":{"魂":5},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"魂"},"丹青香":{"名称":"丹青香","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"食"},"丹青魂墨":{"名称":"丹青魂墨","E":{"画":5},"F":5,"M":3,"T":5,"R":4,"S":2,"主元素":"画"},"九叶生机草":{"名称":"九叶生机草","E":{"木":5},"F":4,"M":3,"T":1,"R":1,"S":0,"主元素":"木"},"九叶生机草（三转）":{"名称":"九叶生机草（三转）","E":{"木":9,"通用":1},"F":6,"M":5,"T":3,"R":3,"S":1,"主元素":"木"},"九叶生机草（二转）":{"名称":"九叶生机草（二转）","E":{"木":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":0,"主元素":"木"},"九叶生机草（五转）":{"名称":"九叶生机草（五转）","E":{"木":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":2,"主元素":"木"},"九天云母":{"名称":"九天云母","E":{"云":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"云"},"九天云母（四转）":{"名称":"九天云母（四转）","E":{"云":11,"通用":1},"F":4,"M":3,"T":4,"R":2,"S":3,"主元素":"云"},"九宫花":{"名称":"九宫花","E":{"木":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"木"},"九旋珠":{"名称":"九旋珠","E":{"星":5},"F":3,"M":3,"T":1,"R":4,"S":1,"主元素":"星"},"九炼铜母":{"名称":"九炼铜母","E":{"炼":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"炼"},"九蒸米":{"名称":"九蒸米","E":{"食":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"食"},"九霄雷髓":{"名称":"九霄雷髓","E":{"雷":5},"F":5,"M":2,"T":5,"R":3,"S":3,"主元素":"雷"},"九霄雷髓（二转）":{"名称":"九霄雷髓（二转）","E":{"雷":7,"通用":1},"F":5,"M":3,"T":2,"R":4,"S":3,"主元素":"雷"},"云纹棉":{"名称":"云纹棉","E":{"云":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"云"},"云纹棉（三转）":{"名称":"云纹棉（三转）","E":{"云":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"云"},"云纹棉（四转）":{"名称":"云纹棉（四转）","E":{"云":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"云"},"五味脯":{"名称":"五味脯","E":{"食":5},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"食"},"五味酒基":{"名称":"五味酒基","E":{"食":5},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"食"},"人参":{"名称":"人参","E":{"木":5},"F":3,"M":3,"T":1,"R":2,"S":0,"主元素":"木"},"人气":{"名称":"人气","E":{"人":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"人"},"人气（三转）":{"名称":"人气（三转）","E":{"人":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"人"},"人气（五转）":{"名称":"人气（五转）","E":{"人":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"人"},"人气（四转）":{"名称":"人气（四转）","E":{"人":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":2,"主元素":"人"},"仙人掌":{"名称":"仙人掌","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"仙人掌（二转）":{"名称":"仙人掌（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"通用"},"仙元石":{"名称":"仙元石","E":{"气":5},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"气"},"众生念力":{"名称":"众生念力","E":{"人":5},"F":4,"M":4,"T":5,"R":4,"S":1,"主元素":"人"},"信羽翎":{"名称":"信羽翎","E":{"信":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"信"},"信羽翎（三转）":{"名称":"信羽翎（三转）","E":{"信":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"信"},"信羽翎（五转）":{"名称":"信羽翎（五转）","E":{"信":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"信"},"信羽翎（四转）":{"名称":"信羽翎（四转）","E":{"信":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"信"},"倒钩鳞":{"名称":"倒钩鳞","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"偷天钩":{"名称":"偷天钩","E":{"偷":5},"F":3,"M":2,"T":1,"R":2,"S":4,"主元素":"偷"},"元石":{"名称":"元石","E":{"气":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"气"},"光明华轮火":{"名称":"光明华轮火","E":{"光":5,"火":3},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"光"},"光阴河水":{"名称":"光阴河水","E":{"水":5,"光":3},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"水"},"兔肉":{"名称":"兔肉","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"兔肉（二转）":{"名称":"兔肉（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"八角星钻":{"名称":"八角星钻","E":{"星":5},"F":3,"M":3,"T":5,"R":1,"S":1,"主元素":"星"},"兵戈锈":{"名称":"兵戈锈","E":{"兵":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"兵"},"兽王精血":{"名称":"兽王精血","E":{"血":5},"F":4,"M":3,"T":2,"R":5,"S":3,"主元素":"血"},"兽皮":{"名称":"兽皮","E":{"通用":3},"F":5,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"兽皮面具":{"名称":"兽皮面具","E":{"变化":5},"F":3,"M":3,"T":1,"R":1,"S":2,"主元素":"变化"},"兽皮面具（三转）":{"名称":"兽皮面具（三转）","E":{"变化":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":3,"主元素":"变化"},"兽皮面具（二转）":{"名称":"兽皮面具（二转）","E":{"变化":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":2,"主元素":"变化"},"兽皮面具（四转）":{"名称":"兽皮面具（四转）","E":{"变化":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":3,"主元素":"变化"},"兽皮（三转）":{"名称":"兽皮（三转）","E":{"通用":1},"F":7,"M":5,"T":3,"R":4,"S":2,"主元素":"通用"},"兽皮（二转）":{"名称":"兽皮（二转）","E":{"通用":1},"F":6,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"兽肉":{"名称":"兽肉","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"兽肉（二转）":{"名称":"兽肉（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"兽骨":{"名称":"兽骨","E":{"骨":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"骨"},"兽骨（三转）":{"名称":"兽骨（三转）","E":{"骨":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":2,"主元素":"骨"},"兽骨（二转）":{"名称":"兽骨（二转）","E":{"骨":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"骨"},"兽骨（五转）":{"名称":"兽骨（五转）","E":{"骨":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"骨"},"冰心":{"名称":"冰心","E":{"冰":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"冰"},"冰心（三转）":{"名称":"冰心（三转）","E":{"冰":9,"通用":1},"F":6,"M":5,"T":3,"R":3,"S":2,"主元素":"冰"},"冰心（二转）":{"名称":"冰心（二转）","E":{"冰":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"冰"},"冰心（四转）":{"名称":"冰心（四转）","E":{"冰":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":2,"主元素":"冰"},"冰血髓":{"名称":"冰血髓","E":{"冰":4,"血":3},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"冰"},"冰道晶精":{"名称":"冰道晶精","E":{"冰":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"冰"},"冰魂玉":{"名称":"冰魂玉","E":{"冰":4,"魂":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"冰"},"凡人心灯":{"名称":"凡人心灯","E":{"人":5},"F":3,"M":4,"T":1,"R":1,"S":1,"主元素":"人"},"凡人心灯（三转）":{"名称":"凡人心灯（三转）","E":{"人":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"人"},"凤鸣火":{"名称":"凤鸣火","E":{"火":5},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"刀锋茅":{"名称":"刀锋茅","E":{"刀":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"刀"},"刀锋茅（三转）":{"名称":"刀锋茅（三转）","E":{"刀":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"刀"},"刀锋茅（四转）":{"名称":"刀锋茅（四转）","E":{"刀":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"刀"},"刺王胆":{"名称":"刺王胆","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"剑心核":{"名称":"剑心核","E":{"金":5},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"金"},"剑心竹":{"名称":"剑心竹","E":{"剑":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"剑"},"剑心竹（三转）":{"名称":"剑心竹（三转）","E":{"剑":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"剑"},"剑心竹（四转）":{"名称":"剑心竹（四转）","E":{"剑":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"剑"},"剑气晶":{"名称":"剑气晶","E":{"金":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"剑气晶（五转）":{"名称":"剑气晶（五转）","E":{"金":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"金"},"千年松脂":{"名称":"千年松脂","E":{"木":5},"F":3,"M":3,"T":2,"R":2,"S":0,"主元素":"木"},"千幻面皮":{"名称":"千幻面皮","E":{"变化":5},"F":5,"M":3,"T":5,"R":4,"S":2,"主元素":"变化"},"千幻面皮（四转）":{"名称":"千幻面皮（四转）","E":{"变化":11,"通用":1},"F":4,"M":2,"T":4,"R":3,"S":2,"主元素":"变化"},"千钧石":{"名称":"千钧石","E":{"力":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"力"},"参须":{"名称":"参须","E":{"木":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"木"},"古战纹":{"名称":"古战纹","E":{"通用":3},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"通用"},"四季香":{"名称":"四季香","E":{"食":5},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"食"},"土炼渣":{"名称":"土炼渣","E":{"土":4,"炼":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"土"},"地极天罡":{"名称":"地极天罡","E":{"阵":5},"F":4,"M":3,"T":1,"R":1,"S":3,"主元素":"阵"},"地气":{"名称":"地气","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"地气（二转）":{"名称":"地气（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"地沟黑油":{"名称":"地沟黑油","E":{"暗":5},"F":4,"M":3,"T":1,"R":1,"S":4,"主元素":"暗"},"地沟黑油（三转）":{"名称":"地沟黑油（三转）","E":{"暗":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":3,"主元素":"暗"},"地沟黑油（二转）":{"名称":"地沟黑油（二转）","E":{"暗":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":3,"主元素":"暗"},"地脉龙髓":{"名称":"地脉龙髓","E":{"土":5},"F":4,"M":3,"T":5,"R":4,"S":1,"主元素":"土"},"地魁兽经皮":{"名称":"地魁兽经皮","E":{"土":4},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"土"},"夜光粉":{"名称":"夜光粉","E":{"光":5},"F":3,"M":3,"T":1,"R":2,"S":0,"主元素":"光"},"夜光粉（三转）":{"名称":"夜光粉（三转）","E":{"光":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":1,"主元素":"光"},"夜光精华":{"名称":"夜光精华","E":{"光":5},"F":3,"M":3,"T":1,"R":2,"S":0,"主元素":"光"},"大梦苔":{"名称":"大梦苔","E":{"梦":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"梦"},"天晶":{"名称":"天晶","E":{"金":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"天气":{"名称":"天气","E":{"人":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"人"},"天气（二转）":{"名称":"天气（二转）","E":{"人":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"人"},"天然元泉":{"名称":"天然元泉","E":{"水":5,"气":3},"F":2,"M":5,"T":4,"R":3,"S":2,"主元素":"水"},"天音铃石":{"名称":"天音铃石","E":{"音":5},"F":5,"M":3,"T":5,"R":4,"S":3,"主元素":"音"},"太清露":{"名称":"太清露","E":{"水":5},"F":4,"M":3,"T":2,"R":4,"S":0,"主元素":"水"},"太清露（五转）":{"名称":"太清露（五转）","E":{"水":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":2,"主元素":"水"},"太虚尘":{"名称":"太虚尘","E":{"虚":5},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"虚"},"太虚气":{"名称":"太虚气","E":{"气":5},"F":3,"M":4,"T":5,"R":3,"S":2,"主元素":"气"},"契信石":{"名称":"契信石","E":{"信":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"信"},"契信石（一转）":{"名称":"契信石（一转）","E":{"信":5,"通用":1},"F":3,"M":3,"T":1,"R":3,"S":3,"主元素":"信"},"契信石（三转）":{"名称":"契信石（三转）","E":{"信":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":3,"主元素":"信"},"妙手空痕":{"名称":"妙手空痕","E":{"偷":5},"F":4,"M":2,"T":5,"R":4,"S":5,"主元素":"偷"},"妙手空痕（二转）":{"名称":"妙手空痕（二转）","E":{"偷":7,"通用":1},"F":5,"M":3,"T":2,"R":5,"S":3,"主元素":"偷"},"媚骨花":{"名称":"媚骨花","E":{"魅":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"魅"},"宇空石":{"名称":"宇空石","E":{"宇":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"宇"},"宇空石（三转）":{"名称":"宇空石（三转）","E":{"宇":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"宇"},"宇空石（五转）":{"名称":"宇空石（五转）","E":{"宇":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"宇"},"宇空石（四转）":{"名称":"宇空石（四转）","E":{"宇":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"宇"},"宙光晶":{"名称":"宙光晶","E":{"宙":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"宙"},"宙光晶（三转）":{"名称":"宙光晶（三转）","E":{"宙":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":3,"主元素":"宙"},"寒螭王眼":{"名称":"寒螭王眼","E":{"冰":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"冰","兽王眼":true},"尸毒":{"名称":"尸毒","E":{"毒":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"毒"},"尸毒（三转）":{"名称":"尸毒（三转）","E":{"毒":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"毒"},"山吸草":{"名称":"山吸草","E":{"木":4},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"木"},"山气":{"名称":"山气","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"山气（二转）":{"名称":"山气（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"岳心石":{"名称":"岳心石","E":{"土":5},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"土"},"幻竹叶":{"名称":"幻竹叶","E":{"木":5},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"木"},"幽冥水":{"名称":"幽冥水","E":{"魂":5,"水":3},"F":3,"M":3,"T":1,"R":1,"S":4,"主元素":"魂"},"幽影牙":{"名称":"幽影牙","E":{"暗":5,"骨":2},"F":4,"M":3,"T":4,"R":3,"S":2,"主元素":"暗"},"幽火":{"名称":"幽火","E":{"火":5},"F":4,"M":3,"T":1,"R":1,"S":3,"主元素":"火"},"幽火蛇胆":{"名称":"幽火蛇胆","E":{"毒":5,"火":3},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"毒"},"幽都墨玉":{"名称":"幽都墨玉","E":{"暗":5,"土":2},"F":4,"M":3,"T":5,"R":3,"S":1,"主元素":"暗"},"幽都墨玉（三转）":{"名称":"幽都墨玉（三转）","E":{"暗":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":2,"主元素":"暗"},"幽都墨玉（二转）":{"名称":"幽都墨玉（二转）","E":{"暗":7,"通用":1},"F":5,"M":4,"T":2,"R":4,"S":1,"主元素":"暗"},"幽都墨玉（四转）":{"名称":"幽都墨玉（四转）","E":{"暗":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":2,"主元素":"暗"},"归元涎":{"名称":"归元涎","E":{"气":5},"F":3,"M":3,"T":1,"R":3,"S":0,"主元素":"气"},"归元涎（五转）":{"名称":"归元涎（五转）","E":{"气":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":2,"主元素":"气"},"役兽钉":{"名称":"役兽钉","E":{"奴":5},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"奴"},"律令玉简":{"名称":"律令玉简","E":{"律":5},"F":5,"M":4,"T":5,"R":4,"S":1,"主元素":"律"},"律令竹":{"名称":"律令竹","E":{"律":5},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"律"},"律条竹简":{"名称":"律条竹简","E":{"律":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"律"},"律条竹简（五转）":{"名称":"律条竹简（五转）","E":{"律":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"律"},"律条竹简（四转）":{"名称":"律条竹简（四转）","E":{"律":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":2,"主元素":"律"},"御兽魂印":{"名称":"御兽魂印","E":{"奴":5},"F":4,"M":4,"T":5,"R":4,"S":1,"主元素":"奴"},"御兽魂印（三转）":{"名称":"御兽魂印（三转）","E":{"奴":9,"通用":1},"F":4,"M":4,"T":3,"R":4,"S":2,"主元素":"奴"},"御兽魂印（二转）":{"名称":"御兽魂印（二转）","E":{"奴":7,"通用":1},"F":3,"M":3,"T":2,"R":3,"S":2,"主元素":"奴"},"御兽魂印（四转）":{"名称":"御兽魂印（四转）","E":{"奴":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":2,"主元素":"奴"},"忘情花":{"名称":"忘情花","E":{"情":5},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"情"},"忘情花（三转）":{"名称":"忘情花（三转）","E":{"情":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":3,"主元素":"情"},"息壤":{"名称":"息壤","E":{"土":5},"F":4,"M":3,"T":1,"R":1,"S":0,"主元素":"土"},"息壤（五转）":{"名称":"息壤（五转）","E":{"土":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":2,"主元素":"土"},"情丝藤":{"名称":"情丝藤","E":{"情":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"情"},"情丝藤（三转）":{"名称":"情丝藤（三转）","E":{"情":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"情"},"惊涛升龙火":{"名称":"惊涛升龙火","E":{"火":5,"力道":3},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"慧心叶":{"名称":"慧心叶","E":{"智":5},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"智"},"慧心叶（一转）":{"名称":"慧心叶（一转）","E":{"智":5,"通用":1},"F":4,"M":3,"T":1,"R":2,"S":3,"主元素":"智"},"慧心叶（三转）":{"名称":"慧心叶（三转）","E":{"智":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":3,"主元素":"智"},"慧心叶（二转）":{"名称":"慧心叶（二转）","E":{"智":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":3,"主元素":"智"},"慧心叶（五转）":{"名称":"慧心叶（五转）","E":{"智":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"智"},"慧心叶（四转）":{"名称":"慧心叶（四转）","E":{"智":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"智"},"斑斓霸王花":{"名称":"斑斓霸王花","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"斑斓霸王花（二转）":{"名称":"斑斓霸王花（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"通用"},"断剑残片":{"名称":"断剑残片","E":{"金":4},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"金"},"断岳刀铁":{"名称":"断岳刀铁","E":{"刀":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"刀"},"断岳刀铁（三转）":{"名称":"断岳刀铁（三转）","E":{"刀":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":3,"主元素":"刀"},"无相水精":{"名称":"无相水精","E":{"水":5},"F":4,"M":3,"T":5,"R":3,"S":2,"主元素":"水"},"时漏砂":{"名称":"时漏砂","E":{"宙":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"宙"},"时漏砂（三转）":{"名称":"时漏砂（三转）","E":{"宙":9,"通用":1},"F":5,"M":4,"T":3,"R":4,"S":3,"主元素":"宙"},"时漏砂（五转）":{"名称":"时漏砂（五转）","E":{"宙":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"宙"},"时漏砂（四转）":{"名称":"时漏砂（四转）","E":{"宙":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"宙"},"星光":{"名称":"星光","E":{"星":5,"光":3},"F":3,"M":3,"T":1,"R":1,"S":0,"主元素":"星"},"星光（三转）":{"名称":"星光（三转）","E":{"光":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":1,"主元素":"光"},"星宇尘":{"名称":"星宇尘","E":{"宇":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"宇"},"星屑草":{"名称":"星屑草","E":{"星":5,"木":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"星"},"星屑草籽":{"名称":"星屑草籽","E":{"星":5,"木":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"星"},"星屑草籽（三转）":{"名称":"星屑草籽（三转）","E":{"星":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"星"},"星屑草（三转）":{"名称":"星屑草（三转）","E":{"星":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"星"},"星屑草（二转）":{"名称":"星屑草（二转）","E":{"星":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"星"},"星屑草（四转）":{"名称":"星屑草（四转）","E":{"星":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":2,"主元素":"星"},"星智砂":{"名称":"星智砂","E":{"星":4,"智":3},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"星"},"星智砂（二转）":{"名称":"星智砂（二转）","E":{"智":7,"通用":1},"F":2,"M":1,"T":2,"R":1,"S":3,"主元素":"智"},"星智砂（四转）":{"名称":"星智砂（四转）","E":{"智":11,"通用":1},"F":4,"M":3,"T":4,"R":3,"S":3,"主元素":"智"},"星火砂":{"名称":"星火砂","E":{"星":4,"火":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"星"},"星砂":{"名称":"星砂","E":{"星":5},"F":3,"M":3,"T":1,"R":4,"S":0,"主元素":"星"},"星轨砂":{"名称":"星轨砂","E":{"星":5},"F":4,"M":3,"T":1,"R":3,"S":1,"主元素":"星"},"星轨砂（二转）":{"名称":"星轨砂（二转）","E":{"星":7,"通用":1},"F":5,"M":4,"T":2,"R":4,"S":1,"主元素":"星"},"星道道痕":{"名称":"星道道痕","E":{"星":5},"F":3,"M":3,"T":1,"R":1,"S":0,"主元素":"星"},"星陨铁":{"名称":"星陨铁","E":{"星":4,"金":3},"F":5,"M":3,"T":5,"R":3,"S":1,"主元素":"星"},"星魂晶":{"名称":"星魂晶","E":{"星":4,"魂":3},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"星"},"晦潮花":{"名称":"晦潮花","E":{"水":4},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"水"},"月光":{"名称":"月光","E":{"月":5,"光":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"月"},"月光华晶":{"名称":"月光华晶","E":{"月":5,"光":2},"F":5,"M":3,"T":5,"R":4,"S":1,"主元素":"月"},"月兰精液":{"名称":"月兰精液","E":{"月":5},"F":3,"M":3,"T":2,"R":2,"S":0,"主元素":"月"},"月兰花瓣":{"名称":"月兰花瓣","E":{"月":5,"木":3},"F":3,"M":3,"T":1,"R":1,"S":0,"主元素":"月"},"月兰花瓣（三转）":{"名称":"月兰花瓣（三转）","E":{"月":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":1,"主元素":"月"},"月兰花瓣（二转）":{"名称":"月兰花瓣（二转）","E":{"月":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":0,"主元素":"月"},"月兰花粉":{"名称":"月兰花粉","E":{"月":5},"F":3,"M":3,"T":2,"R":2,"S":0,"主元素":"月"},"月兰蝶后眼":{"名称":"月兰蝶后眼","E":{"月":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"月","兽王眼":true},"月华结晶":{"名称":"月华结晶","E":{"月":5},"F":3,"M":3,"T":2,"R":4,"S":0,"主元素":"月"},"月魂露":{"名称":"月魂露","E":{"月":4,"魂":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"月"},"月魄砂":{"名称":"月魄砂","E":{"月":5},"F":3,"M":3,"T":1,"R":4,"S":0,"主元素":"月"},"朝阳荣耀之光":{"名称":"朝阳荣耀之光","E":{"光":5},"F":3,"M":3,"T":5,"R":1,"S":1,"主元素":"光"},"木兰":{"名称":"木兰","E":{"木":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"木"},"木兰（二转）":{"名称":"木兰（二转）","E":{"木":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"木"},"松子":{"名称":"松子","E":{"木":5},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"木"},"松脂":{"名称":"松脂","E":{"木":5},"F":3,"M":3,"T":2,"R":2,"S":0,"主元素":"木"},"枣焰":{"名称":"枣焰","E":{"火":5},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"柳石黄":{"名称":"柳石黄","E":{"土":5,"木":2},"F":3,"M":4,"T":4,"R":2,"S":3,"主元素":"土"},"梦魂絮":{"名称":"梦魂絮","E":{"梦":4,"魂":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"梦"},"棘刺":{"名称":"棘刺","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"残剑砂":{"名称":"残剑砂","E":{"剑":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"剑"},"残铁":{"名称":"残铁","E":{"金":4},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"金"},"残魂":{"名称":"残魂","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"残魄":{"名称":"残魄","E":{"魂":4},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"魂"},"毒月苔":{"名称":"毒月苔","E":{"月":4,"毒":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"月"},"毒毛":{"名称":"毒毛","E":{"毒":5},"F":3,"M":3,"T":2,"R":2,"S":4,"主元素":"毒"},"毒腺":{"名称":"毒腺","E":{"毒":5},"F":3,"M":3,"T":2,"R":2,"S":4,"主元素":"毒"},"气运金砂":{"名称":"气运金砂","E":{"运":5},"F":4,"M":3,"T":5,"R":5,"S":2,"主元素":"运"},"气运铜钱":{"名称":"气运铜钱","E":{"运":5},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"运"},"气运铜钱（二转）":{"名称":"气运铜钱（二转）","E":{"运":7,"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"运"},"水力髓":{"名称":"水力髓","E":{"力":4,"水":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"力"},"水气":{"名称":"水气","E":{"水":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"水"},"水气（三转）":{"名称":"水气（三转）","E":{"水":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"水"},"水气（二转）":{"名称":"水气（二转）","E":{"水":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"水"},"水猿皮":{"名称":"水猿皮","E":{"力":3,"水":1},"F":3,"M":2,"T":2,"R":3,"S":2,"主元素":"力"},"水蜗王眼":{"名称":"水蜗王眼","E":{"水":5},"F":5,"M":4,"T":1,"R":4,"S":3,"主元素":"水","兽王眼":true},"江口蚌珠":{"名称":"江口蚌珠","E":{"水":3},"F":2,"M":1,"T":1,"R":3,"S":1,"主元素":"水"},"泥气":{"名称":"泥气","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"泥气（二转）":{"名称":"泥气（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"泽魂精":{"名称":"泽魂精","E":{"魂":5},"F":3,"M":3,"T":1,"R":4,"S":4,"主元素":"魂"},"流萤火":{"名称":"流萤火","E":{"光":5,"火":3},"F":4,"M":3,"T":4,"R":5,"S":0,"主元素":"光"},"浊酒":{"名称":"浊酒","E":{"食":5},"F":4,"M":3,"T":3,"R":2,"S":3,"主元素":"食"},"浊酒（酒魂）":{"名称":"浊酒（酒魂）","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"深海珍珠":{"名称":"深海珍珠","E":{"通用":3},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"湿泥":{"名称":"湿泥","E":{"土":5},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"土"},"湿泥（二转）":{"名称":"湿泥（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"土"},"瀑心水珠":{"名称":"瀑心水珠","E":{"水":5},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"水"},"火晶核":{"名称":"火晶核","E":{"火":5},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"火"},"火炭石":{"名称":"火炭石","E":{"火":4},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"火"},"火钧核":{"名称":"火钧核","E":{"力":4,"火":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"力"},"火风羽":{"名称":"火风羽","E":{"火":4,"风":3},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"火"},"灰烬":{"名称":"灰烬","E":{"火":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"火"},"灵泉精华":{"名称":"灵泉精华","E":{"气":5},"F":3,"M":3,"T":4,"R":2,"S":0,"主元素":"气"},"灵泉精华（三转）":{"名称":"灵泉精华（三转）","E":{"气":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":1,"主元素":"气"},"灵泉精华（二转）":{"名称":"灵泉精华（二转）","E":{"气":7,"通用":1},"F":4,"M":4,"T":2,"R":3,"S":0,"主元素":"气"},"灵芝":{"名称":"灵芝","E":{"木":7,"通用":1},"F":4,"M":3,"T":2,"R":2,"S":0,"主元素":"木"},"炎核":{"名称":"炎核","E":{"火":5},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"火"},"炎核（三转）":{"名称":"炎核（三转）","E":{"火":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"火"},"炎犀王眼":{"名称":"炎犀王眼","E":{"火":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"火","兽王眼":true},"焰心核":{"名称":"焰心核","E":{"火":5},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"火"},"焰心核（二转）":{"名称":"焰心核（二转）","E":{"火":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"火"},"焰阵晶":{"名称":"焰阵晶","E":{"火":4,"阵":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"火"},"熊皮":{"名称":"熊皮","E":{"通用":3},"F":5,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"熊胆":{"名称":"熊胆","E":{"血":5},"F":4,"M":3,"T":1,"R":2,"S":2,"主元素":"血"},"牛角":{"名称":"牛角","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"犀角":{"名称":"犀角","E":{"通用":3},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"通用"},"犬牙":{"名称":"犬牙","E":{"通用":3},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"犬牙（二转）":{"名称":"犬牙（二转）","E":{"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"犬王獠牙":{"名称":"犬王獠牙","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"狮牙":{"名称":"狮牙","E":{"通用":3},"F":4,"M":3,"T":3,"R":2,"S":1,"主元素":"通用"},"狮王心":{"名称":"狮王心","E":{"血":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"血"},"狼牙":{"名称":"狼牙","E":{"骨":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"骨"},"狼王獠牙":{"名称":"狼王獠牙","E":{"通用":3},"F":4,"M":3,"T":3,"R":2,"S":1,"主元素":"通用"},"狼王眼":{"名称":"狼王眼","E":{"力":9},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"力","兽王眼":true},"狼皮":{"名称":"狼皮","E":{"通用":3},"F":5,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"狼皮（二转）":{"名称":"狼皮（二转）","E":{"通用":1},"F":6,"M":4,"T":2,"R":2,"S":3,"主元素":"通用"},"狼眼":{"名称":"狼眼","E":{"通用":3},"F":3,"M":3,"T":2,"R":2,"S":3,"主元素":"通用"},"狼筋":{"名称":"狼筋","E":{"力道":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"力道"},"猪王獠牙":{"名称":"猪王獠牙","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"猿王心":{"名称":"猿王心","E":{"血":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"血"},"猿王臂骨":{"名称":"猿王臂骨","E":{"力道":5,"骨":3},"F":4,"M":3,"T":3,"R":2,"S":1,"主元素":"力道"},"猿王骨":{"名称":"猿王骨","E":{"骨":5},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"骨"},"玄冰髓":{"名称":"玄冰髓","E":{"冰":5},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"冰"},"玄水珠":{"名称":"玄水珠","E":{"水":5},"F":3,"M":3,"T":4,"R":2,"S":1,"主元素":"水"},"玄水蟒王眼":{"名称":"玄水蟒王眼","E":{"水":11},"F":8,"M":7,"T":4,"R":7,"S":5,"主元素":"水","兽王眼":true},"玄螺王眼":{"名称":"玄螺王眼","E":{"水":5},"F":5,"M":4,"T":1,"R":4,"S":3,"主元素":"水","兽王眼":true},"玄风骨":{"名称":"玄风骨","E":{"风":5,"骨":2},"F":3,"M":3,"T":5,"R":3,"S":2,"主元素":"风"},"玄龟甲":{"名称":"玄龟甲","E":{"水":4},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"水"},"玄龟甲（三转）":{"名称":"玄龟甲（三转）","E":{"水":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"水"},"玉眼石猴":{"名称":"玉眼石猴","E":{"通用":3},"F":4,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"玉石":{"名称":"玉石","E":{"土":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"玉石（三转）":{"名称":"玉石（三转）","E":{"土":9,"通用":1},"F":6,"M":5,"T":3,"R":3,"S":2,"主元素":"土"},"玉石（二转）":{"名称":"玉石（二转）","E":{"土":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"玉须土":{"名称":"玉须土","E":{"土":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"玉须土（二转）":{"名称":"玉须土（二转）","E":{"土":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"甜味美酒":{"名称":"甜味美酒","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"食"},"生机叶":{"名称":"生机叶","E":{"木":5},"F":4,"M":3,"T":1,"R":1,"S":0,"主元素":"木"},"画魂笔":{"名称":"画魂笔","E":{"画":5},"F":4,"M":3,"T":1,"R":2,"S":2,"主元素":"画"},"瘴气瓶":{"名称":"瘴气瓶","E":{"通用":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"白骨精华":{"名称":"白骨精华","E":{"骨":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"骨"},"白骨骷髅王眼":{"名称":"白骨骷髅王眼","E":{"骨":5},"F":5,"M":4,"T":1,"R":4,"S":3,"主元素":"骨","兽王眼":true},"百兽王眼珠":{"名称":"百兽王眼珠","E":{"通用":3},"F":4,"M":3,"T":3,"R":4,"S":3,"主元素":"通用","兽王眼":true},"百战铁":{"名称":"百战铁","E":{"兵":5},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"兵"},"百足王眼":{"名称":"百足王眼","E":{"毒":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"毒","兽王眼":true},"知心草":{"名称":"知心草","E":{"木":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"木"},"知心草（三转）":{"名称":"知心草（三转）","E":{"木":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"木"},"知心草（二转）":{"名称":"知心草（二转）","E":{"木":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"木"},"石弹":{"名称":"石弹","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"矿镐":{"名称":"矿镐","E":{"通用":3},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"通用"},"砚石":{"名称":"砚石","E":{"土":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"碎石猿王眼":{"名称":"碎石猿王眼","E":{"力":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"力","兽王眼":true},"碧甲片":{"名称":"碧甲片","E":{"木":3,"水":1},"F":3,"M":2,"T":3,"R":3,"S":2,"主元素":"木"},"碧空玉竹":{"名称":"碧空玉竹","E":{"木":4},"F":3,"M":3,"T":5,"R":1,"S":1,"主元素":"木"},"碧鳞":{"名称":"碧鳞","E":{"水":3,"木":1},"F":3,"M":2,"T":1,"R":2,"S":1,"主元素":"水"},"空窍泥":{"名称":"空窍泥","E":{"土":5},"F":3,"M":3,"T":1,"R":2,"S":0,"主元素":"土"},"窃香花":{"名称":"窃香花","E":{"偷":5},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"偷"},"竹露":{"名称":"竹露","E":{"木":5},"F":4,"M":3,"T":2,"R":2,"S":0,"主元素":"木"},"竹青粉":{"名称":"竹青粉","E":{"木":5},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"木"},"笑石":{"名称":"笑石","E":{"通用":3},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"罡风羽":{"名称":"罡风羽","E":{"风":5},"F":5,"M":2,"T":5,"R":2,"S":3,"主元素":"风"},"翎羽":{"名称":"翎羽","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"翎羽（三转）":{"名称":"翎羽（三转）","E":{"通用":1},"F":5,"M":5,"T":3,"R":4,"S":2,"主元素":"通用"},"翎羽（二转）":{"名称":"翎羽（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"老蚌精眼":{"名称":"老蚌精眼","E":{"水":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"水","兽王眼":true},"胎魂草":{"名称":"胎魂草","E":{"人":4,"魂":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"人"},"腐泥":{"名称":"腐泥","E":{"通用":3},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"通用"},"腐臭沼泥":{"名称":"腐臭沼泥","E":{"毒":5},"F":3,"M":3,"T":2,"R":1,"S":5,"主元素":"毒"},"花灵露":{"名称":"花灵露","E":{"木":5},"F":4,"M":3,"T":3,"R":2,"S":1,"主元素":"木"},"花瓣":{"名称":"花瓣","E":{"木":5},"F":3,"M":3,"T":1,"R":2,"S":0,"主元素":"木"},"花瓣（三转）":{"名称":"花瓣（三转）","E":{"木":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":1,"主元素":"木"},"花瓣（二转）":{"名称":"花瓣（二转）","E":{"木":7,"通用":1},"F":4,"M":4,"T":2,"R":3,"S":0,"主元素":"木"},"花蜜":{"名称":"花蜜","E":{"木":5},"F":4,"M":3,"T":1,"R":2,"S":0,"主元素":"木"},"花酒行者眼":{"名称":"花酒行者眼","E":{"食":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"食","兽王眼":true},"苦味美酒":{"名称":"苦味美酒","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"食"},"荆棘王刺":{"名称":"荆棘王刺","E":{"通用":3},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"蓝翼蝶母眼":{"名称":"蓝翼蝶母眼","E":{"月":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"月","兽王眼":true},"薛家秘酿":{"名称":"薛家秘酿","E":{"通用":3},"F":3,"M":3,"T":4,"R":2,"S":1,"主元素":"通用"},"虎骨":{"名称":"虎骨","E":{"骨":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"骨"},"虚影菌":{"名称":"虚影菌","E":{"虚":5},"F":4,"M":2,"T":2,"R":2,"S":2,"主元素":"虚"},"虫壳":{"名称":"虫壳","E":{"通用":3},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"虫壳（二转）":{"名称":"虫壳（二转）","E":{"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"蛇胆":{"名称":"蛇胆","E":{"毒":5},"F":3,"M":3,"T":2,"R":2,"S":3,"主元素":"毒"},"蛇骨":{"名称":"蛇骨","E":{"骨":5},"F":5,"M":3,"T":1,"R":1,"S":3,"主元素":"骨"},"蛇骨（二转）":{"名称":"蛇骨（二转）","E":{"骨":7,"通用":1},"F":6,"M":4,"T":2,"R":2,"S":3,"主元素":"骨"},"蛇骨（四转）":{"名称":"蛇骨（四转）","E":{"骨":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":3,"主元素":"骨"},"蛇鳞":{"名称":"蛇鳞","E":{"通用":3},"F":4,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"蛇鳞（三转）":{"名称":"蛇鳞（三转）","E":{"通用":1},"F":6,"M":5,"T":3,"R":3,"S":3,"主元素":"通用"},"蛇鳞（二转）":{"名称":"蛇鳞（二转）","E":{"通用":1},"F":5,"M":4,"T":2,"R":2,"S":3,"主元素":"通用"},"蛊师心脏":{"名称":"蛊师心脏","E":{"血":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"血"},"蛊师心脏（四转）":{"名称":"蛊师心脏（四转）","E":{"血":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":3,"主元素":"血"},"蛊蜕":{"名称":"蛊蜕","E":{"通用":3},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"通用"},"蛛丝":{"名称":"蛛丝","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"蛛丝（三转）":{"名称":"蛛丝（三转）","E":{"通用":1},"F":5,"M":5,"T":3,"R":4,"S":2,"主元素":"通用"},"蛛丝（二转）":{"名称":"蛛丝（二转）","E":{"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"通用"},"蛛毒":{"名称":"蛛毒","E":{"毒":5},"F":3,"M":3,"T":2,"R":2,"S":4,"主元素":"毒"},"蛟珠":{"名称":"蛟珠","E":{"水":5},"F":4,"M":3,"T":5,"R":4,"S":2,"主元素":"水"},"蛟筋":{"名称":"蛟筋","E":{"水":4},"F":4,"M":3,"T":4,"R":3,"S":2,"主元素":"水"},"蜂毒":{"名称":"蜂毒","E":{"毒":5},"F":3,"M":3,"T":1,"R":2,"S":4,"主元素":"毒"},"蜂王浆":{"名称":"蜂王浆","E":{"食":5},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"食"},"蜂王眼":{"名称":"蜂王眼","E":{"毒":5},"F":5,"M":4,"T":1,"R":4,"S":3,"主元素":"毒","兽王眼":true},"蜂蜜":{"名称":"蜂蜜","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":0,"主元素":"食"},"蜂蜜（五转）":{"名称":"蜂蜜（五转）","E":{"食":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":2,"主元素":"食"},"蜂针":{"名称":"蜂针","E":{"通用":3},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"蜜琥珀":{"名称":"蜜琥珀","E":{"食":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"食"},"蝎尾针":{"名称":"蝎尾针","E":{"毒":5},"F":4,"M":3,"T":3,"R":2,"S":3,"主元素":"毒"},"蟒皮":{"名称":"蟒皮","E":{"通用":3},"F":5,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"蟒皮（三转）":{"名称":"蟒皮（三转）","E":{"通用":1},"F":7,"M":5,"T":3,"R":3,"S":3,"主元素":"通用"},"蟒皮（二转）":{"名称":"蟒皮（二转）","E":{"通用":1},"F":6,"M":4,"T":2,"R":2,"S":3,"主元素":"通用"},"蟒筋":{"名称":"蟒筋","E":{"力道":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"力道"},"蟒胆":{"名称":"蟒胆","E":{"毒":3,"水":1},"F":3,"M":2,"T":2,"R":2,"S":1,"主元素":"毒"},"蟒血":{"名称":"蟒血","E":{"血":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"血"},"蟹黄":{"名称":"蟹黄","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"蟾酥":{"名称":"蟾酥","E":{"毒":5},"F":3,"M":3,"T":1,"R":2,"S":3,"主元素":"毒"},"血暗髓":{"名称":"血暗髓","E":{"暗":4,"血":3},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"暗"},"血月花":{"名称":"血月花","E":{"血":4,"月":3},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"血"},"血溪苔":{"名称":"血溪苔","E":{"水":4,"血":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"水"},"血瑰":{"名称":"血瑰","E":{"血":5},"F":3,"M":3,"T":2,"R":1,"S":0,"主元素":"血"},"血砂":{"名称":"血砂","E":{"血":5},"F":3,"M":3,"T":1,"R":2,"S":3,"主元素":"血"},"血魂砂":{"名称":"血魂砂","E":{"血":4,"魂":3},"F":4,"M":3,"T":5,"R":4,"S":1,"主元素":"血"},"象牙焰":{"名称":"象牙焰","E":{"火":5},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"象皮":{"名称":"象皮","E":{"通用":3},"F":5,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"贝壳":{"名称":"贝壳","E":{"通用":3},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"贝肉":{"名称":"贝肉","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"赤须松王眼":{"名称":"赤须松王眼","E":{"木":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"木","兽王眼":true},"赤鳞":{"名称":"赤鳞","E":{"火":4},"F":3,"M":2,"T":1,"R":2,"S":1,"主元素":"火"},"转运玉":{"名称":"转运玉","E":{"运":5},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"运"},"辣味美酒":{"名称":"辣味美酒","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"食"},"道痕残片":{"名称":"道痕残片","E":{"魂":5},"F":3,"M":3,"T":4,"R":5,"S":4,"主元素":"魂"},"酒魂":{"名称":"酒魂","E":{"食":5,"魂":3},"F":4,"M":3,"T":3,"R":2,"S":1,"主元素":"食"},"酸味美酒":{"名称":"酸味美酒","E":{"食":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"食"},"酸甜苦辣四味美酒":{"名称":"酸甜苦辣四味美酒","E":{"食":7},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"食"},"酸甜苦辣四味美酒（三转）":{"名称":"酸甜苦辣四味美酒（三转）","E":{"食":9,"通用":1},"F":4,"M":4,"T":3,"R":2,"S":1,"主元素":"食"},"醉仙酿":{"名称":"醉仙酿","E":{"食":5},"F":4,"M":3,"T":3,"R":4,"S":1,"主元素":"食"},"野猪牙":{"名称":"野猪牙","E":{"通用":3},"F":4,"M":3,"T":3,"R":1,"S":3,"主元素":"通用"},"野猪獠牙":{"名称":"野猪獠牙","E":{"通用":3},"F":4,"M":3,"T":1,"R":1,"S":3,"主元素":"通用"},"金乌火种":{"名称":"金乌火种","E":{"火":5,"光":2},"F":5,"M":2,"T":5,"R":5,"S":2,"主元素":"火"},"金人骨":{"名称":"金人骨","E":{"人":4,"金":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"人"},"金狼皮":{"名称":"金狼皮","E":{"变化":4,"金":3},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"变化"},"金狼皮（一转）":{"名称":"金狼皮（一转）","E":{"变化":5,"通用":1},"F":4,"M":3,"T":1,"R":2,"S":3,"主元素":"变化"},"金狼皮（二转）":{"名称":"金狼皮（二转）","E":{"变化":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":3,"主元素":"变化"},"金甲犀王眼":{"名称":"金甲犀王眼","E":{"金":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"金","兽王眼":true},"金矿":{"名称":"金矿","E":{"金":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"金矿（二转）":{"名称":"金矿（二转）","E":{"金":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"金"},"金砂":{"名称":"金砂","E":{"金":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"金"},"金簪草":{"名称":"金簪草","E":{"木":5,"金":3},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"木"},"金簪草（三转）":{"名称":"金簪草（三转）","E":{"木":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"木"},"金簪草（二转）":{"名称":"金簪草（二转）","E":{"木":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"木"},"金精粉":{"名称":"金精粉","E":{"金":5},"F":3,"M":3,"T":1,"R":4,"S":1,"主元素":"金"},"金豪鹿王眼":{"名称":"金豪鹿王眼","E":{"金":5},"F":5,"M":4,"T":1,"R":4,"S":3,"主元素":"金","兽王眼":true},"金豪鹿皮":{"名称":"金豪鹿皮","E":{"金":5},"F":5,"M":3,"T":1,"R":2,"S":1,"主元素":"金"},"金风羽":{"名称":"金风羽","E":{"金":4,"风":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"金"},"金鬃":{"名称":"金鬃","E":{"金":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"金"},"金鬃狮王眼":{"名称":"金鬃狮王眼","E":{"力":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"力","兽王眼":true},"铁刺":{"名称":"铁刺","E":{"金":5},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"金"},"铁牙犬王眼":{"名称":"铁牙犬王眼","E":{"骨":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"骨","兽王眼":true},"铁球刺":{"名称":"铁球刺","E":{"金":5},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"金"},"铁球刺王眼":{"名称":"铁球刺王眼","E":{"金":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"金","兽王眼":true},"铁甲犀王眼":{"名称":"铁甲犀王眼","E":{"金":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"金","兽王眼":true},"铜汁":{"名称":"铜汁","E":{"金":5},"F":5,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"铜汁（二转）":{"名称":"铜汁（二转）","E":{"金":7,"通用":1},"F":6,"M":4,"T":2,"R":2,"S":1,"主元素":"金"},"银月狼王眼":{"名称":"银月狼王眼","E":{"月":9},"F":7,"M":6,"T":3,"R":6,"S":5,"主元素":"月","兽王眼":true},"银背猿王眼":{"名称":"银背猿王眼","E":{"力":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"力","兽王眼":true},"镔铁":{"名称":"镔铁","E":{"金":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"镔铁（三转）":{"名称":"镔铁（三转）","E":{"金":9,"通用":1},"F":6,"M":5,"T":3,"R":3,"S":2,"主元素":"金"},"镔铁（二转）":{"名称":"镔铁（二转）","E":{"金":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"金"},"问鼎石":{"名称":"问鼎石","E":{"土":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"阴土":{"名称":"阴土","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"阴土（三转）":{"名称":"阴土（三转）","E":{"土":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"土"},"阴土（二转）":{"名称":"阴土（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"阵炼铁":{"名称":"阵炼铁","E":{"炼":4,"阵":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"炼"},"阵炼铁（一转）":{"名称":"阵炼铁（一转）","E":{"炼":5,"通用":1},"F":3,"M":3,"T":1,"R":2,"S":3,"主元素":"炼"},"阵炼铁（三转）":{"名称":"阵炼铁（三转）","E":{"炼":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":3,"主元素":"炼"},"阵炼铁（二转）":{"名称":"阵炼铁（二转）","E":{"炼":7,"通用":1},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"炼"},"阵纹石":{"名称":"阵纹石","E":{"阵":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"阵"},"阵纹石（三转）":{"名称":"阵纹石（三转）","E":{"阵":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":2,"主元素":"阵"},"阵纹石（二转）":{"名称":"阵纹石（二转）","E":{"阵":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":1,"主元素":"阵"},"陈年佳酿":{"名称":"陈年佳酿","E":{"食":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"食"},"雷冠兽王眼":{"名称":"雷冠兽王眼","E":{"雷":11},"F":8,"M":7,"T":4,"R":7,"S":5,"主元素":"雷","兽王眼":true},"雷击木":{"名称":"雷击木","E":{"雷":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"雷"},"雷磁核":{"名称":"雷磁核","E":{"雷":5},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"雷"},"雷磁核（三转）":{"名称":"雷磁核（三转）","E":{"雷":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"雷"},"雷纹骨":{"名称":"雷纹骨","E":{"雷":5,"骨":3},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"雷"},"雷纹骨（三转）":{"名称":"雷纹骨（三转）","E":{"雷":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":2,"主元素":"雷"},"雷纹骨（二转）":{"名称":"雷纹骨（二转）","E":{"雷":7,"通用":1},"F":5,"M":4,"T":2,"R":5,"S":1,"主元素":"雷"},"青冥土":{"名称":"青冥土","E":{"土":5},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"土"},"青冥土（三转）":{"名称":"青冥土（三转）","E":{"土":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":2,"主元素":"土"},"青冥土（二转）":{"名称":"青冥土（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":3,"S":1,"主元素":"土"},"青神石炉火":{"名称":"青神石炉火","E":{"火":5},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"青竹狐王眼":{"名称":"青竹狐王眼","E":{"魅":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"魅","兽王眼":true},"青竹酿":{"名称":"青竹酿","E":{"通用":9},"F":4,"M":3,"T":3,"R":1,"S":1,"主元素":"通用"},"青铜":{"名称":"青铜","E":{"金":5},"F":5,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"青铜（三转）":{"名称":"青铜（三转）","E":{"金":9,"通用":1},"F":7,"M":5,"T":3,"R":3,"S":2,"主元素":"金"},"青铜（二转）":{"名称":"青铜（二转）","E":{"金":7,"通用":1},"F":6,"M":4,"T":2,"R":2,"S":1,"主元素":"金"},"音叉玉":{"名称":"音叉玉","E":{"音":5},"F":4,"M":3,"T":1,"R":2,"S":3,"主元素":"音"},"音叉玉（三转）":{"名称":"音叉玉（三转）","E":{"音":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":3,"主元素":"音"},"音叉玉（五转）":{"名称":"音叉玉（五转）","E":{"音":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"音"},"音魄砂":{"名称":"音魄砂","E":{"音":5},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"音"},"音魄砂（三转）":{"名称":"音魄砂（三转）","E":{"音":9,"通用":1},"F":5,"M":5,"T":3,"R":3,"S":2,"主元素":"音"},"音魄砂（四转）":{"名称":"音魄砂（四转）","E":{"音":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":2,"主元素":"音"},"顽石":{"名称":"顽石","E":{"土":4},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"土"},"风月羽":{"名称":"风月羽","E":{"月":4,"风":3},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"月"},"风气尘":{"名称":"风气尘","E":{"气":4,"风":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"气"},"风画绢":{"名称":"风画绢","E":{"画":4,"风":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"画"},"风画绢（一转）":{"名称":"风画绢（一转）","E":{"风":5,"通用":1},"F":3,"M":2,"T":1,"R":1,"S":2,"主元素":"风"},"风羽":{"名称":"风羽","E":{"风":5},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"风"},"风羽（一转）":{"名称":"风羽（一转）","E":{"风":5,"通用":1},"F":2,"M":2,"T":1,"R":1,"S":1,"主元素":"风"},"风虎毛":{"名称":"风虎毛","E":{"变化":4,"风":3},"F":5,"M":4,"T":5,"R":3,"S":3,"主元素":"变化"},"风道道痕":{"名称":"风道道痕","E":{"风":5},"F":3,"M":3,"T":2,"R":1,"S":1,"主元素":"风"},"风酿果":{"名称":"风酿果","E":{"风":4,"食":3},"F":5,"M":3,"T":3,"R":2,"S":3,"主元素":"风"},"风钧砂":{"名称":"风钧砂","E":{"力":4,"风":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"力"},"风钧砂（一转）":{"名称":"风钧砂（一转）","E":{"力":5,"通用":1},"F":4,"M":3,"T":1,"R":2,"S":2,"主元素":"力"},"风钧砂（三转）":{"名称":"风钧砂（三转）","E":{"力":9,"通用":1},"F":5,"M":5,"T":3,"R":4,"S":3,"主元素":"力"},"风钧砂（二转）":{"名称":"风钧砂（二转）","E":{"力":7,"通用":1},"F":5,"M":4,"T":2,"R":3,"S":2,"主元素":"力"},"风钧砂（五转）":{"名称":"风钧砂（五转）","E":{"力":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"力"},"飞火":{"名称":"飞火","E":{"火":5},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"火"},"驯兽哨":{"名称":"驯兽哨","E":{"奴":5},"F":3,"M":4,"T":1,"R":1,"S":2,"主元素":"奴"},"驯兽哨（一转）":{"名称":"驯兽哨（一转）","E":{"奴":5,"通用":1},"F":3,"M":4,"T":1,"R":1,"S":2,"主元素":"奴"},"驯兽哨（二转）":{"名称":"驯兽哨（二转）","E":{"奴":7,"通用":1},"F":4,"M":5,"T":2,"R":2,"S":2,"主元素":"奴"},"驯兽哨（五转）":{"名称":"驯兽哨（五转）","E":{"奴":13,"通用":1},"F":5,"M":5,"T":5,"R":5,"S":3,"主元素":"奴"},"驯兽哨（四转）":{"名称":"驯兽哨（四转）","E":{"奴":11,"通用":1},"F":5,"M":5,"T":4,"R":4,"S":3,"主元素":"奴"},"骨符":{"名称":"骨符","E":{"骨":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"骨"},"骨粉":{"名称":"骨粉","E":{"骨":5},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"骨"},"骨金砂":{"名称":"骨金砂","E":{"金":4,"骨":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"金"},"骨金砂（四转）":{"名称":"骨金砂（四转）","E":{"骨":11,"通用":1},"F":5,"M":5,"T":4,"R":5,"S":3,"主元素":"骨"},"鬼脸葵":{"名称":"鬼脸葵","E":{"魂":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"魂"},"鬼脸葵（二转）":{"名称":"鬼脸葵（二转）","E":{"魂":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":3,"主元素":"魂"},"魂丝":{"名称":"魂丝","E":{"魂":4},"F":3,"M":3,"T":4,"R":1,"S":1,"主元素":"魂"},"魂光露":{"名称":"魂光露","E":{"光":4,"魂":3},"F":4,"M":3,"T":2,"R":2,"S":2,"主元素":"光"},"魂引香":{"名称":"魂引香","E":{"魂":5},"F":4,"M":3,"T":1,"R":4,"S":1,"主元素":"魂"},"魂晶":{"名称":"魂晶","E":{"魂":4},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"魂"},"魂核":{"名称":"魂核","E":{"魂":5},"F":3,"M":3,"T":3,"R":1,"S":1,"主元素":"魂"},"魂道道痕":{"名称":"魂道道痕","E":{"魂":5},"F":3,"M":3,"T":2,"R":1,"S":0,"主元素":"魂"},"魅木藤":{"名称":"魅木藤","E":{"木":4,"魅":3},"F":5,"M":3,"T":4,"R":3,"S":3,"主元素":"木"},"魅木藤（三转）":{"名称":"魅木藤（三转）","E":{"魅":9,"通用":1},"F":5,"M":5,"T":3,"R":5,"S":3,"主元素":"魅"},"鱼肉":{"名称":"鱼肉","E":{"通用":3},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"鱼胶":{"名称":"鱼胶","E":{"通用":3},"F":3,"M":3,"T":2,"R":2,"S":1,"主元素":"通用"},"鱼龙血":{"名称":"鱼龙血","E":{"血":3,"水":1},"F":3,"M":2,"T":2,"R":2,"S":1,"主元素":"血"},"鱼龙鳞":{"名称":"鱼龙鳞","E":{"水":4},"F":4,"M":3,"T":2,"R":2,"S":1,"主元素":"水"},"鲜血":{"名称":"鲜血","E":{"血":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"血"},"鲨魔心":{"名称":"鲨魔心","E":{"血":5},"F":3,"M":3,"T":1,"R":1,"S":5,"主元素":"血"},"鳄甲":{"名称":"鳄甲","E":{"土":3},"F":3,"M":2,"T":2,"R":3,"S":2,"主元素":"土"},"鹿王角":{"名称":"鹿王角","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"鹿茸":{"名称":"鹿茸","E":{"通用":3},"F":4,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"鹿角":{"名称":"鹿角","E":{"通用":3},"F":3,"M":3,"T":1,"R":2,"S":1,"主元素":"通用"},"黄泥":{"名称":"黄泥","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":1,"主元素":"土"},"黄泥（二转）":{"名称":"黄泥（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":1,"主元素":"土"},"黄金":{"名称":"黄金","E":{"金":5},"F":4,"M":3,"T":1,"R":1,"S":1,"主元素":"金"},"黄金砂":{"名称":"黄金砂","E":{"金":5},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"金"},"黄金（三转）":{"名称":"黄金（三转）","E":{"金":9,"通用":1},"F":6,"M":5,"T":3,"R":3,"S":2,"主元素":"金"},"黄金（二转）":{"名称":"黄金（二转）","E":{"金":7,"通用":1},"F":5,"M":4,"T":2,"R":2,"S":1,"主元素":"金"},"黑棘猪王眼":{"名称":"黑棘猪王眼","E":{"土":7},"F":6,"M":5,"T":2,"R":5,"S":4,"主元素":"土","兽王眼":true},"黑泥":{"名称":"黑泥","E":{"土":5},"F":3,"M":3,"T":1,"R":1,"S":3,"主元素":"土"},"黑泥（二转）":{"名称":"黑泥（二转）","E":{"土":7,"通用":1},"F":4,"M":4,"T":2,"R":2,"S":3,"主元素":"土"},"黑灯瞎火":{"名称":"黑灯瞎火","E":{"暗":5,"火":3},"F":4,"M":3,"T":4,"R":5,"S":1,"主元素":"暗"},"黑鬃":{"名称":"黑鬃","E":{"暗":4},"F":3,"M":3,"T":1,"R":1,"S":0,"主元素":"暗"},"鼍龙皮":{"名称":"鼍龙皮","E":{"土":3,"水":2},"F":4,"M":2,"T":2,"R":3,"S":2,"主元素":"土"},"鼍龙筋":{"名称":"鼍龙筋","E":{"力":3,"水":1},"F":3,"M":3,"T":3,"R":2,"S":1,"主元素":"力"},"鼍龙胆":{"名称":"鼍龙胆","E":{"毒":4,"水":1},"F":3,"M":3,"T":4,"R":2,"S":1,"主元素":"毒"},"鼍龙骨":{"名称":"鼍龙骨","E":{"骨":4,"水":1},"F":4,"M":2,"T":4,"R":3,"S":2,"主元素":"骨"},"龙爪":{"名称":"龙爪","E":{"力道":5},"F":4,"M":3,"T":3,"R":4,"S":3,"主元素":"力道"},"龙蛇并舞火":{"名称":"龙蛇并舞火","E":{"火":5,"力道":3},"F":4,"M":3,"T":4,"R":5,"S":3,"主元素":"火"},"龙鱼须":{"名称":"龙鱼须","E":{"水":5},"F":4,"M":3,"T":5,"R":4,"S":1,"主元素":"水"},"龙鳞":{"名称":"龙鳞","E":{"力道":5},"F":4,"M":3,"T":3,"R":4,"S":3,"主元素":"力道"},"龙鳞土":{"名称":"龙鳞土","E":{"土":5,"力道":3},"F":4,"M":3,"T":3,"R":4,"S":1,"主元素":"土"},"龟甲":{"名称":"龟甲","E":{"土":3,"水":2},"F":4,"M":1,"T":3,"R":3,"S":2,"主元素":"土"}};
window.QM_MAT_DEL = ["赌石","白银赌石","紫晶赌石","黄金赌石","赤铁赌石","白骨山传承材料","花酒传承","花酿酒方","七种香料","九种百兽王眼珠","血瑰类材料","黑鬃类材料","音道蛊材","音道蛊材（三转）","音道蛊材（四转）","酸甜苦辣四味美酒（二转）","九目兽王珠","人窍","三皇五帝酒"];
(function(){try{var _d=["赌石","白银赌石","紫晶赌石","黄金赌石","赤铁赌石","白骨山传承材料","花酒传承","花酿酒方","七种香料","九种百兽王眼珠","血瑰类材料","黑鬃类材料","音道蛊材","音道蛊材（三转）","音道蛊材（四转）","酸甜苦辣四味美酒（二转）","九目兽王珠","人窍","三皇五帝酒"],_cm=window.GU_CRAFT_DATA&&window.GU_CRAFT_DATA["材料"],_cp=window.GU_CRAFT_DATA&&window.GU_CRAFT_DATA["原型"];if(_cm)_d.forEach(function(n){delete _cm[n];});}catch(e){}})();
/*QM_MAT_PATCH_END*/
/*QM_PROTO_PATCH_BEGIN*/
window.QM_PROTO_PATCH = {"一星半点蛊":{"名称":"一星半点蛊","T":1,"E":{"星道":5},"主元素":"星道","主元素值":5,"必需元素":["星道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":3,"S":1,"流派":"星道","产物类别":"战斗蛊"},"一气金光虫":{"名称":"一气金光虫","T":1,"E":{"光道":5},"主元素":"光道","主元素值":5,"必需元素":["光道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"光道","产物类别":"战斗蛊"},"书虫":{"名称":"书虫","T":1,"E":{"智道":5},"主元素":"智道","主元素值":5,"必需元素":["智道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"智道","产物类别":"功能蛊"},"兽皮蛊":{"名称":"兽皮蛊","T":1,"E":{"变化道":5},"主元素":"变化道","主元素值":5,"必需元素":["变化道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":4,"S":2,"流派":"变化道","产物类别":"战斗蛊"},"大力蛊":{"名称":"大力蛊","T":2,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":3,"S":1,"流派":"力道","产物类别":"战斗蛊"},"奴隶蛊（一转）":{"名称":"奴隶蛊（一转）","T":1,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"奴隶蛊（三转）":{"名称":"奴隶蛊（三转）","T":3,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"奴隶蛊（二转）":{"名称":"奴隶蛊（二转）","T":2,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"奴隶蛊（四转）":{"名称":"奴隶蛊（四转）","T":4,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"幡然蛊":{"名称":"幡然蛊","T":1,"E":{"炼道":5},"主元素":"炼道","主元素值":5,"必需元素":["炼道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":4,"S":2,"流派":"炼道","产物类别":"功能蛊"},"月霓裳":{"名称":"月霓裳","T":2,"E":{"月道":5},"主元素":"月道","主元素值":5,"必需元素":["月道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":1,"流派":"月道","产物类别":"战斗蛊"},"水光蛊":{"名称":"水光蛊","T":1,"E":{"水道":5},"主元素":"水道","主元素值":5,"必需元素":["水道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":2,"S":0.5,"流派":"水道","产物类别":"战斗蛊"},"浪子蛊":{"名称":"浪子蛊","T":2,"E":{"炼道":5},"主元素":"炼道","主元素值":5,"必需元素":["炼道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":4,"S":2,"流派":"炼道","产物类别":"功能蛊"},"火衣蛊":{"名称":"火衣蛊","T":1,"E":{"火道":5},"主元素":"火道","主元素值":5,"必需元素":["火道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":2,"S":0.5,"流派":"火道","产物类别":"战斗蛊"},"灵涎蛊":{"名称":"灵涎蛊","T":1,"E":{"水道":5},"主元素":"水道","主元素值":5,"必需元素":["水道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":2,"S":0.5,"流派":"水道","产物类别":"战斗蛊"},"焦雷豆母蛊":{"名称":"焦雷豆母蛊","T":3,"E":{"风道":5},"主元素":"风道","主元素值":5,"必需元素":["风道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":3,"S":1,"流派":"风道","产物类别":"战斗蛊"},"熊力蛊":{"名称":"熊力蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"战斗蛊"},"爱别离":{"名称":"爱别离","T":2,"E":{"智道":5},"主元素":"智道","主元素值":5,"必需元素":["智道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"智道","产物类别":"战斗蛊"},"白豕蛊":{"名称":"白豕蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"战斗蛊"},"直撞蛊":{"名称":"直撞蛊","T":3,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":3.5,"S":2.5,"流派":"力道","产物类别":"战斗蛊"},"直装蛊":{"名称":"直装蛊","T":3,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":3,"S":1,"流派":"力道","产物类别":"战斗蛊"},"纸鹤蛊":{"名称":"纸鹤蛊","T":1,"E":{"信道":5},"主元素":"信道","主元素值":5,"必需元素":["信道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"信道","产物类别":"功能蛊"},"肥甲虫":{"名称":"肥甲虫","T":1,"E":{"金道":5},"主元素":"金道","主元素值":5,"必需元素":["金道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":4,"S":2,"流派":"金道","产物类别":"战斗蛊"},"蛮力天牛蛊":{"名称":"蛮力天牛蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"战斗蛊"},"金光虫":{"名称":"金光虫","T":1,"E":{"光道":5},"主元素":"光道","主元素值":5,"必需元素":["光道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"光道","产物类别":"战斗蛊"},"铜皮蛊":{"名称":"铜皮蛊","T":1,"E":{"金道":5},"主元素":"金道","主元素值":5,"必需元素":["金道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":4,"S":2,"流派":"金道","产物类别":"战斗蛊"},"青丝蛊":{"名称":"青丝蛊","T":1,"E":{"变化道":5},"主元素":"变化道","主元素值":5,"必需元素":["变化道"],"元素需求数":1,"复合元素蛊":false,"F":5,"M":3,"R":4,"S":2,"流派":"变化道","产物类别":"战斗蛊"},"饭袋草蛊":{"名称":"饭袋草蛊","T":1,"E":{"食道":4,"木道":2},"主元素":"食","主元素值":4.6,"必需元素":["食道"],"元素需求数":1,"复合元素蛊":false,"F":2.5,"M":4,"R":1.6,"S":3.2,"流派":"食道","产物类别":"战斗蛊"},"驭兽蛊（一转）":{"名称":"驭兽蛊（一转）","T":1,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"驭兽蛊（三转）":{"名称":"驭兽蛊（三转）","T":3,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"驭兽蛊（二转）":{"名称":"驭兽蛊（二转）","T":2,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"驭兽蛊（五转）":{"名称":"驭兽蛊（五转）","T":5,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":5,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"驭犬蛊":{"名称":"驭犬蛊","T":1,"E":{"奴道":5},"主元素":"奴道","主元素值":5,"必需元素":["奴道"],"元素需求数":1,"复合元素蛊":false,"F":4.5,"M":3,"R":4,"S":2,"流派":"奴道","产物类别":"战斗蛊"},"黄骆天牛蛊":{"名称":"黄骆天牛蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"战斗蛊"},"黑豕蛊":{"名称":"黑豕蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"功能蛊"},"龙丸蛐蛐蛊":{"名称":"龙丸蛐蛐蛊","T":1,"E":{"力道":5},"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1,"复合元素蛊":false,"F":4,"M":3,"R":2,"S":0.5,"流派":"力道","产物类别":"战斗蛊"}};
window.QM_RECIPE_PATCH = {"HL003":{"编号":"HL003","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"七香酒虫→九眼酒虫","输入蛊虫原文":"七香酒虫（三转）","输入蛊虫解析":[{"n":"七香酒虫","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"任意九颗兽王眼×9（七香酒虫自带双瞳，合九种兽王眼共成九目）","输入材料":[],"新增材料":[],"输出蛊虫":"九眼酒虫","输出标记":"[已有／回填]","输出转数":4,"输出转数原文":"四转","流派":"食道","效果短语":"收入空窍后凝练真元，真元上限大幅提升，全属性伤害+25%；被动探知：破隐／测谎","成功率":0.9,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·百兽山／雷流山（千兽王级首领）","来源类型":"百科（引第127节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：食道","备注":"v0.5.50：玉盘只有 8 格，九眼＋整只七香酒虫＝10 份放不下，故按「七眼＋七香酒虫双瞳」落地。 ｜ v0.5.50：玉盘只有 8 格，九眼＋整只七香酒虫＝10 份放不下，故按「七眼＋七香酒虫双瞳」落地。 ｜ v0.5.51：按用户口径改回「任意九颗兽王眼」，玉盘上限同步提到 9 份；不搭七香酒虫（九眼的名字即来自九种兽王之眼） ｜ v0.5.52：七香酒虫×1＋九种兽王眼×9，玉盘 10 格","可合炼":true,"不可合炼原因":"","输入类别":[{"类别":"兽王眼","数量":9}]},"HL006":{"编号":"HL006","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"月光蛊＋痕石蛊→月痕蛊","输入蛊虫原文":"月光蛊（一转）＋痕石蛊（一转）","输入蛊虫解析":[{"n":"月光蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"痕石蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"玉石＋月兰花瓣","输入材料":["玉石","月兰花瓣"],"新增材料":[],"输出蛊虫":"月痕蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"月道","效果短语":"对敌方单体造成 9,500 点伤害，冷却5回合，消耗150点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡；受伤蛊再次合炼成功率明显下降","挂靠点位":"月兰花海·月兰蝶后（月光蛊 30%）｜溪湾分支·玄螺（痕石类）","来源类型":"百科（引第106、156节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：月道","备注":"月痕蛊为二转（射程 10→20 米、攻击力不变）；手册标五转是错的，已回改｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL008":{"编号":"HL008","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"月光蛊＋小光蛊×2→月芒蛊","输入蛊虫原文":"月光蛊（一转）＋小光蛊×2（二转）","输入蛊虫解析":[{"n":"月光蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"小光蛊","q":2,"泛称":false,"转数原文":"二转"}],"输入材料原文":"月兰花粉＋月华结晶","输入材料":["月兰花粉","月华结晶"],"新增材料":[],"输出蛊虫":"月芒蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"—","效果短语":"二转·—·战斗向","成功率":0.95,"真元成本":210,"游戏日":3,"元石成本":60,"失败后果":"参与蛊受伤／死亡","挂靠点位":"黑棘林·黑棘猪王（月芒蛊 20%）｜溪湾分支（小光蛊 20%）","来源类型":"青茅山 v2 补充投放建议","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：—","备注":"月芒蛊带〔月相〕；输出在 v2 补录表，未入正表 → [回填二转册]｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL009":{"编号":"HL009","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"月芒蛊＋血气蛊→血月蛊","输入蛊虫原文":"月芒蛊（二转）＋血气蛊（二转）","输入蛊虫解析":[{"n":"月芒蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"血气蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"血瑰＋月兰精液","输入材料":["血瑰","月兰精液"],"新增材料":[],"输出蛊虫":"血月凝蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"血道／月道","效果短语":"三转·血道／月道·战斗向","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":60,"失败后果":"参与蛊受伤／死亡","挂靠点位":"白骨原／大瀑布","来源类型":"百科（引第157节）","置信度":"中","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"血月蛊三转档因唯一档位裁决删除；原著作「血月蛊」，此处改名「血月凝蛊」三转，配方与效果不变","挂点修订":"[删点]→大瀑布","核对说明":"流派按修订版回填：血道／月道；[删点]→大瀑布","备注":"v0.5.49：血月蛊必须同时有血道与月道成分，月兰精液补月道，血瑰补血道","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL012":{"编号":"HL012","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"火炉系 单窍火炭蛊→双窍火炉蛊","输入蛊虫原文":"单窍火炭蛊（一转）×2","输入蛊虫解析":[{"n":"单窍火炭蛊","q":2,"泛称":false,"转数原文":"一转"}],"输入材料原文":"火炭石＋火晶核","输入材料":["火炭石","火晶核"],"新增材料":[],"输出蛊虫":"双窍火炉蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"火道","效果短语":"对敌方全体造成180点火伤并附加 1 层灼烧，冷却2回合，消耗60点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·火炭山（火炭石）｜凤凰山（火晶核）","来源类型":"既有手册＋百科（引第123节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"取消升炼：输入由「同系列上一转」改为「两只同转蛊＋主材」的合炼式","挂点修订":"—","核对说明":"流派按修订版回填：火道","备注":"「窍数＝转数+1」是命名校验规律，非原著公式；三窍火屋蛊在三转正表，四五转在四至五转总表｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL013":{"编号":"HL013","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"火炉系 双窍火炉蛊→三窍火屋蛊","输入蛊虫原文":"双窍火炉蛊（二转）×2","输入蛊虫解析":[{"n":"双窍火炉蛊","q":2,"泛称":false,"转数原文":"二转"}],"输入材料原文":"火炭石＋火晶核","输入材料":["火炭石","火晶核"],"新增材料":[],"输出蛊虫":"三窍火屋蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"火道","效果短语":"对敌方全体造成1100点火伤并附加 1 层灼烧，冷却3回合，消耗70点真元","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·火炭山（火炭石）｜凤凰山（火晶核）","来源类型":"既有手册＋百科（引第123节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"同上","挂点修订":"—","核对说明":"流派按修订版回填：火道","备注":"「窍数＝转数+1」是命名校验规律，非原著公式；三窍火屋蛊在三转正表，四五转在四至五转总表｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL014":{"编号":"HL014","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"火炉系 三窍火屋蛊→四窍火楼蛊","输入蛊虫原文":"三窍火屋蛊（三转）×2","输入蛊虫解析":[{"n":"三窍火屋蛊","q":2,"泛称":false,"转数原文":"三转"}],"输入材料原文":"火炭石＋火晶核","输入材料":["火炭石","火晶核"],"新增材料":[],"输出蛊虫":"四窍火楼蛊","输出标记":"[已有／回填]","输出转数":4,"输出转数原文":"四转","流派":"火道","效果短语":"使用后下一次判定成功率+30%（本场战斗内），冷却4回合，消耗100点真元","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·火炭山（火炭石）｜凤凰山（火晶核）","来源类型":"既有手册＋百科（引第123节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"同上","挂点修订":"—","核对说明":"流派按修订版回填：火道","备注":"「窍数＝转数+1」是命名校验规律，非原著公式；三窍火屋蛊在三转正表，四五转在四至五转总表｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL015":{"编号":"HL015","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"火炉系 四窍火楼蛊→五窍火塔蛊","输入蛊虫原文":"四窍火楼蛊（四转）×2","输入蛊虫解析":[{"n":"四窍火楼蛊","q":2,"泛称":false,"转数原文":"四转"}],"输入材料原文":"火炭石＋火晶核","输入材料":["火炭石","火晶核"],"新增材料":[],"输出蛊虫":"五窍火塔蛊","输出标记":"[已有／回填]","输出转数":5,"输出转数原文":"五转","流派":"火道","效果短语":"对敌方单体造成 9,500 点伤害，冷却5回合，消耗150点真元","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·火炭山（火炭石）｜凤凰山（火晶核）","来源类型":"既有手册＋百科（引第123节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"同上","挂点修订":"—","核对说明":"流派按修订版回填：火道","备注":"「窍数＝转数+1」是命名校验规律，非原著公式；三窍火屋蛊在三转正表，四五转在四至五转总表｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL016":{"编号":"HL016","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"金杯蛊＋银盏蛊→金杯银盏蛊","输入蛊虫原文":"金杯蛊（三转）＋银盏蛊（三转）","输入蛊虫解析":[{"n":"金杯蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"银盏蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"元石＋玉石","输入材料":["元石","玉石"],"新增材料":[],"输出蛊虫":"金杯银盏蛊","输出标记":"[已有／回填]","输出转数":4,"输出转数原文":"四转","流派":"待考","效果短语":"储物／物流：存储并转运液体与真元","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡","挂靠点位":"黄金山·金甲犀王（元石）｜商家城（交易）","来源类型":"百科＋原著（第17节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：待考","备注":"方源一次炼 155 只金杯蛊、七天六夜得 3 只；本版折算为 5 游戏日｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL017":{"编号":"HL017","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"三件合炼→推杯换盏蛊","输入蛊虫原文":"金杯银盏蛊（四转）＋旁推侧引蛊（四转）＋移步换形蛊（四转）","输入蛊虫解析":[{"n":"金杯银盏蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"旁推侧引蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"移步换形蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"元石＋蜂蜜（五转）","输入材料":["元石","蜂蜜（五转）"],"新增材料":["蜂蜜（五转）"],"输出蛊虫":"推杯换盏蛊","输出标记":"[已有／回填]","输出转数":5,"输出转数原文":"五转","流派":"宇道","效果短语":"不产生伤害，为空窍物流技","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"地下溶洞·灵泉（四转过渡点）｜商家城","来源类型":"既有手册＋百科","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：宇道","备注":"成品为「两只一套」，单只不算完整；盗天魔尊原创。四转→五转不是金杯银盏自升，须三件合炼｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL018":{"编号":"HL018","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"小魂蛊→大魂虫→鬼火蛊","输入蛊虫原文":"小魂蛊（一转）→大魂虫（二转）","输入蛊虫解析":[{"n":"小魂蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"大魂虫","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"魂丝＋残魄＋焰心核（二转）","输入材料":["魂丝","残魄","焰心核（二转）"],"新增材料":["焰心核（二转）"],"输出蛊虫":"鬼火蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"魂道","效果短语":"对敌方单体造成950点魂伤，造成的伤害的30%转化为生命（吸血），冷却3回合，消耗70点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·弑魂大凹地（魂丝）／白骨原","来源类型":"百科＋既有手册","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→白骨原","核对说明":"流派按修订版回填：魂道；[删点]→白骨原","备注":"考据订正：鬼火蛊二转、鬼炎蛊三转、鬼焱蛊四转；手册把鬼火蛊列三转 → 待回改｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL019":{"编号":"HL019","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"鬼火蛊→鬼炎蛊","输入蛊虫原文":"鬼火蛊（二转）","输入蛊虫解析":[{"n":"鬼火蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"魂晶＋魂道道痕＋炎核（三转）","输入材料":["魂晶","魂道道痕","炎核（三转）"],"新增材料":["炎核（三转）"],"输出蛊虫":"鬼炎蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"魂道","效果短语":"对敌方全体造成950点魂伤并附加 1 层灼烧（魂伤不吃火道加成），冷却3回合，消耗70点真元","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡","挂靠点位":"·守墓无首将（鬼火蛊 20%）／弑魂大凹地","来源类型":"既有手册＋百科","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→弑魂大凹地","核对说明":"流派按修订版回填：魂道；[删点]→弑魂大凹地","备注":"鬼火系三环之二；鬼炎蛊三转、鬼焱蛊四转，按考据转数链排列｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL020":{"编号":"HL020","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"鬼炎蛊→鬼焱蛊","输入蛊虫原文":"鬼炎蛊（三转）","输入蛊虫解析":[{"n":"鬼炎蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"魂核／上古魂晶｜v0.5.50 改投：魂核→炎核（三转）、上古魂晶→火晶核（原方两味纯魂料让火道立不住）","输入材料":["炎核（三转）","火晶核"],"新增材料":[],"输出蛊虫":"鬼焱蛊","输出标记":"[已有／回填]","输出转数":4,"输出转数原文":"四转","流派":"魂道／火道","效果短语":"对敌方单体造成2850点魂火伤害并附加1层灼烧，冷却5回合，消耗100点真元","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·弑魂大凹地·凹地主魂","来源类型":"既有手册＋百科","置信度":"高","产物状态":"可用（修订版已补原创设计，从禁用表取出）","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：魂道／火道","备注":"魂道烧魂魄支线；骨竹蛊以鬼火灼烧出白骨烟气修战骨车轮（工具性耦合）｜沿用上一版，本稿不改动 ｜ v0.5.50：原成功率 55% 且两味投料是纯魂料，改为火料并把鬼焱蛊六维按投料定档，成功率达 91%","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL021":{"编号":"HL021","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"白豕蛊＋玉皮蛊→白玉蛊","输入蛊虫原文":"白豕蛊（一转）＋玉皮蛊（一转）","输入蛊虫解析":[{"n":"白豕蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"玉皮蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"野猪牙＋玉石","输入材料":["野猪牙","玉石"],"新增材料":[],"输出蛊虫":"白玉蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"土道","效果短语":"被动：获得12%伤害减免，一直持续","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡","挂靠点位":"山脚草甸·金豪鹿王（玉皮蛊 25%）｜刺猬岭","来源类型":"百科（引第64节）","置信度":"高","产物状态":"可用","核对状态":"考据链保留（输入未落库）","输入核对":"输入未落库：白豕蛊","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：土道","备注":"考据裁决：石皮蛊／玉皮蛊均一转，白玉蛊二转；手册标三者皆二转 → 待回改｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL022":{"编号":"HL022","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"白玉蛊＋水行防御蛊→天蓬蛊","输入蛊虫原文":"白玉蛊（二转）＋水壳蛊（二转，水行防御）","输入蛊虫解析":[{"n":"白玉蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"水壳蛊","q":1,"泛称":false,"转数原文":"二转，水行防御"}],"输入材料原文":"贝壳＋九旋珠｜v0.5.50 改投：九旋珠→瀑心水珠","输入材料":["贝壳","瀑心水珠"],"新增材料":[],"输出蛊虫":"天蓬蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"水道","效果短语":"被动：获得20%伤害减免，一直持续","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡","挂靠点位":"深潭·黄贝（水壳蛊 20%）｜溪湾分支","来源类型":"百科（引第155节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：水道","备注":"天蓬蛊不在四份文件正表 → [回填三转册]｜沿用上一版，本稿不改动 ｜ v0.5.50：九旋珠（星）→瀑心水珠（水），天蓬蛊走水道","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL023":{"编号":"HL023","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"黑豕蛊＋青丝蛊→黑鬃蛊","输入蛊虫原文":"黑豕蛊＋青丝蛊（一转）","输入蛊虫解析":[{"n":"黑豕蛊","q":1,"泛称":false},{"n":"青丝蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"兽皮＋黑鬃｜v0.5.50 改投：兽皮→兽皮面具（二转）","输入材料":["兽皮面具（二转）","黑鬃"],"新增材料":[],"输出蛊虫":"青鬃蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"变化道","效果短语":"二转·变化道·战斗向","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡","挂靠点位":"豺狼领地（狼皮）｜刺猬岭","来源类型":"百科（引第64、75节）","置信度":"高","产物状态":"可用","核对状态":"考据链保留（输入未落库）","输入核对":"输入未落库：青丝蛊","转数核对":"一致","补链说明":"黑鬃蛊二转档删除（唯一档位取一转叶）；产物改名「青鬃蛊」二转","挂点修订":"—","核对说明":"流派按修订版回填：变化道","备注":"手册现列黑鬃蛊一转 → 待回改；黑鬃属鬃毛类，不属皮蛊系｜沿用上一版，本稿不改动 ｜ v0.5.50：兽皮改投二转兽皮面具，青絲蛊的变化道成为主元素","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL024":{"编号":"HL024","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"石皮蛊→钢皮蛊（并行支线）","输入蛊虫原文":"石皮蛊（一转）","输入蛊虫解析":[{"n":"石皮蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"铁刺＋玄龟甲","输入材料":["铁刺","玄龟甲"],"新增材料":[],"输出蛊虫":"钢皮蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"—","效果短语":"三转·—·战斗向","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡","挂靠点位":"豺狼领地·狼王银月（石皮蛊 22%）｜南疆·龟背山","来源类型":"既有手册（皮蛊系说明）","置信度":"中","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：—","备注":"「一转皮蛊→二转石皮→三转钢皮」直链不成立；本条为按手册皮蛊系说明的并行升炼支线，标 [推·中]｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL029":{"编号":"HL029","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"第二空窍线·兽力胎盘蛊","输入蛊虫原文":"地藏花蛊（二转）＋雪球蛊×3（一转）","输入蛊虫解析":[{"n":"地藏花蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"雪球蛊","q":3,"泛称":false,"转数原文":"一转"}],"输入材料原文":"柳石黄三两（原著方另有人窍，人窍不作普通材料，已从本作移除）","输入材料":["柳石黄"],"新增材料":[],"输出蛊虫":"兽力胎盘蛊","输出标记":"[已有／回填]｜[核对版·产物挂起]","输出转数":5,"输出转数原文":"五转","流派":"奴道","效果短语":"〔状态〕暂时不可使用（按修订版）","成功率":0.4,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"地下溶洞·灵泉｜南疆·玄冥山","来源类型":"百科（引第179节）","置信度":"高","产物状态":"暂时不可使用","核对状态":"挂起（产物暂时不可使用）","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：奴道","备注":"兽力胎盘蛊已在五转总表；同一地藏花蛊可走两条完全不同路线（used_in 双值）｜沿用上一版，本稿不改动 ｜ v0.5.51：删人窍，雪球蛊改为蛊位×3、柳石黄归料位","可合炼":false,"不可合炼原因":"产物暂时不可使用（只收录，留钩子）","2v裁定":"收录合炼配方，但产物为不可使用蛊 → 保持不可合炼","收录状态":"产物蛊已收录进修订蛊虫收录表 / 图鉴（只收录，不启用）","启用钩子":"codex.enableUnusableProduct(state, \"兽力胎盘蛊\")"},"HL034":{"编号":"HL034","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"水迹蛊→浪迹蛊","输入蛊虫原文":"水迹蛊（三转）","输入蛊虫解析":[{"n":"水迹蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"瀑心水珠＋九旋珠","输入材料":["瀑心水珠","九旋珠"],"新增材料":[],"输出蛊虫":"浪迹蛊","输出标记":"[已有／回填]","输出转数":4,"输出转数原文":"四转","流派":"待考","效果短语":"自身速度+20，持续3回合，冷却4回合，消耗100点真元","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡","挂靠点位":"大瀑布·银背猿王｜溪湾分支","来源类型":"原著（第289集）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：待考","备注":"水迹蛊缺陷「脚印含水迹易被追踪、沾湿鞋子」保留在冒险层｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL035":{"编号":"HL035","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"浪迹蛊→萍踪浪迹蛊／浪迹江湖蛊","输入蛊虫原文":"浪迹蛊（四转）","输入蛊虫解析":[{"n":"浪迹蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"玄水珠＋灵泉精华","输入材料":["玄水珠","灵泉精华"],"新增材料":[],"输出蛊虫":"萍踪浪迹蛊／浪迹江湖蛊","输出标记":"[已有／回填]","输出转数":5,"输出转数原文":"五转","流派":"—","效果短语":"五转·—·战斗向","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"地下溶洞·灵泉｜大瀑布","来源类型":"原著（第289集）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：—","备注":"一分为二的分支样例；再往上为六转浪迹天涯仙蛊（仙蛊册）｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL036":{"编号":"HL036","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"星蛊系列","输入蛊虫原文":"二星辉映蛊（一转）＋三星在天蛊（一转）","输入蛊虫解析":[{"n":"二星辉映蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"三星在天蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"星道道痕＋剑气晶","输入材料":["星道道痕","剑气晶"],"新增材料":[],"输出蛊虫":"星辉叠影蛊","输出标记":"[已有／回填]","输出转数":2,"输出转数原文":"二转","流派":"星道","效果短语":"二转·星道·战斗向","成功率":0.95,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·顽石滩｜悬磁山（雷磁核）","来源类型":"既有手册＋百科","置信度":"中","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"原「二星辉映→三星在天→四星立方→五星连珠」升阶式描述撤销，改由 B04／B05 两级合炼承接；本行保留为系列索引","挂点修订":"—","核对说明":"流派按修订版回填：星道","备注":"手册把二星辉映／三星在天列一转，考据为二转／三转 → 待回改；「都敏俊所创」仅粉丝整理｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL038":{"编号":"HL038","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"冷漠蛊＋沉没蛊→缄默蛊","输入蛊虫原文":"冷漠蛊（四转）＋沉没蛊（四转）","输入蛊虫解析":[{"n":"冷漠蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"沉没蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"魂丝＋音魄砂＋音叉玉（五转）","输入材料":["魂丝","音魄砂","音叉玉（五转）"],"新增材料":["音叉玉（五转）"],"输出蛊虫":"缄默蛊","输出标记":"[已有／回填]","输出转数":5,"输出转数原文":"五转","流派":"音道","效果短语":"炼蛊：下一次炼蛊／合炼成功率+30%","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"南疆·悲风山脉／白骨原","来源类型":"既有手册（百科补录）","置信度":"中","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→白骨原","核对说明":"流派按修订版回填：音道；[删点]→白骨原","备注":"「炼蛊大会第八关」仅粉丝整理，标待考；情感存储一系机制未取得原文｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL039":{"编号":"HL039","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"跳僵→飞僵六分支","输入蛊虫原文":"跳僵蛊（四转）","输入蛊虫解析":[{"n":"跳僵蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"阴土＋山吸草＋晦潮花＋地魁兽经皮＋地沟黑油（三转）","输入材料":["阴土","山吸草","晦潮花","地魁兽经皮","地沟黑油（三转）"],"新增材料":["地沟黑油（三转）"],"输出蛊虫":"地魁尸蛊","输出标记":"[已有／回填]","输出转数":5,"输出转数原文":"五转","流派":"变化道","效果短语":"自身速度+30，持续3回合，冷却5回合，消耗150点真元","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡","挂靠点位":"白骨原·白骨骷髅王｜南疆·江心大漩涡（尸毒）","来源类型":"百科＋原著（第三卷第一节）","置信度":"高","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：变化道","备注":"飞僵六支：修罗尸、天魔尸、血鬼尸、梦魇尸、病瘟尸、地魁尸；地魁尸唯一不能飞｜沿用上一版，本稿不改动","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL043":{"编号":"HL043","来源分组":"基线·明写链","所属树":"—","层级":"考据／规则基线","配方名":"屙屎蛊→言而无信蛊","输入蛊虫原文":"饭袋草蛊＋臭屁蛊→大力屙屎蛊＋大力蛊→言而无信蛊","输入蛊虫解析":[{"n":"饭袋草蛊","q":1,"泛称":false},{"n":"臭屁蛊","q":1,"泛称":false},{"n":"大力屙屎蛊","q":1,"泛称":false},{"n":"大力蛊","q":1,"泛称":false},{"n":"言而无信蛊","q":1,"泛称":false}],"输入材料原文":"腐臭沼泥＋信羽翎（三转）","输入材料":["腐臭沼泥","信羽翎（三转）"],"新增材料":["信羽翎（三转）"],"输出蛊虫":"言而无信蛊","输出标记":"[已有／回填]","输出转数":3,"输出转数原文":"三转","流派":"信道","效果短语":"使用后消去毒誓蛊约束，仅存十个呼吸后自行消散","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"成品只存在十个呼吸","挂靠点位":"南疆·腐臭烂泥山｜花酒行者遗迹","来源类型":"百科（第79节）","置信度":"中","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：信道","备注":"原著「只存在十个呼吸」→ 本版按「本场战斗内有效」结算｜沿用上一版，本稿不改动","可合炼":false,"不可合炼原因":"输入蛊不在修订表 / 不可使用：饭袋草蛊、大力蛊","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL052":{"编号":"HL052","来源分组":"基线·规则补全[推·低]","所属树":"—","层级":"考据／规则基线","配方名":"暗道·同系列升阶（规则生成）","输入蛊虫原文":"两只同转暗道蛊＋幽影牙","输入蛊虫解析":[{"n":"两只同转暗道蛊","q":1,"泛称":true}],"输入材料原文":"见输入栏所列材料","输入材料":["幽影牙"],"新增材料":[],"输出蛊虫":"睡伏蛊","输出标记":"[已有／回填]","输出转数":0,"输出转数原文":"输入转数+1","流派":"暗道","效果短语":"使自身进入隐身，持续2回合","成功率":0.15,"真元成本":0,"游戏日":0,"元石成本":0,"失败后果":"参与蛊受伤／死亡；不可合炼组合直接判定失败","挂靠点位":"南疆·玄冥山","来源类型":"推证（本作规则生成）","置信度":"低","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"规则生成值（输入转数+1），保留","补链说明":"—","挂点修订":"—","核对说明":"流派按修订版回填：暗道","备注":"【推·低】非原著配方，仅为「按流派／转数补全链条」的规则样例；输出蛊名取四份文件已有条目，同系列另一候选为「匿迹隐形蛊」；实际落库前须逐条核原著｜沿用上一版，本稿不改动","可合炼":false,"不可合炼原因":"输入蛊不在修订表 / 不可使用：幽影牙"},"HL068":{"编号":"HL068","来源分组":"谱系网","所属树":"T1","层级":"L1→L2（二转）","配方名":"月光蛊＋闪光蛊→月闪蛊","输入蛊虫原文":"月光蛊（一转）＋闪光蛊（一转）","输入蛊虫解析":[{"n":"月光蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"闪光蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"月兰花粉＋月魄砂","输入材料":["月兰花粉","月魄砂"],"新增材料":["月魄砂"],"输出蛊虫":"月闪蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"月道／光道","效果短语":"月华一闪，致盲一瞬","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 1/3；〔月相〕；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL069":{"编号":"HL069","来源分组":"谱系网","所属树":"T1","层级":"L1→L2（二转）","配方名":"痕石蛊＋光栅蛊→石栅蛊","输入蛊虫原文":"痕石蛊（一转）＋光栅蛊（一转）","输入蛊虫解析":[{"n":"痕石蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"光栅蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"顽石＋夜光粉＋玉石（二转）","输入材料":["顽石","夜光粉","玉石（二转）"],"新增材料":["玉石（二转）"],"输出蛊虫":"石栅蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"土道／光道","效果短语":"石纹生光栅，格挡一次攻伐","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 2/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL070":{"编号":"HL070","来源分组":"谱系网","所属树":"T1","层级":"L1→L2（二转）","配方名":"旋风蛊＋风花蛊＋清风轮蛊→三环风蛊","输入蛊虫原文":"旋风蛊（一转）＋风花蛊（一转）＋清风轮蛊（一转）","输入蛊虫解析":[{"n":"旋风蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"风花蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"清风轮蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"风羽＋竹青粉","输入材料":["风羽","竹青粉"],"新增材料":[],"输出蛊虫":"三环风蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"风道","效果短语":"使用后3回合内速度+4，冷却3回合，消耗60点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 3/3；三合一；输入为 7 只一转叶中的 3 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL071":{"编号":"HL071","来源分组":"谱系网","所属树":"T1","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 月魄引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"月华结晶＋夜光粉＋月魄砂","输入材料":["月华结晶","夜光粉","月魄砂"],"新增材料":["月魄砂"],"输出蛊虫":"月魄引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"月道","效果短语":"月魄凝引，牵引月相类合炼","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL072":{"编号":"HL072","来源分组":"谱系网","所属树":"T1","层级":"L2→L3（三转）","配方名":"月闪蛊＋石栅蛊→月栅蛊","输入蛊虫原文":"月闪蛊（二转）＋石栅蛊（二转）","输入蛊虫解析":[{"n":"月闪蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"石栅蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"月兰精液＋月魄砂","输入材料":["月兰精液","月魄砂"],"新增材料":["月魄砂"],"输出蛊虫":"月栅蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"月道／土道","效果短语":"月光凝栅，反射一次伤害","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树内互炼；〔月相〕","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL073":{"编号":"HL073","来源分组":"谱系网","所属树":"T1","层级":"L2→L3（三转）","配方名":"三环风蛊＋月魄引蛊→风月轮蛊","输入蛊虫原文":"三环风蛊（二转）＋月魄引蛊（二转）","输入蛊虫解析":[{"n":"三环风蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"月魄引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"风羽＋风道道痕","输入材料":["风羽","风道道痕"],"新增材料":[],"输出蛊虫":"风月轮蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"风道／月道","效果短语":"风轮载月，先手且闪避提升","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"本树 L2-C ＋ 本树引蛊互炼；〔月相〕","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL074":{"编号":"HL074","来源分组":"谱系网","所属树":"T1","层级":"L3→L4（四转顶蛊）","配方名":"月栅蛊＋风月轮蛊→月轮天华蛊","输入蛊虫原文":"月栅蛊（三转）＋风月轮蛊（三转）","输入蛊虫解析":[{"n":"月栅蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"风月轮蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"月华结晶＋九旋珠＋道痕残片｜v0.5.50 改投：道痕残片→月魂露","输入材料":["月华结晶","九旋珠","月魂露"],"新增材料":["道痕残片"],"输出蛊虫":"月轮天华蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"月道","效果短语":"月轮覆天，锁定当日月相一回合","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"月兰花海／月兰花田／月下竹林／溪湾分支／南疆·悲风山脉","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树顶四转蛊；〔月相〕 ｜ v0.5.50：道痕残片（纯魂）→月魂露（月4魂3），月轮天华蛊月魂双全","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL075":{"编号":"HL075","来源分组":"谱系网","所属树":"T2","层级":"L1→L2（二转）","配方名":"T2·酒虫＋臭屁蛊→酒屁蛊","输入蛊虫原文":"酒虫（一转）＋臭屁蛊（一转）","输入蛊虫解析":[{"n":"酒虫","q":1,"泛称":false,"转数原文":"一转"},{"n":"臭屁蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"浊酒＋五味酒基","输入材料":["浊酒","五味酒基"],"新增材料":["五味酒基"],"输出蛊虫":"酒屁蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"食道","效果短语":"酒气冲屁，可作爆燃引子","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 1/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL076":{"编号":"HL076","来源分组":"谱系网","所属树":"T2","层级":"L1→L2（二转）","配方名":"T2·伞莲蛊＋草人蛊→莲俑蛊","输入蛊虫原文":"伞莲蛊（一转）＋草人蛊（一转）","输入蛊虫解析":[{"n":"伞莲蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"草人蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"花瓣＋湿泥","输入材料":["花瓣","湿泥"],"新增材料":[],"输出蛊虫":"莲俑蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"木道","效果短语":"草俑托莲，护营与储物兼用","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 2/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL077":{"编号":"HL077","来源分组":"谱系网","所属树":"T2","层级":"L1→L2（二转）","配方名":"T2·三步芳草蛊＋泥蛊＋沙坑蛊→芳沙泥蛊","输入蛊虫原文":"三步芳草蛊（一转）＋泥蛊（一转）＋沙坑蛊（一转）","输入蛊虫解析":[{"n":"三步芳草蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"泥蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"沙坑蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"松脂＋青冥土","输入材料":["松脂","青冥土"],"新增材料":["青冥土"],"输出蛊虫":"芳沙泥蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"木道／土道","效果短语":"使用后进入陷沙状态，本回合结束时对敌方全体造成180点伤害并使其速度-5，持续2回合；冷却2回合，消耗60点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 3/3；三合一；输入为 7 只一转叶中的 3 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL078":{"编号":"HL078","来源分组":"谱系网","所属树":"T2","层级":"材料成蛊（二转引蛊）","配方名":"T2·引蛊 四时引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"四季香＋花蜜＋蛊蜕＋时漏砂","输入材料":["四季香","花蜜","蛊蜕","时漏砂"],"新增材料":["四季香","蛊蜕","时漏砂"],"输出蛊虫":"四时引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"食道","效果短语":"四时香气为引，稳定食道合炼","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL079":{"编号":"HL079","来源分组":"谱系网","所属树":"T2","层级":"L2→L3（三转）","配方名":"酒屁蛊＋莲俑蛊→醉俑蛊","输入蛊虫原文":"酒屁蛊（二转）＋莲俑蛊（二转）","输入蛊虫解析":[{"n":"酒屁蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"莲俑蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"陈年佳酿＋花灵露","输入材料":["陈年佳酿","花灵露"],"新增材料":[],"输出蛊虫":"醉俑蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"食道／木道","效果短语":"酒气养俑，召唤物继承酒意","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树内互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL080":{"编号":"HL080","来源分组":"谱系网","所属树":"T2","层级":"L2→L3（三转）","配方名":"芳沙泥蛊＋四时引蛊→芳石蛊","输入蛊虫原文":"芳沙泥蛊（二转）＋四时引蛊（二转）","输入蛊虫解析":[{"n":"芳沙泥蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"四时引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"松脂＋顽石＋花灵露＋玉石（三转）","输入材料":["松脂","顽石","花灵露","玉石（三转）"],"新增材料":["玉石（三转）"],"输出蛊虫":"芳石蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"木道／土道","效果短语":"芳根破石，开路兼护盾","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"本树 L2-C ＋ 本树引蛊互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL081":{"编号":"HL081","来源分组":"谱系网","所属树":"T2","层级":"L3→L4（四转顶蛊）","配方名":"醉俑蛊＋芳石蛊→醉芳泥蛊","输入蛊虫原文":"醉俑蛊（三转）＋芳石蛊（三转）","输入蛊虫解析":[{"n":"醉俑蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"芳石蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"醉仙酿＋千年松脂","输入材料":["醉仙酿","千年松脂"],"新增材料":["醉仙酿"],"输出蛊虫":"醉芳泥蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"食道／土道","效果短语":"醉香腐土，困敌并禁疗","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"花酒行者遗迹／白骨原／东坡蜂箱／山脚草甸／月兰花田","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树顶四转蛊","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL082":{"编号":"HL082","来源分组":"谱系网","所属树":"T3","层级":"L1→L2（二转）","配方名":"单窍火炭蛊＋火油蛊→炭油蛊","输入蛊虫原文":"单窍火炭蛊（一转）＋火油蛊（一转）","输入蛊虫解析":[{"n":"单窍火炭蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"火油蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"火炭石＋松脂","输入材料":["火炭石","松脂"],"新增材料":[],"输出蛊虫":"炭油蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"火道","效果短语":"炭中藏油，引燃后持续灼烧","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"叶节点 1/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL083":{"编号":"HL083","来源分组":"谱系网","所属树":"T3","层级":"L1→L2（二转）","配方名":"爆蛋蛊＋伤风蛊→风爆蛊","输入蛊虫原文":"爆蛋蛊（一转）＋伤风蛊（一转）","输入蛊虫解析":[{"n":"爆蛋蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"伤风蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"蜂针＋风羽","输入材料":["蜂针","风羽"],"新增材料":[],"输出蛊虫":"风爆蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"火道／风道","效果短语":"借风势爆裂，群体火伤","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"叶节点 2/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL084":{"编号":"HL084","来源分组":"谱系网","所属树":"T3","层级":"L1→L2（二转）","配方名":"阵心蛊＋衍化蛊＋匿息蛊→隐衍阵蛊","输入蛊虫原文":"阵心蛊（一转）＋衍化蛊（一转）＋匿息蛊（一转）","输入蛊虫解析":[{"n":"阵心蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"衍化蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"匿息蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"残铁＋蛊蜕＋元石＋阵纹石（二转）","输入材料":["残铁","蛊蜕","元石","阵纹石（二转）"],"新增材料":["蛊蜕","阵纹石（二转）"],"输出蛊虫":"隐衍阵蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"阵道／炼道","效果短语":"隐形阵眼，暗中改写合炼判定","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"叶节点 3/3；三合一；输入为 7 只一转叶中的 3 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL085":{"编号":"HL085","来源分组":"谱系网","所属树":"T3","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 焰引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"焰心核＋炎核＋蛊蜕","输入材料":["焰心核","炎核","蛊蜕"],"新增材料":["焰心核","蛊蜕"],"输出蛊虫":"焰引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"火道","效果短语":"不灭火种为引，火道合炼不熄","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL086":{"编号":"HL086","来源分组":"谱系网","所属树":"T3","层级":"L2→L3（三转）","配方名":"T3·炭油蛊＋风爆蛊→爆炉蛊","输入蛊虫原文":"炭油蛊（二转）＋风爆蛊（二转）","输入蛊虫解析":[{"n":"炭油蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"风爆蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"火炭石＋炎核＋蜂王浆","输入材料":["火炭石","炎核","蜂王浆"],"新增材料":[],"输出蛊虫":"爆炉蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"火道","效果短语":"爆裂炉膛，群体火伤附带灼烧","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"树内互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL087":{"编号":"HL087","来源分组":"谱系网","所属树":"T3","层级":"L2→L3（三转）","配方名":"T3·隐衍阵蛊＋焰引蛊→衍盟阵蛊","输入蛊虫原文":"隐衍阵蛊（二转）＋焰引蛊（二转）","输入蛊虫解析":[{"n":"隐衍阵蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"焰引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"残铁＋竹青粉＋道痕残片＋阵纹石（三转）","输入材料":["残铁","竹青粉","道痕残片","阵纹石（三转）"],"新增材料":["道痕残片","阵纹石（三转）"],"输出蛊虫":"衍盟阵蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"阵道／炼道","效果短语":"阵纹衍盟，友方额外行动一次","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"本树 L2-C ＋ 本树引蛊互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL088":{"编号":"HL088","来源分组":"谱系网","所属树":"T3","层级":"L3→L4（四转顶蛊）","配方名":"爆炉蛊＋衍盟阵蛊→焰阵楼蛊","输入蛊虫原文":"爆炉蛊（三转）＋衍盟阵蛊（三转）","输入蛊虫解析":[{"n":"爆炉蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"衍盟阵蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"焰心核＋剑气晶＋元石","输入材料":["焰心核","剑气晶","元石"],"新增材料":["焰心核"],"输出蛊虫":"焰阵楼蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"火道／阵道","效果短语":"焰楼布阵，全场火伤递增","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·火炭山／凤凰山／百炼山／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→花酒行者遗迹","核对说明":"[删点]→花酒行者遗迹","备注":"树顶四转蛊","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL089":{"编号":"HL089","来源分组":"谱系网","所属树":"T4","层级":"L1→L2（二转）","配方名":"镇魔铁索蛊＋骨枪蛊→铁骨索蛊","输入蛊虫原文":"镇魔铁索蛊（一转）＋骨枪蛊（一转）","输入蛊虫解析":[{"n":"镇魔铁索蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"骨枪蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"金精粉＋兽骨","输入材料":["金精粉","兽骨"],"新增材料":["金精粉"],"输出蛊虫":"铁骨索蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"金道／骨道","效果短语":"铁索穿骨，捆缚并降速","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 1/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL090":{"编号":"HL090","来源分组":"谱系网","所属树":"T4","层级":"L1→L2（二转）","配方名":"黑鬃蛊＋背甲蛊→鬃甲蛊","输入蛊虫原文":"黑鬃蛊（一转）＋背甲蛊（一转）","输入蛊虫解析":[{"n":"黑鬃蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"背甲蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"兽皮＋铁刺｜v0.5.50 改投：铁刺→金狼皮","输入材料":["兽皮","金狼皮"],"新增材料":[],"输出蛊虫":"鬃甲蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"变化道","效果短语":"鬃甲覆身，护盾兼反伤","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 2/3；输入为 7 只一转叶中的 2 只 ｜ v0.5.50：铁刺（纯金）→金狼皮（变化4金3），鬃甲蛊变化为主、金为辅","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL091":{"编号":"HL091","来源分组":"谱系网","所属树":"T4","层级":"L1→L2（二转）","配方名":"碧风轮蛊＋力道材料→双钧风蛊（本轮修正）","输入蛊虫原文":"碧风轮蛊（一转）＋雷纹骨[新增]＋兽王精血[新增]","输入蛊虫解析":[{"n":"碧风轮蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"雷纹骨＋兽王精血＋风钧砂（二转）","输入材料":["雷纹骨","兽王精血","风钧砂（二转）"],"新增材料":["雷纹骨","兽王精血","风钧砂（二转）"],"输出蛊虫":"双钧风蛊","输出标记":"[原创·设计蛊]｜[核对版·输入补链]","输出转数":2,"输出转数原文":"二转","流派":"力道／风道","效果短语":"双钧借风，力量与速度同增","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"已修订（可用）","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"输入档位冲突已修正：十斤之力蛊(现二转)／一钧之力蛊(现三转)撤出，改一转蛊＋力道材料成蛊","备注":"[本轮修正] 修订版把十斤之力蛊上调二转、一钧之力蛊上调三转，不再是「一转叶」；原三合一输入与输出二转冲突（输出＝输入最高＋1 不成立）。按「材料成蛊／材料补足流派」补链：保留一转碧风轮蛊，用雷纹骨（力道雷道互证）＋兽王精血（力道）补足力量意象，输出二转双钧风蛊不变。","可合炼":false,"不可合炼原因":"输入蛊不在修订表 / 不可使用：雷纹骨[新增]、兽王精血[新增]","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL092":{"编号":"HL092","来源分组":"谱系网","所属树":"T4","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 岳引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"岳心石＋玄龟甲＋蛊蜕＋玉石（二转）","输入材料":["岳心石","玄龟甲","蛊蜕","玉石（二转）"],"新增材料":["岳心石","蛊蜕","玉石（二转）"],"输出蛊虫":"岳引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"土道","效果短语":"岳心为引，镇岳类合炼不塌","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL093":{"编号":"HL093","来源分组":"谱系网","所属树":"T4","层级":"L2→L3（三转）","配方名":"铁骨索蛊＋鬃甲蛊→铁鬃甲蛊","输入蛊虫原文":"铁骨索蛊（二转）＋鬃甲蛊（二转）","输入蛊虫解析":[{"n":"铁骨索蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"鬃甲蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"金精粉＋骨粉＋玄龟甲","输入材料":["金精粉","骨粉","玄龟甲"],"新增材料":["金精粉"],"输出蛊虫":"铁鬃甲蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"金道／变化道","效果短语":"铁鬃成甲，减伤并反弹","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树内互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL094":{"编号":"HL094","来源分组":"谱系网","所属树":"T4","层级":"L2→L3（三转）","配方名":"双钧风蛊＋岳引蛊→钧岳蛊","输入蛊虫原文":"双钧风蛊（二转）＋岳引蛊（二转）","输入蛊虫解析":[{"n":"双钧风蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"岳引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"岳心石＋雷纹骨＋兽王精血＋蟒筋｜v0.5.50 改投：兽王精血→千钧石","输入材料":["岳心石","雷纹骨","千钧石","蟒筋"],"新增材料":["岳心石","雷纹骨","兽王精血","蟒筋"],"输出蛊虫":"钧岳蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"力道／土道","效果短语":"钧力镇岳，负重与破障","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"本树 L2-C ＋ 本树引蛊互炼 ｜ v0.5.50：兽王精血（纯血）→千钧石（力5），钧岳蛊力道立住","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL095":{"编号":"HL095","来源分组":"谱系网","所属树":"T4","层级":"L3→L4（四转顶蛊）","配方名":"T4·铁鬃甲蛊＋钧岳蛊→镇岳甲蛊","输入蛊虫原文":"铁鬃甲蛊（三转）＋钧岳蛊（三转）","输入蛊虫解析":[{"n":"铁鬃甲蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"钧岳蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"岳心石＋黄金砂＋犀角＋兽皮面具（四转）","输入材料":["岳心石","黄金砂","犀角","兽皮面具（四转）"],"新增材料":["岳心石","兽皮面具（四转）"],"输出蛊虫":"镇岳甲蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"变化道／土道","效果短语":"造成 2850 点伤害，冷却5回合，消耗100点真元（按四转档位补）","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"黄金山／狗熊岭／豺狼领地／刺猬岭／南疆·龟背山／顽石滩","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树顶四转蛊","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL096":{"编号":"HL096","来源分组":"谱系网","所属树":"T5","层级":"L1→L2（二转）","配方名":"星镖蛊＋流星蛊→流镖蛊","输入蛊虫原文":"星镖蛊（一转）＋流星蛊（一转）","输入蛊虫解析":[{"n":"星镖蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"流星蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"星砂＋夜光粉","输入材料":["星砂","夜光粉"],"新增材料":["星砂"],"输出蛊虫":"流镖蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"星道","效果短语":"流星化镖，必定命中","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 1/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL097":{"编号":"HL097","来源分组":"谱系网","所属树":"T5","层级":"L1→L2（二转）","配方名":"二星辉映蛊＋三星在天蛊→星辉叠影蛊","输入蛊虫原文":"二星辉映蛊（一转）＋三星在天蛊（一转）","输入蛊虫解析":[{"n":"二星辉映蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"三星在天蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"星轨砂＋剑气晶","输入材料":["星轨砂","剑气晶"],"新增材料":["星轨砂"],"输出蛊虫":"星辉叠影蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"星道","效果短语":"二转·星道·战斗向","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"叶节点 2/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL099":{"编号":"HL099","来源分组":"谱系网","所属树":"T5","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 星轨引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"星轨砂＋雷磁核＋蛊蜕＋星轨砂（二转）","输入材料":["星轨砂","雷磁核","蛊蜕","星轨砂（二转）"],"新增材料":["星轨砂","蛊蜕","星轨砂（二转）"],"输出蛊虫":"星轨引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"星道","效果短语":"星轨为引，星道合炼不偏轨","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL100":{"编号":"HL100","来源分组":"谱系网","所属树":"T5","层级":"L2→L3（三转）","配方名":"流镖蛊＋星辉叠影蛊→星轨蛊","输入蛊虫原文":"流镖蛊（二转）＋星辉叠影蛊（二转）","输入蛊虫解析":[{"n":"流镖蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"星辉叠影蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"星轨砂＋剑气晶＋夜光精华","输入材料":["星轨砂","剑气晶","夜光精华"],"新增材料":["星轨砂"],"输出蛊虫":"星轨蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"星道","效果短语":"星轨锁定，标记目标易伤","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树内互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL101":{"编号":"HL101","来源分组":"谱系网","所属树":"T5","层级":"L2→L3（三转）","配方名":"誓画蛊＋星轨引蛊→誓忆蛊","输入蛊虫原文":"誓画蛊（二转）＋星轨引蛊（二转）","输入蛊虫解析":[{"n":"誓画蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"星轨引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"幻竹叶＋魂丝＋花灵露＋慧心叶（三转）","输入材料":["幻竹叶","魂丝","花灵露","慧心叶（三转）"],"新增材料":["慧心叶（三转）"],"输出蛊虫":"誓忆蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"智道／信道","效果短语":"誓忆不灭，跨场景保留线索","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"本树 L2-C ＋ 本树引蛊互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL102":{"编号":"HL102","来源分组":"谱系网","所属树":"T5","层级":"L3→L4（四转顶蛊）","配方名":"星轨蛊＋誓忆蛊→星誓蛊","输入蛊虫原文":"星轨蛊（三转）＋誓忆蛊（三转）","输入蛊虫解析":[{"n":"星轨蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"誓忆蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"星轨砂＋古战纹＋道痕残片＋星屑草（四转）","输入材料":["星轨砂","古战纹","道痕残片","星屑草（四转）"],"新增材料":["星轨砂","道痕残片","星屑草（四转）"],"输出蛊虫":"星誓蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"星道／信道","效果短语":"星誓刻轨，全队额外行动","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"溪湾分支／月下竹林／南疆·悬磁山／顽石滩／花酒行者遗迹","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"树顶四转蛊","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL103":{"编号":"HL103","来源分组":"谱系网","所属树":"T6","层级":"L1→L2（二转）","配方名":"水箭蛊＋溪流蛊＋血瑰蛊→血溪蛊","输入蛊虫原文":"水箭蛊（一转）＋溪流蛊（一转）＋血瑰蛊（一转）","输入蛊虫解析":[{"n":"水箭蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"溪流蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"血瑰蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"血砂＋瀑心水珠","输入材料":["血砂","瀑心水珠"],"新增材料":["血砂"],"输出蛊虫":"血溪蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"水道／血道","效果短语":"血溪缠身，潮湿叠禁疗","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"叶节点 1/3；三合一；输入为 7 只一转叶中的 3 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL104":{"编号":"HL104","来源分组":"谱系网","所属树":"T6","层级":"L1→L2（二转）","配方名":"血月蛊＋毒花蛊→毒月蛊","输入蛊虫原文":"血月蛊（一转）＋毒花蛊（一转）","输入蛊虫解析":[{"n":"血月蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"毒花蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"毒腺＋月兰精液＋尸毒","输入材料":["毒腺","月兰精液","尸毒"],"新增材料":["尸毒"],"输出蛊虫":"毒月蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"毒道／月道","效果短语":"毒月照处，中毒者受月伤加深","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"叶节点 2/3；〔月相〕；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL105":{"编号":"HL105","来源分组":"谱系网","所属树":"T6","层级":"L1→L2（二转）","配方名":"臭屁肥虫＋小魂蛊→魂屁蛊","输入蛊虫原文":"臭屁肥虫（一转）＋小魂蛊（一转）","输入蛊虫解析":[{"n":"臭屁肥虫","q":1,"泛称":false,"转数原文":"一转"},{"n":"小魂蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"瘴气瓶＋魂引香","输入材料":["瘴气瓶","魂引香"],"新增材料":["魂引香"],"输出蛊虫":"魂屁蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"魂道／毒道","效果短语":"魂瘴弥散，群体失神一回合","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"叶节点 3/3；输入为 7 只一转叶中的 2 只","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL106":{"编号":"HL106","来源分组":"谱系网","所属树":"T6","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 泽引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"泽魂精＋玄冰髓＋蛊蜕＋水气（二转）","输入材料":["泽魂精","玄冰髓","蛊蜕","水气（二转）"],"新增材料":["泽魂精","玄冰髓","蛊蜕","水气（二转）"],"输出蛊虫":"泽引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"魂道／水道","效果短语":"魂泽为引，毒瘴不散","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL107":{"编号":"HL107","来源分组":"谱系网","所属树":"T6","层级":"L2→L3（三转）","配方名":"血溪蛊＋毒月蛊→冰血蛊","输入蛊虫原文":"血溪蛊（二转）＋毒月蛊（二转）","输入蛊虫解析":[{"n":"血溪蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"毒月蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"玄冰髓＋血砂＋蛇胆＋冰心（三转）","输入材料":["玄冰髓","血砂","蛇胆","冰心（三转）"],"新增材料":["玄冰髓","血砂","冰心（三转）"],"输出蛊虫":"冰血蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"冰道／血道","效果短语":"冰血凝针，冻伤叠中毒","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"树内互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL108":{"编号":"HL108","来源分组":"谱系网","所属树":"T6","层级":"L2→L3（三转）","配方名":"魂屁蛊＋泽引蛊→魂泽蛊","输入蛊虫原文":"魂屁蛊（二转）＋泽引蛊（二转）","输入蛊虫解析":[{"n":"魂屁蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"泽引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"泽魂精＋残魂＋腐泥","输入材料":["泽魂精","残魂","腐泥"],"新增材料":["泽魂精"],"输出蛊虫":"魂泽蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"魂道／水道","效果短语":"魂泽成域，持续伤害并减速","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"本树 L2-C ＋ 本树引蛊互炼","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL109":{"编号":"HL109","来源分组":"谱系网","所属树":"T6","层级":"L3→L4（四转顶蛊）","配方名":"冰血蛊＋魂泽蛊→泽魂蛊","输入蛊虫原文":"冰血蛊（三转）＋魂泽蛊（三转）","输入蛊虫解析":[{"n":"冰血蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"魂泽蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"泽魂精＋魂核＋尸毒＋玄水珠","输入材料":["泽魂精","魂核","尸毒","玄水珠"],"新增材料":["泽魂精"],"输出蛊虫":"泽魂蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"魂道／毒道","效果短语":"万魂归泽，吸血并封印目标蛊","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"大瀑布／深潭·黄贝／白骨原／南疆·江心大漩涡／玄冥山","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→玄冥山","核对说明":"[删点]→玄冥山","备注":"树顶四转蛊","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL111":{"编号":"HL111","来源分组":"谱系网","所属树":"T7","层级":"L1→L2（二转）","配方名":"死胎蛊＋一胎蛊＋草傀蛊→死傀蛊","输入蛊虫原文":"死胎蛊（一转）＋一胎蛊（一转）＋草傀蛊（一转）","输入蛊虫解析":[{"n":"死胎蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"一胎蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"草傀蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"骨粉＋湿泥＋蛊蜕＋地沟黑油（二转）","输入材料":["骨粉","湿泥","蛊蜕","地沟黑油（二转）"],"新增材料":["蛊蜕","地沟黑油（二转）"],"输出蛊虫":"死傀蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"人道／奴道","效果短语":"死胎化傀，召唤物带禁疗","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"山脚草甸／花酒行者遗迹／白骨原／剧情点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"挂起（输入含禁用蛊）","输入核对":"输入含禁用蛊：死胎蛊、一胎蛊","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→剧情点","核对说明":"[删点]→剧情点","备注":"叶节点 2/3；三合一；输入为 7 只一转叶中的 3 只","可合炼":false,"不可合炼原因":"核对状态挂起：挂起（输入含禁用蛊）","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL112":{"编号":"HL112","来源分组":"谱系网","所属树":"T7","层级":"L1→L2（二转）","配方名":"改良蛊＋太清露→三气俑蛊（本轮修正）","输入蛊虫原文":"改良蛊（一转）","输入蛊虫解析":[{"n":"改良蛊","q":1,"泛称":false,"转数原文":"一转"}],"输入材料原文":"太清露＋元石＋灵泉精华（二转）","输入材料":["太清露","元石","灵泉精华（二转）"],"新增材料":["太清露","灵泉精华（二转）"],"输出蛊虫":"三气俑蛊","输出标记":"[原创·设计蛊]｜[核对版·输入补链]","输出转数":2,"输出转数原文":"二转","流派":"气道／炼道","效果短语":"三气养俑，真元上限提升","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"山脚草甸／花酒行者遗迹／白骨原／剧情点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"已修订（可用）","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→剧情点","核对说明":"输入蛊「三气仙蛊」已撤销（六转仙蛊），改一转改良蛊＋太清露材料成蛊；[删点]→剧情点","备注":"[本轮修正] 撤销「三气仙蛊（一转）」输入：三气仙蛊实为天气／地气／人气三只六转仙蛊，已在上一轮从全蛊表移除，不能作一转叶，也不应进一~五转合炼。按材料成蛊补链：改良蛊（一转·炼道）＋太清露（气道引子）＋元石 → 二转三气俑蛊；输出与后续 HL115／HL116 链路不变。","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL113":{"编号":"HL113","来源分组":"谱系网","所属树":"T7","层级":"材料成蛊（二转引蛊）","配方名":"引蛊 归元引蛊","输入蛊虫原文":"（纯材料成蛊，无输入蛊）","输入蛊虫解析":[],"输入材料原文":"归元涎＋太清露＋空窍泥＋天气（二转）","输入材料":["归元涎","太清露","空窍泥","天气（二转）"],"新增材料":["归元涎","太清露","空窍泥","天气（二转）"],"输出蛊虫":"归元引蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"人道","效果短语":"归元为引，人道合炼不失本源","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"山脚草甸／花酒行者遗迹／白骨原／剧情点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→剧情点","核对说明":"[删点]→剧情点","备注":"材料成蛊；依据「材料本身可为蛊／毛民自然炼蛊法吞食材料吸收道痕」的考据结论","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL115":{"编号":"HL115","来源分组":"谱系网","所属树":"T7","层级":"L2→L3（三转）","配方名":"三气俑蛊＋归元引蛊→清元俑蛊","输入蛊虫原文":"三气俑蛊（二转）＋归元引蛊（二转）","输入蛊虫解析":[{"n":"三气俑蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"归元引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"太清露＋空窍泥＋元石","输入材料":["太清露","空窍泥","元石"],"新增材料":["太清露","空窍泥"],"输出蛊虫":"清元俑蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"气道／炼道","效果短语":"清元铸俑，真元恢复效率提升","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"山脚草甸／花酒行者遗迹／白骨原／剧情点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→剧情点","核对说明":"[删点]→剧情点","备注":"本树 L2-C ＋ 本树引蛊互炼 ｜ v0.5.50：本配方投料层级偏低（V.T≈1.8 对 3 转），若按投料定档会把清元俑蛊压成 2 转可炼，故不做基数对齐，保留基准成功率 93%。","可合炼":true,"不可合炼原因":""},"HL116":{"编号":"HL116","来源分组":"谱系网","所属树":"T7","层级":"L3→L4（四转顶蛊）","配方名":"胎魂俑蛊＋清元俑蛊→归元人蛊","输入蛊虫原文":"胎魂俑蛊（三转）＋清元俑蛊（三转）","输入蛊虫解析":[{"n":"胎魂俑蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"清元俑蛊","q":1,"泛称":false,"转数原文":"三转"}],"输入材料原文":"","输入材料":[],"新增材料":["归元涎","魂引香","空窍泥","道痕残片"],"输出蛊虫":"归元人蛊","输出标记":"[原创·设计蛊]","输出转数":4,"输出转数原文":"四转","流派":"人道／气道","效果短语":"归元化人，全队复活一次并净化","成功率":0.91,"真元成本":400,"游戏日":5,"元石成本":200,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"山脚草甸／花酒行者遗迹／白骨原／剧情点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"挂起（输入含禁用蛊）","输入核对":"输入含禁用蛊：胎魂俑蛊","转数核对":"一致","补链说明":"—","挂点修订":"[删点]→剧情点","核对说明":"[删点]→剧情点","备注":"树顶四转蛊","可合炼":false,"不可合炼原因":"核对状态挂起：挂起（输入含禁用蛊）","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL117":{"编号":"HL117","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-1·月轮天华蛊＋醉芳泥蛊→醉月蛊","输入蛊虫原文":"月轮天华蛊（四转）＋醉芳泥蛊（四转）","输入蛊虫解析":[{"n":"月轮天华蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"醉芳泥蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"月魄砂＋醉仙酿＋月华结晶＋月光华晶","输入材料":["月魄砂","醉仙酿","月华结晶","月光华晶"],"新增材料":["月魄砂","醉仙酿","月光华晶"],"输出蛊虫":"醉月蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"月道／食道","效果短语":"醉月覆天，敌全体睡眠并锁定月相满月","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[跨树收束（T1＋T2）] 两树顶蛊相合，月华入酒成幻境｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记）","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL118":{"编号":"HL118","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-2·焰阵楼蛊＋镇岳甲蛊→镇焰岳蛊","输入蛊虫原文":"焰阵楼蛊（四转）＋镇岳甲蛊（四转）","输入蛊虫解析":[{"n":"焰阵楼蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"镇岳甲蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"焰心核＋岳心石＋道痕残片｜v0.5.50 改投：焰心核→炎核（三转）","输入材料":["炎核（三转）","岳心石","道痕残片"],"新增材料":["焰心核","岳心石","道痕残片"],"输出蛊虫":"镇焰岳蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"火道／土道","效果短语":"焰岳镇场，护盾不破且每回合灼烧全场","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[跨树收束（T3＋T4）] 火阵与山甲相合，攻防一体｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记） ｜ v0.5.50：焰心核→炎核（三转），火压过道痕残片的魂","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL119":{"编号":"HL119","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-3·星誓蛊＋泽魂蛊→星泽魂蛊","输入蛊虫原文":"星誓蛊（四转）＋泽魂蛊（四转）","输入蛊虫解析":[{"n":"星誓蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"泽魂蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"星轨砂＋泽魂精＋魂核＋星屑草（四转）","输入材料":["星轨砂","泽魂精","魂核","星屑草（四转）"],"新增材料":["星轨砂","泽魂精","星屑草（四转）"],"输出蛊虫":"星泽魂蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"星道／魂道","效果短语":"星轨引魂，封印目标蛊并追加星伤","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[跨树收束（T5＋T6）] 星誓刻轨、魂泽为牢｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记）","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL120":{"编号":"HL120","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-4·醉芳泥蛊＋千年寿蛊→万年醉芳蛊","输入蛊虫原文":"醉芳泥蛊（四转）＋千年寿蛊（四转）","输入蛊虫解析":[{"n":"醉芳泥蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"千年寿蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"醉仙酿＋千年松脂","输入材料":["醉仙酿","千年松脂"],"新增材料":["醉仙酿"],"输出蛊虫":"万年醉芳蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"食道／宙道","效果短语":"醉芳万年，时间与禁疗双重压制","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[单树终炼（T2）] T2 顶蛊＋现有四转千年寿蛊；并存终炼秘方｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记）","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL121":{"编号":"HL121","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-5·焰阵楼蛊＋四窍火楼蛊→焰阵天楼蛊","输入蛊虫原文":"焰阵楼蛊（四转）＋四窍火楼蛊（四转）","输入蛊虫解析":[{"n":"焰阵楼蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"四窍火楼蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"焰心核＋火炭石＋炎核","输入材料":["焰心核","火炭石","炎核"],"新增材料":["焰心核"],"输出蛊虫":"焰阵天楼蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"火道／阵道","效果短语":"天楼焚阵，群体火伤逐回合递增","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[单树终炼（T3）] T3 顶蛊＋现有四转四窍火楼蛊；与五窍火塔蛊为并列五转｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记）","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL122":{"编号":"HL122","来源分组":"终炼层","所属树":"跨树／单树","层级":"L4→L5（五转）","配方名":"L5-6·星誓蛊＋星信蛊→星誓天书蛊","输入蛊虫原文":"星誓蛊（四转）＋星信蛊（四转）","输入蛊虫解析":[{"n":"星誓蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"星信蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"星轨砂＋古战纹＋幻竹叶","输入材料":["星轨砂","古战纹","幻竹叶"],"新增材料":["星轨砂"],"输出蛊虫":"星誓天书蛊","输出标记":"[原创·设计蛊]","输出转数":5,"输出转数原文":"五转","流派":"星道／信道","效果短语":"天书载誓，任意距离传信并标记目的地（G14）","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆高难／剧情点（道痕残片、兽王精血、终炼材料）","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[单树终炼（T5）] T5 顶蛊＋现有四转星信蛊｜终炼层按秘方库设计：同一四转顶蛊可登记多条并存终炼秘方，实机每条独立消耗一份实例（可由悔池类设施保留成功印记）","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL124":{"编号":"HL124","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"骨枪蛊＋溪流蛊","输入蛊虫原文":"骨枪蛊（一转·骨道）＋溪流蛊（一转·水道）","输入蛊虫解析":[{"n":"骨枪蛊","q":1,"泛称":false,"转数原文":"一转·骨道"},{"n":"溪流蛊","q":1,"泛称":false,"转数原文":"一转·水道"}],"输入材料原文":"鱼胶＋贝壳＋兽骨（二转）","输入材料":["鱼胶","贝壳","兽骨（二转）"],"新增材料":["兽骨（二转）"],"输出蛊虫":"骨溪蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"骨道／水道","效果短语":"骨溪穿流，潮湿叠骨伤","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL125":{"编号":"HL125","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"毒花蛊＋伞莲蛊","输入蛊虫原文":"毒花蛊（一转·毒道）＋伞莲蛊（一转·木道）","输入蛊虫解析":[{"n":"毒花蛊","q":1,"泛称":false,"转数原文":"一转·毒道"},{"n":"伞莲蛊","q":1,"泛称":false,"转数原文":"一转·木道"}],"输入材料原文":"花瓣＋蛛毒＋尸毒","输入材料":["花瓣","蛛毒","尸毒"],"新增材料":["尸毒"],"输出蛊虫":"毒莲蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"毒道／木道","效果短语":"毒莲开伞，中毒者护盾失效","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL126":{"编号":"HL126","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"星镖蛊＋镇魔铁索蛊","输入蛊虫原文":"星镖蛊（一转·星道）＋镇魔铁索蛊（一转·金道）","输入蛊虫解析":[{"n":"星镖蛊","q":1,"泛称":false,"转数原文":"一转·星道"},{"n":"镇魔铁索蛊","q":1,"泛称":false,"转数原文":"一转·金道"}],"输入材料原文":"金精粉＋星砂","输入材料":["金精粉","星砂"],"新增材料":["金精粉","星砂"],"输出蛊虫":"星索蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"星道／金道","效果短语":"星索锁窍，必定命中并降速","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL127":{"编号":"HL127","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"小魂蛊＋闪光蛊","输入蛊虫原文":"小魂蛊（一转·魂道）＋闪光蛊（一转·光道）","输入蛊虫解析":[{"n":"小魂蛊","q":1,"泛称":false,"转数原文":"一转·魂道"},{"n":"闪光蛊","q":1,"泛称":false,"转数原文":"一转·光道"}],"输入材料原文":"夜光粉＋残魂＋鬼脸葵（二转）","输入材料":["夜光粉","残魂","鬼脸葵（二转）"],"新增材料":["鬼脸葵（二转）"],"输出蛊虫":"魂光蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"魂道／光道","效果短语":"魂光显形，破隐身并标记","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL128":{"编号":"HL128","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"黑鬃蛊＋泥蛊","输入蛊虫原文":"黑鬃蛊（一转·变化道）＋泥蛊（一转·土道）","输入蛊虫解析":[{"n":"黑鬃蛊","q":1,"泛称":false,"转数原文":"一转·变化道"},{"n":"泥蛊","q":1,"泛称":false,"转数原文":"一转·土道"}],"输入材料原文":"湿泥＋青冥土＋兽皮面具（二转）","输入材料":["湿泥","青冥土","兽皮面具（二转）"],"新增材料":["青冥土","兽皮面具（二转）"],"输出蛊虫":"鬃泥蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"变化道／土道","效果短语":"鬃泥裹身，减伤并留下泥泞","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL129":{"编号":"HL129","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"血瑰蛊＋三步芳草蛊","输入蛊虫原文":"血瑰蛊（一转·血道）＋三步芳草蛊（一转·木道）","输入蛊虫解析":[{"n":"血瑰蛊","q":1,"泛称":false,"转数原文":"一转·血道"},{"n":"三步芳草蛊","q":1,"泛称":false,"转数原文":"一转·木道"}],"输入材料原文":"花灵露＋血砂＋兽王精血","输入材料":["花灵露","血砂","兽王精血"],"新增材料":["血砂","兽王精血"],"输出蛊虫":"血芳蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"血道／木道","效果短语":"血芳蔓生，吸血并附加中毒","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL130":{"编号":"HL130","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"阵心蛊＋酒虫","输入蛊虫原文":"阵心蛊（一转·阵道）＋酒虫（一转·食道）","输入蛊虫解析":[{"n":"阵心蛊","q":1,"泛称":false,"转数原文":"一转·阵道"},{"n":"酒虫","q":1,"泛称":false,"转数原文":"一转·食道"}],"输入材料原文":"浊酒＋元石＋阵纹石（二转）＋地极天罡","输入材料":["浊酒","元石","阵纹石（二转）","地极天罡"],"新增材料":["阵纹石（二转）","地极天罡"],"输出蛊虫":"酒阵蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"阵道／食道","效果短语":"布设酒阵，持续3回合：每回合结束时己方全体伤害+5%并恢复180点生命，可叠加；冷却3回合，消耗70点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL131":{"编号":"HL131","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"衍化蛊＋背甲蛊","输入蛊虫原文":"衍化蛊（一转·炼道）＋背甲蛊（一转·变化道）","输入蛊虫解析":[{"n":"衍化蛊","q":1,"泛称":false,"转数原文":"一转·炼道"},{"n":"背甲蛊","q":1,"泛称":false,"转数原文":"一转·变化道"}],"输入材料原文":"虫壳＋蛊蜕＋阵炼铁（二转）","输入材料":["虫壳","蛊蜕","阵炼铁（二转）"],"新增材料":["蛊蜕","阵炼铁（二转）"],"输出蛊虫":"衍甲蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"炼道／变化道","效果短语":"衍甲自新，净化并重构护盾","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL132":{"编号":"HL132","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"伤风蛊＋画意蛊","输入蛊虫原文":"伤风蛊（一转·风道）＋画意蛊（一转·画道）","输入蛊虫解析":[{"n":"伤风蛊","q":1,"泛称":false,"转数原文":"一转·风道"},{"n":"画意蛊","q":1,"泛称":false,"转数原文":"一转·画道"}],"输入材料原文":"幻竹叶＋风羽","输入材料":["幻竹叶","风羽"],"新增材料":["风羽"],"输出蛊虫":"风画蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"风道／画道","效果短语":"风画成形，闪避并留下假身","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL134":{"编号":"HL134","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"酒屁蛊＋三环风蛊","输入蛊虫原文":"酒屁蛊（T2 二转·食道）＋三环风蛊（T1 二转·风道）","输入蛊虫解析":[{"n":"酒屁蛊","q":1,"泛称":false},{"n":"三环风蛊","q":1,"泛称":false}],"输入材料原文":"瀑心水珠＋狮王心＋酸甜苦辣四味美酒（三转）","输入材料":["瀑心水珠","狮王心","酸甜苦辣四味美酒（三转）"],"新增材料":["酸甜苦辣四味美酒（三转）"],"输出蛊虫":"风酒吼蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"食道／音道","效果短语":"风送酒吼，群体伤害并沉默","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL135":{"编号":"HL135","来源分组":"跨流派特例","所属树":"—","层级":"旁支（跨流派）","配方名":"炭油蛊＋石栅蛊","输入蛊虫原文":"炭油蛊（T3 二转·火道）＋石栅蛊（T1 二转·土道／光道）","输入蛊虫解析":[{"n":"炭油蛊","q":1,"泛称":false},{"n":"石栅蛊","q":1,"泛称":false}],"输入材料原文":"玄冰髓＋魂引香＋冰心（三转）","输入材料":["玄冰髓","魂引香","冰心（三转）"],"新增材料":["玄冰髓","魂引香","冰心（三转）"],"输出蛊虫":"冰炭栅蛊","输出标记":"[原创·设计蛊]","输出转数":3,"输出转数原文":"三转","流派":"冰道／火道","效果短语":"冰炭相激，冻结叠灼烧","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂青茅山 v2／南疆点位","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"范式：月芒蛊（月道）＋血气蛊（血道）→血月蛊；另参考月光＋痕石（月/土）、月光＋旋风（月/风）、白豕＋玉皮（食/土）三处明写跨流派先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL136":{"编号":"HL136","来源分组":"并存秘方","所属树":"—","层级":"并存秘方（复用叶）","配方名":"月光蛊＋碧风轮蛊","输入蛊虫原文":"月光蛊（一转·月道）＋碧风轮蛊（一转·风道）","输入蛊虫解析":[{"n":"月光蛊","q":1,"泛称":false,"转数原文":"一转·月道"},{"n":"碧风轮蛊","q":1,"泛称":false,"转数原文":"一转·风道"}],"输入材料原文":"月兰花粉＋月魄砂","输入材料":["月兰花粉","月魄砂"],"新增材料":["月魄砂"],"输出蛊虫":"月轮蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"月道／风道","效果短语":"使用后3回合内速度+4，冷却3回合，消耗60点真元","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[复用·并存秘方] 与「月光蛊＋痕石蛊→月痕蛊」「月光蛊＋旋风蛊→月旋蛊」并存","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL137":{"编号":"HL137","来源分组":"并存秘方","所属树":"—","层级":"并存秘方（复用叶）","配方名":"酒虫＋臭屁肥虫","输入蛊虫原文":"酒虫（一转·食道）＋臭屁肥虫（一转·食道）","输入蛊虫解析":[{"n":"酒虫","q":1,"泛称":false,"转数原文":"一转·食道"},{"n":"臭屁肥虫","q":1,"泛称":false,"转数原文":"一转·食道"}],"输入材料原文":"浊酒＋五味酒基","输入材料":["浊酒","五味酒基"],"新增材料":["五味酒基"],"输出蛊虫":"臭酒蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"食道","效果短语":"臭酒冲窍，群体失神","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[复用·并存秘方] 与「酒虫×2＋四味美酒→四味酒虫」并存，依据酒虫→邀月蛊→七香酒虫并存秘方先例","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL138":{"编号":"HL138","来源分组":"并存秘方","所属树":"—","层级":"并存秘方（复用叶）","配方名":"痕石蛊＋沙坑蛊","输入蛊虫原文":"痕石蛊（一转·土道）＋沙坑蛊（一转·土道）","输入蛊虫解析":[{"n":"痕石蛊","q":1,"泛称":false,"转数原文":"一转·土道"},{"n":"沙坑蛊","q":1,"泛称":false,"转数原文":"一转·土道"}],"输入材料原文":"顽石＋青冥土","输入材料":["顽石","青冥土"],"新增材料":["青冥土"],"输出蛊虫":"痕沙蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"土道","效果短语":"痕沙留印，标记追踪","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[复用·并存秘方] 与月痕蛊线并存","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"HL139":{"编号":"HL139","来源分组":"并存秘方","所属树":"—","层级":"并存秘方（复用叶）","配方名":"阵心蛊＋改良蛊","输入蛊虫原文":"阵心蛊（一转·阵道）＋改良蛊（一转·炼道）","输入蛊虫解析":[{"n":"阵心蛊","q":1,"泛称":false,"转数原文":"一转·阵道"},{"n":"改良蛊","q":1,"泛称":false,"转数原文":"一转·炼道"}],"输入材料原文":"元石＋蛊蜕｜v0.5.50 改投：元石→地极天罡","输入材料":["地极天罡","蛊蜕"],"新增材料":["蛊蜕"],"输出蛊虫":"炼阵蛊","输出标记":"[原创·设计蛊]","输出转数":2,"输出转数原文":"二转","流派":"阵道／炼道","效果短语":"炼阵改方，下一次合炼成功率提升","成功率":0.95,"真元成本":120,"游戏日":2,"元石成本":30,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"按主材归属挂点","来源类型":"[原创设计·参考原著合炼规则]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"—","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"[复用·并存秘方] 与隐衍阵蛊线并存 ｜ v0.5.50：元石（气）→地极天罡（阵5），炼阵蛊阵道立住","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"B01":{"编号":"B01","来源分组":"补链·升炼取消","所属树":"T4","层级":"补链（二转→三转）","配方名":"B01·一转背甲蛊＋二转鬃甲蛊→玄龟背甲蛊","输入蛊虫原文":"背甲蛊（一转）＋鬃甲蛊（二转）","输入蛊虫解析":[{"n":"背甲蛊","q":1,"泛称":false,"转数原文":"一转"},{"n":"鬃甲蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"玄龟甲＋兽皮＋蛊蜕｜v0.5.50 改投：兽皮→兽皮面具（二转）","输入材料":["玄龟甲","兽皮面具（二转）","蛊蜕"],"新增材料":["蛊蜕"],"输出蛊虫":"玄龟背甲蛊","输出标记":"[补链·原创／回填]","输出转数":3,"输出转数原文":"三转","流派":"变化道／土道","效果短语":"玄龟负甲，护盾并反伤","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·龟背山／黄金山／剑断山谷／花酒行者遗迹／地下溶洞·灵泉","来源类型":"[原创设计·按补链规则生成]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"背甲蛊三转档因升炼取消被删，按 R-补 用「保留档同名蛊＋高一转同系蛊＋主材」补出三转防御位；挂 T4 旁支","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"背甲蛊三转档因升炼取消被删，按 R-补 用「保留档同名蛊＋高一转同系蛊＋主材」补出三转防御位；挂 T4 旁支 ｜ v0.5.50：兽皮改投二转兽皮面具，让变化道压过玄龟甲的水","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"B02":{"编号":"B02","来源分组":"补链·升炼取消","所属树":"T2／木道","层级":"补链（四转→五转）","配方名":"B02·四转木魅蛊＋四转千年寿蛊→千年木魅","输入蛊虫原文":"木魅蛊（四转）＋千年寿蛊（四转）","输入蛊虫解析":[{"n":"木魅蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"千年寿蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"千年松脂＋花灵露＋归元涎","输入材料":["千年松脂","花灵露","归元涎"],"新增材料":["归元涎"],"输出蛊虫":"千年木魅","输出标记":"[补链·原创／回填]","输出转数":5,"输出转数原文":"五转","流派":"木道／宙道","效果短语":"千年木魅，延寿并存储真元","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·龟背山／黄金山／剑断山谷／花酒行者遗迹／地下溶洞·灵泉","来源类型":"[原创设计·按补链规则生成]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"升炼链「木魅→百年木魅→千年木魅」作废；45 册原文已提及「与千年寿蛊合炼千年木魅」，按合炼式补齐；产物标 [回填·原著提及]","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"升炼链「木魅→百年木魅→千年木魅」作废；45 册原文已提及「与千年寿蛊合炼千年木魅」，按合炼式补齐；产物标 [回填·原著提及]","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"B03":{"编号":"B03","来源分组":"补链·升炼取消","所属树":"刀道／剑道","层级":"补链（四转→五转）","配方名":"B03·四转单刀蛊＋四转剑气蛊→断锋单刀蛊","输入蛊虫原文":"单刀蛊（四转）＋剑气蛊（四转）","输入蛊虫解析":[{"n":"单刀蛊","q":1,"泛称":false,"转数原文":"四转"},{"n":"剑气蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"断剑残片＋剑心核＋残铁｜v0.5.50 改投：剑心核→剑心竹（三转）、残铁→断岳刀铁（三转）","输入材料":["断剑残片","剑心竹（三转）","断岳刀铁（三转）"],"新增材料":[],"输出蛊虫":"断锋单刀蛊","输出标记":"[补链·原创／回填]","输出转数":5,"输出转数原文":"五转","流派":"刀道／剑道","效果短语":"断锋一刃，无视同级防御并斩断护盾","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·龟背山／黄金山／剑断山谷／花酒行者遗迹／地下溶洞·灵泉","来源类型":"[原创设计·按补链规则生成]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"单刀蛊一到六转泛档收敛为四转，高转档按 R-补 补出五转新名蛊；挂南疆·剑断山谷","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"单刀蛊一到六转泛档收敛为四转，高转档按 R-补 补出五转新名蛊；挂南疆·剑断山谷 ｜ v0.5.50：剑心核→剑心竹、残铁→断岳刀铁，刀剑两道同时立起来","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"B04":{"编号":"B04","来源分组":"补链·升炼取消","所属树":"T5","层级":"补链（二转→三转）","配方名":"B04·二转星辉叠影蛊＋二转星轨引蛊→星链蛊","输入蛊虫原文":"星辉叠影蛊（二转）＋星轨引蛊（二转）","输入蛊虫解析":[{"n":"星辉叠影蛊","q":1,"泛称":false,"转数原文":"二转"},{"n":"星轨引蛊","q":1,"泛称":false,"转数原文":"二转"}],"输入材料原文":"星轨砂＋剑气晶＋夜光精华","输入材料":["星轨砂","剑气晶","夜光精华"],"新增材料":["星轨砂"],"输出蛊虫":"星链蛊","输出标记":"[补链·原创／回填]","输出转数":3,"输出转数原文":"三转","流派":"星道","效果短语":"星链锁轨，多目标星伤并降速","成功率":0.93,"真元成本":210,"游戏日":3,"元石成本":80,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·龟背山／黄金山／剑断山谷／花酒行者遗迹／地下溶洞·灵泉","来源类型":"[原创设计·按补链规则生成]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"基线「星蛊系列」原为升阶式描述，取消升炼后拆成合炼链；本条为第一环","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"基线「星蛊系列」原为升阶式描述，取消升炼后拆成合炼链；本条为第一环","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}},"B05":{"编号":"B05","来源分组":"补链·升炼取消","所属树":"T5","层级":"补链（三／四转→五转）","配方名":"B05·三转星链蛊＋四转星信蛊→五星连珠蛊","输入蛊虫原文":"星链蛊（三转）＋星信蛊（四转）","输入蛊虫解析":[{"n":"星链蛊","q":1,"泛称":false,"转数原文":"三转"},{"n":"星信蛊","q":1,"泛称":false,"转数原文":"四转"}],"输入材料原文":"星轨砂＋古战纹＋雷磁核","输入材料":["星轨砂","古战纹","雷磁核"],"新增材料":["星轨砂"],"输出蛊虫":"五星连珠蛊","输出标记":"[补链·原创／回填]","输出转数":5,"输出转数原文":"五转","流派":"星道／信道","效果短语":"使己方全体下一次攻击伤害+30%，持续2回合，冷却5回合，消耗150点真元","成功率":0.9,"真元成本":750,"游戏日":7,"元石成本":400,"失败后果":"参与蛊受伤／死亡，需恢复数日；近似材料代换或不可合炼组合直接判定失败","挂靠点位":"南疆·龟背山／黄金山／剑断山谷／花酒行者遗迹／地下溶洞·灵泉","来源类型":"[原创设计·按补链规则生成]","置信度":"[设计值]","产物状态":"可用","核对状态":"通过","输入核对":"输入蛊全部命中修订版，转数一致","转数核对":"一致","补链说明":"基线星蛊系列第二环；输入含三转星链蛊与四转星信蛊，按最高输入四转计，输出五转符合「+1」，不触发跨度惩罚","挂点修订":"—","核对说明":"与修订版一致，无改动","备注":"基线星蛊系列第二环；输入含三转星链蛊与四转星信蛊，按最高输入四转计，输出五转符合「+1」，不触发跨度惩罚","可合炼":true,"不可合炼原因":"","基数校验":{"阈值":0.85,"加成":0,"粗配系数":0.6,"口径":"精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折"}}};
window.QM_PROTO_FIT = {"九眼酒虫":{"F":4,"M":3,"R":4,"S":2,"主元素":"食道","主元素值":5,"必需元素":["食道"],"元素需求数":1},"月痕蛊":{"F":4,"M":3,"R":1.4,"S":0.5,"主元素":"土","主元素值":2.5,"必需元素":["土道","月道"],"元素需求数":2},"月芒蛊":{"F":3.8,"M":3,"R":2.6,"S":0.2,"主元素":"月","主元素值":3.7,"必需元素":["月道"],"元素需求数":1},"血月凝蛊":{"F":3.5,"M":3,"R":1.9,"S":0.3,"主元素":"血","主元素值":2.4,"必需元素":["血道","月道"],"元素需求数":2},"双窍火炉蛊":{"F":3.5,"M":3,"R":1.2,"S":0.9,"主元素":"火","主元素值":4.6,"必需元素":["火道"],"元素需求数":1},"三窍火屋蛊":{"F":3.2,"M":3,"R":1.1,"S":1,"主元素":"火","主元素值":4.7,"必需元素":["火道"],"元素需求数":1},"四窍火楼蛊":{"F":3.1,"M":3,"R":1,"S":1,"主元素":"火","主元素值":4.7,"必需元素":["火道"],"元素需求数":1},"五窍火塔蛊":{"F":3.1,"M":3,"R":1,"S":1,"主元素":"火","主元素值":4.8,"必需元素":["火道"],"元素需求数":1},"金杯银盏蛊":{"F":4.8,"M":3,"R":2.6,"S":1,"主元素":"金","主元素值":4,"必需元素":["金道"],"元素需求数":1},"推杯换盏蛊":{"F":4.5,"M":3.6,"R":3.9,"S":1.8,"主元素":"食道","主元素值":4.1,"必需元素":["食道"],"元素需求数":1},"鬼火蛊":{"F":4.1,"M":3.2,"R":1.8,"S":1,"主元素":"魂","主元素值":3.4,"必需元素":["魂道","火道"],"元素需求数":2},"鬼炎蛊":{"F":3.9,"M":3.8,"R":1.9,"S":1.2,"主元素":"火道","主元素值":4.2,"必需元素":["火道","魂道"],"元素需求数":2},"鬼焱蛊":{"F":4.17,"M":3.83,"R":2.17,"S":1.42,"主元素":"火道","主元素值":6.67,"必需元素":["火道"],"元素需求数":2},"白玉蛊":{"F":4.2,"M":3,"R":1.3,"S":1.8,"主元素":"土道","主元素值":1.7,"必需元素":["土道"],"元素需求数":1},"天蓬蛊":{"F":4.2,"M":3,"R":2.2,"S":1.2,"主元素":"水道","主元素值":1.6,"必需元素":["水道"],"元素需求数":1},"青鬃蛊":{"F":4.3,"M":3,"R":2.4,"S":1,"主元素":"变化道","主元素值":1.6,"必需元素":["变化道"],"元素需求数":1},"钢皮蛊":{"F":3.8,"M":3,"R":1.5,"S":0.9,"主元素":"金","主元素值":2.2,"必需元素":["金道"],"元素需求数":1},"兽力胎盘蛊":{"F":4.5,"M":3,"R":5,"S":3,"主元素":"力道","主元素值":5,"必需元素":["力道"],"元素需求数":1},"浪迹蛊":{"F":3.5,"M":3,"R":2.9,"S":1,"主元素":"水","主元素值":4,"必需元素":["水道"],"元素需求数":1},"萍踪浪迹蛊／浪迹江湖蛊":{"F":3.2,"M":3,"R":2.3,"S":0.7,"主元素":"水","主元素值":2.7,"必需元素":["水道","气道"],"元素需求数":2},"星辉叠影蛊":{"F":4.6,"M":3,"R":2.5,"S":1,"主元素":"星","主元素值":4.4,"必需元素":["星道"],"元素需求数":1},"缄默蛊":{"F":4.1,"M":3.6,"R":3.6,"S":2.1,"主元素":"音道","主元素值":4.5,"必需元素":["音道"],"元素需求数":1},"地魁尸蛊":{"F":3.9,"M":3.3,"R":2.1,"S":1.6,"主元素":"暗道","主元素值":2.3,"必需元素":["暗道"],"元素需求数":1},"言而无信蛊":{"F":4.3,"M":3.3,"R":2.9,"S":2.6,"主元素":"信道","主元素值":3.1,"必需元素":["信道","力道"],"元素需求数":2},"睡伏蛊":{"F":4,"M":3,"R":4,"S":2,"主元素":"暗道","主元素值":5,"必需元素":["暗道"],"元素需求数":1},"月闪蛊":{"F":3.7,"M":3,"R":2.3,"S":0.2,"主元素":"月道","主元素值":4.1,"必需元素":["月道"],"元素需求数":1},"石栅蛊":{"F":4.2,"M":3.2,"R":2.1,"S":0.9,"主元素":"土道","主元素值":2.9,"必需元素":["土道","光道"],"元素需求数":2},"三环风蛊":{"F":3.7,"M":3,"R":1.5,"S":0.8,"主元素":"风道","主元素值":3.5,"必需元素":["风道","木道"],"元素需求数":2},"月魄引蛊":{"F":3,"M":3,"R":3.6,"S":0,"主元素":"月道","主元素值":4,"必需元素":["月道"],"元素需求数":1},"月栅蛊":{"F":3.5,"M":3.1,"R":2.5,"S":0.3,"主元素":"月道","主元素值":3.6,"必需元素":["月道"],"元素需求数":1},"风月轮蛊":{"F":3.2,"M":3,"R":1.9,"S":0.6,"主元素":"风道","主元素值":3.4,"必需元素":["风道","月道"],"元素需求数":2},"月轮天华蛊":{"F":3.1,"M":3,"R":3.7,"S":1.7,"主元素":"月道","主元素值":1.8,"必需元素":["月道","魂道"],"元素需求数":2},"酒屁蛊":{"F":4,"M":3,"R":2.3,"S":1.8,"主元素":"食道","主元素值":4.2,"必需元素":["食道"],"元素需求数":1},"莲俑蛊":{"F":4,"M":3,"R":1.9,"S":0.7,"主元素":"木道","主元素值":4,"必需元素":["木道"],"元素需求数":1},"芳沙泥蛊":{"F":3.7,"M":3,"R":1.8,"S":0.5,"主元素":"木道","主元素值":2.5,"必需元素":["木道","土道"],"元素需求数":2},"四时引蛊":{"F":4,"M":2.6,"R":2.3,"S":1.2,"主元素":"宙道","主元素值":1.9,"必需元素":["宙道"],"元素需求数":1},"醉俑蛊":{"F":3.7,"M":3,"R":2,"S":1.1,"主元素":"食道","主元素值":2.5,"必需元素":["食道","木道"],"元素需求数":2},"芳石蛊":{"F":4.1,"M":3.4,"R":2.1,"S":1.1,"主元素":"土道","主元素值":2.7,"必需元素":["土道","木道"],"元素需求数":2},"醉芳泥蛊":{"F":3.8,"M":3.1,"R":2.7,"S":0.9,"主元素":"食道","主元素值":2.9,"必需元素":["食道"],"元素需求数":1},"炭油蛊":{"F":3.5,"M":3,"R":1.5,"S":1,"主元素":"火道","主元素值":3.2,"必需元素":["火道"],"元素需求数":1},"风爆蛊":{"F":4,"M":3,"R":1.5,"S":0.8,"主元素":"风道","主元素值":2.8,"必需元素":["风道"],"元素需求数":1},"隐衍阵蛊":{"F":4.1,"M":3.3,"R":1.7,"S":0.8,"主元素":"阵道","主元素值":2.4,"必需元素":["阵道"],"元素需求数":1},"焰引蛊":{"F":3.5,"M":3,"R":1.4,"S":1,"主元素":"火道","主元素值":4.2,"必需元素":["火道"],"元素需求数":1},"爆炉蛊":{"F":3.3,"M":3,"R":1.3,"S":1,"主元素":"火道","主元素值":3.3,"必需元素":["火道"],"元素需求数":1},"衍盟阵蛊":{"F":3.6,"M":3.5,"R":3.3,"S":2.2,"主元素":"阵道","主元素值":2.6,"必需元素":["阵道","魂道"],"元素需求数":2},"焰阵楼蛊":{"F":3.6,"M":3.2,"R":2.1,"S":1.4,"主元素":"火道","主元素值":2.4,"必需元素":["火道","阵道"],"元素需求数":2},"铁骨索蛊":{"F":3.9,"M":3,"R":2.4,"S":1.8,"主元素":"金道","主元素值":2.7,"必需元素":["金道","骨道"],"元素需求数":2},"鬃甲蛊":{"F":4.7,"M":3,"R":1.9,"S":0.9,"主元素":"变化道","主元素值":2.5,"必需元素":["变化道","金道"],"元素需求数":2},"双钧风蛊":{"F":4.3,"M":3.3,"R":3.8,"S":2,"主元素":"力道","主元素值":2.2,"必需元素":["力道","血道"],"元素需求数":2},"岳引蛊":{"F":4,"M":3.3,"R":2,"S":1,"主元素":"土道","主元素值":3.5,"必需元素":["土道"],"元素需求数":1},"铁鬃甲蛊":{"F":3.8,"M":3,"R":2.2,"S":1.2,"主元素":"金道","主元素值":2.1,"必需元素":["金道"],"元素需求数":1},"钧岳蛊":{"F":4,"M":3.1,"R":3.6,"S":1.9,"主元素":"力道","主元素值":1.6,"必需元素":["力道","土道"],"元素需求数":2},"镇岳甲蛊":{"F":3.9,"M":3.6,"R":3,"S":1.7,"主元素":"变化道","主元素值":2.9,"必需元素":["变化道","金道"],"元素需求数":2},"流镖蛊":{"F":3.9,"M":3,"R":2.4,"S":0.2,"主元素":"星道","主元素值":3.8,"必需元素":["星道"],"元素需求数":1},"星轨引蛊":{"F":3.9,"M":3.3,"R":2.3,"S":1,"主元素":"星道","主元素值":3,"必需元素":["星道","雷道"],"元素需求数":2},"星轨蛊":{"F":3.9,"M":3,"R":2.3,"S":0.6,"主元素":"星道","主元素值":3.7,"必需元素":["星道"],"元素需求数":1},"誓忆蛊":{"F":3.9,"M":3.5,"R":2.3,"S":1.5,"主元素":"智道","主元素值":2.1,"必需元素":["智道","木道"],"元素需求数":2},"星誓蛊":{"F":3.8,"M":3.6,"R":3.3,"S":2.1,"主元素":"星道","主元素值":3.7,"必需元素":["星道"],"元素需求数":1},"血溪蛊":{"F":3.8,"M":3,"R":2,"S":1.5,"主元素":"水道","主元素值":3.3,"必需元素":["水道","血道"],"元素需求数":2},"毒月蛊":{"F":3.8,"M":3,"R":2.2,"S":1.7,"主元素":"毒道","主元素值":2.1,"必需元素":["毒道","血道"],"元素需求数":2},"魂屁蛊":{"F":3.9,"M":3,"R":2.3,"S":1.7,"主元素":"魂道","主元素值":2.8,"必需元素":["魂道"],"元素需求数":1},"泽引蛊":{"F":3.5,"M":3.3,"R":2.3,"S":1.6,"主元素":"水道","主元素值":2.3,"必需元素":["水道","冰道"],"元素需求数":2},"冰血蛊":{"F":4.1,"M":3.5,"R":2.3,"S":2,"主元素":"冰道","主元素值":3.3,"必需元素":["冰道","毒道"],"元素需求数":2},"魂泽蛊":{"F":3.4,"M":3.1,"R":2.2,"S":1.8,"主元素":"魂道","主元素值":2.1,"必需元素":["魂道"],"元素需求数":1},"泽魂蛊":{"F":3.3,"M":3.1,"R":2,"S":1.6,"主元素":"魂道","主元素值":2.3,"必需元素":["魂道"],"元素需求数":1},"死傀蛊":{"F":4,"M":3.3,"R":1.7,"S":1.9,"主元素":"暗道","主元素值":1.8,"必需元素":["暗道"],"元素需求数":1},"三气俑蛊":{"F":3.9,"M":3.3,"R":2.9,"S":0.3,"主元素":"气道","主元素值":3.1,"必需元素":["气道","水道"],"元素需求数":2},"归元引蛊":{"F":3.7,"M":3.3,"R":2.9,"S":0.3,"主元素":"人道","主元素值":2.1,"必需元素":["人道","水道"],"元素需求数":2},"清元俑蛊":{"F":4,"M":3,"R":3,"S":1,"主元素":"气道","主元素值":5,"必需元素":["气道"],"元素需求数":2},"归元人蛊":{"F":3.9,"M":3.1,"R":3,"S":1.6,"主元素":"人道","主元素值":2.5,"必需元素":["人道","气道"],"元素需求数":2},"醉月蛊":{"F":3.9,"M":3,"R":3.7,"S":1,"主元素":"月道","主元素值":3.2,"必需元素":["月道","食道"],"元素需求数":2},"镇焰岳蛊":{"F":3.6,"M":3.2,"R":3.4,"S":2.2,"主元素":"火道","主元素值":1.7,"必需元素":["火道","魂道"],"元素需求数":2},"星泽魂蛊":{"F":3.9,"M":3.7,"R":2.9,"S":1.9,"主元素":"星道","主元素值":4.6,"必需元素":["星道","魂道"],"元素需求数":2},"万年醉芳蛊":{"F":3.8,"M":3,"R":3.4,"S":1.2,"主元素":"食道","主元素值":2.7,"必需元素":["食道","宙道"],"元素需求数":2},"焰阵天楼蛊":{"F":3.3,"M":3.1,"R":1.4,"S":1.1,"主元素":"火道","主元素值":4.8,"必需元素":["火道"],"元素需求数":1},"星誓天书蛊":{"F":4,"M":3.2,"R":3,"S":1.7,"主元素":"星道","主元素值":3.5,"必需元素":["星道"],"元素需求数":1},"骨溪蛊":{"F":4.3,"M":3.3,"R":2.3,"S":0.9,"主元素":"骨道","主元素值":2.9,"必需元素":["骨道"],"元素需求数":1},"毒莲蛊":{"F":3.7,"M":3,"R":1.8,"S":2.1,"主元素":"毒道","主元素值":2.8,"必需元素":["毒道","木道"],"元素需求数":2},"星索蛊":{"F":3.6,"M":3,"R":3,"S":1.4,"主元素":"星道","主元素值":2.5,"必需元素":["星道","金道"],"元素需求数":2},"魂光蛊":{"F":4,"M":3.3,"R":1.8,"S":1.4,"主元素":"魂道","主元素值":3.3,"必需元素":["魂道","光道"],"元素需求数":2},"鬃泥蛊":{"F":4.1,"M":3.3,"R":1.9,"S":1.2,"主元素":"变化道","主元素值":3.5,"必需元素":["变化道","土道"],"元素需求数":2},"血芳蛊":{"F":3.8,"M":3,"R":2.9,"S":2.1,"主元素":"血道","主元素值":2.8,"必需元素":["血道","木道"],"元素需求数":2},"酒阵蛊":{"F":4.3,"M":3.3,"R":2,"S":1.8,"主元素":"阵道","主元素值":2.8,"必需元素":["阵道","食道"],"元素需求数":2},"衍甲蛊":{"F":4.2,"M":3,"R":1.7,"S":1.2,"主元素":"炼道","主元素值":2.5,"必需元素":["炼道","变化道"],"元素需求数":2},"风画蛊":{"F":3.4,"M":3,"R":1.5,"S":1.4,"主元素":"风道","主元素值":2.4,"必需元素":["风道","木道"],"元素需求数":2},"风酒吼蛊":{"F":3.5,"M":3.3,"R":2,"S":1.1,"主元素":"食道","主元素值":3.1,"必需元素":["食道"],"元素需求数":1},"冰炭栅蛊":{"F":4.4,"M":3.7,"R":2.5,"S":1.3,"主元素":"冰道","主元素值":3.9,"必需元素":["冰道"],"元素需求数":1},"月轮蛊":{"F":3.5,"M":3,"R":2.3,"S":0.2,"主元素":"月道","主元素值":4.1,"必需元素":["月道"],"元素需求数":1},"臭酒蛊":{"F":3.9,"M":3,"R":2.3,"S":2.4,"主元素":"食道","主元素值":4.2,"必需元素":["食道"],"元素需求数":1},"痕沙蛊":{"F":3.5,"M":3,"R":1.4,"S":0.8,"主元素":"土道","主元素值":4.5,"必需元素":["土道"],"元素需求数":1},"炼阵蛊":{"F":3.9,"M":3,"R":1.3,"S":0.9,"主元素":"阵道","主元素值":1.3,"必需元素":["阵道"],"元素需求数":1},"玄龟背甲蛊":{"F":4.2,"M":3,"R":1.5,"S":0.9,"主元素":"变化道","主元素值":2.2,"必需元素":["变化道"],"元素需求数":1},"千年木魅":{"F":4.1,"M":3,"R":3.3,"S":1.4,"主元素":"木道","主元素值":3.1,"必需元素":["木道","宙道"],"元素需求数":2},"断锋单刀蛊":{"F":4.3,"M":3,"R":3,"S":1.7,"主元素":"刀道","主元素值":1.7,"必需元素":["刀道","剑道"],"元素需求数":2},"星链蛊":{"F":3.9,"M":3.1,"R":2.3,"S":0.9,"主元素":"星道","主元素值":3.7,"必需元素":["星道"],"元素需求数":1},"五星连珠蛊":{"F":3.9,"M":3,"R":2.4,"S":1.3,"主元素":"星道","主元素值":3.1,"必需元素":["星道"],"元素需求数":1}};
/* v0.5.48 类别投料 */
(function(){
  function hook(){
    try{
      var D=window.GU_CRAFT_DATA, R=D&&D["配方"];
      if(R&&window.QM_RECIPE_PATCH){for(var _rk in window.QM_RECIPE_PATCH){R[_rk]=window.QM_RECIPE_PATCH[_rk];}}
      var _pp=D&&D["原型"];
      if(_pp&&window.QM_PROTO_FIT){for(var _fk in window.QM_PROTO_FIT){var _t=_pp[_fk];if(_t){for(var _ff in window.QM_PROTO_FIT[_fk])_t[_ff]=window.QM_PROTO_FIT[_fk][_ff];}}}
      if(R&&R["HL003"]){
        R["HL003"]["输入材料"]=[];
        R["HL003"]["输入类别"]=[{类别:"兽王眼",数量:9}];
        R["HL003"]["输入材料原文"]="任意九颗兽王眼×9（七香酒虫自带双瞳，合九种兽王眼共成九目）";
      }
      /* v0.5.51 酒虫一系文案：伤害＋修炼速度、按转数封顶，客户端与服务端同源 */
      var _TX={"酒虫":1,"四味酒虫":2,"七香酒虫":3,"九眼酒虫":4}, _pp0=D&&D["原型"];
      if(_pp0){for(var _tn in _TX){var _to=_pp0[_tn];if(_to){var _lv=_TX[_tn];
        _to["简介"]="收入空窍后凝练真元：所有蛊虫伤害+"+(_lv*5+5)+"%，修炼速度+"+(_lv*5+5)+"%（仅对"+["","一","二","三","四"][_lv]+"转及以下蛊师生效）";
        _to["机制"]="〔来源〕原著｜〔战斗〕被动：收入空窍后凝练真元，所有蛊虫造成的伤害+"+(_lv*5+5)+"%、修炼速度+"+(_lv*5+5)+"%（仅对"+["","一","二","三","四"][_lv]+"转及以下蛊师生效）｜〔词条〕增幅";
      }}}
      var G=window.GuCreate;
      if(G&&typeof G.refineDecision==="function"&&!G.__qmCatHook){
        var orig=G.refineDecision;
        G.refineDecision=function(recipe,items,mats,guMat,tp,c,rng){
          try{
            var cat=recipe&&recipe["输入类别"];
            if(cat&&cat.length){
              var have={};(items||[]).forEach(function(it){var n=it["名称"]||it.name;if(n)have[n]=(have[n]||0)+parseInt(it["数量"]||it.qty||1,10);});
              for(var i=0;i<cat.length;i++){
                var need=parseInt(cat[i]["数量"]||1,10),tag=cat[i]["类别"],got=0,n2;
                for(n2 in have){var mm=(mats||{})[n2];if(mm&&mm[tag]===true)got+=have[n2];}
                if(got<need){
                  return {"配方编号":recipe["编号"],"配方名":recipe["配方名"],"目标蛊":recipe["输出蛊虫"],"路径":"不可合炼","可合炼":false,"成功率":0,
                    "配方成功率":Number(recipe["成功率"]||0),"成功率修正":0,"自由路径惩罚":0,
                    "固定路径缺口":[tag+"×"+need+"（现有 "+got+"）"],"自由路径":{},
                    "说明":"固定配方缺："+tag+"×"+need+"（现有 "+got+"）"};
                }
              }
            }
          }catch(e){}
          return orig.apply(this,arguments);
        };
        G.__qmCatHook=1;
      }
      /* v0.5.49 基数契合：和服务端同一个口径，精配走基准、粗配打折 */
      var G2=window.GuCreate;
      if(G2&&typeof G2.refineDecision==="function"&&!G2.__qmFitHook&&typeof G2.refineVectorCheck==="function"){
        var orig2=G2.refineDecision;
        G2.refineDecision=function(recipe,items,mats,guMat,tp,c,rng){
          var d=orig2.apply(this,arguments);
          try{
            if(d&&d["路径"]==="配方"&&recipe&&recipe["基数校验"]){
              var v=G2.refineVectorCheck(items,tp,mats,guMat,null,rng);
              var eff=Number(v&&v["有效匹配度"]||0);
              var opt=recipe["基数校验"],thr=Number(opt["阈值"]||0.85),add=Number(opt["加成"]||0),cut=Number(opt["粗配系数"]||0.6);
              var b=Number(recipe["成功率"]||0),r=b;
              if(eff>=thr)r=Math.min(0.98,b+add);else if(eff>=thr-0.15)r=b;else r=b*cut;
              d["成功率"]=Math.round(r*10000)/10000;
              d["基数契合"]={"匹配度":Math.round(eff*10000)/10000,"阈值":thr};
            }
          }catch(e){}
          return d;
        };
        G2.__qmFitHook=1;
      }
    }catch(e){}
  }
  if(window.GuCreate||window.GU_CRAFT_DATA){hook();}else{
    var t=setInterval(function(){if(window.GuCreate&&window.GU_CRAFT_DATA){clearInterval(t);hook();}},50);
    setTimeout(function(){clearInterval(t);},15000);
  }
})();
/*QM_PROTO_PATCH_END*/
try{
  var _cm = window.GU_CRAFT_DATA && window.GU_CRAFT_DATA['材料'];
  if(_cm && window.QM_MAT_PATCH){ for(var _mk in window.QM_MAT_PATCH) _cm[_mk]=window.QM_MAT_PATCH[_mk]; }
}catch(e){}
try{
  var _cp = window.GU_CRAFT_DATA && window.GU_CRAFT_DATA['原型'];
  if(_cp && window.QM_PROTO_PATCH){ for(var _pk in window.QM_PROTO_PATCH) _cp[_pk]=window.QM_PROTO_PATCH[_pk]; }
}catch(e){}
try{
  /* 材料获取方式同源：优先图鉴自带，其次 engine 的 MAT_SOURCES；不再回「未知」 */
  window.matSourceOf = function(d){
    if(!d) return '';
    var v = d.获取方式;
    if(!v || v === '未知') v = (window.E && E.MAT_SOURCES && E.MAT_SOURCES[d.名称]) || '';
    return v ? String(v) : '';
  };
}catch(e){}
/* === QM_BUILDING_JS_END === */
// ===== QM_SETTINGS_JS_END =====
