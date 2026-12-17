
/* ===== 阶段3d：摆摊按钮事件委托 + 私聊气泡版（参考用户示例）===== */
(function(){
  'use strict';
  if(typeof document==='undefined'||!document.addEventListener)return;
  var $=function(s,r){return (r||document).querySelector(s);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

  /* ---- 1) 摆摊：按钮无论何时渲染、被谁覆盖过，都点得开 ---- */
  document.addEventListener('click',function(e){
    var t=e.target,b=t&&t.closest?t.closest('#u2Stall'):null;
    if(!b)return;
    e.preventDefault();
    if(b.onclick)b.onclick=null;               /* 清掉 3b/2u 的历史绑定，避免重复发 stall_list */
    if(typeof window.u2StallOpen==='function')window.u2StallOpen();
    else if(window.toast)window.toast('摆摊模块未就绪，请刷新页面',true);
  },true);

  /* ---- 2) 私聊：左好友列表 + 右气泡，Enter 发送 / Shift+Enter 换行 ---- */
  window.QM3D_FRIEND_CUR=null;
  window.QM3D_FRIEND_Q='';
  function bubbleHTML(x){
    var mine=!!x.mine;
    return '<div class="fr3-row '+(mine?'mine':'him')+'">'+
      '<div class="fr3-av">'+(mine?'我':'友')+'</div>'+
      '<div><div class="fr3-nick">'+esc(x.from||(mine?'我':''))+'</div>'+
      '<div class="fr3-bubble">'+esc(x.text)+'</div></div></div>';
  }
  function drawMsgs(cur){
    var box=$('#fr3Msg');if(!box)return;
    var arr=(window.chatLog||[]).slice(-40);
    box.innerHTML=arr.length?arr.map(bubbleHTML).join(''):
      '<div class="fr3-empty">暂无消息，打个招呼吧</div>';
    box.scrollTop=box.scrollHeight;
  }
  window.openFriends=function(focusId,focusNick){
    var me=window.me||{},fs=me.friends||[],reqs=window.FRIEND_REQS||[],
        inbox=me.chatInbox||[],q=window.QM3D_FRIEND_Q||'';
    var cur=(typeof focusId==='string'&&focusId)?focusId:
            (window.QM3D_FRIEND_CUR||fs[0]||'');
    window.QM3D_FRIEND_CUR=cur;
    var shown=fs.filter(function(f){return !q||String(f).toLowerCase().indexOf(q.toLowerCase())>=0;});
    var h='<div class="fr3" id="fr3Box"><div class="fr3-l">'+
      '<div class="fr3-head">仙 友 · '+fs.length+' 位</div>'+
      '<div class="fr3-search"><input id="fr3Search" placeholder="搜索好友…" value="'+esc(q)+'"></div>'+
      '<div class="fr3-list">';
    if(reqs.length){
      h+='<div class="fr3-group">待处理请求 · '+reqs.length+'</div>';
      reqs.forEach(function(r){
        h+='<div class="fr3-item fr3-req"><b>'+esc(r.from_nick||r.from)+'</b> 请求加好友'+
          '<div><button class="mini" data-fa="'+esc(r.from)+'">同意</button>'+
          '<button class="mini" data-fr="'+esc(r.from)+'">拒绝</button></div></div>';
      });
    }
    if(inbox.length){
      h+='<div class="fr3-group">离线留言</div><div class="fr3-item"><div class="fr3-sub">'+
        inbox.map(function(x){return '【'+esc(x.from_nick||x.from)+'】'+esc(x.text);}).join('　')+
        '</div><button class="mini" data-fread="1" style="margin-top:4px">清空</button></div>';
    }
    if(!fs.length&&!reqs.length)h+='<div class="fr3-empty">还没有好友<br>点其他玩家面板「加好友」发送请求</div>';
    h+='<div class="fr3-group">好 友 · '+shown.length+'</div>';
    shown.forEach(function(f){
      h+='<div class="fr3-item'+(f===cur?' on':'')+'" data-fp="'+esc(f)+'">'+esc(f)+
        (f===focusId&&focusNick?'<div class="fr3-sub">'+esc(focusNick)+'</div>':'')+'</div>';
    });
    h+='</div></div><div class="fr3-r">'+
      '<div class="fr3-chathead">私 聊 · '+esc(cur||'—')+'</div>'+
      '<div class="fr3-msg" id="fr3Msg"></div>'+
      '<div class="fr3-foot"><textarea id="fr3Input" rows="1" placeholder="说点什么…（Enter 发送，Shift+Enter 换行）"></textarea>'+
      '<button class="mini fr3-send" id="fr3Send" type="button">发送</button></div>'+
      '<div class="note" style="font-size:9px;margin-top:5px">好友私聊不限距离；陌生人需与对方在同一地块</div>'+
      '</div></div>';
    if(window.modal)window.modal('好 友 / 私 聊',h);
    var body=$('#mBody');if(!body)return;
    drawMsgs(cur);
    function say(){
      var inp=$('#fr3Input');if(!inp||!cur)return;
      var t=(inp.value||'').trim().slice(0,120);if(!t)return;
      if(window.send)window.send({type:'chat',to:cur,text:t});
      window.chatLog=window.chatLog||[];
      window.chatLog.push({from:'我',text:t,mine:true});
      inp.value='';inp.style.height='auto';
      drawMsgs(cur);inp.focus();
    }
    var sd=$('#fr3Send');if(sd)sd.onclick=say;
    var ii=$('#fr3Input');
    if(ii){
      ii.addEventListener('input',function(){ii.style.height='auto';
        ii.style.height=Math.min(ii.scrollHeight,90)+'px';});
      ii.addEventListener('keydown',function(e){
        if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();say();}});
    }
    var sq=$('#fr3Search');if(sq)sq.addEventListener('input',function(){
      window.QM3D_FRIEND_Q=sq.value;window.openFriends(cur,focusNick);
      var n=$('#fr3Search');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}});
    body.querySelectorAll('[data-fp]').forEach(function(b){b.onclick=function(){
      window.QM3D_FRIEND_CUR=b.getAttribute('data-fp');
      window.openFriends(b.getAttribute('data-fp'),focusNick);};});
    body.querySelectorAll('[data-fa]').forEach(function(b){b.onclick=function(){
      var f=b.getAttribute('data-fa');
      if(window.send)window.send({type:'friend_accept',from:f});
      window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==f;});
      window.openFriends(cur,focusNick);};});
    body.querySelectorAll('[data-fr]').forEach(function(b){b.onclick=function(){
      var f=b.getAttribute('data-fr');
      if(window.send)window.send({type:'friend_reject',from:f});
      window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==f;});
      window.openFriends(cur,focusNick);};});
    var rd2=$('[data-fread]');if(rd2)rd2.onclick=function(){
      if(window.send)window.send({type:'chat_read'});
      if(window.closeModal)window.closeModal();};
  };

  /* 小地图收起 → 聊天面板自动上移拉长 */
  (function(){
    function sync(){
      var m=document.getElementById('miniWrap');
      if(!m)return;
      var folded=m.classList&&m.classList.contains('collapsed');
      if(document.body)document.body.classList.toggle('qm-mini-folded',!!folded);
    }
    setInterval(sync,400);sync();
  })();
})();
