# -*- coding: utf-8 -*-
"""生成 _fx预览.html：从 server/client.html 抽「第 16 批」CSS/JS，配简化战斗卡，供 Edge 无头截图。"""
import io, os

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = io.open(os.path.join(WB, 'server', 'client.html'), encoding='utf-8').read()

c0 = H.index('/* ===== 第 16 批：战斗特效层')
c1 = H.index('/* ===== QM_SETTINGS_CSS_END ===== */')
css = H[c0:c1]
j0 = H.index('// ===== 第 16 批：战斗特效层')
j1 = H.index('// ===== QM_SETTINGS_JS_END =====')
js = H[j0:j1]

TPL = u'''<!doctype html><html lang="zh"><head><meta charset="utf-8">
<title>战斗特效预览</title>
<style>
body{background:#0b1013;color:#dfe8ea;font:13px/1.6 "Microsoft YaHei",system-ui,sans-serif;margin:0;padding:22px 0}
.stage{position:relative;width:640px;margin:0 auto}
.bt-field{display:flex;flex-direction:column;gap:58px;padding:14px 0}
.bt-row{display:flex;gap:16px;justify-content:center}
.bt-card{position:relative;width:200px;padding:14px;border-radius:11px;
  border:1px solid #2c3a3e;background:linear-gradient(180deg,#151d20,#0e1416);
  box-shadow:0 6px 18px #0008}
.bt-card.ally{border-color:#2f4a3a}
.bt-card.enemy{border-color:#4a2f2f}
.bt-name{font-weight:700;margin-bottom:9px;letter-spacing:1px}
.bt-bar{height:9px;border-radius:5px;background:#1b2428;overflow:hidden}
.bt-bar i{display:block;height:100%;background:#c0524a}
#hud{position:fixed;left:14px;bottom:12px;color:#8fa2a8;font-size:12px;letter-spacing:.5px}
__CSS__
</style></head><body>
<div class="stage" id="fightCard"><div id="btStage"><div class="bt-field">
  <div class="bt-zone enemy"><div class="bt-row" id="btEnemyRow"></div></div>
  <div class="bt-zone ally"><div class="bt-row" id="btAllyRow"></div></div>
</div></div></div>
<div id="hud"></div>
<script src="engine.js"></script>
<script>window.E=window.ENGINE;</script>
<script>
function card(host,name,side,hp){
  var d=document.createElement('div');
  d.className='bt-card '+side;d.id='bt_'+name;
  d.innerHTML='<div class="bt-name">'+name+'</div><div class="bt-bar"><i style="width:'+hp+'%"></i></div>';
  document.getElementById(host).appendChild(d);
}
card('btAllyRow','我','ally',82);
card('btEnemyRow','野猪','enemy',64);
var P=new URLSearchParams(location.search);
var F=parseFloat(P.get('f')||'0');
if(F>0){
  var _st=setTimeout;
  window.setTimeout=function(fn,ms){return _st(fn,ms>200?999999:ms);};
  var s=document.createElement('style');
  s.textContent='#btFxLayer *{animation-play-state:paused!important;animation-delay:-'+F+'ms!important}';
  document.head.appendChild(s);
}
</script>
<script>
__JS__
</script>
<script>
var P2=new URLSearchParams(location.search);
var gu=P2.get('gu')||'水箭蛊';
if(P2.get('sim')){
  /* 端到端：用真引擎跑三只蛊，把真实日志逐条推进 me.fight.logs，看轮询能不能接住 */
  var EU=window.ENGINE;
  var prof=EU.makeSecretProfile('花酒传承',3,6000);
  var mu={id:'me',me:true,name:'我',hp:6000,max:6000,atk:40,speed:16,statuses:{}};
  var en=EU.makeEnemy('boss',6000,prof,'e1');en.name='野猪';en.id='e1';en.speed=9;en.statuses={};
  var pl={equipped:['水箭蛊','冰锥蛊','熊力蛊'],zhenyuan:9999,zhenyuanMax:9999,power:40,dmgMul:1,
    cooldowns:{},buffs:{},hots:{},level:4,zhuan:8,fight:{}};
  var cx={units:[mu,en],player:pl,target:'e1',worldDays:100,rng:function(){return 0.5;},logs:[]};
  var all=[];
  try{
    all=all.concat(EU.resolvePlayerAction(cx,['水箭蛊'],false,false).logs||[]);
    all=all.concat(EU.resolvePlayerAction(cx,['冰锥蛊'],false,false).logs||[]);
    all=all.concat(EU.resolvePlayerAction(cx,['熊力蛊'],false,false).logs||[]);
  }catch(e){all.push('ERR '+e.message);}
  window.me={fight:{logs:[],units:[mu,en]}};
  var LG=window.me.fight.logs,ix=0;
  setInterval(function(){ if(ix<all.length)LG.push(all[ix++]); },380);
  setInterval(function(){
    var L=document.getElementById('btFxLayer');
    var cl=[];
    if(L)for(var i=0;i<L.children.length;i++)cl.push(String(L.children[i].className).replace('fx ',''));
    document.getElementById('hud').textContent='SIM '+all.length+' 条 · 已推 '+ix+
      ' · 层内 '+(L?L.children.length:0)+' ['+(cl.join(' / ')||'-')+']';
  },200);
}else{
  setTimeout(function(){
    try{
      if(P2.get('panel')){
        /* 走真实快捷键链路：Ctrl+Alt+F */
        document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',ctrlKey:true,altKey:true,bubbles:true}));
        var pn=document.getElementById('qmFxPanel');
        var inp=document.getElementById('qmFxIn');
        if(pn&&inp&&gu){inp.value=gu;inp.dispatchEvent(new Event('input',{bubbles:true}));}
        document.getElementById('hud').textContent='面板 '+(pn?'已弹出':'没弹')+
          (pn?' · 按钮 '+(pn.querySelectorAll('button').length):'');
        return;
      }
      if(P2.get('shock')){
        /* 只拍命中冲击浪：跳过飞行，直接在敌卡中心甩一圈，然后把动画钉在 --f 的时刻 */
        var cc=QM_FX.colorOf(gu), r=(document.querySelector('#btEnemyRow .bt-card')||{}).getBoundingClientRect?document.querySelector('#btEnemyRow .bt-card').getBoundingClientRect():{left:250,top:20,width:200,height:100};
        QM_FX.shockAt(gu, r.left+r.width/2, r.top+r.height/2);
        var hold=parseFloat(P2.get('h')||'170');
        var lt=document.getElementById('btFxLayer');
        var made=lt?lt.lastElementChild:null;
        var info='冲击浪 '+gu+' · 族 '+QM_FX.kindOf(gu)+' · '+cc[0]+' · 时刻 '+hold+'ms';
        var fix=function(){
          /* 虚拟时间会快进 kill 的定时器，元素可能已被移除 —— 重新挂回去再钉住动画 */
          if(made&&!made.parentNode&&lt)lt.appendChild(made);
          var ns=document.querySelectorAll('#btFxLayer .fx,#btFxLayer .fx *');
          for(var i=0;i<ns.length;i++){
            ns[i].style.animationPlayState='paused';
            ns[i].style.animationDelay='-'+hold+'ms';
          }
          document.getElementById('hud').textContent=info;
        };
        fix(); setInterval(fix,60);
        return;
      }
      if(P2.get('miss'))QM_FX.miss(gu);else QM_FX.play(gu);
      var st=QM_FX.stats?QM_FX.stats():{n:-1,y0:-1,y1:-1};
      document.getElementById('hud').textContent=gu+' · 造型 '+QM_FX.shapeOf(gu)+
        ' · 底色 '+QM_FX.colorOf(gu)[0]+' · 类型 '+QM_FX.mainType(gu)+
        ' · 粒子 '+st.n+' y['+st.y0+','+st.y1+']';
      setInterval(function(){
        var s2=QM_FX.stats?QM_FX.stats():{n:-1,y0:-1,y1:-1};
        document.getElementById('hud').textContent=gu+' · 造型 '+QM_FX.shapeOf(gu)+
          ' · 底色 '+QM_FX.colorOf(gu)[0]+' · 类型 '+QM_FX.mainType(gu)+
          ' · 粒子 '+s2.n+' y['+s2.y0+','+s2.y1+']';
      },120);
    }catch(e){document.getElementById('hud').textContent='ERR '+e.message;}
  },30);
}
</script>
</body></html>'''

out = TPL.replace('__CSS__', css).replace('__JS__', js)
p = os.path.join(WB, '_fx预览.html')
io.open(p, 'w', encoding='utf-8', newline='\n').write(out)
print('写入 %s  (%d 字节, css %d / js %d)' % (p, len(out.encode('utf-8')), len(css), len(js)))