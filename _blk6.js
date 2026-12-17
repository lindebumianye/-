
const $ = s => document.querySelector(s);
const E = (typeof ENGINE !== 'undefined') ? ENGINE : null;  // 同源引擎：仅用于静态文案 / 视口兜底，不参与任何数值裁决
let sock=null, ev=0, me=null, world=null, tile=null, cfg=null, board=null;
let chatLog=[], travelMode=false;

/* ===== 阶段3e【根因修复】=====
   主脚本用 let/const 声明 me / E / chatLog，它们是全局【词法】变量，不会挂到 window。
   而 qm3aJs / qm3bJs / qm3dJs 都是独立 <script>，里面写的是 window.me / window.E，
   读到的永远是 undefined —— 背包蛊详情、炼化按钮、好友列表、私聊消息、
   传送蛊按钮、炼化进度条因此全部静默失效（只有纯 CSS 的小地图和大世界聊天活着）。
   这里把词法变量桥接到 window，后续脚本无需改动即可拿到真实玩家数据。 */
try{
  window.E = E;
  Object.defineProperty(window,'me',{configurable:true,
    get:function(){return me;}, set:function(v){me=v;}});
  Object.defineProperty(window,'world',{configurable:true,
    get:function(){return world;}, set:function(v){world=v;}});
  Object.defineProperty(window,'tile',{configurable:true,
    get:function(){return tile;}, set:function(v){tile=v;}});
  Object.defineProperty(window,'cfg',{configurable:true,
    get:function(){return cfg;}, set:function(v){cfg=v;}});
  Object.defineProperty(window,'chatLog',{configurable:true,
    get:function(){return chatLog;}, set:function(v){chatLog=v;}});
}catch(e){ console.warn('[3e] 桥接失败：'+e.message); }

let codexSel={zhuan:[],schools:[]},codexCats=[],codexQ='',codexQGu='',codexKind='蛊虫', tradeState=null, bagOpen=false, qiaoReopen=false, confirmText='';
function eid(){ return 'e'+(++ev)+'-'+Date.now().toString(36); }
function send(o){ if(!sock||sock.readyState!==1){toast('未连接');return;} sock.send(JSON.stringify(Object.assign({event_id:eid()},o))); }
function toast(s,warn,ms){const t=$('#toast');t.textContent=s;t.className=warn?'warn':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',ms||1800);}
function modal(title,html){$('#mTitle').textContent=title;$('#mBody').innerHTML=html;$('#modal').classList.add('on');}
function closeModal(){$('#modal').classList.remove('on');$('#modal').classList.remove('qm-codex','qm-jade');}
$('#mClose').onclick=closeModal;

$('#connect').onclick=()=>{
  const url=$('#url').value.trim();
  try{ sock=new WebSocket(url); }catch(e){ return toast('地址非法'); }
  $('#status').textContent='连接中…';
  sock.onopen=()=>{
    const nick=$('#nick').value.trim(), aid=$('#aid').value.trim(),
          passEl=$('#pass'), pass=passEl?passEl.value:'';
    if(!aid){ $('#status').textContent='请填写账号'; return toast('请填写账号（2~20 字）',true); }
    if(!pass){ $('#status').textContent='请输入密码'; return toast('请输入密码（首次注册需至少 4 位）',true); }
    if(pass.length<4){ $('#status').textContent='密码至少 4 位'; return toast('密码至少 4 位',true); }
    if(!nick){ $('#status').textContent='请填写昵称'; return toast('请填写昵称（全服唯一）',true); }
    $('#status').textContent='已连接 · 发送 hello 意图';
    send({type:'hello',account_id:aid,password:pass,code:$('#code').value.trim(),
      nick,gender:$('#gender').value,birth:$('#birth').value});
  };
  sock.onmessage=e=>{
    let m;try{m=JSON.parse(e.data);}catch(x){return;}
    if(m.type==='build'){ qmBuildCheck(m); return; }
    if(u2OnMessage(m))return;   // 阶段2u：摆摊 / 杀招 / 组队 / 审核消息
if(m.type==='error') return toast(m.msg,true);
    if(m.type==='toast') return toast(m.msg,m.warn,m.ms||1800);
    if(m.type==='notice'){ $('#status').textContent=m.msg; return toast(m.msg,false,4000); }
    if(m.type==='hello_ack') return;
    if(m.type==='pong') return;
    if(m.type==='trade_state'){ tradeState=m; return showTradePanel(m); }
    if(m.type==='trade_done'){ tradeState=null; closeModal(); return toast(m.msg||'交易结束',!m.ok,2600); }
    if(m.type==='trade_offer'){ return toast('交易面板已升级，请刷新客户端'); }
    if(m.type==='spar_offer') return showSparOffer(m);
    if(m.type==='player_info') return showPlayerPanel(m);
    if(m.type==='world_chat'){ if(window.qm3bWorldChat)qm3bWorldChat(m); return; }
    if(m.type==='friend_request'){ if(window.qm3bFriendReq)qm3bFriendReq(m); return; }
    if(m.type==='friend_result'){ if(window.qm3bFriendResult)qm3bFriendResult(m); return; }
    if(m.type==='chat'){
      chatLog.push({from:m.from_nick,text:m.text,days:m.days,from_id:m.from||m.from_id});
      // 阶段3e：进聊天面板「私聊」页，不再只弹一个 toast
      if(window.qm3eChat)window.qm3eChat(m);
      else toast('【'+m.from_nick+'】'+m.text,false,6000);
      return; }
    if(m.type==='spar_result') return toast(m.msg||'切磋结束', !!m.cancelled, 3600);
    if(m.type==='codex') return renderCodex(m);
    if(m.type==='snapshot'){
      if(!window.QM_BUILD_SEEN){ window.QM_BUILD_SEEN=true; qmBuildWarn('服务端未上报版本，可能仍是 3b 或更旧 —— 请覆盖完整包并重启 node server/index.js'); }
      me=m.player;world=m.world;tile=m.tile;cfg=m.cfg;board=(m.player&&m.player.board)||m.board||null;
      window.giftPool=(m.player&&m.player.giftPool)||m.giftPool||[];window.giftItem=(m.player&&m.player.giftItem)||m.giftItem||'开窍礼盒';
      // 阶段1d：viewport 是快照【顶层】字段，必须挂到 me 上 renderMap 才读得到；
      // 服务端旧版没带时用同源 engine.js 的 WORLD 按当前坐标本地切片兜底（纯几何，不参与裁决）
      me.viewport = m.viewport || me.viewport ||
        (E && E.WORLD && tile ? E.viewportOf(tile.r, tile.c) : null);
      render();
      if(qiaoReopen){ qiaoReopen=false; renderQiaoPanel(); } }
  };
  sock.onclose=()=>{$('#status').textContent='连接已断开';};
  sock.onerror=()=>toast('连接错误',true);
};

function render(){
  if(!me)return;
  const w=me.phase==='world';
  $('#login').style.display='none';
  $('#kai').style.display=w?'none':'block';
  $('#world').style.display=w?'block':'none';
  $('#tilebar').style.display=w?'grid':'none';
  const mw=$('#miniWrap'); if(mw) mw.style.display=w?'block':'none';   // 阶段2c：开窍阶段不显示小地图
  $('#status').textContent='已在线 · '+me.nick+' · 服务端权威 · 在线 '+world.onlineCount;
  if(!w) return renderKai();
  $('#clock').textContent=world.date;
  $('#moonTag').textContent='月相 '+world.moon;
  $('#worldStat').innerHTML='现实 1 小时 = 游戏 365 天 · 昏迷 0.5 游戏天 · 刷新键 '+world.refreshKey+
    '<br>挂机只减寿元与已接任务时限 · 功绩:元石 ≈ 1:2.5';
  const lp=(me.lp||[]).join('/');
  /* 阶段3f：标题改昵称 + 身份行挪到昵称后面空处；天赋日增/元石加成挪到经验行右侧 */
  const _pfNick=$('#panelNick'), _pfId=$('#panelIdLine');
  if(_pfNick)_pfNick.textContent=me.nick||'玩家';
  if(_pfId)_pfId.innerHTML=`<b>${me.gender}</b> · 天外之魔 · <b>${me.village}</b>（${lp}）`;
  const _pfBuff=`天赋日增 <b>${(me.talentRate*100).toFixed(1)}%</b> · 元石加成 <b>${me.expBuffDays>0?me.expBuffDays.toFixed(1)+'天':'无'}</b>`;
  $('#panel').innerHTML=
    `天赋 <em>${me.aptitude||'—'}</em>　境界 <b>${me.realm}</b><br>`+
    `力量 <b>${me.power}</b>　速度 <b>${me.speed}</b>${me.wineActive?' <span style="color:var(--green)">青竹酒生效</span>':''}<br>`+
    `<div class="pf-row"><span>经验 <b>${Math.floor(me.exp)}/${Math.round(me.expNeed)}</b></span><span class="pf-buff">${_pfBuff}</span></div>`+
    `<div class="bar exp"><i style="width:${Math.min(100,me.exp/me.expNeed*100)}%"></i></div>`+
    `气血 <b>${Math.round(me.hp)}/${me.hpMax}</b><div class="bar hp"><i style="width:${Math.min(100,me.hp/me.hpMax*100)}%"></i></div>`+
    `真元 <b>${me.zhenyuan}/${me.zhenyuanMax}</b> · 空窍 ${me.qiaoCap}<br>`+
    `元石 <b>${me.stones}</b>　本寨功绩 <b>${me.merit}</b>　当前寨功绩 <b>${world?world.currentMerit??me.merit:me.merit}</b><br>`+
    `蛊虫袋 <b>${me.bag.length}</b> · 图鉴 <b>${me.codexSeen.length}</b> · 剩余寿元 <b>${me.leftYears}</b> 年<br>`;
  $('#qiaoSea').style.height=(me.seaRatio*100).toFixed(2)+'%';
  $('#qiaoCap').textContent='元海 '+(me.seaRatio*100).toFixed(1)+'%';
  const bl=$('#btnLevel');if(bl){bl.disabled=!me.canLevel;
    bl.textContent=me.canLevel?'进阶（经验已满）':'手动进阶（经验未满）';}
  renderMap(); renderTilebar(); if(me.spar) renderSpar(); else renderFight(); renderBattleStage();
  drawMini(); if(MM.big) drawBig();
  $('#log').textContent=(me.logs||[]).join('\n');$('#log').scrollTop=$('#log').scrollHeight;
  if(typeof renderRefineBar==='function')renderRefineBar();   // 阶段3a：炼化进度条浮地图上层，完成自动弹走
  if(me.dead) showDeath();
}

function renderKai(){
  applyKaiCfg();   // 阶段1c：每次快照都用服务端 cfg 刷新开窍数值
  const k=me.kai;
  const ks=$('#kaiScroll');
  if(ks)ks.style.setProperty('--kai-advance',
    Math.min((k.step||0)*(cfg&&cfg.kaiDotAdvancePerStep||0.12),cfg&&cfg.kaiDotAdvanceMax||6)+'px');
  $('#kaiRound').textContent=k.done?'三次已走完 · 请选一个天赋':`第 ${Math.min(k.round+1,3)} / 3 次`;
  $('#kaiStat').innerHTML=`当前 <b style="color:var(--gold);font-size:20px">${k.step}</b> 步 · ${k.holding?'按住前进中':'静止'} · `+
    `下一结算概率由服务端裁决<br>三次走完<b>只能选一个</b>，不提供重刷`;
  const box=$('#kaiResults');box.innerHTML='';
  for(let i=0;i<3;i++){const d=document.createElement('div');
    if(!k.results[i]){d.className='res empty';d.textContent='天赋 '+(i+1)+' · 未结算';}
    else{const r=k.results[i];d.className='res';
      d.innerHTML=`<div class="lb">天赋 ${i+1}</div><div class="g">${r.name}</div><div class="s">${r.steps} 步 · 元海 ${(r.sea*100).toFixed(1)}%</div>`;
      d.onclick=()=>{if(!k.done||k.picked>=0)return;send({type:'kaiqiao_pick',index:i});};}
    box.appendChild(d);}
  $('#hold').disabled=k.done;
}
const hold=$('#hold');
hold.addEventListener('pointerdown',e=>{e.preventDefault();send({type:'kaiqiao_hold',on:true});hold.classList.add('on');const ks=$('#kaiScroll');if(ks)ks.classList.add('moving');});
['pointerup','pointerleave','pointercancel'].forEach(x=>hold.addEventListener(x,e=>{e.preventDefault();send({type:'kaiqiao_hold',on:false});hold.classList.remove('on');const ks=$('#kaiScroll');if(ks)ks.classList.remove('moving');}));

function renderMap(){
  // 阶段1：恒以玩家所在地块为中心的视口切片，网格坐标是全局坐标
  const g=$('#mapGrid');g.innerHTML='';
  const vp=me.viewport||(E&&E.WORLD&&tile?E.viewportOf(tile.r,tile.c):null)||{r0:0,c0:0,grid:[]};
  // 阶段2a：地点元数据优先取服务端 cfg，兜底同源 engine.js（与 Q82 单一口径一致）
  const PI=(cfg&&cfg.places)||(E&&E.WORLD&&E.WORLD.PLACES)||{};
  $('#mapTitle').textContent=(me.regionFaction||'蛊仙传 · 野外')+' · 地 图（以玩家为中心）';
  // 阶段3a：按视口格数裁中心切片；App 注入 QM_VIEW_N=11，格子同步缩小，一屏显示完
  const N=(window.QM_VIEW_N||15), half=Math.floor(N/2);
  const _grid=vp.grid||[], _vr=vp.r0||0, _vc=vp.c0||0;
  const _cr=Math.floor(_grid.length/2), _cc=Math.floor((_grid[0]||[]).length/2);
  const _sr=Math.max(0,_cr-half), _sc=Math.max(0,_cc-half);
  const _rows=_grid.slice(_sr,_sr+N).map(row=>row.slice(_sc,_sc+N));
  _rows.forEach((row,ri)=>row.forEach((t,ci)=>{
    const r=_vr+_sr+ri,c=_vc+_sc+ci;
    const d=document.createElement('div');let cl='tile ';
    if(!t)cl+='blank';
    else if(t==='寨墙')cl+='wall';
    else if(t==='山岩')cl+='rock';
    else if(t==='草地')cl+='grass';
    else if(t==='竹林')cl+='danger';
    else if(t==='竹林深处')cl+='deep';
    else if(t==='路')cl+='road';
    else if(E&&E.WORLD&&E.WORLD.RIVER_NAMES&&E.WORLD.RIVER_NAMES.indexOf(t)>=0)cl+='river';
    else if(t==='桥')cl+='bridge';
    else if(t==='渡口')cl+='dock';
    else if(t==='浅滩')cl+='wade';
    else if((E&&E.placeInfo?E.placeInfo(t):null)||PI[t]){
      const PINFO=(E&&E.placeInfo?E.placeInfo(t):null)||PI[t];
      cl+=(E&&E.isDeepTile&&E.isDeepTile(t))?'deep'
        :(PINFO.类别==='寨内建筑'?'func'
        :(PINFO.类别==='禁地'?'deep':(PINFO.危险?'danger':'place')));}
    else if(/寨门|商铺|悬赏榜|演武广场|学堂|蛊室|酒肆|客栈|家主阁|瀑布|传承/.test(t))cl+='func';
    if(r===tile.r&&c===tile.c)cl+=' me';
    // 阶段2p：委托事件点（服务端刷在发榜寨内城空地，打赢那一场才算完成）
    const ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
    const onEv=!!(ev&&r===ev.r&&c===ev.c);
    if(onEv)cl+=' task-event';
    d.className=cl;d.textContent=onEv?'◆':(t||'·');
    d.title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'');
    const wadeOK=!!(t===E.WORLD.WADE&&E&&E.canWade&&E.canWade(me,r,c));
    if(t&&E&&E.passableWorldFor&&(E.passableWorldFor(me,r,c,wadeOK)||t===E.WORLD.WADE&&wadeOK))
      d.onclick=()=>send({type:'move_path',r,c});
    else if(t&&E&&E.passableWorld&&(E.passableWorld(r,c,wadeOK)||wadeOK))
      d.onclick=()=>toast('该层需身份 / 令牌，已被守卫拦下');
    g.appendChild(d);
  }));
}
function markColor(k){
  const C=(cfg&&cfg.markColors)||{'资源':'#e8c46a','危险':'#e0685f','任务':'#6fa8dc','其他':'#9aa39b'};
  return C[E&&E.markKindOf?E.markKindOf(k):k]||C['其他'];
}
function btn(txt,fn,dis){const b=document.createElement('button');b.className='mini';b.textContent=txt;b.disabled=!!dis;b.onclick=fn;return b;}
// ==================== 阶段2n：进入门槛面板（规则与判定均由同源 engine 提供） ====================
function gateMe(){return me||{};}
function gatePanelHtml(place,layer,p){
  if(!place||!E||!E.gateRuleOf)return '';
  const rule=E.gateRuleOf(place);if(!rule)return '';
  const g=E.gateCheck(place,layer,p);
  const L=(rule.层&&rule.层[Math.min(layer,rule.层.length-1)])||{};
  let h='<b>进入门槛 · '+place+'</b><br><span class="gh">'+g.层名+' ｜ '+(rule.档位||'')
    +(rule.占据?' ｜ 已被占据，非公共地点':'')+'</span><br>';
  const dims=[],pp=p||{},permits=pp.permits||[];
  if(g.cost||L.经济)dims.push('经济：'+(g.cost||L.经济||0)+' 元石 '+((pp.stones||0)>=(g.cost||L.经济||0)?'<span class="ok">✓</span>':'<span class="no">✗</span>'));
  if(L.令牌&&L.令牌.length)dims.push('身份：'+L.令牌.join('/')+(L.令牌.some(t=>permits.indexOf(t)>=0)?' <span class="ok">✓</span>':' <span class="no">✗ 硬门槛</span>'));
  if(L.资质&&L.资质.length)dims.push('资质：'+L.资质.join('/')+(L.资质.indexOf(pp.aptitudeTag||'')>=0?' <span class="ok">✓</span>':' <span class="no">✗</span>'));
  if(L.最低转数)dims.push('武力：建议 '+L.最低转数+' 转（当前 '+(pp.zhuan||0)+' 转）'+((pp.zhuan||0)>=L.最低转数?' <span class="ok">✓</span>':' <span class="no">提示</span>'));
  if(L.规则&&L.规则.length)dims.push('规则：'+L.规则.join(' / '));
  if(L.正道_only)dims.push('正魔：仅正道（'+(pp.dao==='魔道'?'<span class="no">魔道将被缉拿</span>':'<span class="ok">正道</span>')+'）');
  if(rule.门楣)dims.push('<span class="gh">'+rule.门楣+'</span>');
  h+=dims.join('<br>');
  if(g.文案)h+='<br><span class="gh">'+g.文案+'</span>';
  if(g.miss.length)h+='<br><span class="no">未满足：'+g.miss.join('；')+'</span>';
  if(g.hints.length)h+='<br><span class="gh">'+g.hints.join('；')+'</span>';
  if(g.passed)h+='<br><span class="ok">已通过该层（不再扣费）</span>';
  else h+='<br><button class="mini" id="gateApply"'+(g.ok?'':' disabled')+'>'
    +(g.ok?'申请进入'+(g.cost?'（-'+g.cost+' 元石）':''):'门槛未满足')+'</button>';
  return h;
}
function renderTilebar(){
  const t=tile.name;
  $('#tbName').textContent=t||'空白';
  const PI=(cfg&&cfg.places)||(E&&E.WORLD&&E.WORLD.PLACES)||{};
  const MP=(cfg&&cfg.mobPlaces)||{};
  const PZ=(cfg&&cfg.placeTileMap)||(E&&E.WORLD.PLACE_TILE_MAP)||{};
  const ER=(cfg&&cfg.encounterRates)||{normal:0.40,boss:0.15};
  $('#tbDesc').textContent=(E&&E.WORLD&&E.WORLD.RIVER_NAMES&&E.WORLD.RIVER_NAMES.indexOf(t)>=0)?'大江 '+t+'：不可移动、不可涉水，走桥或到渡口乘船过江'
    :(t==='桥')?'桥 · 横跨江面的木桥，可直接走过'
    :(t==='渡口')?'渡口 · 在此乘船直达对岸渡口（江面本身不可走）'
    :(t==='浅滩')?'浅滩 · 默认不可涉水，特殊情况（避水类蛊虫 / 服务端许可）才可放行'
    :(t==='寨墙')?'寨墙不可通行，只能走寨门'
    :(t==='山岩')?'山岩不可通行，绕开即可'
    :(t==='竹林')?'危险地格 · 全图按遭遇表裁决 · 普通野猪 '+Math.round((ER.bamboo&&ER.bamboo['竹林']||0.25)*100)+'%'
    :(t==='竹林深处')?'更危险 · 野猪 '+Math.round(ER.normal*100)+'% / 野猪王 '+Math.round(ER.boss*100)+'%'
    :(PI[t]&&PI[t].类别==='寨内建筑')?'寨内建筑（'+PI[t].归属山寨+'）· '+PI[t].说明+' · 功能挂起 · 寨内不刷怪'
    :(PZ[t]&&E.isDeepTile&&E.isDeepTile(t))?'深处高危 · 只有这里才可能遇到首领（'+Math.round(ER.boss*100)+'%）；野猪王仍只出竹林深处'
    :(MP[t])?(PI[t]?(PI[t].说明+' · '):'')+MP[t].档位+'历练点 · 边缘低危 · 普通 '+Math.round(ER.normal*100)+'%（首领只在深处）'
    :(MP[PZ[t]])?(PI[PZ[t]]?(PI[PZ[t]].说明+' · '):'')+MP[PZ[t]].档位+'历练点 · 边缘低危 · 普通 '+Math.round(ER.normal*100)+'%'
    :(PI[t]||PI[PZ[t]])?(PI[t]||PI[PZ[t]]).说明+' · 功能挂起'
    :'视野内点地块自动寻路（超范围不可选）';
  const p=$('#tbPeople');p.innerHTML='<span class="lb">本格：</span>';
  p.appendChild(btn('你',()=>toast('这是你自己')));
  const npc={'商铺':['商铺掌柜'],'悬赏榜':['悬赏执事'],'演武广场':['演武教头'],'学堂':['学堂先生'],
    '蛊室':['蛊师'],'酒肆':['酒保'],'客栈':['店小二'],'家主阁':['家主'],'寨门':['守门家老']}[t]||[];
  npc.forEach(n=>p.appendChild(btn(n,()=>toast(n+'：功能挂起'))));
  (tile.players||[]).forEach(q=>p.appendChild(btn('👤 '+q.nick,()=>send({type:'player_info',to:q.accountId}))));
  if(!(tile.players||[]).length){const s=document.createElement('span');s.className='lb';s.textContent='（无其他玩家）· 联机由服务端推送';p.appendChild(s);}
  const a=$('#tbActs');a.innerHTML='';
  if(t==='商铺')a.appendChild(btn('商铺（兽骨 / 兽肉）',()=>openShop('buy')));
  if(t==='酒肆')a.appendChild(btn('酒肆（买青竹酒）',()=>openShop('buy',true)));
  if(t==='酒肆'){a.appendChild(btn('接隐藏悬赏',()=>send({type:'hidden_task'})));
    a.appendChild(btn('杀招面板',u2KillOpen));}
  if(t==='客栈'){a.appendChild(btn('打听消息',()=>send({type:'inn_news'})));a.appendChild(btn('休息回血',()=>send({type:'inn_rest'})));}
  if(t==='悬赏榜'){a.appendChild(btn('悬赏榜',openBounty));a.appendChild(btn('功绩商店',openMerit));}
  // 阶段2p：站在委托事件空地上才能触发那一场战斗
  const ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
  if(ev&&tile.r===ev.r&&tile.c===ev.c)
    a.appendChild(btn('触发委托事件 · '+me.task.name,()=>send({type:'task_event_start'})));
  if(t==='学堂')a.appendChild(btn('翻阅图鉴（蛊虫 / 材料 / 机制）',openCodex));
  if(t==='家主阁')a.appendChild(btn('领取族俸',()=>send({type:'clan_stipend'})));
  if(t==='演武广场')a.appendChild(btn('进入闯关',()=>send({type:'battle_start',kind:'arena'})));
  if(t==='蛊室')a.appendChild(btn('查看蛊虫袋',()=>modal('蛊虫袋',(me.bag||[]).join('、')||'空')));
  if(t==='渡口'&&E&&E.ferryOf){
    const _f=E.ferryOf(tile.r,tile.c);
    if(_f)a.appendChild(btn('乘船过江 → 对岸 r'+_f.to[0]+'c'+_f.to[1],()=>send({type:'ferry_cross'})));
  }
  if(t==='寨门')a.appendChild(btn('出寨窜门',()=>send({type:'leave_village'}),me.zhuan<2));
  if(['后山瀑布','花酒传承'].includes(t))a.appendChild(btn('（功能挂起）',()=>toast('瀑布与花酒传承先不确定')));
  // 阶段2n：门槛面板
  const gp=(E&&E.gatePlaceOf)?E.gatePlaceOf(tile.r,tile.c):null,gb=$('#tbGate');
  if(gb){if(!gp){gb.innerHTML='';}
    else{const gl=E.gateLayerAt(gp,tile.r,tile.c);
      gb.innerHTML=gatePanelHtml(gp,gl,gateMe());
      const bt=document.getElementById('gateApply');
      if(bt)bt.onclick=()=>send({type:'gate_enter',place:gp,layer:gl});}}
}

