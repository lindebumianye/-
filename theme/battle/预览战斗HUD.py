# -*- coding: utf-8 -*-
"""战斗 HUD 真实战斗态预览：
隔离 runtime/server 起服(8892) → Edge 登录 → 开窍三轮 → 点【开始闯关】→ 截图。
只读正式文件：不替换 client.html；告警条仅在页面运行时注入隐藏，不写进 client。
产物：预览/战斗HUD重构_预览.png
必须用 pythoncore-3.15-64 的 python 跑（含 playwright + PIL）。
"""
import os, sys, time, shutil, subprocess, atexit
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RSERVER = os.path.join(ROOT, 'runtime', 'server')
OUT = os.path.join(ROOT, '预览', '战斗HUD重构_预览.png')
TMP = os.path.join(ROOT, 'theme', 'battle', '_preview')
PORT = 8892
os.makedirs(TMP, exist_ok=True)
os.makedirs(os.path.dirname(OUT), exist_ok=True)

DB = os.path.join(TMP, 'hud_preview.db')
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

    # 登录
    for sel, v in [('#url', 'ws://127.0.0.1:%d' % PORT), ('#aid', 'hud_preview'),
                   ('#code', 'TEST-ONLY'), ('#nick', 'HUD预览')]:
        try: pg.eval_on_selector(sel, '(e,v)=>e.value=v', v)
        except Exception: pass
    try: pg.eval_on_selector('#pass', '(e,v)=>e.value=v', 'test1234')
    except Exception: pass
    pg.click('#connect')
    pg.wait_for_function('()=>window.me && window.me.accountId', timeout=25000)
    print('登录成功 phase=', pg.evaluate('()=>window.me.phase'))

    # 开窍：反复按住推进（每轮结算后服务端会把 holding 置 false），直到 done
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

    # 跳过新手引导 & 隐藏告警条（仅运行时注入，不写 client）
    for _ in range(6):
        try: pg.click('#qgSkip', timeout=1200); pg.wait_for_timeout(250)
        except Exception: break
    pg.evaluate("()=>{var b=document.getElementById('qmBuildBar');if(b)b.style.display='none';"
                "var g=document.getElementById('qmGuide');if(g)g.style.display='none';}")

    # 真实入口：演武广场「进入闯关」= battle_start 服务端意图（战斗面板随 me.fight 打开）
    pg.evaluate("()=>window.send&&window.send({type:'battle_start',kind:'arena'})")
    pg.wait_for_function("()=>window.me&&window.me.fight&&document.getElementById('fightCard').classList.contains('on')", timeout=20000)
    # 面板内【开始闯关】按钮此时可见，点一次（同场战斗内服务端会拒绝重开，不影响当前态）
    try: pg.click('#btnFight', timeout=2500)
    except Exception: pass
    pg.wait_for_function("()=>document.body.classList.contains('qm-battle')"
                         "&&document.querySelectorAll('#btStage .bt-card').length>0", timeout=20000)
    # 等「当前不能开战」toast 自然消失（2600ms）再截图，避免浮层脏画面
    pg.wait_for_timeout(3300)
    # 战斗态下告警条可能重建，再隐藏一次
    pg.evaluate("()=>{var b=document.getElementById('qmBuildBar');if(b)b.style.display='none';"
                "var g=document.getElementById('qmGuide');if(g)g.style.display='none';}")
    pg.wait_for_timeout(500)

    probe = pg.evaluate("""async ()=>{
      function cs(sel){var e=document.querySelector(sel);if(!e)return null;var c=getComputedStyle(e);
        return {bg:c.backgroundColor,bgImg:(c.backgroundImage||'').slice(0,120),blur:c.backdropFilter||c.webkitBackdropFilter,
                pos:c.position,disp:c.display,color:c.color,z:c.zIndex};}
      function rect(sel){var e=document.querySelector(sel);if(!e)return null;var r=e.getBoundingClientRect();
        return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];}
      var imgOk=false;
      try{var im=new Image();im.src='战斗背景.png';
        if(!im.complete)await new Promise(function(r){im.onload=r;im.onerror=r;setTimeout(r,3000);});
        imgOk=im.naturalWidth>0;}catch(e){}
      return JSON.stringify({
        cards:document.querySelectorAll('#btStage .bt-card').length,
        enemy:document.querySelectorAll('#btStage .bt-card.enemy').length,
        ally:document.querySelectorAll('#btStage .bt-card.ally').length,
        zlabel:cs('#btStage .bt-zlabel'),
        zone:cs('#btStage .bt-zone'),
        card:cs('#btStage .bt-card'),
        log:cs('#qm3bLog'),
        page:cs('#qm3bRight'),
        tail:cs('#fightCardTail'),
        stage:cs('#btStage'),
        turnbar:cs('#btStage .bt-turnbar'),
        rectTail:rect('#fightCardTail'),rectPage:rect('#qm3bRight'),rectLog:rect('#qm3bLog'),
        rectTurn:rect('#btStage .bt-turnbar'),rectStage:rect('#btStage'),
        logPos:(function(){var e=document.getElementById('qm3bLog');if(!e)return null;
          var c=getComputedStyle(e),p=e.parentNode,pc=p?getComputedStyle(p):null;
          return {left:c.left,right:c.right,top:c.top,bottom:c.bottom,transform:c.transform,
                  parentTransform:pc?pc.transform:null,parentFilter:pc?pc.backdropFilter:null};})(),
        canvasBg:cs('#fightCard.on'),imageLoaded:imgOk,
        bodyCls:document.body.className.slice(0,120)
      });}""")
    print('布局探针:', probe)
    pg.screenshot(path=OUT)
    print('PAGEERRORS:', PAGEERRORS if PAGEERRORS else '(空)')
    br.close()

print('截图完成:', OUT, os.path.getsize(OUT), 'bytes')
