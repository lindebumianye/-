/* runtime/客户端_信件与退出.js —— v0.4.16
 * ① 设置面板加「账 号 / 退出登录」（清本机凭证后回登录界面）
 * ② 好友面板头部加「信 件」按钮 + 未读红点；信件面板可查看并领取附件
 * 只改 <style id="qmSettingsCss"> 与 <script id="qmSettingsJs"> 两个追加块，base 区不动。
 * 幂等；执行后同步 5 份 client.html。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const F = path.join(ROOT, 'server', 'client.html');
let t = fs.readFileSync(F, 'utf8');

if (t.includes('v0.4.16 信件 / 退出登录')) { console.log('已是新版，跳过'); process.exit(0); }

/* ---------- ① CSS ---------- */
const CSS = `
/* ===== v0.4.16 信件 / 退出登录 ===== */
#qmSetLogout{display:block;width:100%;margin:2px 0 8px;padding:10px 12px;border:1px solid rgba(200,168,106,.45);
  border-radius:10px;background:rgba(120,40,36,.18);color:#e8d9b4;font:600 14px/1.25 inherit;text-align:left;cursor:pointer}
#qmSetLogout small{display:block;margin-top:4px;font-weight:400;font-size:11px;color:#b9a888;letter-spacing:0}
#qmSetLogout:active{background:rgba(150,50,44,.28)}
.qmMailBtn{position:relative;margin-left:auto;padding:2px 9px;font-size:11px}
#qmMailBadge{display:none;min-width:15px;height:15px;margin-left:4px;padding:0 3px;border-radius:8px;
  background:#c8443c;color:#fff;font:700 10px/15px inherit;text-align:center;vertical-align:middle}
#qmMailBox{display:flex;flex-direction:column;gap:8px;max-height:62vh;overflow:auto;padding:2px}
.qmMailItem{border:1px solid rgba(200,168,106,.28);border-radius:10px;padding:9px 10px;background:rgba(20,18,14,.5)}
.qmMailItem.unread{border-color:rgba(200,168,106,.72);background:rgba(38,32,20,.62)}
.qmMailTop{display:flex;align-items:baseline;gap:8px}
.qmMailTop b{flex:1;font-size:13px;color:#f0e3c2;font-weight:600}
.qmMailTop span{font-size:10px;color:#9c8f78}
.qmMailItem.unread .qmMailTop b::after{content:"·未读";margin-left:6px;font-size:9px;color:#e0a94a;font-weight:400}
.qmMailFrom{margin-top:2px;font-size:10px;color:#9c8f78}
.qmMailBody{margin-top:6px;font-size:12px;line-height:1.55;color:#ded1b4;white-space:pre-wrap}
.qmMailAtt{margin-top:7px;padding:5px 8px;border-radius:8px;background:rgba(200,168,106,.12);
  font-size:11.5px;color:#e8d9b4}
.qmMailDone{margin-top:7px;font-size:11px;color:#8f846f}
.qmMailGet{margin-top:8px;padding:5px 16px}
.qmMailEmpty{padding:26px 12px;text-align:center;font-size:12px;line-height:1.8;color:#a89a80}
`;
const CSS_END = '/* ===== QM_SETTINGS_CSS_END ===== */';
if (!t.includes(CSS_END)) throw new Error('CSS 锚点未命中');
t = t.replace(CSS_END, CSS.trim() + '\n' + CSS_END);

/* ---------- ② 设置面板加「账 号」一节 ---------- */
const OLD_TIP = `        '<div class="qmSetTip">切换后立即生效，选择会保存在本机。<br>'+
          '默认仍是原版；版本状态与热更检查也在本面板内。</div>'+
      '</div></div>';`;
const NEW_TIP = `        '<div class="qmSetTip">切换后立即生效，选择会保存在本机。<br>'+
          '默认仍是原版；版本状态与热更检查也在本面板内。</div>'+
        '<div class="qmSetSec">账 号</div>'+
        '<button class="qmSetLogout" id="qmSetLogout" type="button">退 出 登 录'+
          '<small>清掉本机登录记忆，回到登录界面</small></button>'+
        '<div class="qmSetTip">退出只清本机凭证，存档仍在服务器，重新登录即可继续。</div>'+
      '</div></div>';`;
if (!t.includes(OLD_TIP)) throw new Error('设置面板锚点未命中');
t = t.replace(OLD_TIP, NEW_TIP);

/* ---------- ③ JS ---------- */
const JS = `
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
`;
const JS_END = '// ===== QM_SETTINGS_JS_END =====';
if (!t.includes(JS_END)) throw new Error('JS 锚点未命中');
t = t.replace(JS_END, JS.trim() + '\n' + JS_END);

fs.writeFileSync(F, t);
console.log('已改 server/client.html');

const copies = ['styles/base/client.html', 'app/src/main/assets/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html'];
for (const rel of copies) {
  const f = path.join(ROOT, rel);
  if (fs.existsSync(f)) { fs.copyFileSync(F, f); console.log('已覆盖：' + rel); }
}
const sizes = [F].concat(copies.map(r => path.join(ROOT, r))).filter(f => fs.existsSync(f)).map(f => fs.statSync(f).size);
console.log('client.html 体积：' + Array.from(new Set(sizes)).join(' / ') + '（应只有 1 个值）');