// ---- 商铺 / 背包 ----
function shopItemInfo(n){
  const f=(cfg&&cfg.shopItems&&cfg.shopItems[n])||null;
  return {buy:f?f.买价:10,sell:f?f.卖价:5,
    info:f?f.介绍:({'兽骨':'野兽骨骼，炼器辅材。','兽肉':'兽肉干粮。','青竹酒':'饮用后伤害+5%、战斗速度−5，持续1游戏天。'}[n]||'物品'),
    cat:f?f.分类:(n==='兽骨'?'材料':'食物')};
}
function allItems(includeZero){
  const arr=[];
  for(const [n,k] of Object.entries(me.inventory||{})){
    if(!includeZero&&k<=0)continue;
    const f=shopItemInfo(n);
    arr.push({name:n,num:k,buy:f.buy,sell:f.sell,info:f.info,cat:f.cat,
      drink:n==='青竹酒',wineOnly:n==='青竹酒'});
  }
  (me.bag||[]).forEach(n=>arr.push({name:n,num:1,buy:null,sell:(cfg.columnsGuSell[1]||10),info:'蛊虫 · 可以出售',cat:'蛊虫',gu:true}));
  // 阶段2r / A13：背包容纳蛊虫（待收入空窍）
  for(const [n,k] of Object.entries(me.guStock||{})){
    if(k<=0)continue;
    arr.push({name:n,num:k,buy:null,sell:(cfg.columnsGuSell[1]||10),
      info:'待收入空窍 · 背包容纳蛊虫',cat:'蛊虫',gu:true,claim:true});
  }
  return arr;
}
function openShop(mode,wineOnly){
  // 阶段2r / A08：购买列表来自服务端下发的常驻商铺表（基础材料 43 项），首领材料不进商店
  const fixed=Object.entries((cfg&&cfg.shopItems)||{}).map(([n,f])=>({
    name:n,num:1,buy:f.买价,sell:f.卖价,info:f.介绍,cat:f.分类,
    drink:n==='青竹酒',wineOnly:!!f.仅酒肆}));
  const list=wineOnly?fixed.filter(x=>x.name==='青竹酒')
    :(mode==='buy'?fixed.filter(x=>!x.wineOnly):allItems(false));
  let h='<div class="kv">元石 <b>'+me.stones+'</b>　'+
    (mode==='buy'?'购买列表 · 基础材料常驻、暂不设限购 · 首领材料不进商店':'出售列表（数量为 0 不显示 · 蛊可以出售)')+'</div>';
  h+='<div style="margin:8px 0"><button class="mini" id="mBuy">购买</button><button class="mini" id="mSell">出售</button></div>';
  list.forEach(it=>{h+=`<div class="irow"><div class="n">${it.name}${mode==='sell'?' ×'+it.num:''}</div><div class="d">${it.info}</div>`+
    `<div class="p">${mode==='buy'?it.buy:it.sell} 元石<div style="margin-top:3px"><button class="mini" data-n="${it.name}" data-m="${mode}">${mode==='buy'?'购买':'出售'}</button></div>`+
    (it.drink&&mode==='buy'?`<div style="margin-top:3px"><button class="mini" data-drink="1">饮用</button></div>`:'')+`</div></div>`;});
  modal(wineOnly?'酒 肆 · 青 竹 酒':'商 铺',h);
  $('#mBuy').onclick=()=>openShop('buy',wineOnly);$('#mSell').onclick=()=>openShop('sell',wineOnly);
  $('#mBody').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{
    send({type:'shop_trade',mode:b.dataset.m,item:b.dataset.n,qty:1});closeModal();});
  $('#mBody').querySelectorAll('[data-drink]').forEach(b=>b.onclick=()=>{send({type:'drink'});closeModal();});
}
$('#btnBag').onclick=()=>{
  const list=allItems(false);
  let h='<div class="kv">分类：全部 / 材料 / 食物 / 蛊虫 / 配方 · <b>数量为 0 不显示</b></div>';
  if(!list.length)h+='<div class="kv">背包为空</div>';
  list.forEach(it=>{h+=`<div class="irow"><div class="n" ${it.gu?'data-gu="'+it.name+'" style="cursor:pointer"':''}>${it.name} ×${it.num}</div><div class="d">${it.cat} · ${it.info}</div>`+
    `<div class="p">${it.claim?'<button class="mini" data-claim="'+it.name+'">收入空窍</button>':''}`+
    `${it.drink?'<button class="mini" data-drink="1">饮用</button>':''}</div></div>`;});
  // 阶段2r / B17：炼化中
  const rf=me.refining||[];
  if(rf.length)h+='<div class="tnote"><b>历史炼化队列 '+rf.length+' 只</b>：'+
    rf.map(x=>x.name+' 剩 '+Math.max(0,x.untilDays-(world?world.days:0)).toFixed(1)+' 天').join('、')+'</div>';
  if(me.guRefine)h+='<div class="tnote"><b>炼化中：'+me.guRefine.name+'</b>（1 游戏日，期间不能进行任何操作）</div>';
  if(me.benming)h+='<div class="tnote">本命蛊：<b>'+me.benming+'</b>（不可随意替换，对战斗无影响）</div>';
  const rj=me.refineJobs||[];
  if(rj.length)h+='<div class="tnote"><b>合炼中 '+rj.length+' 项</b>：'+
    rj.map(x=>x.名称+' 剩 '+Math.max(0,x.untilDays-(world?world.days:0)).toFixed(1)+' 天（成功率 '+Math.round(x.率*100)+'%）').join('；')+'</div>';
  const adv=me.adventure||{};
  h+='<div class="tnote">冒险层：赶路 +'+(adv.moveBonus||0)+' 格 · 直达 '+(adv.canDirect?'有':'无')+
    ' · 传信 '+(adv.canChat?'有':'无')+' · 炼蛊 '+(adv.refineBoost?'有':'无')+
    ' · 延寿 '+(adv.lifeBonusDays||0)+' 天 · 储物不做</div>';
  h+='<button class="mini" id="bagFriends" style="margin-top:8px">好友 / 私聊</button>';
  modal('背 包',h);
  $('#mBody').querySelectorAll('[data-gu]').forEach(b=>b.onclick=()=>showGuIntro(b.getAttribute('data-gu')));
  $('#mBody').querySelectorAll('[data-drink]').forEach(b=>b.onclick=()=>{send({type:'drink'});closeModal();});
  $('#mBody').querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{
    send({type:'gu_claim',name:b.getAttribute('data-claim')});closeModal();});
  const bf=$('#bagFriends');if(bf)bf.onclick=()=>openFriends();
};

