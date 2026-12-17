/* v0.4.18 客户端补丁：信件入口三处 + 修掉「按钮被抹掉」
 * ① fixFriends() 改「仙 友→好 友」时只替换文字节点，不再用 textContent 覆盖（那会把追加的按钮整块删掉）
 * ② 好友面板标题栏按钮：包装 openFriends，面板重建后立刻补按钮（不再靠 500ms 轮询）
 * ③ 主界面玩家面板「好友 / 私聊」左边加常驻「信 件」
 * ④ 设置面板「账 号」上面加一行「信 件」
 * 只动 qmSettingsCss / qmSettingsJs 两个追加块，base 区一行不改。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FILES = [
  path.join(ROOT, 'server', 'client.html'),
  path.join(ROOT, 'styles', 'base', 'client.html'),
  path.join(ROOT, 'app', 'src', 'main', 'assets', 'client.html'),
  path.join(ROOT, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'client.html'),
  path.join(ROOT, 'runtime', 'server', 'client.html'),
];

const CSS_MARK = '/* ===== QM_SETTINGS_CSS_END ===== */';
const JS_MARK = '// ===== QM_SETTINGS_JS_END =====';

const CSS_ADD = `
/* ---- v0.4.18 信件入口：主界面按钮与设置面板按钮上的未读红点 ---- */
#qmMailBadge2,#qmMailBadge3{display:none;min-width:15px;height:15px;margin-left:4px;padding:0 3px;
  border-radius:8px;background:#b6402f;color:#fff;font-size:10px;line-height:15px;text-align:center;
  vertical-align:middle;font-weight:600}
`;

const JS_ADD = `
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
`;

let touched = 0;
for (const f of FILES) {
  if (!fs.existsSync(f)) { console.log('跳过（不存在）：' + f); continue; }
  let s = fs.readFileSync(f, 'utf8');
  const before = s;

  /* ① fixFriends 改文本节点 */
  const oldFix =
    "  function fixFriends(){\n" +
    "    var h=document.querySelector('#fr3Box .fr3-head');\n" +
    "    if(h&&h.textContent.indexOf('仙 友')>=0)\n" +
    "      h.textContent=h.textContent.replace('仙 友','好 友');\n";
  if (s.includes(oldFix)) {
    const newFix =
      "  function fixFriends(){\n" +
      "    var h=document.querySelector('#fr3Box .fr3-head');\n" +
      "    if(h&&h.textContent.indexOf('仙 友')>=0){\n" +
      "      /* v0.4.18：只改文字节点，不再用 textContent 覆盖（覆盖会把追加的『信 件』按钮整块抹掉） */\n" +
      "      var hit=false;\n" +
      "      for(var _i=0;_i<h.childNodes.length;_i++){\n" +
      "        var _n=h.childNodes[_i];\n" +
      "        if(_n&&_n.nodeType===3&&_n.nodeValue.indexOf('仙 友')>=0){\n" +
      "          _n.nodeValue=_n.nodeValue.replace('仙 友','好 友');hit=true;break;\n" +
      "        }\n" +
      "      }\n" +
      "      if(!hit)h.textContent=h.textContent.replace('仙 友','好 友');\n" +
      "    }\n";
    s = s.replace(oldFix, newFix);
  }

  /* ② CSS 追加 */
  if (!s.includes('#qmMailBadge2')) {
    if (!s.includes(CSS_MARK)) throw new Error('找不到 CSS 结束标记：' + f);
    s = s.replace(CSS_MARK, CSS_ADD + CSS_MARK);
  }

  /* ③ JS 追加 */
  if (!s.includes('v0.4.18 信件入口（三处常驻')) {
    if (!s.includes(JS_MARK)) throw new Error('找不到 JS 结束标记：' + f);
    s = s.replace(JS_MARK, JS_ADD + JS_MARK);
  }

  if (s !== before) { fs.writeFileSync(f, s, 'utf8'); touched++; console.log('已改：' + f); }
  else console.log('无变化：' + f);
}
console.log('共改动 ' + touched + ' 份');