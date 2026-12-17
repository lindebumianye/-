
/* ===== 阶段3b：聊天 / 好友请求 / 传送蛊 / 摆摊绑定 / 战斗重排 / 22×22 小地图 ===== */
(function(){
  'use strict';
  if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
  var $=function(s){return document.querySelector(s);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var toast=function(s,warn){if(window.toast)window.toast(s,!!warn,2600);};
  window.WORLD_CHAT=window.WORLD_CHAT||[];
  window.FRIEND_REQS=window.FRIEND_REQS||[];
  window.QM3B_TELE_GU=null;

  /* ---- 1) 战斗左右镜像：左=战斗画面，右上=交互，右下=日志 ---- */
  try{
    var fc=document.getElementById('fightCard'),left=document.getElementById('qm3aLeft'),
        stage=document.getElementById('btStage');
    if(fc&&left&&stage&&!document.getElementById('qm3bRight')){
      var right=document.createElement('div');right.id='qm3bRight';
      var blog=left.querySelector('.bt-log');
      var bot=document.createElement('div');bot.id='qm3bLog';
      if(blog)bot.appendChild(blog);
      right.appendChild(left);right.appendChild(bot);
      fc.appendChild(right);
    }
  }catch(e){}

  /* ---- 2) 摆摊等按钮：不再依赖「先打开大地图」才绑定 ---- */
  function bindWorldButtons(){
    var b=$('#u2Stall');if(b)b.onclick=function(){if(window.u2StallOpen)u2StallOpen();};
    var k=$('#u2Kill');if(k)k.onclick=function(){if(window.u2KillOpen)u2KillOpen();};
    var t=$('#bmTravel');if(t&&!t.dataset.qm3b)t.onclick=function(){
      window.QM3B_TRAVEL=!window.QM3B_TRAVEL;
      t.textContent='直达：'+(window.QM3B_TRAVEL?'开（点格子）':'关');
      toast(window.QM3B_TRAVEL?'直达模式：点已探索/已标记格子':'直达模式已关');
      t.dataset.qm3b='1';
    };
  }
  bindWorldButtons();setTimeout(bindWorldButtons,300);

  /* ---- 3) 聊天面板：世界 / 系统 双页 ---- */
  window.render3bChat=function(){
    var box=$('#chatList');if(!box)return;
    var arr=(window.WORLD_CHAT||[]).slice(-60);
    var me=window.me;
    box.innerHTML=arr.map(function(x){
      var mine=!!(me&&x.from===me.accountId);
      var fr=!!(me&&(me.friends||[]).indexOf(x.from)>=0);
      var cls=mine?'mine':(fr?'friend':'stranger');
      if(mine)return '<div class="cm-row mine"><span class="cm-msg">'+esc(x.text)+
        '</span><span class="cm-name">'+esc(x.nick)+'</span></div>';
      return '<div class="cm-row '+cls+'"><span class="cm-name">'+esc(x.nick)+
        '</span><span class="cm-msg">'+esc(x.text)+'</span></div>';
    }).join('')||'<div class="cm-row sys">世界频道暂无消息，打个招呼吧</div>';
    box.scrollTop=box.scrollHeight;
  };
  window.qm3bWorldChat=function(x){
    if(!x)return;
    window.WORLD_CHAT.push(x);
    if(window.WORLD_CHAT.length>120)window.WORLD_CHAT.shift();
    if(window.render3bChat)window.render3bChat();
  };
  var tabs=$('#chatTabs');
  if(tabs)tabs.addEventListener('click',function(e){
    if(window.QM3M_TABS_OWNED)return;   /* 3m：页签由 3e/3m 统一接管，避免私聊页露出系统日志 */
    var b=e.target.closest?e.target.closest('button[data-ct]'):null;if(!b)return;
    var w=b.getAttribute('data-ct')==='world';
    tabs.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});
    var cw=$('#chatWorld'),cs=$('#chatSys');
    if(cw)cw.style.display=w?'flex':'none';
    if(cs)cs.style.display=w?'none':'block';
    if(w&&window.render3bChat)window.render3bChat();
  });
  function sendWorld(){
    var i=$('#chatInput');if(!i)return;
    var t=(i.value||'').trim().slice(0,120);if(!t){toast('消息不能为空',true);return;}
    if(window.send)window.send({type:'world_chat',text:t});
    i.value='';
  }
  var cg=$('#chatGo');if(cg)cg.onclick=sendWorld;
  var ci=$('#chatInput');if(ci)ci.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();sendWorld();}});

  /* ---- 4) 好友请求：对方同意后才互为好友 ---- */
  window.qm3bFriendReq=function(x){
    if(!x||!x.from)return;
    window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==x.from;});
    window.FRIEND_REQS.push(x);
    toast('【'+x.from_nick+'】请求加你好友，点「好友 / 私聊」处理');
    if(window.openFriends)window.openFriends();
  };
  window.qm3bFriendResult=function(x){
    toast((x&&x.msg)||'好友请求已处理');
    if(window.openFriends&&$('#fr2Box'))window.openFriends();
  };
  /* 覆盖旧 openFriends：两栏（好友/请求 + 私聊），Enter 发送 */
  window.openFriends=function(focusId,focusNick){
    var me=window.me||{},fs=me.friends||[],reqs=window.FRIEND_REQS||[],
        inbox=me.chatInbox||[],recent=window.chatLog||[];
    var cur=(typeof focusId==='string'&&focusId)?focusId:(fs[0]||'');
    var h='<div class="fr2" id="fr2Box"><div class="fr2-l"><div class="lb" style="margin-bottom:5px">好友 '+fs.length+' 位</div>';
    reqs.forEach(function(r){
      h+='<div class="fr2-item fr2-req">'+esc(r.from_nick)+' 请求加好友<br>'+
        '<button class="mini" data-fa="'+esc(r.from)+'">同意</button>'+
        '<button class="mini" data-fr="'+esc(r.from)+'">拒绝</button></div>';
    });
    if(inbox.length)h+='<div class="kv" style="color:var(--gold);font-size:10px">离线留言：'+
      inbox.map(function(x){return '【'+esc(x.from_nick)+'】'+esc(x.text);}).join('　')+'</div>';
    if(!fs.length&&!reqs.length)h+='<div class="kv" style="font-size:10px">还没有好友 · 点其他玩家面板「加好友」发送请求</div>';
    fs.forEach(function(f){
      h+='<div class="fr2-item'+(f===cur?' on':'')+'" data-fp="'+esc(f)+'">'+esc(f)+
        (f===focusId&&focusNick?'（'+esc(focusNick)+'）':'')+'</div>';
    });
    h+='<button class="mini" data-fread="1" style="margin-top:6px">清空离线留言</button></div>';
    h+='<div class="fr2-r"><div class="lb" style="margin-bottom:4px">私 聊 · '+esc(cur||'—')+'</div>'+
      '<div class="fr2-msg" id="fr2Msg">'+
      recent.slice(-20).map(function(x){return '<div class="'+(x.mine?'fr2-me':'fr2-him')+'">'+
        esc(x.from||'我')+'：'+esc(x.text)+'</div>';}).join('')+
      (!recent.length?'<div class="lb">暂无消息</div>':'')+'</div>'+
      '<div class="fr2-i"><input id="fr2Input" placeholder="说点什么…（Enter 发送）">'+
      '<button class="mini" id="fr2Send">发送</button></div>'+
      '<div class="note" style="font-size:9px;margin-top:5px">好友私聊不限距离；陌生人需与对方在同一地块</div>'+
      '</div></div>';
    if(window.modal)window.modal('好 友 / 私 聊',h);
    var body=$('#mBody');if(!body)return;
    function say(){
      var inp=$('#fr2Input');if(!inp||!cur)return;
      var t=(inp.value||'').trim().slice(0,120);if(!t)return;
      if(window.send)window.send({type:'chat',to:cur,text:t});
      window.chatLog=window.chatLog||[];window.chatLog.push({from:'我',text:t,mine:true});
      inp.value='';window.openFriends(cur,focusNick);
    }
    var sd=$('#fr2Send');if(sd)sd.onclick=say;
    var ii=$('#fr2Input');if(ii)ii.addEventListener('keydown',function(e){
      if(e.key==='Enter'){e.preventDefault();say();}});
    body.querySelectorAll('[data-fp]').forEach(function(b){b.onclick=function(){
      window.openFriends(b.getAttribute('data-fp'),focusNick);};});
    body.querySelectorAll('[data-fa]').forEach(function(b){b.onclick=function(){
      var f=b.getAttribute('data-fa');if(window.send)window.send({type:'friend_accept',from:f});
      window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==f;});
      window.openFriends();};});
    body.querySelectorAll('[data-fr]').forEach(function(b){b.onclick=function(){
      var f=b.getAttribute('data-fr');if(window.send)window.send({type:'friend_reject',from:f});
      window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==f;});
      window.openFriends();};});
    var rd=$('[data-fread]');if(rd)rd.onclick=function(){
      if(window.send)window.send({type:'chat_read'});if(window.closeModal)window.closeModal();};
  };

  /* ---- 5) 放大地图上的可用传送蛊按钮 ---- */
  window.render3bTeleGu=function(){
    var box=$('#bmTeleGu');if(!box)return;
    var me=window.me,list=(me&&me.teleportGu)||[];
    if(!list.length){box.innerHTML='';box.style.display='none';return;}
    box.style.display='flex';
    box.innerHTML=list.map(function(n){return '<button data-tg="'+esc(n)+'">'+esc(n)+'</button>';}).join('');
    box.querySelectorAll('[data-tg]').forEach(function(b){b.onclick=function(){
      window.QM3B_TELE_GU=b.getAttribute('data-tg');
      window.QM3B_TRAVEL=true;
      var t=$('#bmTravel');if(t)t.textContent='直达：开（'+window.QM3B_TELE_GU+'）';
      toast('已选传送蛊【'+window.QM3B_TELE_GU+'】，点已探索/已标记格子直达');};});
  };

  /* ---- 6) 包裹 render：每次快照刷新聊天/传送蛊/小地图 ---- */
  try{
    var oldRender=window.render;
    if(typeof oldRender==='function'&&!oldRender.__qm3b){
      window.render=function(){
        var r=oldRender.apply(this,arguments);
        try{
          if(window.me&&window.me.worldChat){
            window.WORLD_CHAT=window.me.worldChat.slice(-120);
          }
          if(window.render3bChat)window.render3bChat();
          if(window.render3bTeleGu)window.render3bTeleGu();
          if(typeof drawMini==='function')drawMini();
        }catch(e){}
        return r;
      };
      window.render.__qm3b=true;
    }
  }catch(e){}
})();