// ---- 第十三轮：空窍面板（放大的元海 + 横排加号槽格） ----
function renderQiaoPanel(){
  if(!me)return toast('未连接');
  const eq=me.equipped||[],cap=me.qiaoSlots||3;
  const rows=Math.max(2,Math.ceil(Math.min(eq.length+1,cap)/5));
  let h='<div style="display:flex;gap:12px;align-items:flex-start">'+
    '<div style="flex:1;min-width:0">'+
    '<div class="qiao qiao-big"><div class="qiao-sea" id="qiaoSeaBig" style="height:'+
    (me.seaRatio*100).toFixed(2)+'%"><div class="qiao-wave"></div></div><div class="qiao-text">空窍</div></div>';
  h+='<div class="qiao-cap">元海 '+(me.seaRatio*100).toFixed(1)+'% · 已放入 '+eq.length+'/'+cap+' 只</div>';
  h+='<div class="note">横排每排最多 5 个加号，先显示两排；只有当前格显示加号，放入后下一格才出现。'+
    (rows>2?'两排已满，开启第三横排。':'')+' 只有放入这里的蛊虫才可在战斗时使用、效果才生效。</div>';
  h+='<div class="slot-grid">';
  for(let i=0;i<rows*5;i++){
    if(i<eq.length)h+=`<div class="slot filled">${eq[i]===me.benming?'<span class="bm-badge">本命</span>':''}${window.qm3hKmBadge?window.qm3hKmBadge(eq[i]):''}<span>${eq[i]}</span><button class="mini" data-unequip="${i}">卸下</button></div>`;
    else if(i===eq.length&&eq.length<cap)h+=`<div class="slot plus" data-plus="1">＋</div>`;
    else h+='<div class="slot">·</div>';
  }
  h+='</div></div>'+   /* 左侧内容结束 */
    '<div style="width:96px;flex:none;display:flex;flex-direction:column;gap:10px;padding-top:6px">'+
      '<button class="mini" id="u2Kill">杀 招</button>'+
      '<span class="tnote" style="font-size:10px">杀招放在空窍右侧空处</span></div></div>';
  modal('空 窍 面 板',h);
  const _kr=$('#mBody').querySelector('#u2Kill');
  if(_kr)_kr.onclick=()=>{closeModal();u2KillOpen();};
  // 阶段3a：主动转世按钮已删除，寿元已尽的强制转世仍保留
  $('#mBody').querySelectorAll('[data-plus]').forEach(b=>b.onclick=openBagPick);
  $('#mBody').querySelectorAll('[data-unequip]').forEach(b=>b.onclick=()=>{
    const next=(me.equipped||[]).slice();next.splice(+b.dataset.unequip,1);
    qiaoReopen=true;send({type:'equip_set',equipped:next});});
}
function openBagPick(){
  const used=me.equipped||[],refined=me.refinedGu||[];
  const list=(me.bag||[]).filter(n=>!used.includes(n)&&refined.includes(n));
  let h='<div class="kv">只有<b>已炼化</b>的蛊才能装入空窍；未炼化的请先在背包里点开它炼化。</div>';
  if(!list.length)h+='<div class="kv">背包里没有可放入的蛊虫</div>';
  list.forEach(n=>{h+=`<div class="irow"><div class="n">${n}</div><div class="d">蛊虫 · 放入后战斗可用</div>`+
    `<div class="p"><button class="mini" data-equip="${n}">放入</button></div></div>`;});
  h+='<button class="mini" id="bagBack" style="margin-top:8px">返回空窍面板</button>';
  modal('背 包 · 选择蛊虫放入空窍',h);
  $('#mBody').querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{
    const next=(me.equipped||[]).concat([b.dataset.equip]);
    qiaoReopen=true;send({type:'equip_set',equipped:next});closeModal();});
  $('#bagBack').onclick=()=>renderQiaoPanel();
}
function showSparOffer(m){
  modal('切 磋 请 求 · '+m.from_nick,
    `<div class="kv">来自 <b>${m.from_nick}</b><br>接受后进入切磋战斗，由服务端按实际战斗结果裁定；不扣血 / 元石，不给经验。</div>`+
    '<button class="btn" id="spYes" style="margin-top:10px">接 受 切 磋</button>'+
    '<button class="mini" id="spNo" style="margin-top:8px">拒绝</button>');
  $('#spYes').onclick=()=>{send({type:'spar_accept',spar_id:m.spar_id});closeModal();};
  $('#spNo').onclick=()=>{send({type:'spar_decline',spar_id:m.spar_id});closeModal();};
}
// 阶段1c：与本地同步——cfg 到达后仍持续套用服务端下发的开窍数值
function applyKaiCfg(){
  const el=$('#kaiScroll');if(!el)return;
  const dot=cfg&&cfg.kaiDotSize||(E&&E.CFG?E.CFG.KAI_DOT_SIZE:14);
  const r=cfg&&cfg.kaiVisionRange||(E&&E.CFG?E.CFG.KAI_VISION_RANGE:120);
  const a=cfg&&cfg.kaiVisionAngle||(E&&E.CFG?E.CFG.KAI_VISION_ANGLE:90);
  el.style.setProperty('--kai-dot',dot+'px');
  el.style.setProperty('--kai-vision',r+'px');
  el.style.setProperty('--kai-vision-w',(2*r*Math.tan(a*Math.PI/360))+'px');
  el.style.setProperty('--kai-dot-y','46px');
}
applyKaiCfg();
// 阶段1c：微粒汇聚——每个微粒以「大光点」为终点，从画面各处飞入
function seedKaiMotes(layer,box){
  if(!layer)return;
  const w=(box&&box.clientWidth)||560,h=(box&&box.clientHeight)||220;
  layer.innerHTML='';
  for(let i=0;i<24;i++){
    const m=document.createElement('i');m.className='kai-mote';
    m.style.setProperty('--mdx',((Math.random()-.5)*w*1.05).toFixed(1)+'px');
    m.style.setProperty('--mdy',(-Math.random()*h*.92+Math.random()*h*.22).toFixed(1)+'px');
    m.style.setProperty('--msz',(1.2+Math.random()*2).toFixed(1)+'px');
    m.style.setProperty('--mdur',(2.2+Math.random()*2.2).toFixed(2)+'s');
    m.style.setProperty('--mfast',(1.1+Math.random()*1.1).toFixed(2)+'s');
    m.style.setProperty('--mdelay',(-Math.random()*4).toFixed(2)+'s');
    layer.appendChild(m);
  }
}

seedKaiMotes($('#kaiMotes'),$('#kaiScroll'));
// 阶段1c：与单机同构的 rAF 动画循环（按住时场景流动、光点/视线/暗层同步前移）
let kaiLast=performance.now(),kaiAnim=0;
function kaiFrame(now){
  const dt=Math.min(.05,(now-kaiLast)/1000);kaiLast=now;
  const el=$('#kaiScroll'),k=me&&me.kai;
  if(el){
    const moving=!!(k&&k.holding&&!k.done);
    if(moving){
      kaiAnim+=dt*140;
      el.classList.add('moving');
      el.style.setProperty('--kai-advance',
        Math.min((k.step||0)*(cfg&&cfg.kaiDotAdvancePerStep||0.12),cfg&&cfg.kaiDotAdvanceMax||6)+'px');
      const far=$('#kaiFar'),fl=$('#kaiFlowers'),wa=$('#kaiWater');
      if(far)far.style.backgroundPosition='0 '+(kaiAnim*.25)+'px';
      if(fl)fl.style.backgroundPosition='0 '+(-kaiAnim)+'px';
      if(wa)wa.style.transform='translateY('+(kaiAnim*.4%60)+'px)';
      const st=$('#kaiState');if(st)st.textContent='前进中';
    }else{
      el.classList.remove('moving');
      const st=$('#kaiState');if(st)st.textContent='静止';
    }
  }
  requestAnimationFrame(kaiFrame);
}
requestAnimationFrame(kaiFrame);
$('#qiaoBtn').onclick=()=>renderQiaoPanel();
$('#btnLevel').onclick=()=>send({type:'level_up'});

// ---- 第十四轮：点其他玩家先进人物面板，再选发起交易 / 发起切磋 ----
function showPlayerPanel(m){
  // Q109：不列蛊名、不显示具体数值，只显示转数与阶数
  let h='<div class="kv">'+m.nick+'　·　'+m.gender+'　·　'+m.village+'<br>'+
    '境界 <b>'+m.realm+'</b>（'+m.zhuan+' 转 · 第 '+m.xiao+' 阶）　同格 '+m.tile+'</div>';
  h+='<div style="margin-top:12px"><button class="btn" id="ppTrade">发 起 交 易</button> '+
     '<button class="btn" id="ppSpar">发 起 切 磋</button> '+
     (m.isFriend?'<button class="btn" id="ppChat">私 聊</button>':'<button class="btn" id="ppFriend">加 好 友</button>')+
      ' <button class="btn" id="ppTeam">发 起 组 队</button> <button class="btn" id="ppKill">杀 招</button></div>';
  h+='<div class="tnote">切磋会进入实际战斗，以战斗结果为准；暂时不给奖励。</div>';
  modal('玩 家 面 板 · '+m.nick,h);
  $('#ppTrade').onclick=()=>{closeModal();showTradeTo({accountId:m.accountId,nick:m.nick,realm:m.realm,tile:m.tile});};
  $('#ppSpar').onclick=()=>{closeModal();send({type:'spar_offer',to:m.accountId});};
  const pf=$('#ppFriend');if(pf)pf.onclick=()=>{send({type:'friend_add',to:m.accountId});closeModal();};
  const pc=$('#ppChat');if(pc)pc.onclick=()=>openFriends(m.accountId,m.nick);
  const ppt=$('#ppTeam');if(ppt)ppt.onclick=()=>{closeModal();u2TeamOpen(m.accountId);};
  const ppk=$('#ppKill');if(ppk)ppk.onclick=()=>{closeModal();u2KillOpen();};
}
// ===== 阶段2r / D11：好友私聊 =====
function openFriends(focusId,focusNick){
  const fs=me.friends||[],inbox=me.chatInbox||[];
  let h='<div class="kv">好友 <b>'+fs.length+'</b> 位 · 好友私聊不限距离 · 陌生人需同格'+
    ((me.adventure&&(me.adventure.canChat||me.adventure.canDirect))?'（传信 / 直达蛊可跨距离）':'（好友不限距离 · 陌生人需同格）')+'</div>';
  if(inbox.length)h+='<div class="kv" style="color:var(--gold)">离线留言 '+
    inbox.map(x=>'【'+x.from_nick+'】'+x.text).join('　')+'</div>';
  if(!fs.length)h+='<div class="kv">还没有好友 · 点击其他玩家面板加好友</div>';
  fs.forEach(f=>{h+='<div class="irow"><div class="n">'+(f===focusId?focusNick||f:f)+'</div>'+
    '<div class="d">好友 · '+(f===focusId?'当前选中':'可私聊')+'</div>'+
    '<div class="p"><input id="fc_'+f+'" style="width:120px" placeholder="消息">'+
    '<button class="mini" data-chat="'+f+'">发送</button></div></div>';});
  /* 3m：私聊消息只进聊天面板，不再混进悬赏/系统日志 */
  h+='<button class="mini" id="frRead" style="margin-top:8px">清空离线留言</button>';
  modal('好 友 / 私 聊',h);
  $('#mBody').querySelectorAll('[data-chat]').forEach(b=>b.onclick=()=>{
    const f=b.getAttribute('data-chat'),inp=$('#fc_'+f);
    send({type:'chat',to:f,text:inp?inp.value:''});closeModal();});
  const rr=$('#frRead');if(rr)rr.onclick=()=>{send({type:'chat_read'});closeModal();};
}
// ---- 第十四轮：切磋战斗（复用战斗覆盖层，双方真打一场） ----
function renderSpar(){
  const s=me.spar,fc=$('#fightCard');
  fc.style.display='block';fc.classList.add('on');
  if(!s)return;
  const u0=s.units[0],u1=s.units[1];
  $('#fightStat').innerHTML='切 磋 · '+s.nickA+' vs '+s.nickB+
    '<br>你 '+Math.round(u0.hp)+'/'+u0.max+' 血 · 真元 '+s.zhenyuan+'/'+s.zhenyuanMax+
    '　|　对方 '+Math.round(u1.hp)+'/'+u1.max+' 血'+
    '<br><span class="lb">'+(s.logs||[]).slice(-3).join(' / ')+'</span>'+
    ' <button class="mini" id="sparGiveUp">认 输</button>';
  const gu0=$('#sparGiveUp');if(gu0)gu0.onclick=()=>send({type:'spar_surrender',spar_id:s.spar_id});
  const tr=$('#track');tr.innerHTML='';
  s.units.forEach((u,i)=>{
    const lane=document.createElement('div');lane.className='lane';lane.style.top=(8+i*30)+'px';
    lane.innerHTML='<span class="who">'+u.name+' · 速度'+u.speed+'</span>';
    const t=document.createElement('div');t.className='token';
    t.style.borderColor=i?'var(--red)':'var(--gold)';
    t.style.left=(6+(s.progress[u.id]||0))+'px';t.textContent=i?'敌':'我';
    lane.appendChild(t);tr.appendChild(lane);});
  const a=$('#actPanel');
  if(s.waiting!==s.you){
    ACT.wasWaiting=false;a.removeAttribute('data-act');
    a.innerHTML='<div class="lb">等待对方行动…（切磋以实际结果为准，无奖励）</div>';return;}
  // 阶段2o：切磋同口径，选择态同样跨快照保持
  const mode='spar:'+(s.spar_id||'x'),round=actRound(mode,true),key=mode+':'+round;
  const gu=(me.equipped||[]).filter(n=>(cfg.guSkills||[]).includes(n)&&E.canCastGu(n,me.zhuan));
  const locked=(me.equipped||[]).filter(n=>(cfg.guSkills||[]).includes(n)&&!E.canCastGu(n,me.zhuan));
  if(a.getAttribute('data-act')!==key||!$('#goBtn')){
    actPanelBuild(mode,round,{gu:gu,locked:locked,
      title:'轮到你行动 · 切磋（<b>一次只能释放 1 只蛊虫或 1 个杀招</b>）',
      go:(seq,attack,rest,km)=>send({type:'spar_action',spar_id:s.spar_id,seq:seq,attack:attack,rest:rest,killmove:km||null})});}
  actSync();
}

