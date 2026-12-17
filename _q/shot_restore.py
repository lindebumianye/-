# -*- coding: utf-8 -*-
# 用法: python shot_restore.py <tag> <port> <skin1,skin2>
import sys, os, json
from playwright.sync_api import sync_playwright
tag, port, skins = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
OUT = r'E:\安卓工程\预览\核查_1216'
BASE = f'http://127.0.0.1:{port}/client.html'
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='msedge', headless=True)
    pg = b.new_page(viewport={'width': 1400, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(f"""
      (()=>{{const W=window.WebSocket; window.WebSocket=function(u,p){{ try{{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:{port}'; }}catch(e){{}} return p?new W(u,p):new W(u); }};
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;}})();
    """)
    pg.goto(BASE, wait_until='load', timeout=30000); pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid','skinview01'); set('code','QINGMAO-2026'); if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);} set('pass','view1234'); if(document.getElementById('nick')) set('nick','看皮01');}""")
    pg.click('#connect'); pg.wait_for_timeout(3000)
    for _ in range(12):
        c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length){bs[0].click(); return true;} return false; }""")
        if not c: break
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(1200)
    pg.evaluate("""()=>{ try{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length)bs[0].click(); }catch(e){} }""")
    pos = pg.evaluate("()=>{ try{ return {r:window.me&&me.mapR, c:window.me&&me.mapC}; }catch(e){ return 'err '+e.message; } }")
    print('pos', pos)
    for skin in skins:
        pg.click('#qmSetBtn'); pg.wait_for_timeout(400)
        pg.click('#qmSetSkins button[data-skin="%s"]' % skin); pg.wait_for_timeout(1600)
        if pg.locator('#qmSetClose').is_visible(): pg.click('#qmSetClose')
        pg.wait_for_timeout(1400)
        p = os.path.join(OUT, '回植_%s_%s.png' % (tag, skin))
        pg.screenshot(path=p)
        vis = pg.evaluate("""()=>{ try{ const ts=[...document.querySelectorAll('#mapGrid .tile')]; const names={}; for(const t of ts){ const tx=(t.innerText||'').trim().split('\\n')[0]; if(tx) names[tx]=(names[tx]||0)+1; } return {tiles:ts.length, names:Object.entries(names).sort((a,b)=>b[1]-a[1]).slice(0,8)}; }catch(e){ return 'e:'+e.message; } }""")
        print(skin, '->', p, 'visible', vis, 'errs', errs[:3])
    b.close()