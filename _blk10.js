
/* ===== 阶段3e：私聊消息进聊天面板 + 弹窗时隐藏小地图 ===== */
(function(){
  'use strict';
  if(typeof document==='undefined'||!document.addEventListener)return;
  var $=function(s,r){return (r||document).querySelector(s);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

  window.QM3E_PM={};        /* from_id -> 消息数组 */
  window.QM3E_UNREAD=0;
  window.QM3E_CUR='';

  function tab(){
    var b=$('#chatTabs button[data-ct="pm"]');return b;
  }
  function active(){
    var w=$('#chatWorld'),p=$('#chatPm'),s=$('#chatSys');
    var isPm=p&&p.style.display!=='none';
    return isPm;
  }
  function setTab(which){
    var b,all=document.querySelectorAll('#chatTabs button');
    for(var i=0;i<all.length;i++)all[i].classList.toggle('on',all[i].getAttribute('data-ct')===which);
    if($('#chatWorld'))$('#chatWorld').style.display=which==='world'?'flex':'none';
    if($('#chatPm'))$('#chatPm').style.display=which==='pm'?'flex':'none';
    if($('#chatSys'))$('#chatSys').style.display=which==='sys'?'block':'none';
    if(which==='pm'){window.QM3E_UNREAD=0;var d=$('#pmUnread');if(d)d.style.display='none';renderPm();}
  }
  /* 接管页签点击（3b 只处理 world/sys） */
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('#chatTabs button[data-ct]'):null;
    if(!b)return;
    setTab(b.getAttribute('data-ct'));
  },true);

  function friends(){
    var m=window.me;return (m&&m.friends)||[];
  }
  function nickOf(id){
    var m=window.me;
    if(m&&m.accountId===id)return m.nick||'我';
    var ps=(window.tile&&window.tile.players)||[];
    for(var i=0;i<ps.length;i++)if(ps[i].accountId===id||ps[i].id===id)return ps[i].nick||id;
    return id;
  }
  function renderSel(){
    var s=$('#pmSel');if(!s)return;
    var fs=friends(),cur=window.QM3E_CUR||fs[0]||'';
    var html='<option value="">选择私聊对象</option>';
    fs.forEach(function(f){html+='<option value="'+esc(f)+'"'+(f===cur?' selected':'')+'>'+esc(nickOf(f))+'</option>';});
    /* 有来信但还不是好友的，也列出来 */
    Object.keys(window.QM3E_PM).forEach(function(k){
      if(fs.indexOf(k)<0)html+='<option value="'+esc(k)+'"'+(k===cur?' selected':'')+'>'+esc(nickOf(k))+'</option>';
    });
    /* 3h：同格陌生人也可私聊（好友不限距离） */
    var tilePs=(window.tile&&window.tile.players)||[];
    tilePs.forEach(function(x){
      var id=x.accountId||x.id;
      if(!id||fs.indexOf(id)>=0||window.QM3E_PM[id])return;
      html+='<option value="'+esc(id)+'"'+(id===cur?' selected':'')+'>'+esc('[同格] '+(x.nick||id))+'</option>';
    });
    s.innerHTML=html;
    if(cur)s.value=cur;
  }
  function renderPm(){
    renderSel();
    var box=$('#pmList');if(!box)return;
    var cur=window.QM3E_CUR||($('#pmSel')?$('#pmSel').value:'');
    window.QM3E_CUR=cur;
    var arr=(window.QM3E_PM[cur]||[]).slice(-50);
    var me=window.me;
    box.innerHTML=arr.map(function(x){
      var mine=!!(me&&x.from_id===me.accountId);
      return '<div class="pm-row '+(mine?'mine':'him')+'">'+
        (mine?'<span class="pm-msg">'+esc(x.text)+'</span><span class="pm-name">'+esc(me.nick||'我')+'</span>'
             :'<span class="pm-name">'+esc(x.from_nick||x.from_id)+'</span><span class="pm-msg">'+esc(x.text)+'</span>')+
        '</div>';
    }).join('')||'<div class="cm-row sys">暂无私聊消息 · 点「好友面板」或玩家面板发起</div>';
    box.scrollTop=box.scrollHeight;
  }
  window.qm3eChat=function(m){
    var from=String(m.from||m.from_id||m.from_nick||'?');
    window.QM3E_PM[from]=window.QM3E_PM[from]||[];
    window.QM3E_PM[from].push({from_id:from,from_nick:m.from_nick||from,text:m.text,days:m.days});
    window.QM3E_CUR=from;
    if(!active()){
      window.QM3E_UNREAD++;
      var d=$('#pmUnread');if(d){d.style.display='inline-block';d.textContent=window.QM3E_UNREAD>9?'9+':window.QM3E_UNREAD;}
      /* 阶段3e：不再弹窗 —— 消息已经进「私聊」页，页签红点提示即可 */
    }else{
      renderPm();
    }
    renderSel();
    /* 仅当好友/私聊弹窗【当前确实开着】才同步刷新；否则不要把已关闭的弹窗又弹出来 */
    var _m=$('#modal');
    if(_m&&_m.classList.contains('on')&&$('#fr3Box')&&typeof window.openFriends==='function'){
      try{window.openFriends(window.QM3E_CUR);}catch(e){}
    }
  };
  document.addEventListener('change',function(e){
    if(!e.target||e.target.id!=='pmSel')return;
    window.QM3E_CUR=e.target.value;renderPm();
  });
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t&&t.closest&&t.closest('#pmOpenFriends')){
      if(window.openFriends)window.openFriends(window.QM3E_CUR||'');return;
    }
    if(t&&t.closest&&t.closest('#pmGo'))sendPm();
  });
  document.addEventListener('keydown',function(e){
    if(e.target&&e.target.id==='pmInput'&&e.key==='Enter'){e.preventDefault();sendPm();}
  });
  function sendPm(){
    var i=$('#pmInput');if(!i)return;
    var t=(i.value||'').trim().slice(0,120);if(!t)return;
    var cur=window.QM3E_CUR||($('#pmSel')?$('#pmSel').value:'');
    if(!cur){if(window.toast)window.toast('先选择私聊对象',true);return;}
    if(window.send)window.send({type:'chat',to:cur,text:t});
    var me=window.me||{};
    window.QM3E_PM[cur]=window.QM3E_PM[cur]||[];
    window.QM3E_PM[cur].push({from_id:me.accountId||'me',from_nick:me.nick||'我',text:t,mine:true});
    window.chatLog=window.chatLog||[];
    window.chatLog.push({from:me.nick||'我',text:t,mine:true});
    i.value='';renderPm();
  }

  /* 弹窗打开时把小地图压到后面（避免右上角那块盖住弹窗关闭按钮） */
  function syncZ(){
    var open=(function(){var m=document.getElementById('modal'),s=document.getElementById('stOverlay');
      return (m&&m.classList.contains('on'))||(s&&!s.classList.contains('st-hidden'));})();
    var w=document.getElementById('miniWrap');
    if(w)w.style.visibility=open?'hidden':'visible';
  }
  setInterval(syncZ,300);

  /* 好友请求也不再弹居中 toast：只登记到好友面板，私聊页签亮红点 */
  window.qm3bFriendReq=function(x){
    if(!x||!x.from)return;
    window.FRIEND_REQS=window.FRIEND_REQS||[];
    window.FRIEND_REQS=window.FRIEND_REQS.filter(function(r){return r.from!==x.from;});
    window.FRIEND_REQS.push({from:x.from,from_nick:x.from_nick||x.from,text:x.text||''});
    var d=$('#pmUnread');if(d){d.style.display='inline-block';d.textContent='!';}
    var m=$('#modal');
    if(m&&m.classList.contains('on')&&$('#fr3Box')&&typeof window.openFriends==='function'){
      try{window.openFriends(window.QM3E_CUR||'');}catch(e){}
    }
  };

  window.qm3eSetTab=setTab;
  window.qm3eRenderPm=renderPm;
  /* 首屏同步一次 */
  setTimeout(function(){renderSel();renderPm();},200);
})();