// ---- 悬赏 / 功绩商店 ----
// ===== 阶段2p：悬赏榜（任务池按发榜寨 + 游戏月刷新；接取后寨内空地刷委托事件） =====
function openBounty(){
  const B=window.QM3L_BOARD_OVERRIDE||board||{items:[],refresh:'',faction:'',total:0,items:[]}, T=me.task;
  const z=Number(B.转数档||(me&&me.zhuan)||1), items=B.items||[];
  let h='<div class="b3l-head">'+esc2f(z)+' 转榜 · '+esc2f(B.faction||world.currentFaction||'')+
    ' · 本月 '+items.length+' 张（第二辑按转数分辑 '+(B.第二辑数||0)+
    ' / 第一辑 '+(B.第一辑数||0)+'）· 库内共 '+(B.total||0)+' 张</div>';
  h+='<div class="tnote" style="margin-top:0">'+esc2f(B.refresh||'榜上换了新纸，浆糊还没干。')+'</div>';
  if(T){
    h+='<div class="b3l-own">'+esc2f(T.faction)+' 发榜 · <b>'+esc2f(T.name)+'</b> · 剩余 '+
      Number(T.remain).toFixed(1)+' 游戏天 · '+(T.done?'已完成，待提交':'进行中')+
      (T.辑==='第二辑'?('　'+esc2f(T.难度档||'')+' / '+esc2f(T.转数档||'')+' 转榜'):'')+
      (T.提交物&&T.提交物.length?('<br>提交物：'+T.提交物.map(x=>esc2f(x.名称)+'×'+x.数量+
        (x.需已炼化?'(已炼化)':'')).join('、')):'')+
      (T.reward?('<br>奖励：元石 <b>'+esc2f(T.reward.元石)+'</b>'+
        (T.reward.配方?' · 配方 '+esc2f(T.reward.配方):'')):'')+
      (T.event?('<br>委托事件：寨内空地 r'+T.event.r+'c'+T.event.c+'（'+esc2f(T.event.tile)+'）· '+
        (T.event.done?'已打完':'走过去触发战斗，打赢就算完成，回来交差')):'')+'</div>';
  }
  if(T&&T.done){
    h+='<div class="kv" style="color:#a8c9b2">'+esc2f(T.完成文本||'辛苦。')+'</div>';
    h+='<button class="btn" id="bSubmit" style="margin-top:8px">提交并领取奖励</button>';
  }
  if(!T){
    h+='<div class="b3l-grid">';
    items.forEach(x=>{
      const is2=x.辑==='第二辑';
      let badge='<span class="b3l-badge'+(is2?' z2':'')+'">'+esc2f(is2?'第二辑':'第一辑')+'</span>';
      if(is2)badge+='<span class="b3l-badge'+(x.难度档==='D4'?' d4':(x.难度档==='D3'?' d3':''))+'">'+
        esc2f(x.难度档||'')+'</span>';
      h+='<div class="bcard b3l-card'+(is2?' b3l-new':'')+'">';
      h+='<div class="n">'+badge+esc2f(x.委托名)+'</div>';
      h+='<div class="d">'+esc2f(x.发布人)+' · '+esc2f(x.地点)+'</div>';
      h+='<div class="d">目标：'+esc2f(x.目标)+'</div>';
      h+='<div class="b3l-txt">'+esc2f(x.委托文本)+'</div>';
      if(is2){
        h+='<div class="d">完成：'+esc2f(x.完成条件)+' ｜ 适合 '+esc2f(x.适合)+'</div>';
        if(x.提交物&&x.提交物.length)
          h+='<div class="d">提交：'+x.提交物.map(y=>esc2f(y.名称)+'×'+y.数量+
            (y.需已炼化?'(炼化)':'')).join('、')+'</div>';
        h+='<div class="b3l-reward">奖励 元石 <b>'+esc2f(x.奖励元石)+'</b>'+
          (x.奖励材料&&x.奖励材料.length?' ＋ '+x.奖励材料.map(y=>esc2f(y.名称)+'×'+y.数量).join('＋'):'')+
          (x.奖励配方?' ＋ 配方 <b>'+esc2f(x.奖励配方)+'</b>（仅解锁）':'')+'</div>';
        if(x.可轮换)h+='<div class="d">可轮换：'+esc2f(x.可轮换)+'</div>';
        if(x.难度依据)h+='<div class="d" style="color:#6f7c74">'+esc2f(x.难度依据)+'</div>';
      }else{
        h+='<div class="d" style="color:#7d8880">适合 '+esc2f(x.适合)+' ｜ '+esc2f(x.合理化)+
          ' ｜ 战斗 '+esc2f(x.战斗怪)+'</div>';
      }
      h+='<div class="p"><button class="mini" data-tid="'+esc2f(x.id)+'">揭榜接取</button></div></div>';
    });
    h+='</div>';
    if(!items.length)h+='<div class="kv">榜空了。执事说：这月的活都接走了，下月五号再来。</div>';
  }
  h+='<div class="tnote">打赢只算完成，回发榜寨悬赏榜提交才发奖（三寨联署任务任一寨均收）；'+
     '超时扣奖励；古月领的不能在白家提交。第二辑按玩家转数挂摞，提交物需备齐、蛊须已炼化；'+
     '配方奖励只解锁不直接发蛊。委托战斗统一刷一场，不做夜晚 / 组队 / 采集小游戏判定。</div>';
  modal('悬 赏 榜',h);
  $('#mBody').querySelectorAll('[data-tid]').forEach(b=>b.onclick=()=>{
    send({type:'accept_task',task_id:b.getAttribute('data-tid')});closeModal();});
  const bs=$('#bSubmit');if(bs)bs.onclick=()=>{send({type:'submit_task'});closeModal();};
}
function openMerit(){
  let h='<div class="kv">当前寨（'+(world.currentFaction||me.village)+'）功绩 <b>'+(world.currentMerit??me.merit)+
    '</b> · 本寨功绩 '+me.merit+' · 每游戏月 5 号刷新 · 10 元石值 = 4 功绩</div>';
  h+='<table style="width:100%;font-size:11px;border-collapse:collapse"><tr><th>蛊</th><th>转</th><th>流派</th><th>功绩价</th><th></th></tr>';
  (world.shops||[]).forEach((it,i)=>{
    const price=Math.ceil((cfg.columnsGuSell[it.转数]||10)*cfg.meritRate);
    h+=`<tr><td>${it.名称}</td><td>${it.转数}转</td><td>${it.流派||'待校订'}</td><td><b>${price}</b></td>`+
       `<td><button class="mini" data-i="${i}" ${it.售罄?'disabled':''}>${it.售罄?'已兑':'兑换'}</button></td></tr>`;});
  h+='</table>';modal('功 绩 商 店',h);
  $('#mBody').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{send({type:'redeem_merit',index:+b.dataset.i});closeModal();});
};

// ---- 图鉴：蛊虫 / 材料 / 机制 三标签，服务端筛选排序后下发 ----
$('#btnCodex').onclick=openCodex;
function openCodex(){
  const kinds=(cfg.codexKinds||['蛊虫','材料','机制']);
  const isGu=codexKind==='蛊虫',isMat=codexKind==='材料';
  let h='<div class="cx-top"><div class="tabs" id="cxTabs">'+kinds.map(k=>
    `<button data-k="${k}" class="${codexKind===k?'on':''}">${k} 图 鉴</button>`).join('')+'</div>'+
    '<div class="cx-search" id="cxSearchWrap"><span class="lb">检索</span>'+
    '<input id="cxQ" type="text" autocomplete="off" placeholder="'+
    (isGu?'检索蛊虫：名称 / 描述 / 流派':(isMat?'检索材料：名称 / 作用说明':''))+'"></div></div>';
  h+='<div class="filters" id="cxFilters"></div><div class="kv" id="cxStat">载入中…</div><div id="codexGrid"></div>';
  modal('图 鉴',h);
  $('#modal').classList.add('qm-codex');   /* 3m：图鉴全屏 */
  $('#mBody').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
    codexKind=b.dataset.k;openCodex();});
  renderCodexFilters();bindCxSearch();askCodex();
}
/* 3k：检索框固定在页签行右侧；蛊虫 / 材料各存一份关键词，机制栏隐藏 */
function bindCxSearch(){
  const wrap=$('#cxSearchWrap'),q=$('#cxQ');
  if(!wrap||!q)return;
  if(codexKind==='机制'){wrap.style.display='none';return;}
  wrap.style.display='';
  q.value=codexKind==='蛊虫'?codexQGu:codexQ;
  q.oninput=e=>{const v=e.target.value;
    if(codexKind==='蛊虫')codexQGu=v;else codexQ=v;
    askCodex();};
}
function renderCodexFilters(){
  const box=$('#cxFilters');if(!box)return;
  if(codexKind==='机制'){box.innerHTML='';box.style.display='none';return;}
  box.style.display='';
  if(codexKind==='蛊虫'){
    const sc=me.codexSchools||cfg.schools||[];
    box.innerHTML='<div class="grp"><span class="lb">转数：</span>'+
      [1,2,3,4,5].map(z=>`<label><input type="checkbox" data-z="${z}" ${codexSel.zhuan.includes(z)?'checked':''}> ${z}转</label>`).join('')+'</div>'+
      '<div class="grp"><span class="lb">流派：</span>'+sc.map(s=>
        `<label><input type="checkbox" data-s="${s}" ${codexSel.schools.includes(s)?'checked':''}> ${s}</label>`).join('')+'</div>';
    box.querySelectorAll('[data-z]').forEach(b=>b.onchange=e=>{const z=+e.target.dataset.z;
      codexSel.zhuan=e.target.checked?[...new Set([...codexSel.zhuan,z])]:codexSel.zhuan.filter(x=>x!==z);askCodex();});
    box.querySelectorAll('[data-s]').forEach(b=>b.onchange=e=>{const s=e.target.dataset.s;
      codexSel.schools=e.target.checked?[...new Set([...codexSel.schools,s])]:codexSel.schools.filter(x=>x!==s);askCodex();});
  }else if(codexKind==='材料'){
    const cats=cfg.matCats||[];
    /* 3k：检索框已移到页签行右侧（bindCxSearch），此处只留分类 */
    box.innerHTML='<div class="grp"><span class="lb">分类：</span>'+cats.map(c=>
      `<label><input type="checkbox" data-c="${c}" ${codexCats.includes(c)?'checked':''}> ${c}</label>`).join('')+'</div>';
    box.querySelectorAll('[data-c]').forEach(b=>b.onchange=e=>{const c=e.target.dataset.c;
      codexCats=e.target.checked?[...new Set([...codexCats,c])]:codexCats.filter(x=>x!==c);askCodex();});
  }
}
function askCodex(){ send({type:'codex_query',kind:codexKind,zhuan:codexSel.zhuan,
  schools:codexSel.schools,cats:codexCats,q:codexKind==='蛊虫'?codexQGu:codexQ}); }
function renderCodex(m){
  if(!$('#modal').classList.contains('on'))return;
  const st=$('#cxStat');if(st){
    if(m.kind==='材料')st.innerHTML=`收录 <b>${m.total}</b> 条 · 分类 <b>${(m.cats||[]).length}</b> 类 · 筛出 <b>${m.count}</b> 条 · 每排 <b>${m.columns}</b> 种`;
    else if(m.kind==='机制'){const S=(m.mech&&m.mech.统计)||{};
      st.innerHTML='落地台账 '+(m.mech&&m.mech.版本||'2o')+' · 战斗表 <b>'+(S.战斗表条目||0)+
        '</b> 条 / effects <b>'+(S.effects||0)+'</b> · 机制陈述空壳 <b>'+(S.机制陈述空壳||0)+
        '</b> 条 · 月相八相已接入（2r，仅带月相词条蛊）';}
    else st.innerHTML=`从上到下从一转开始 · 每排 <b>${m.columns}</b> 种，列不限 · 全库 <b>${m.total}</b> 条，筛出 <b>${m.count}</b> 条（组内 OR / 组间 AND）· 勾选 4/5 转查本轮收录的 318 条`;}
  const box=$('#codexGrid');if(!box)return;
  box.style.gridTemplateColumns=`repeat(${m.columns},1fr)`;box.innerHTML='';
  if(m.kind==='机制'){
    box.style.gridTemplateColumns='1fr';box.innerHTML=renderMechTable(m.mech);return;}
  if(m.kind==='材料'){
    (m.items||[]).forEach(x=>{const d=document.createElement('div');d.className='mcard';
      d.innerHTML=`<b>${x.名称}</b><span class="cat${x.仙材?' fairy':''}">${x.分类}${x.仙材?' · 仙材':''}</span>`+
        `<div class="hit">次数 ${x.出现次数==null?'—':x.出现次数} · ${x.求证}</div><div class="d">${x.作用说明}</div>`;
      d.title=x.名称+'｜'+x.分类+'｜'+(x.作用说明||'');
     d.onclick=()=>openCxDetail('材料',x);box.appendChild(d);});
    // 阶段2t：新增材料 21 条并列展示（服务端 codex 随包下发，不动原 90 条口径）
    (m.新增材料||[]).forEach(x=>{const d=document.createElement('div');d.className='mcard';
      d.innerHTML=`<b>${x.名称}</b><span class="cat">2t 新增</span>`+
        `<div class="hit">${x.强度档||''} · 挂点 ${x.挂点?x.挂点.length:0} 处</div><div class="d">${x.作用说明}</div>`;
      d.title=x.名称+'｜'+(x.作用说明||'');
      d.onclick=()=>openCxDetail('材料',x);box.appendChild(d);});return;}
  (m.items||[]).forEach(g=>{const d=document.createElement('div');d.className='gcard'+(g.已获得?' got':'');
    const gf=window.QM_LH?window.QM_LH(g.名称):'lh_default.png';
    d.innerHTML='<div class="cx-art"><img src="'+gf+'" alt="蛊立绘" loading="lazy" decoding="async"></div>'+
      '<div class="cx-n">'+esc2f(g.名称)+'</div>'+
      '<div class="cx-meta">'+esc2f((g.转数||'—')+'转 · '+(g.流派||'待校订'))+'</div>';
    d.title=g.名称+'｜'+(g.描述||'');d.onclick=()=>openCxDetail('蛊虫',g);box.appendChild(d);});
}
// ===== 阶段2o：机制落地台账渲染（双端同源，数据来自 建机制落地台账.py） =====
function mechLandHtml(L){
  if(!L||!L.统计)return '<div class="warn">机制落地台账未加载</div>';
  const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const S=L.统计;
  let h='<div class="cx-sec">落地台账 · 阶段 '+esc(L.版本||'2o')+'</div>';
  h+='<div class="warn" style="color:#9aa6ad">'+esc(L.说明||'')+'</div>';
  h+='<table><tr><th>维度</th><th>数值</th></tr>';
  [['图鉴蛊虫',S.图鉴蛊虫],['四至五转收录',S.四至五转收录],['蛊虫战斗表',S.战斗表条目],
   ['编译 effects',S.effects],['含状态词条蛊虫',S.含状态词条蛊虫],['状态词条种类',S.状态词条种类],
   ['带月相词条蛊虫',S.带月相词条蛊虫],['机制陈述空壳',S.机制陈述空壳],
   ['冒险层条目（仅登记）',S.冒险层条目]].forEach(r=>{
    h+='<tr><td>'+r[0]+'</td><td><b>'+(r[1]||0)+'</b></td></tr>';});
  h+='</table><h4>四层落地状态</h4><table><tr><th>层</th><th>状态</th><th>说明</th></tr>';
  (L.落地状态||[]).forEach(x=>h+='<tr><td>'+esc(x.层)+'</td><td>'+esc(x.状态)+
    '</td><td>'+esc(x.说明)+'</td></tr>');h+='</table>';
  h+='<h4>还差哪些才能落地（'+(L.落地清单||[]).length+' 项）</h4>'+
     '<table><tr><th>项</th><th>数量</th><th>状态</th><th>能否直接落地</th><th>缺口 / 说明</th></tr>';
  (L.落地清单||[]).forEach(x=>{
    const ok=/^是/.test(x.能否直接落地||'');
    h+='<tr><td>'+esc(x.项)+'</td><td>'+(x.数量||0)+'</td><td>'+esc(x.状态)+'</td>'+
      '<td class="'+(ok?'ok':'no')+'">'+esc(x.能否直接落地)+'</td><td>'+esc(x.缺口)+
      (x.说明?'<br><span style="color:#7d8880">'+esc(x.说明)+'</span>':'')+'</td></tr>';});
  h+='</table>';
  const terms=Object.keys(L.词条落地||{});
  h+='<h4>词条落地状态（'+terms.length+' 种 · 关联蛊虫由战斗表现算）</h4>'+
     '<table><tr><th>词条</th><th>分类</th><th>状态</th><th>关联蛊虫</th></tr>';
  terms.forEach(t=>{const x=L.词条落地[t];
    h+='<tr><td>'+esc(t)+'</td><td>'+esc(x.分类)+'</td><td class="ok">'+esc(x.状态)+
      '</td><td>'+(x.关联蛊虫数||0)+' 只'+
      ((x.关联蛊虫||[]).length?'：'+esc(x.关联蛊虫.join('、')):'')+'</td></tr>';});
  h+='</table>';
  return h;
}
function mechTerm(L,n){
  const x=(L&&L.词条落地)||{};return x[n]||null;
}
function renderMechTable(M){
  if(!M)return '<div class="empty">修订机制数据未加载</div>';
  const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let h='<div class="mech"><div class="warn">'+esc(M.取用状态)+'　·　'+esc(M.装备口径)+'　·　'+esc(M.月相口径)+'</div>'+
    '<div class="warn" style="color:#8fb99b">2r 更新：'+esc((M.落地状态||[])[0]?M.落地状态[0].状态:'')+
    ' / '+esc((M.落地状态||[])[1]?M.落地状态[1].状态:'')+
    '；原文「未擅自接入战斗数值」仅指第十轮当时，现以下方四层落地状态为准。</div>';
  h+=mechLandHtml(M);                           // 阶段2o：落地台账 / 缺口清单 / 词条关联
  const MM={};(M.月相倍率||[]).forEach(x=>MM[x.月相]=x.倍率状态);
  h+='<h4>月相八相（'+(M.月相八相||[]).length+' 相）</h4><table><tr><th>月相</th><th>效果原文</th><th>倍率状态</th></tr>';
  (M.月相八相||[]).forEach(x=>{const st=MM[x.月相]||'已落地（2r）';
    h+='<tr><td>'+esc(x.月相)+'</td><td>'+esc(x.效果原文)+
    '</td><td class="'+(st.indexOf('已落地')>=0?'ok':'no')+'">'+esc(st)+'</td></tr>';});h+='</table>';
  const termRow=x=>{const t=mechTerm(M,x.名称);
    return '<tr><td>'+esc(x.名称)+'</td><td>'+esc(x.原文)+
      '</td><td class="ok">'+esc(t?t.状态:'仅登记')+'</td><td>'+(t?t.关联蛊虫数:0)+' 只</td></tr>';};
  h+='<h4>buff / 通用词条（'+(M.buff词条||[]).length+' 条）</h4>'+
     '<table><tr><th>名称</th><th>原文</th><th>落地状态</th><th>关联蛊虫</th></tr>';
  (M.buff词条||[]).forEach(x=>h+=termRow(x));h+='</table>';
  h+='<h4>debuff 词条（'+(M.debuff词条||[]).length+' 条）</h4>'+
     '<table><tr><th>名称</th><th>原文</th><th>落地状态</th><th>关联蛊虫</th></tr>';
  (M.debuff词条||[]).forEach(x=>h+=termRow(x));h+='</table>';
  h+='<div class="warn">本页只登记机制词条，不收录任何蛊虫；蛊虫请切到「蛊虫 图 鉴」标签。</div></div>';
  return h;}

