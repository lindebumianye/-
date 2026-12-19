# -*- coding: utf-8 -*-
"""战斗「操作页标签置底 + 内容在上」真实战斗态预览 + order/几何实测。
隔离 runtime/server 起服(8893) → Edge 登录 → 开窍 → battle_start(arena) →
面板点【开始闯关】→ 截图 + getComputedStyle(order)/getBoundingClientRect 探针。
只读正式 client.html；告警条/引导条仅在页面运行时注入隐藏，绝不写进 client。
产物：预览/战斗标签置底_预览.png（1280×720）
必须用 pythoncore-3.15-64 的 python 跑（含 playwright + PIL）。
"""
import os, sys, time, subprocess, atexit
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RSERVER = os.path.join(ROOT, 'runtime', 'server')
OUT = os.path.join(ROOT, '预览', '战斗标签置底_预览.png')
TMP = os.path.join(ROOT, 'theme', 'battle', '_preview')
PORT = 8895
os.makedirs(TMP, exist_ok=True)
os.makedirs(os.path.dirname(OUT), exist_ok=True)

DB = os.path.join(TMP, 'tabs_preview.db')
for f in (DB, DB + '-wal', DB + '-shm'):
    try: os.remove(f)
    except OSError: pass

env = dict(os.environ, PORT=str(PORT), HOST='127.0.0.1', DB=DB, QM_AUTO_WS='1')
proc = subprocess.Popen(['node', 'index.js'], cwd=RSERVER, env=env,
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(lambda: proc.terminate())
time.sleep(2)
if proc.poll() is not None:
    print('隔离服启动失败'); sys.exit(1)

PAGEERRORS = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
    pg = br.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)
    pg.on('pageerror', lambda e: PAGEERRORS.append(str(e)[:200]))
    pg.goto('http://127.0.0.1:%d/client.html' % PORT, wait_until='load', timeout=30000)

    for sel, v in [('#url', 'ws://127.0.0.1:%d' % PORT), ('#aid', 'tabs_preview'),
                   ('#code', 'TEST-ONLY'), ('#nick', '标签置底预览')]:
        try: pg.eval_on_selector(sel, '(e,v)=>e.value=v', v)
        except Exception: pass
    try: pg.eval_on_selector('#pass', '(e,v)=>e.value=v', 'test1234')
    except Exception: pass
    pg.click('#connect')
    pg.wait_for_function('()=>window.me && window.me.accountId', timeout=25000)
    print('登录成功 phase=', pg.evaluate('()=>window.me.phase'))

    t0 = time.time()
    while time.time() - t0 < 90:
        st = pg.evaluate('()=>({done:!!(window.me&&window.me.kai&&window.me.kai.done),'
                         'phase:window.me&&window.me.phase,round:window.me&&window.me.kai&&window.me.kai.round})')
        if st['done']: break
        try: pg.evaluate("()=>window.send&&window.send({type:'kaiqiao_hold',on:true})")
        except Exception: pass
        pg.wait_for_timeout(300)
    else:
        print('开窍超时'); br.close(); sys.exit(1)
    pg.evaluate("()=>window.send&&window.send({type:'kaiqiao_pick',index:0})")
    pg.wait_for_function("()=>window.me && window.me.phase==='world'", timeout=15000)
    print('开窍完成 phase=', pg.evaluate('()=>window.me.phase'))

    for _ in range(6):
        try: pg.click('#qgSkip', timeout=1200); pg.wait_for_timeout(250)
        except Exception: break
    pg.evaluate("()=>{var b=document.getElementById('qmBuildBar');if(b)b.style.display='none';"
                "var g=document.getElementById('qmGuide');if(g)g.style.display='none';}")

    pg.evaluate("()=>window.send&&window.send({type:'battle_start',kind:'arena'})")
    pg.wait_for_function("()=>window.me&&window.me.fight&&document.getElementById('fightCard').classList.contains('on')", timeout=20000)
    try: pg.click('#btnFight', timeout=2500)
    except Exception: pass
    pg.wait_for_function("()=>document.body.classList.contains('qm-battle')"
                         "&&document.querySelectorAll('#btStage .bt-card').length>0", timeout=20000)
    pg.wait_for_timeout(3300)
    pg.evaluate("()=>{var b=document.getElementById('qmBuildBar');if(b)b.style.display='none';"
                "var g=document.getElementById('qmGuide');if(g)g.style.display='none';}")
    pg.wait_for_timeout(500)

    probe = pg.evaluate("""async ()=>{
      function R(e){if(!e)return null;var r=e.getBoundingClientRect();
        return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),
                r:Math.round(r.right),b:Math.round(r.bottom)};}
      function Rs(sel){return R(document.querySelector(sel));}
      function C(sel){var e=document.querySelector(sel);if(!e)return null;var c=getComputedStyle(e);
        return {pos:c.position,disp:c.display,order:c.order,flex:c.flex,z:c.zIndex,
                bg:c.backgroundColor,bgImg:(c.backgroundImage||'').slice(0,90),
                blur:c.backdropFilter||c.webkitBackdropFilter,border:c.borderColor,color:c.color};}
      var left=document.getElementById('qm3aLeft');
      var kids=left?Array.prototype.map.call(left.children,function(e){
        var c=getComputedStyle(e);return {tag:e.tagName.toLowerCase(),id:e.id,cls:String(e.className),
          order:c.order,disp:c.display,rect:R(e)};}):[];
      var imgOk=false;
      try{var im=new Image();im.src='战斗背景.png';
        if(!im.complete)await new Promise(function(r){im.onload=r;im.onerror=r;setTimeout(r,3000);});
        imgOk=im.naturalWidth>0;}catch(e){}
      return JSON.stringify({
        viewport:[innerWidth,innerHeight],
        tabs:{
          leftRect:R(left),
          actPanel:{rect:Rs('#actPanel'),order:C('#actPanel')},
          tabsBar:{rect:Rs('#qm3aLeft>.qm3a-tabs'),order:C('#qm3aLeft>.qm3a-tabs')},
          kids:kids,
          tailRect:Rs('#fightCardTail'),
          rightRect:Rs('#qm3bRight'),
          logParentId:(function(){var e=document.getElementById('qm3bLog');return e&&e.parentNode?e.parentNode.id||e.parentNode.tagName:null;})(),
          logInLeft:!!(left&&left.querySelector('#qm3bLog'))
        },
        six:{
          log:   {rect:Rs('#qm3bLog'),           style:C('#qm3bLog')},
          turn:  {rect:Rs('#btStage .bt-turnbar'),style:C('#btStage .bt-turnbar')},
          enemy: {rect:Rs('#btStage .bt-zone.enemy'),style:C('#btStage .bt-zone.enemy')},
          ally:  {rect:Rs('#btStage .bt-zone.ally'), style:C('#btStage .bt-zone.ally')},
          page:  {rect:Rs('#qm3bRight'),          style:C('#qm3bRight')},
          tail:  {rect:Rs('#fightCardTail'),      style:C('#fightCardTail')}
        },
        cards:{n:document.querySelectorAll('#btStage .bt-card').length,
               enemy:document.querySelectorAll('#btStage .bt-card.enemy').length,
               ally:document.querySelectorAll('#btStage .bt-card.ally').length,
               enemyCardBorder:getComputedStyle(document.querySelector('#btStage .bt-card.enemy')||document.body).borderColor,
               allyCardBorder:getComputedStyle(document.querySelector('#btStage .bt-card.ally')||document.body).borderColor},
        marker:{hud:!!document.getElementById('qmBattleHud'),diag2:!!document.getElementById('qmBtlDiag2'),
                tabs:!!document.getElementById('qmBtlTabs')},
        canvasBg:C('#fightCard.on'),imageLoaded:imgOk,
        bodyCls:document.body.className.slice(0,120)
      });}""")
    print('order/几何探针:', probe)
    pg.screenshot(path=OUT)
    print('PAGEERRORS:', PAGEERRORS if PAGEERRORS else '(空)')
    br.close()

print('截图完成:', OUT, os.path.getsize(OUT), 'bytes')