/* ---- 7) 小地图：以玩家为中心 22×22（人物视口 11×11 的两倍） ---- */
function drawMini(){
  if(typeof document==='undefined'||typeof document.querySelector!=='function')return;
  var g=(typeof mmCtx==='function')?mmCtx('#miniMap'):null;if(!g)return;
  var cv=document.querySelector('#miniMap');if(!cv)return;
  /* 3g：小地图面板拉成长方形 → 横向 22 列 / 纵向 16 行，格子仍为正方形（8×8） */
  var SX=22,SY=16,W=cv.width||176,H=cv.height||128,cw=W/SX,ch=H/SY;
  var rows=(typeof mmRows==='function')?mmRows():300,cols=(typeof mmCols==='function')?mmCols():400;
  var t=(typeof tile!=='undefined'&&tile)?tile:(window.tile||{});
  var cr=Number(t.r)||Math.floor(rows/2),cc=Number(t.c)||Math.floor(cols/2);
  var r0=cr-Math.floor(SY/2),c0=cc-Math.floor(SX/2);
  g.fillStyle='#080b0e';g.fillRect(0,0,W,H);
  var E2=(typeof E!=='undefined'&&E)?E:(window.E||window.ENGINE||null);
  for(var dr=0;dr<SY;dr++)for(var dc=0;dc<SX;dc++){
    var r=r0+dr,c=c0+dc;
    if(r<0||c<0||r>=rows||c>=cols)continue;
    var ex=(typeof mmExplored==='function')?mmExplored(r,c):false;
    var nm=(E2&&E2.tileWorld)?E2.tileWorld(r,c):'';
    g.fillStyle=(typeof mmColor==='function')?mmColor(nm,ex):(ex?'#2a3a30':'#10151a');
    g.fillRect(dc*cw,dr*ch,cw-0.5,ch-0.5);
  }
  var me=(window.me||{});
  (me.marks||[]).forEach(function(m){
    var dc=m.c-c0,dr=m.r-r0;if(dc<0||dr<0||dc>=SX||dr>=SY)return;
    g.fillStyle=(typeof markColor==='function')?markColor(m.kind):'#e8c46a';
    g.fillRect(dc*cw-1,dr*ch-1,3,3);
  });
  var px=(cc-c0+0.5)*cw,py=(cr-r0+0.5)*ch;
  g.fillStyle='#ffe9a8';g.beginPath();g.arc(px,py,Math.max(3,cw*0.55),0,Math.PI*2);g.fill();
  g.strokeStyle='#7a5a20';g.lineWidth=1;g.stroke();
  g.strokeStyle='#b99a5b';g.lineWidth=1;g.strokeRect(.5,.5,W-1,H-1);
  var lab=document.querySelector('#miniLabel');
  if(lab)lab.textContent='小地图 · 周围 '+SX+'×'+SY+' 格 · 点击放大';
}