// ---- 战斗 ----
// ===== 阶段2o：行动选择态 =====
// 服务端每 50ms 推一次 snapshot，旧版每次都重建 #actPanel 并清空局部 seq，
// 导致「选完蛊虫很快自动取消」。选择态提升到模块级，只在「新一轮行动」或
// 「面板已不存在」时重建，其余快照只同步按钮与文案。
let ACT={mode:'',round:0,cast:null,attack:true,rest:false,wasWaiting:false};
function actReset(mode){ACT={mode:mode,round:1,cast:null,attack:true,rest:false,wasWaiting:true};}
function actRound(mode,waiting){
  if(ACT.mode!==mode){actReset(mode);return ACT.round;}
  if(waiting&&!ACT.wasWaiting){ACT.round++;ACT.cast=null;ACT.attack=true;ACT.rest=false;}
  ACT.wasWaiting=waiting;return ACT.round;
}
function actPanelBuild(mode,round,opt){
  const a=$('#actPanel');a.setAttribute('data-act',mode+':'+round);
  a.innerHTML='<div class="lb">'+opt.title+'</div><div id="guBtns"></div>'+
    '<div id="seq" class="lb bt-seq" style="margin:5px 0"></div>'+
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+
    '<label style="font-size:11px"><input type="checkbox" id="atk"> 普攻</label>'+
    '<button class="mini" id="killBtn" disabled title="杀招释放默认不可用 · 数值待定">杀招（不可用）</button>'+
    '<button class="mini" id="clearBtn">取消选择</button>'+
    '<button class="mini" id="restBtn" style="display:none">调息</button>'+
    '<button class="mini on" id="goBtn">确认行动</button></div>';
  /* 2v·空窍实际效果：挂起项留钩子，已落地项由 engine 同源结算 */
const gb=$('#guBtns');gb.className='gsk-grid';
  if(!opt.gu.length)gb.insertAdjacentHTML('beforeend',
    '<span class="lb">空窍里没有可释放的蛊虫，只能普攻 / 调息</span>');
  if(opt.locked.length)gb.insertAdjacentHTML('beforeend',
    '<span class="bt-locked">转数未达：'+opt.locked.join('、')+'（4~5 转蛊需对应转数）</span>');
  opt.gu.forEach(n=>{
    const sk=E.GU_SKILLS?E.GU_SKILLS[n]:null;
    const cost=sk&&sk.真元?sk.真元+' 真元':'无消耗';
    const b=document.createElement('button');b.type='button';b.className='gsk';
    b.setAttribute('data-gu',n);b.setAttribute('data-cost',cost);
    b.innerHTML='<span class="t"><b>'+n+'</b><em>'+cost+'</em></span>'+
      '<span class="d">'+esc2f(btGuDesc(n,sk).slice(0,42))+'</span>';
    b.onclick=()=>{   // 3k：蛊虫可与普攻组合；服务端按「先蛊后普攻」结算
      ACT.cast=(ACT.cast===n)?null:n;
      ACT.rest=false;try{ACT.km=null;}catch(e){}
      actSync();};
    gb.appendChild(b);});
  const cc=document.createElement('button');cc.className='mini';cc.textContent='取消选择';
  cc.onclick=()=>{ACT.cast=null;ACT.attack=true;ACT.rest=false;actSync();};
  gb.appendChild(cc);
  $('#atk').onchange=()=>{ACT.attack=$('#atk').checked;
    if(ACT.attack){ACT.rest=false;try{ACT.km=null;}catch(e){}}
    actSync();};   // 3k：勾普攻不再清掉已选蛊
  $('#clearBtn').onclick=cc.onclick;
  $('#restBtn').onclick=()=>{ACT.rest=!ACT.rest;ACT.cast=null;
    if(ACT.rest)ACT.attack=false;actSync();};
  $('#goBtn').onclick=()=>{opt.go(ACT.cast?[ACT.cast]:[],ACT.attack,ACT.rest);ACT.wasWaiting=false;};
  return a;
}
function actSync(){
  const a=$('#actPanel');if(!a||!$('#goBtn'))return;
  const gb=$('#guBtns');
  if(gb&&gb.querySelectorAll)gb.querySelectorAll('.gsk').forEach(b=>{
    const on=b.getAttribute('data-gu')===ACT.cast;
    b.classList.toggle('on',on);
    const em=b.querySelector?b.querySelector('.t em'):null;
    if(em)em.textContent=on?'已选':(b.getAttribute('data-cost')||'无消耗');});
  const at=$('#atk');if(at){at.checked=ACT.attack;at.disabled=ACT.rest;}
  const rb=$('#restBtn');if(rb)rb.classList.toggle('on',ACT.rest);
  const sq=$('#seq');if(sq){
    let t=ACT.rest?'调息':((ACT.cast&&ACT.attack)?ACT.cast+' → 普攻':
      (ACT.cast?ACT.cast:(ACT.attack?'普攻':'—')));
    sq.textContent='本次释放：'+t;   // 3k：组合时明确顺序
    sq.classList.toggle('bt-combo',t.indexOf('→')>=0);
  }
}
function renderFight(){
  const f=me.fight;
  $('#fightCard').style.display=f?'flex':'none';$('#fightCard').classList.toggle('on',!!f);
  if(!f){ACT.mode='';ACT.wasWaiting=false;return;}
  $('#fightStat').innerHTML=`你 ${Math.round(f.units[0].hp)}/${f.units[0].max} 血 · 真元 ${me.zhenyuan}/${me.zhenyuanMax} · 速度 ${f.units[0].speed}`+
    `　|　${f.units[1].name} ${Math.round(f.units[1].hp)}/${f.units[1].max} 血`;
  const tr=$('#track');tr.innerHTML='';
  f.units.forEach((u,i)=>{const lane=document.createElement('div');lane.className='lane';lane.style.top=(8+i*30)+'px';
    lane.innerHTML=`<span class="who">${u.name} · 速度${u.speed}</span>`;
    const t=document.createElement('div');t.className='token';t.style.borderColor=i?'var(--red)':'var(--gold)';
    t.style.left=(6+(f.progress[u.id]||0))+'px';t.textContent=i?'敌':'我';lane.appendChild(t);tr.appendChild(lane);});
  const a=$('#actPanel');
  if(!me.waitingAction){
    ACT.wasWaiting=false;a.removeAttribute('data-act');
    a.innerHTML='<div class="lb">等待走满 100…</div>';return;}
  // 阶段2o：只在轮次变化 / 面板丢失时重建，快照高频推送不清空已选蛊虫
  const mode='fight:'+(f.kind||'x'),round=actRound(mode,true);
  // 阶段2e：1~3 转已收录蛊虫全部可释放；4~5 转需达对应转数
  const gu=(me.equipped||[]).filter(n=>(cfg.guSkills||[]).includes(n)&&E.canCastGu(n,me.zhuan));
  const locked=(me.equipped||[]).filter(n=>(cfg.guSkills||[]).includes(n)&&!E.canCastGu(n,me.zhuan));
  const key=mode+':'+round;
  if(a.getAttribute('data-act')!==key||!$('#goBtn')){
    actPanelBuild(mode,round,{gu:gu,locked:locked,
      title:'轮到你行动 · 蛊虫可与普攻组合（<b>先释放蛊虫，再普攻</b>）；杀招 / 调息单独使用',
      go:(seq,attack,rest,km)=>send({type:'battle_action',seq:seq,attack:attack,rest:rest,killmove:km||null})});}
  actSync();
}
$('#btnFight').onclick=()=>send({type:'battle_start',kind:'arena'});
$('#btnFightLeave').onclick=()=>send({type:'battle_leave'});

// ---- 同格玩家交易 v2：左右双面板 / 背包放入 / 各自锁定 / 双方锁定成立 ----
function showTradeTo(q){
  let h=`<div class="kv">对方 <b>${q.nick}</b> · ${q.realm} · 同格 ${q.tile}<br>只允物品与元石；功绩、任务物品不可交易；<b>蛊可以交易</b>。</div>`;
  h+='<div class="tnote">发起后进入左右两个交易面板：左边放自己的交易物，右边看对方的；点左上方「背包」从背包选物品放入。<br>两边下方各有一个锁定按钮，<b>锁定后不能再改</b>；对方锁定时右边按钮亮起；<b>双方都锁定后交易成立</b>。</div>';
  h+='<button class="btn" id="tSend" style="margin-top:10px">发 起 交 易</button>';
  modal('面对面交易 · '+q.nick,h);
  $('#tSend').onclick=()=>{
    send({type:'trade_offer',to:q.accountId,give:{stones:0,items:{}},want:{stones:0,items:{}}});
    closeModal();};
}
function tradePack(g){return {stones:+(g.stones||0),items:Object.assign({},g.items||{})};}
function goodsHtml(g,editable,side){
  const p=tradePack(g);let h=`<div class="row"><span>元石</span><b>${p.stones}</b></div>`;
  for(const [n,k] of Object.entries(p.items)){
    h+=`<div class="row"><span>${n} ×${k}</span>`+(editable?`<button class="mini" data-rm="${n}" data-side="${side}">移除</button>`:'')+`</div>`;}
  if(!Object.keys(p.items).length&&!p.stones)h+='<div style="color:var(--dim)">（尚未放入交易物）</div>';
  return h;
}
function showTradePanel(m){
  tradeState=m;
  const mine=m.you==='a'?m.a:m.b, other=m.you==='a'?m.b:m.a;
  let h='<div class="kv">交易单 <b>'+m.trade_id+'</b>　·　只允物品与元石　·　锁定后不能再改，再点一次可取消锁定</div>';
  h+='<div class="trade2">';
  // 左：自己
  h+=`<div class="tpanel"><div class="hd">我的交易物（${mine.nick}）</div>`+
     `<button class="mini bagbtn" id="tBagBtn">背包</button>`+
     `<div class="tgoods" id="tMine">${goodsHtml(mine.give,!mine.locked,'mine')}</div>`+
     (mine.locked?'':'<div class="kv">元石 <input id="tStone" type="number" min="0" style="width:80px" value="'+tradePack(mine.give).stones+'"></div>')+
     `<div class="tbag" id="tBag" style="display:${bagOpen?'block':'none'}"></div>`+
     `<button class="btn tlock ${mine.locked?'on':''}" id="tLockMine">${mine.locked?'取 消 锁 定':'锁 定 交 易'}</button></div>`;
  // 右：对方
  h+=`<div class="tpanel"><div class="hd">对方的交易物（${other.nick}）</div>`+
     `<div class="tgoods">${goodsHtml(other.give,false,'other')}</div>`+
     `<button class="btn tlock ${other.locked?'on':''}" id="tLockOther" disabled>${other.locked?'对 方 已 锁 定 · 亮 起':'等 待 对 方 锁 定'}</button></div>`;
  h+='</div><div class="tnote">锁定后不能再改，再点一次锁定按钮可取消锁定；双方都锁定后由服务端原子换手；任一方点「取消交易」整单作废。</div>';
  h+='<button class="mini" id="tCancel" style="margin-top:8px">取消交易</button>';
  modal('面 对 面 交 易',h);
  const tid=m.trade_id;
  $('#tLockMine').onclick=()=>send({type:'trade_lock',trade_id:tid});
  $('#tCancel').onclick=()=>send({type:'trade_cancel',trade_id:tid});
  $('#tBagBtn').onclick=()=>{bagOpen=!bagOpen;showTradePanel(tradeState);};
  const st=$('#tStone');
  if(st)st.onchange=e=>{
    const g=tradePack(mine.give);g.stones=Math.max(0,parseInt(e.target.value,10)||0);
    send({type:'trade_update',trade_id:tid,give:g});};
  $('#mBody').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{
    const g=tradePack(mine.give);delete g.items[b.dataset.rm];
    send({type:'trade_update',trade_id:tid,give:g});});
  const box=$('#tBag');
  if(box&&bagOpen){
    const items=allItems(false).filter(it=>!(me.equipped||[]).includes(it.name));
    if(!items.length)box.innerHTML='<span style="color:var(--dim)">背包为空</span>';
    else items.forEach(it=>{
      const d=document.createElement('div');d.className='it';
      d.textContent=`${it.name} ×${it.num}　（放入 1 件）`;
      d.onclick=()=>{
        const g=tradePack(mine.give);
        g.items[it.name]=Math.min(it.num,(g.items[it.name]||0)+1);
        bagOpen=false;send({type:'trade_update',trade_id:tid,give:g});};
      box.appendChild(d);});
  }
}

