# -*- coding: utf-8 -*-
"""把「养蛊面板 v0.4.4」补丁追加进 client.html 的两个追加块。

契约只剥离 BEGIN/END 追加块后再比对基线，所以补丁放追加块里不破契约。
补丁内容：
  · QM_SETTINGS_CSS：养蛊按钮 + 面板样式（只作用于新增节点）
  · QM_SETTINGS_JS ：养蛊按钮 + 面板（读快照 guCare，按钮发 gu_feed 意图）
幂等：检测到「养蛊面板 v0.4.4 补丁」即跳过。
"""
import io, os

RT = os.path.dirname(os.path.abspath(__file__))
P = os.path.abspath(os.path.join(RT, '..', 'styles', 'base', 'client.html'))
CSS_END = '/* ===== QM_SETTINGS_CSS_END ===== */'
JS_END = '// ===== QM_SETTINGS_JS_END ====='
MARK = '养蛊面板 v0.4.4 补丁'

CSS = r'''
/* ===== 养蛊面板 v0.4.4 补丁（追加块内，契约豁免区）===== */
#qmCareBtn{position:fixed;left:8px;bottom:calc(86px + env(safe-area-inset-bottom,0px));
width:38px;height:38px;z-index:96;box-sizing:border-box;display:flex;align-items:center;
justify-content:center;border:1px solid var(--gold);border-radius:9px;background:#141b1f;
color:var(--gold);font-size:16px;letter-spacing:0;cursor:pointer;
-webkit-tap-highlight-color:transparent}
#qmCareBtn:hover,#qmCareBtn.on{background:#22303a;border-color:#e8c46a}
#qmCareBtn:active{transform:scale(.94)}
body.qm-phase-login #qmCareBtn,body.qm-phase-kai #qmCareBtn,body.qm-battle #qmCareBtn{display:none}
#qmCareMask{position:fixed;inset:0;z-index:112;display:none;align-items:center;
justify-content:center;padding:16px;background:rgba(4,7,9,.82);backdrop-filter:blur(2px)}
#qmCareMask.on{display:flex}
#qmCarePanel{width:min(430px,94vw);max-height:86vh;display:flex;flex-direction:column;
overflow:hidden;background:#181c1f;border:1px solid var(--gold);border-radius:14px;
box-shadow:0 12px 40px rgba(0,0,0,.6)}
.qmCareHead{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;
border-bottom:1px solid var(--line);color:var(--gold);font-size:15px;letter-spacing:3px}
.qmCareHead button{font-size:11px;padding:4px 10px;border:1px solid var(--line);border-radius:6px;
background:#141b1f;color:var(--ink);cursor:pointer;letter-spacing:1px}
#qmCareBody{padding:10px 14px 16px;overflow:auto}
.qmCareTop{font-size:11px;color:var(--dim);letter-spacing:1px;margin:2px 0 8px}
.qmCareEmpty{padding:18px 6px;color:var(--dim);font-size:12px;line-height:1.7}
.qmCareCard{margin:8px 0;padding:10px 12px;border:1px solid var(--line);border-radius:10px;
background:#10161a}
.qmCareName{display:flex;align-items:center;gap:8px;color:var(--ink);font-size:13px;letter-spacing:1px}
.qmCareName i{font-style:normal;font-size:10px;padding:1px 6px;border:1px solid var(--line);
border-radius:6px;color:var(--gold)}
.qmCareName b.weak{font-weight:400;font-size:10px;padding:1px 6px;border-radius:6px;
background:#3a1d1d;border:1px solid #8a4a4a;color:#ff9d9d}
.qmCareRow{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:10px;color:var(--dim)}
.qmCareRow span{width:26px;flex:none}
.qmCareRow em{font-style:normal;width:64px;flex:none;text-align:right;color:var(--ink);font-size:10px}
.qmBar{flex:1;height:7px;border-radius:4px;background:#22292e;overflow:hidden}
.qmBar i{display:block;height:100%;background:var(--gold)}
.qmBar.grow i{background:#6fa8a0}
.qmCareMeta{margin-top:7px;font-size:10px;color:var(--dim);letter-spacing:.5px}
.qmCareFoods{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.qmCareFood{flex:1 1 120px;min-width:104px;padding:6px 8px;border:1px solid var(--line);
border-radius:8px;background:#141b1f;color:var(--ink);font-size:11px;text-align:left;cursor:pointer;
letter-spacing:.5px}
.qmCareFood small{display:block;margin-top:3px;color:var(--dim);font-size:9px;letter-spacing:0}
.qmCareFood:hover{border-color:#8a7648}
.qmCareFood.off{opacity:.45}
.qmCareTip{margin-top:12px;font-size:9px;color:var(--dim);line-height:1.7;letter-spacing:.5px}
'''

JS = r'''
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
  var btn=document.createElement('div');
  btn.id='qmCareBtn'; btn.setAttribute('role','button'); btn.tabIndex=0;
  btn.textContent='蛊'; btn.title='养蛊';
  var mask=document.createElement('div'); mask.id='qmCareMask';
  mask.innerHTML='<div id="qmCarePanel"><div class="qmCareHead"><span>养 蛊</span>'+
    '<button id="qmCareClose" type="button">关闭</button></div>'+
    '<div id="qmCareBody"></div></div>';
  document.body.appendChild(btn); document.body.appendChild(mask);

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
          (c['虚弱']?'<b class="weak">虚弱 · 伤害 −15%</b>':'')+'</div>'+
        '<div class="qmCareRow"><span>饱食</span><div class="qmBar"><i style="width:'+sat+'%"></i></div>'+
          '<em>'+Math.round(sat)+'/100</em></div>'+
        '<div class="qmCareRow"><span>成长</span><div class="qmBar grow"><i style="width:'+
          Math.round(grow/cap*100)+'%"></i></div><em>'+grow+'/'+cap+'</em></div>'+
        '<div class="qmCareMeta">释放耗真元 '+(c['真元']||45)+'</div>';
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
    h+='<div class="qmCareTip">饱食每小时 −2；喜食 +40 饱食 / +3 成长，能吃 +25 / +1；'+
      '同种材料每天最多 8 次；饱食低于 30 进入虚弱，蛊伤 −15%。</div>';
    box.innerHTML=h;
  }
  btn.addEventListener('click',function(){ mask.classList.contains('on')?close():open(); });
  btn.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(); } });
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
'''

s = io.open(P, encoding='utf-8').read()
if MARK in s:
    print('补丁已存在，跳过')
else:
    if CSS_END not in s or JS_END not in s:
        raise SystemExit('找不到追加块结束标记')
    i = s.rfind(CSS_END)
    s = s[:i] + CSS + s[i:]
    j = s.rfind(JS_END)
    s = s[:j] + JS + s[j:]
    io.open(P, 'w', encoding='utf-8', newline='\n').write(s)
    print('已追加养蛊面板补丁到', P)