// ---- 元石 / 转世（二次确认）/ 出寨 ----
$('#btnStone').onclick=()=>send({type:'use_stone'});
const _lv2w=$('#btnLeave');if(_lv2w)_lv2w.onclick=()=>send({type:'leave_village'});
function rebirthConfirm(){
  modal('转 世 确 认','<div class="kv">转世将<b>清空全部</b>：背包、元石、功绩、境界、天赋、经验、图鉴点亮，并<b>重走开窍大典</b>。<br>此操作不可撤销。</div>'+
    '<button class="btn" id="rbYes" style="margin-top:11px">确 认 转 世</button><button class="mini" id="rbNo" style="margin-top:8px">取消</button>');
  $('#rbYes').onclick=()=>{send({type:'rebirth',confirm:true});closeModal();};
  $('#rbNo').onclick=closeModal;
}
// 阶段3a：主动转世入口已移除（寿元已尽仍由 showDeath 触发）
const _fw2w=$('#btnFriends2w');if(_fw2w)_fw2w.onclick=()=>openFriends();
function showDeath(){
  modal('寿 元 已 尽','<div class="kv">百年之期已至。实体已冻结、战斗已强制结束，此刻<b>只能选择转世</b>。</div>'+
    '<button class="btn" id="dYes" style="margin-top:11px">转 世</button>');
  $('#dYes').onclick=()=>{send({type:'rebirth',confirm:true});closeModal();};
}
$('#fast').onclick=()=>toast('服务端权威时钟，客户端不能快进');

// ==================== 阶段2c：小地图 / 放大全图 / 迷雾 / 标记 ====================
const MM={zoom:10,ox:0,oy:0,drag:false,lastX:0,lastY:0,moved:false,markMode:false,big:false,inited:false};
const MM_FIXED={'草地':'#1b241d','路':'#3a4145','寨墙':'#4a4f54','山岩':'#3d4147',
  '竹林':'#7a3b32','竹林深处':'#4c1a22','寨门':'#8a7440','':'#0a0d10',
  '黄龙江':'#1f5a86','赤龙江':'#7a2f2a','碧龙江':'#2f6a86','桥':'#c8a45a','渡口':'#e08a4a','浅滩':'#3a7ca5'};
function mmColor(t,ex){
  if(!ex)return '#0b0e11';                       // 未探索：迷雾底色
  if(t==='青茅山')return '#463d24';               // 阶段2m：核心山体
  if(MM_FIXED[t])return MM_FIXED[t];
  const PINFO=(E&&E.WORLD&&E.WORLD.PLACES)?E.WORLD.PLACES[t]:null;
  if(PINFO&&PINFO.类别==='寨内建筑')return '#6b5a30';   // 阶段2d：寨内建筑金色
  if(E&&E.isDeepTile&&E.isDeepTile(t))return '#5c1a24';   // 深处高危：深红
  const a=(E&&E.placeAreaOf)?E.placeAreaOf(t):null;
  if(a)return a.类别==='禁地'?'#4c1a22':(a.类别==='危险'?'#7a3b32':'#1e3b40');
  if(/寨门|商铺|悬赏榜|演武广场|学堂|蛊室|酒肆|客栈|家主阁|瀑布|传承/.test(t))return '#5a5136';
  return '#1b241d';
}
function mmCols(){return (cfg&&cfg.worldCols)||(E&&E.WORLD&&E.WORLD.cols)||400;}
function mmRows(){return (cfg&&cfg.worldRows)||(E&&E.WORLD&&E.WORLD.rows)||300;}
function mmCore(){return (cfg&&cfg.coreArea)||(E&&E.WORLD&&E.WORLD.CORE_AREA)||null;}
// 阶段2m：小地图离屏底图 + 探索位图差异脏格重绘（120000 格不再每步全画）
const MM_CACHE={base:null,w:0,h:0,rows:0,cols:0,explored:null};
function mmEnsureBase(W,H,rows,cols){
  const arr=(me&&me.explored)||[];
  const c=MM_CACHE;
  const full=!c.base||c.w!==W||c.h!==H||c.rows!==rows||c.cols!==cols||
             !c.explored||c.explored.length!==arr.length;
  if(full){
    if(typeof document==='undefined'||!document.createElement)return;
    const b=document.createElement('canvas');b.width=W;b.height=H;
    const bg=b.getContext('2d');if(!bg)return;
    const cw=W/cols,ch=H/rows;
    for(let r=0;r<rows;r++)for(let cc=0;cc<cols;cc++){
      bg.fillStyle=mmColor(E.tileWorld(r,cc),mmExplored(r,cc));
      bg.fillRect(cc*cw,r*ch,Math.ceil(cw)+0.5,Math.ceil(ch)+0.5);
    }
    c.base=b;c.w=W;c.h=H;c.rows=rows;c.cols=cols;c.explored=arr.slice();return;
  }
  const bg=c.base.getContext('2d');if(!bg)return;
  const cw=W/cols,ch=H/rows;
  for(let w=0;w<arr.length;w++){
    const d=((arr[w]||0)^(c.explored[w]||0))>>>0;
    if(!d)continue;
    for(let b=0;b<32;b++)if(d&(1<<b)){
      const i=w*32+b,r=Math.floor(i/cols),cc=i%cols;
      if(r>=rows||cc>=cols)continue;
      bg.fillStyle=mmColor(E.tileWorld(r,cc),(((arr[w]||0)>>>b)&1)===1);
      bg.fillRect(cc*cw,r*ch,Math.ceil(cw)+0.5,Math.ceil(ch)+0.5);
    }
  }
  c.explored=arr.slice();
}
function mmExplored(r,c){
  const a=(me&&me.explored)||[]; if(!a.length)return false;
  const cols=mmCols(),i=r*cols+c,w=i>>>5,b=i&31;
  return (((a[w]||0)>>>b)&1)===1;
}
function mmExploredCount(){
  const a=(me&&me.explored)||[];let n=0;
  for(let i=0;i<a.length;i++){let x=(a[i]||0)>>>0;while(x){n+=x&1;x=x>>>1;}}return n;
}
function mmCtx(id){const cv=$(id);if(!cv||!cv.getContext)return null;return cv.getContext('2d')||null;}
function drawMini(){
  const g=mmCtx('#miniMap');if(!g)return;                    // 冒烟 DOM stub 无 canvas → 静默跳过
  const cv=$('#miniMap'),rows=mmRows(),cols=mmCols(),W=cv.width||192,H=cv.height||144;
  const cw=W/cols,ch=H/rows;
  mmEnsureBase(W,H,rows,cols);
  if(MM_CACHE.base)g.drawImage(MM_CACHE.base,0,0);
  else {g.fillStyle='#0b0e11';g.fillRect(0,0,W,H);}
  const ca=mmCore();
  if(ca&&g.beginPath){g.strokeStyle='rgba(232,196,106,.9)';g.lineWidth=1.5;
    g.beginPath();
    if(g.ellipse)g.ellipse((ca.c+0.5)*cw,(ca.r+0.5)*ch,ca.ry*cw,ca.rx*ch,0,0,Math.PI*2);
    else g.arc((ca.c+0.5)*cw,(ca.r+0.5)*ch,Math.min(ca.ry*cw,ca.rx*ch),0,Math.PI*2);
    g.stroke();}
  ((me&&me.marks)||[]).forEach(m=>{g.fillStyle=markColor(m.kind);g.fillRect(m.c*cw-1,m.r*ch-1,3,3);});
  if(tile){const x=(tile.c+0.5)*cw,y=(tile.r+0.5)*ch;
    g.fillStyle='#ffe9a8';g.beginPath();g.arc(x,y,Math.max(2.4,cw*2.6),0,Math.PI*2);g.fill();
    g.strokeStyle='#7a5a20';g.lineWidth=1;g.stroke();}
  g.strokeStyle='#b99a5b';g.lineWidth=1;g.strokeRect(.5,.5,W-1,H-1);
  const lab=$('#miniLabel');if(lab)lab.textContent='小地图 · 已探索 '+mmExploredCount()+' 格 · 点击放大';
}
function mmCenter(){
  const cv=$('#bmCanvas');const W=(cv&&cv.clientWidth)||800,H=(cv&&cv.clientHeight)||560;
  MM.ox=W/2-((tile?tile.c:0)+0.5)*MM.zoom;
  MM.oy=H/2-((tile?tile.r:0)+0.5)*MM.zoom;
}
function drawBig(){
  if(!MM.big)return;
  const g=mmCtx('#bmCanvas');if(!g)return;
  const cv=$('#bmCanvas'),rows=mmRows(),cols=mmCols(),W=cv.clientWidth||800,H=cv.clientHeight||560;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  g.fillStyle='#0b0e11';g.fillRect(0,0,W,H);
  const z=MM.zoom;
  const r0=Math.max(0,Math.floor(-MM.oy/z)),r1=Math.min(rows,Math.ceil((H-MM.oy)/z)+1);
  const c0=Math.max(0,Math.floor(-MM.ox/z)),c1=Math.min(cols,Math.ceil((W-MM.ox)/z)+1);
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){
    const ex=mmExplored(r,c),x=MM.ox+c*z,y=MM.oy+r*z;
    g.fillStyle=mmColor(E.tileWorld(r,c),ex);g.fillRect(x,y,z-0.5,z-0.5);
    if(!ex&&z>=8){g.fillStyle='rgba(130,142,152,.05)';
      g.fillRect(x+z*0.2,y+z*0.2,z*0.16,z*0.16);g.fillRect(x+z*0.64,y+z*0.6,z*0.16,z*0.16);}
  }
  if(z>=9){g.strokeStyle='rgba(255,255,255,.045)';g.lineWidth=1;
    for(let r=r0;r<=r1;r++){const y=MM.oy+r*z;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    for(let c=c0;c<=c1;c++){const x=MM.ox+c*z;g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}}
  const caBig=mmCore();
  if(caBig&&g.beginPath){g.strokeStyle='rgba(232,196,106,.85)';g.lineWidth=2;
    g.beginPath();
    if(g.ellipse)g.ellipse(MM.ox+(caBig.c+0.5)*z,MM.oy+(caBig.r+0.5)*z,
                           caBig.ry*z,caBig.rx*z,0,0,Math.PI*2);
    else g.arc(MM.ox+(caBig.c+0.5)*z,MM.oy+(caBig.r+0.5)*z,
               Math.min(caBig.ry,caBig.rx)*z,0,Math.PI*2);
    g.stroke();}
  if(z>=14){
    const areas=(cfg&&cfg.placeAreas)||E.WORLD.PLACE_AREAS;
    g.font='11px sans-serif';g.textAlign='center';
    Object.keys(areas).forEach(k=>{const a=areas[k];if(!mmExplored(a.r,a.c))return;
      g.fillStyle='rgba(232,220,168,.92)';g.fillText(a.名称,MM.ox+(a.c+0.5)*z,MM.oy+(a.r+0.5)*z);
      g.strokeStyle='rgba(185,154,91,.45)';
      g.strokeRect(MM.ox+(a.c-a.ry)*z,MM.oy+(a.r-a.rx)*z,a.ry*2*z,a.rx*2*z);});
  }
  g.font='10px sans-serif';g.textAlign='left';
  ((me&&me.marks)||[]).forEach(m=>{const x=MM.ox+(m.c+0.5)*z,y=MM.oy+(m.r+0.5)*z;
    g.fillStyle=markColor(m.kind);g.beginPath();g.arc(x,y,Math.max(2,z*.3),0,Math.PI*2);g.fill();
    if(z>=10){g.fillStyle='#ffe9a8';g.fillText(m.text,x+6,y-4);}});
  if(tile){const x=MM.ox+(tile.c+0.5)*z,y=MM.oy+(tile.r+0.5)*z;
    g.fillStyle='#fff4c0';g.beginPath();g.arc(x,y,Math.max(4,z*0.36),0,Math.PI*2);g.fill();
    g.strokeStyle='#7a5a20';g.lineWidth=2;g.stroke();}
  const info=$('#bmInfo');if(info)info.textContent='缩放 '+z.toFixed(1)+' px/格 · '+
    (MM.markMode?'标记模式：开（点格子写入标记文字，留空=删除）':'标记模式：关');
}
function mmZoom(f,ax,ay){
  const cv=$('#bmCanvas');const W=(cv&&cv.clientWidth)||800,H=(cv&&cv.clientHeight)||560;
  if(ax==null){ax=W/2;ay=H/2;}
  const old=MM.zoom,nz=Math.max(4,Math.min(40,Math.round(old*f*10)/10));
  if(nz===old)return;
  MM.ox=ax-(ax-MM.ox)*(nz/old);MM.oy=ay-(ay-MM.oy)*(nz/old);MM.zoom=nz;drawBig();
}
function openBigMap(){const el=$('#bigMap');if(!el)return;el.classList.add('on');MM.big=true;
  if(!MM.inited){mmInitEvents();MM.inited=true;}mmCenter();drawBig();}
function closeBigMap(){const el=$('#bigMap');if(el)el.classList.remove('on');MM.big=false;}
function mmInitEvents(){
  const cv=$('#bmCanvas');if(!cv)return;
  const cen=$('#bmCenter');if(cen)cen.onclick=()=>{mmCenter();drawBig();};
  const zi=$('#bmZoomIn');if(zi)zi.onclick=()=>mmZoom(1.25);
  const zo=$('#bmZoomOut');if(zo)zo.onclick=()=>mmZoom(1/1.25);
  const mk=$('#bmMark');if(mk)mk.onclick=()=>{MM.markMode=!MM.markMode;
    mk.textContent='标记模式：'+(MM.markMode?'开':'关');mk.classList.toggle('on',MM.markMode);drawBig();};
  const cl=$('#bmClose');if(cl)cl.onclick=closeBigMap;
  cv.addEventListener('wheel',e=>{if(!MM.big)return;if(e.preventDefault)e.preventDefault();
    mmZoom(e.deltaY<0?1.15:1/1.15,e.offsetX,e.offsetY);},{passive:false});
  cv.addEventListener('pointerdown',e=>{MM.drag=true;MM.moved=false;MM.lastX=e.clientX;MM.lastY=e.clientY;});
  window.addEventListener('pointermove',e=>{if(!MM.drag)return;
    const dx=e.clientX-MM.lastX,dy=e.clientY-MM.lastY;MM.lastX=e.clientX;MM.lastY=e.clientY;
    if(Math.abs(dx)+Math.abs(dy)>2)MM.moved=true;MM.ox+=dx;MM.oy+=dy;drawBig();});
  window.addEventListener('pointerup',()=>{MM.drag=false;});
  cv.addEventListener('click',e=>{if(!MM.big||MM.moved||!MM.markMode)return;
    const rect=cv.getBoundingClientRect?cv.getBoundingClientRect():{left:0,top:0};
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const c=Math.floor((x-MM.ox)/MM.zoom),r=Math.floor((y-MM.oy)/MM.zoom);
    const inp=$('#bmMarkText');
    if(travelMode){ send({type:'travel_mark',r,c,gu:window.QM3B_TELE_GU||''}); travelMode=false;
      const bt=$('#bmTravel');if(bt)bt.textContent='直达：关'; return; }
    const kk=$('#bmMarkKind');
    send({type:'map_mark',r,c,text:inp?inp.value:'',kind:kk?kk.value:'其他'});});
  const u2b=$('#u2Stall');if(u2b)u2b.onclick=u2StallOpen;
  const u2k=$('#u2Kill');if(u2k)u2k.onclick=u2KillOpen;
  const u2t=$('#u2Team');if(u2t)u2t.onclick=()=>modal('组 队','在玩家面板点「发起组队」；助战单位与玩家同级');
  const u2p=$('#u2Teleport');if(u2p)u2p.onclick=u2TeleportStart;
  const bt0=$('#bmTravel');if(bt0)bt0.onclick=()=>{travelMode=!travelMode;
    bt0.textContent='直达：'+(travelMode?'开（点格子）':'关');
    toast(travelMode?'直达模式：点已探索/已标记格子':'直达模式已关');};
}
(function(){const w=$('#miniWrap'),f=$('#miniFold');if(!w)return;
  let c=false;try{c=localStorage.getItem('qm_mini_fold')==='1';}catch(e){}
  const apply=()=>{w.classList.toggle('collapsed',c);
    if(f){f.textContent=c?'地图 ▸':'收起 ▲';f.title=c?'展开小地图':'收起小地图（不挡按钮）';}
    w.title=c?'点击展开小地图':'点击放大地图';};
  const save=()=>{try{localStorage.setItem('qm_mini_fold',c?'1':'0');}catch(e){}};
  const redraw=()=>{try{if(typeof drawMini==='function')drawMini();}catch(e){}};
  apply();
  if(f)f.onclick=e=>{e.stopPropagation();c=!c;apply();save();if(!c)redraw();};
  w.onclick=e=>{if(e.target&&e.target.closest&&e.target.closest('#miniFold'))return;
    if(c){c=false;apply();save();redraw();return;}
    openBigMap();};
})();


// ==================== 阶段2f：UI 公共工具 ====================
function esc2f(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bt2fS(){var s=window.__bt2f;
  if(!s)s=window.__bt2f={act:0,lastHp:{},logs:[],bound:false,waiting:false,units:[]};
  return s;}
function fmtEff2f(e){
  if(e==null)return '';
  if(typeof e==='string')return e;
  var M={damage:'伤害',heal:'治疗',shield:'护盾',status:'状态',buff:'增益',debuff:'减益',
    cleanse:'净化',summon:'召唤',consume:'消耗自身',dot:'持续伤害',aoe:'群体',pierce:'穿透',
    reflect:'反伤',buff_status:'增益状态'};
  var p=[];
  if(e.type)p.push(M[e.type]||e.type);
  if(e.name)p.push(e.name);
  if(e.value!=null)p.push('×'+e.value);
  if(e.layers!=null)p.push(e.layers+' 层');
  if(e.turns!=null)p.push(e.turns+' 回合');
  if(e.target)p.push(e.target);
  if(e.raw)p.push(e.raw);
  if(!p.length){for(var k in e){if(k!=='兜底')p.push(k+':'+e[k]);}}
  return p.join(' · ');}
function btGuDesc(n,s){
  s=s||{};
  if(s.机制陈述)return s.机制陈述;
  var p=[];
  if(s.类型)p.push(s.类型);
  if(s.伤害!=null)p.push(s.伤害+' 伤害');
  if(s.治疗!=null)p.push(s.治疗+' 治疗');
  if(s.真元!=null)p.push(s.真元+' 真元');
  if(s.增益)p.push('增益');
  if(s.词条&&s.词条.length)p.push(s.词条.slice(0,2).join(' / '));
  if(p.length)return p.join(' · ');
  var eff=s.effects||[];
  if(eff.length)return eff.slice(0,2).map(fmtEff2f).join('；');
  return '作用原文未给出 · 待校订';}

// ==================== 阶段2g：机制陈述归位（原文不丢、不再割裂） ====================
function cxMechData(d,s){
  d=d||{};s=s||{};
  var raw=d.机制陈述||d.描述||'';
  var blank=/待校订|未给出/.test(raw)||!raw;
  var mech=blank?(s.机制陈述||btGuDesc(d.名称,s)||raw):raw;
  var frags=(d.机制分句&&d.机制分句.length)?d.机制分句:(s.未解析片段||[]);
  var lore=(d.形态考据&&d.形态考据.length)?d.形态考据:(d.描述原文?[d.描述原文]:[]);
  var adv=(d.冒险层&&d.冒险层.length)?d.冒险层:(s.冒险层||(d.冒险?[d.冒险]:[]));
  if(/待校订|未给出/.test(mech)&&frags.length)mech=frags.join('；');
  return {mech:mech,blank:blank&&/待校订|未给出/.test(mech),frags:frags,lore:lore,
    adv:adv,eff:s.effects||[]};
}
function cxGuSections(d,s){
  var D=cxMechData(d,s),h='';
  h+='<div class="cx-sec">机制陈述'+
    (!D.blank?' <span class="cx-tag g">原文已补全</span>':'')+'</div>'+
    '<div class="cx-text">'+esc2f(D.mech||'作用原文未给出 · 待校订')+'</div>';
  if(D.blank)h+='<div class="cx-text" style="color:var(--dim);margin-top:6px">'+
    '本条原稿未给出作用机制；上方仅陈列可查到的原文分句 / 形态，数值未擅自补造。</div>';
  h+='<div class="cx-sec">战斗词条（'+D.eff.length+' 条可结算）</div><div class="cx-eff">'+
    (D.eff.length?D.eff.map(function(e){return '<span>'+esc2f(fmtEff2f(e))+'</span>';}).join('')
     :'<span class="ph">无可结算词条（仅登记原文）</span>')+'</div>';
  if(D.frags.length)h+='<div class="cx-sec">原文分句（'+D.frags.length+
    ' 条 · 已并入上方陈述，供逐条核对）</div><div class="cx-list">'+
    D.frags.map(function(x){return '<span>'+esc2f(x)+'</span>';}).join('')+'</div>';
  if(D.lore.length)h+='<div class="cx-sec">形态与考据（'+D.lore.length+' 条）</div>'+
    '<div class="cx-text">'+esc2f(D.lore.join('\n'))+'</div>';
  if(D.adv.length)h+='<div class="cx-sec">冒险层原文</div>'+
    '<div class="cx-text">'+esc2f(D.adv.join('\n'))+'</div>';
  return h;}

function closeCxDetail(){var m=$('#cxDetail');if(m)m.hidden=true;}
function closeBtUnit(){var m=$('#btUnit');if(m)m.hidden=true;}
(function(){
  var c=$('#cxDClose'),u=$('#btUnitClose'),m1=$('#cxDetail'),m2=$('#btUnit');
  if(c)c.onclick=closeCxDetail;
  if(u)u.onclick=closeBtUnit;
  if(m1)m1.onclick=function(e){if(e&&e.target===m1)closeCxDetail();};
  if(m2)m2.onclick=function(e){if(e&&e.target===m2)closeBtUnit();};
  document.addEventListener('keydown',function(e){if(e&&e.key==='Escape'){closeCxDetail();closeBtUnit();}});
})();
var BT_ICON={'中毒':'☠','灼烧':'🔥','冻伤':'❄','禁疗':'🚫','护盾':'🛡','闪避':'💨','定身':'⛓',
  '睡眠':'💤','眩晕':'💫','潮湿':'💧','隐身':'👻','威慑免疫':'✨','封印':'🔒','麻痹':'⚡','沉默':'🔇'};
var BT_TRAIT={summon:'召唤',on_hit_status:'受击附加',on_attack_status:'攻击附加',
  periodic_status:'周期附加',shield_every:'周期护盾',charge:'蓄力',lifesteal:'吸血',
  immune:'免疫',reflect:'反伤',aoe:'群体',multi:'连击',pierce:'穿透',stealth:'隐身',
  atk_mul:'攻击倍率',damage_up:'增伤',hp_threshold:'残血爆发',aoe_ratio:'溅射',hit_down:'降命中'};
function btAlly(u){return !!u.me||u.id==='me';}
function btStatusHTML(u){
  var b=u.statuses||{},ks=Object.keys(b);
  if(!ks.length)return '<span class="bt-st none">无异常状态</span>';
  return ks.map(function(k){var x=b[k]||{};
    return '<span class="bt-st" title="'+esc2f(k+' ×'+(x.layers||0)+' 层 · 剩 '+(x.turns||0)+' 回合')+'">'+
      (BT_ICON[k]||k.slice(0,1))+'<i>'+(x.layers||0)+'</i></span>';}).join('');}
function btCardHTML(u,isEnemy,ctx,cur){
  var hp=Math.max(0,Math.round(u.hp||0)),max=Math.max(1,u.max||1);
  var pct=Math.max(0,Math.min(100,hp/max*100));
  var zy=isEnemy?0:Math.round(ctx.zy||0),zym=Math.max(1,ctx.zyMax||1);
  var cls='bt-card '+(isEnemy?'enemy':'ally')+(cur===u.id?' current':'')+(hp<=0?' dead':'');
  var traits=(u.traits||[]).slice(0,3).map(function(t){
    return '<span class="bt-trait">'+esc2f(BT_TRAIT[t.type]||t.type)+(t.name?'·'+esc2f(t.name):'')+'</span>';}).join('');
  return '<div class="'+cls+'" id="bt_'+esc2f(u.id)+'" data-uid="'+esc2f(u.id)+'" tabindex="0">'+
    '<div class="bt-tgt">▼</div>'+(cur===u.id?'<div class="bt-flag">行动中</div>':'')+
    '<div class="bt-portrait">'+esc2f(u.name||'—')+'</div>'+
    '<div class="bt-ct"><span>'+esc2f(u.name||'—')+'</span><em>'+(isEnemy?'敌':'我')+'</em></div>'+
    '<div class="bt-bar hp"><i style="width:'+pct.toFixed(1)+'%"></i><span>'+hp+' / '+max+'</span></div>'+
    (isEnemy?'':'<div class="bt-bar zy"><i style="width:'+Math.max(0,Math.min(100,zy/zym*100)).toFixed(1)+
      '%"></i><span>真元 '+zy+' / '+zym+'</span></div>')+
    '<div class="bt-sts">'+btStatusHTML(u)+'</div>'+
    (traits?'<div class="bt-traits">'+traits+'</div>':'')+'</div>';}
function btTrackHTML(us,pr,cur){
  var items=us.map(function(u){var p=Math.max(0,Math.min(1,(pr[u.id]||0)/100));
    return {u:u,p:p};});
  items.sort(function(a,b){return a.p-b.p;});
  return items.map(function(o,i){var u=o.u,cur2=cur===u.id,al=btAlly(u);
    return '<div class="bt-unit '+(al?'ally':'enemy')+(cur2?' current':'')+
      '" style="left:calc('+o.p.toFixed(3)+' * (100% - 54px));z-index:'+(i+1)+'">'+
      (cur2?'<div class="bt-arrow">▼</div>':'')+
      '<div class="bt-face">'+esc2f(u.name||'—')+'</div>'+
      '<div class="bt-name">'+esc2f(u.name||'—')+'</div>'+
      '<div class="bt-spd">SPD '+Math.round(u.speed||0)+'</div></div>';}).join('');}
function btLogHTML(logs){
  return (logs||[]).slice(-60).map(function(t){
    var c='';
    if(/胜|结束|昏迷|倒下|击退/.test(t))c='win';
    else if(/敌|野猪|首领|出手|伤害|中毒|灼烧|附加|召唤/.test(t))c='enemy';
    else if(/你|玩家|我 |释放|恢复|获得|调息|普攻/.test(t))c='ally';
    return '<li class="'+c+'">'+esc2f(t)+'</li>';}).join('');}
function btFloat(id,text,kind){
  var el=$('#bt_'+id);
  if(!el||typeof el.getBoundingClientRect!=='function')return;
  if(!document.body||typeof document.createElement!=='function')return;
  var r=el.getBoundingClientRect(),f=document.createElement('div');
  f.className='bt-float '+kind;f.textContent=text;
  f.style.left=(r.left+(r.width||100)/2)+'px';f.style.top=(r.top+30)+'px';
  document.body.appendChild(f);
  setTimeout(function(){if(f.remove)f.remove();},1100);}
function openBtUnit(u,isEnemy,ctx){
  var body=$('#btUnitBody'),mask=$('#btUnit'),tt=$('#btUnitTitle');if(!body)return;
  var hp=Math.max(0,Math.round(u.hp||0)),max=Math.max(1,u.max||1),h='';
  if(tt)tt.textContent=(u.name||'—')+' · 单位详情';
  h+='<div class="cx-tags"><span class="cx-tag '+(isEnemy?'r':'g')+'">'+(isEnemy?'敌方':'我方')+'</span>'+
    '<span class="cx-tag">'+(hp>0?'存活':'已倒下')+'</span>'+
    (ctx.spar?'<span class="cx-tag">切磋</span>':'')+'</div>';
  h+='<div class="cx-grid">'+
    '<div><span>气血</span><b>'+hp+' / '+max+'</b></div>'+
    '<div><span>速度</span><b>'+Math.round(u.speed||0)+'</b></div>'+
    '<div><span>力量 / 攻击</span><b>'+Math.round(isEnemy?(u.atk||0):(ctx.power||0))+'</b></div>'+
    '<div><span>真元</span><b>'+(isEnemy?'—':Math.round(ctx.zy||0)+' / '+Math.max(1,ctx.zyMax||1))+'</b></div>'+
    '<div><span>护盾</span><b>'+Math.round(u.shield||0)+'</b></div>'+
    '<div><span>行动轨道</span><b>'+Math.round((ctx.progress&&ctx.progress[u.id])||0)+' / 100</b></div>'+
    '</div>';
  var b=u.statuses||{},ks=Object.keys(b);
  h+='<div class="cx-sec">状态词条（'+ks.length+'）</div><div class="cx-eff">'+
    (ks.length?ks.map(function(k){var x=b[k]||{};
      return '<span>'+esc2f((BT_ICON[k]||'')+' '+k+' ×'+(x.layers||0)+' 层 · 剩 '+(x.turns||0)+' 回合')+'</span>';}).join('')
      :'<span class="ph">无异常状态</span>')+'</div>';
  var ts=u.traits||[];
  h+='<div class="cx-sec">野怪特性（'+ts.length+'）</div><div class="cx-eff">'+
    (ts.length?ts.map(function(t){
      var ex=[];for(var k in t){if(k!=='type'&&k!=='name'&&t[k]!=null)ex.push(k+'='+t[k]);}
      return '<span>'+esc2f((BT_TRAIT[t.type]||t.type)+(t.name?'·'+t.name:'')+(ex.length?'（'+ex.join(' ')+'）':''))+'</span>';}).join('')
      :'<span class="ph">无特性</span>')+'</div>';
  body.innerHTML=h;if(mask)mask.hidden=false;}

// ---- 阶段2f：图鉴详情（蛊虫 / 材料） ----

// ---- 阶段2t：图鉴详情「查看合炼路线」 ----
function cxRefineRoute(d,kind){
  var body=$('#cxDBody'),mask=$('#cxDetail'),tt=$('#cxDTitle');if(!body||!d)return;
  var R=E.refineRoutesOf(d.名称),h='';
  if(tt)tt.textContent=(d.名称||'—')+' · 合炼路线';
  h+='<div class="cx-sec"><button class="mini" id="cxRefineBack" type="button">← 返回详情</button> · 共 '+(R.上游.length+R.下游.length)+' 条路线</div>';
  function rows(arr,title){
    if(!arr.length)return '';
    var s='<div class="cx-sec">'+title+'（'+arr.length+'）</div><table><tr><th>编号</th><th>配方</th><th>输入</th><th>材料</th><th>输出</th><th>成功率</th><th>操作</th></tr>';
    arr.forEach(function(x){
      s+='<tr><td>'+esc2f(x.编号)+'</td><td>'+esc2f(x.配方名)+'</td><td>'+esc2f(x.输入||'—')+'</td>'+
         '<td>'+esc2f((x.材料||[]).join('／')||'—')+'</td><td>'+esc2f(x.输出)+'</td><td>'+Math.round(x.率*100)+'%</td><td>'+
         (x.可?'<button class="mini" data-rid="'+esc2f(x.编号)+'">发起合炼</button>':'<span style="color:var(--dim)">'+esc2f(x.因||'只登记')+'</span>')+'</td></tr>';
    });
    return s+'</table>';
  }
  h+=rows(R.上游,'作为产物（上游配方）')+rows(R.下游,'作为材料（下游配方）');
  if(!R.上游.length&&!R.下游.length)h+='<div class="warn">这只蛊暂无合炼路线（未出现在 144 条配方中）</div>';
  h+='<div class="note">成功率含炼蛊类冒险蛊加成；按游戏日到期自动结算，失败只损耗投入（不真删蛊）。</div>';
  body.innerHTML=h;if(mask)mask.hidden=false;
  var bk=$('#cxRefineBack');if(bk)bk.onclick=function(){openCxDetail(kind,d);};
  body.querySelectorAll('[data-rid]').forEach(function(b){
    b.onclick=function(){send({type:'refine_start',id:b.getAttribute('data-rid')});toast('已提交合炼，按游戏日到期结算');};});
}

function openCxDetail(kind,d){
  var body=$('#cxDBody'),mask=$('#cxDetail'),tt=$('#cxDTitle');if(!body||!d)return;
  var isGu=kind==='蛊虫',s=isGu?(E.GU_SKILLS[d.名称]||{}):{},h='';
  if(tt)tt.textContent=(d.名称||'—')+' · '+(isGu?'蛊虫详情':'材料详情');
  h+='<div class="cx-tags">';
  if(isGu){
    h+='<span class="cx-tag g">'+(d.转数原文||(d.转数?d.转数+' 转':'待考'))+'</span>';
    if(d.流派)h+='<span class="cx-tag">'+esc2f(d.流派)+'</span>';
    h+='<span class="cx-tag'+(d.已获得?' g':'')+'">'+(d.已获得?'已点亮':'未点亮')+'</span>';
    if(s.收录册)h+='<span class="cx-tag">'+esc2f(s.收录册)+'</span>';
    if(E.guRankOf(d.名称)==null)h+='<span class="cx-tag r">未接入战斗（仅机制登记）</span>';
    else if(!E.canCastGu(d.名称,me.zhuan))h+='<span class="cx-tag r">需 '+d.转数+' 转解锁</span>';
    if(d.机制来源 && !/待校订/.test(d.机制来源))h+='<span class="cx-tag g">机制原文已补全</span>';
    if(d.修订状态)h+='<span class="cx-tag'+(d.修订状态.状态==='暂时不可使用'?' r':' g')+'">'+esc2f(d.修订状态.状态)+' · '+esc2f(d.修订状态.类别)+'</span>';
  }else{
    h+='<span class="cx-tag g">'+esc2f(d.分类)+'</span>';
    if(d.仙材)h+='<span class="cx-tag r">仙材</span>';
  }
  h+='</div><div class="cx-grid">';
  if(isGu){
    h+='<div><span>转数</span><b>'+d.转数+' 转</b></div>'+
       '<div><span>流派</span><b>'+esc2f(d.流派||'待校订')+'</b></div>'+
       '<div><span>真元消耗</span><b>'+(s.真元==null?'—':s.真元)+'</b></div>'+
       '<div><span>冷却</span><b>'+(s.冷却==null?'—':s.冷却+' 回合')+'</b></div>'+
       '<div><span>收录册</span><b>'+esc2f(s.收录册||'—')+'</b></div>'+
       '<div><span>可结算词条</span><b>'+((s.effects||[]).length)+' 条</b></div>'+
       '<div><span>当前境界</span><b>'+esc2f(me.realm||'—')+'</b></div>'+
       '<div><span>释放门槛</span><b>'+(E.guRankOf(d.名称)==null?'未接入战斗':(E.canCastGu(d.名称,me.zhuan)?'已解锁':'需 '+d.转数+' 转'))+'</b></div>';
  }else{
    h+='<div><span>分类</span><b>'+esc2f(d.分类)+'</b></div>'+
       '<div><span>出现次数</span><b>'+(d.出现次数==null?'—':d.出现次数)+'</b></div>'+
       '<div><span>求证</span><b>'+esc2f(d.求证||'—')+'</b></div>'+
        '<div><span>仙材</span><b>'+(d.仙材?'是':'否')+'</b></div>'+
        '<div><span>获取方式</span><b>'+esc2f(matSourceOf(d))+'</b></div>';
  }
  h+='</div>';
  if(!isGu)h+='<div class="cx-sec">作用说明</div><div class="cx-text">'+esc2f(d.作用说明||'—')+'</div>'+
    '<div class="cx-sec">获取方式</div><div class="cx-text">'+esc2f(matSourceOf(d))+'</div>';
  else h+=cxGuSections(d,s);
  if(isGu)h+='<div class="cx-sec"><button class="mini" id="cxRefineBtn" type="button">查看合炼路线</button></div>';
  if(mask&&mask.querySelector){
    var ob=mask.querySelector('.ov-box');
    if(isGu){
      var af=window.QM_LH?window.QM_LH(d.名称):'lh_default.png';
      var art='<div class="cx-detail-art"><img src="'+af+'" alt="蛊立绘" decoding="async"></div>';
      h='<div class="cx-detail-wrap with-art">'+art+'<div class="cx-detail-main">'+h+'</div></div>';
      if(ob)ob.classList.add('cx-art-box');
    }else if(ob)ob.classList.remove('cx-art-box');
  }
  body.innerHTML=h;if(mask)mask.hidden=false;
  var rb=$('#cxRefineBtn');if(rb)rb.onclick=function(){cxRefineRoute(d,kind);};}
function renderBattleStage(){
  var stage=$('#btStage'),fc=$('#fightCard');if(!stage)return;
  var S=bt2fS(),f=me&&(me.spar||me.fight);
  if(!f||!f.units||!f.units.length){
    stage.classList.add('bt-hide');if(fc)fc.classList.remove('bt-on');S.lastHp={};S.waiting=false;return;}
  stage.classList.remove('bt-hide');if(fc)fc.classList.add('bt-on');
  var us=f.units,pr=f.progress||{},spar=!!me.spar;
  var waiting=spar?(me.spar.waiting===me.spar.you):!!me.waitingAction;
  if(waiting&&!S.waiting)S.act++;
  S.waiting=waiting;
  var cur=waiting?'me':null;
  S.units=us;
  var tr=$('#btTrack');if(tr)tr.innerHTML=btTrackHTML(us,pr,cur);
  var rn=$('#btRound');if(rn)rn.textContent=Math.max(1,Number(S.act)||1);
  var ctx={zy:me.zhenyuan,zyMax:me.zhenyuanMax,power:me.power,spar:spar,progress:pr};S.ctx=ctx;
  var er=$('#btEnemyRow'),ar=$('#btAllyRow');
  if(er)er.innerHTML=us.filter(function(u){return !btAlly(u);}).map(function(u){return btCardHTML(u,true,ctx,cur);}).join('');
  if(ar)ar.innerHTML=us.filter(function(u){return btAlly(u);}).map(function(u){return btCardHTML(u,false,ctx,cur);}).join('');
  var logs=(f.logs&&f.logs.length?f.logs:(me.logs||[]));
  var lg=$('#btLog');if(lg){lg.innerHTML=btLogHTML(logs);lg.scrollTop=lg.scrollHeight;}
  us.forEach(function(u){var p=S.lastHp[u.id];
    if(p!=null){var d=Math.round((u.hp||0)-p);if(d<0)btFloat(u.id,''+d,'dmg');else if(d>0)btFloat(u.id,'+'+d,'heal');}
    S.lastHp[u.id]=u.hp||0;});
  if(!S.bound){S.bound=true;
    stage.addEventListener('click',function(e){
      var c=e.target&&e.target.closest?e.target.closest('.bt-card'):null;if(!c)return;
      var id=c.getAttribute?c.getAttribute('data-uid'):null;
      var u=(S.units||[]).filter(function(x){return x.id===id;})[0];if(!u)return;
      openBtUnit(u,!btAlly(u),S.ctx||ctx);});}
}



// ===== 阶段2u：用户批注裁定（摆摊 / 杀招 / 传送 / 组队 / 隐藏悬赏） =====
let u2StallData=[],u2TeleportMode=false,u2InviteFrom=null;
function u2StallOpen(){send({type:'stall_list'});}
/* 2X_ONLINE_BEGIN */
/* ===== 阶段2x：摆摊面板（服务端权威） ===== */
function onlineBag(){
  const out=[],eq=(me&&me.equipped)||[],inv=(me&&me.inventory)||{};
  Object.keys(inv).forEach(n=>{const q=+inv[n]||0;if(q>0)out.push({name:n,q:q,kind:'物品'});});
  const cnt={};((me&&me.bag)||[]).forEach(n=>{cnt[n]=(cnt[n]||0)+1;});
  Object.keys(cnt).forEach(n=>out.push({name:n,q:cnt[n],kind:'蛊虫'}));
  const gs=(me&&me.guStock)||{};
  Object.keys(gs).forEach(n=>{const q=+gs[n]||0;if(q>0)out.push({name:n,q:q,kind:'蛊虫'});});
  return out.filter(x=>eq.indexOf(x.name)<0).map((x,i)=>{x.id='OB'+i;return x;});
}
function u2StallRender(d){
  u2StallData=d.items||[];
  if(!window.ST)return;
  const o={
    closable:true,
    balance:(d.stones==null?((me&&me.stones)||0):d.stones),
    fee:d.fee,
    listings:(d.items||[]).map(x=>({id:x.id,name:x.name,price:x.price,stock:x.qty,
      seller:x.sellerNick||x.seller,mine:!!(me&&x.seller===me.accountId),
      kind:x.kind,school:x.school,turn:x.turn,desc:x.desc})),
    slots:(d.mine||[]).map(x=>({id:x.id,name:x.name,qty:x.qty,price:x.price,
      kind:x.kind,school:x.school,turn:x.turn,desc:x.desc})),
    bag:onlineBag(),
    onList:p=>send({type:'stall_add',name:p.name,kind:p.kind,qty:p.qty,price:p.price}),
    onBuy:p=>send({type:'stall_buy',id:p.id,qty:p.qty}),
    onUnlist:p=>send({type:'stall_cancel',id:p.id})
  };
  if(ST.isOpen())ST.update(o);else ST.open(o);
}
/* 2X_ONLINE_END */
let u2KillTab='owned',u2KillNote='';
function u2KillOpen(){u2KillTab='owned';send({type:'killmove_query'});u2KillRender();}
function u2KillRender(){
  const t=u2KillTab;
  let h='<div class="tabs" style="margin-bottom:10px">'+
    '<button data-killtab="owned" class="'+(t==='owned'?'on':'')+'">已有杀招</button>'+
    '<button data-killtab="deduce" class="'+(t==='deduce'?'on':'')+'">推演杀招</button></div>';
  if(t==='owned'){
    h+='<div class="kv"><div>已有杀招：<b>（暂无）</b></div>'+
       '<div>杀招数据表 / 合炼规则仍挂起；界面先按本轮批注做出来。</div></div>';
  }else{
    h+='<div class="kv"><div>推演杀招：<b>（暂无）</b></div>'+
       '<div>推演算法 / 消耗 / 成功率待定；切回「已有杀招」看已收录页。</div></div>';
  }
  if(u2KillNote)h+='<div class="tnote" style="margin-top:8px">'+u2KillNote+'</div>';
  h+='<div class="tnote" style="margin-top:8px">当前页签：<b>'+(t==='owned'?'已有杀招':'推演杀招')+'</b> · 默认打开为已有杀招。</div>';
  modal('杀 招 · 空窍面板右侧',h);
  $('#mBody').querySelectorAll('[data-killtab]').forEach(b=>b.onclick=()=>{
    u2KillTab=b.getAttribute('data-killtab');u2KillRender();});
}
function u2TeamOpen(to){send({type:'team_invite',to:to});}
function u2TeleportStart(){
  const rad=(E&&E.teleportRadiusOf)?E.teleportRadiusOf(me.equipped||[]):0;
  if(!rad)return toast('需先装备洞地蛊 / 星门蛊（冒险层）');
  u2TeleportMode=true;if(typeof MM!=='undefined'){MM.markMode=false;}
  openBigMap();toast('传送模式：在大地图点选「已探索无迷雾」且半径 '+rad+' 格内的目标');}
function u2OnMessage(m){
  if(m.type==='stall'){u2StallRender(m);return true;}
  if(m.type==='killmoves'){u2KillNote=m.说明||'';
    if($('#modal').classList.contains('on')&&$('#mTitle').textContent.indexOf('杀 招')>=0)u2KillRender();
    return true;}
  if(m.type==='team_invite'){u2InviteFrom=m.from;
    modal('组 队 邀 请',m.nick+' 邀请你组队 <button class="mini" id="u2Accept">接 受</button>');
    const b=$('#u2Accept');if(b)b.onclick=()=>{send({type:'team_accept'});closeModal();};return true;}
  if(m.type==='nick_audit'){toast('昵称状态：'+m.state);return true;}
  return false;}
(function(){
  const cv=$('#bmCanvas');if(!cv)return;
  cv.addEventListener('click',e=>{
    if(!u2TeleportMode||typeof MM==='undefined'||MM.moved)return;
    const rect=cv.getBoundingClientRect?cv.getBoundingClientRect():{left:0,top:0};
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const c=Math.floor((x-MM.ox)/MM.zoom),r=Math.floor((y-MM.oy)/MM.zoom);
    if(r<0||r>=E.WORLD.rows||c<0||c>=E.WORLD.cols)return;
    u2TeleportMode=false;send({type:'teleport',r,c});closeBigMap();});
})();


/* ===== 阶段2w：材料获取方式同源兜底 ===== */
function matSourceOf(d){
  if(!d)return '未知';
  const v=d.获取方式||(E.MAT_SOURCES&&E.MAT_SOURCES[d.名称]);
  return (v&&String(v).trim())?v:'未知';
}
