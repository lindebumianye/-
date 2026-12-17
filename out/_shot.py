# -*- coding: utf-8 -*-
# 用法: py -3 _shot.py <skin:off|dark|pixel_a|qingyan> <outpath> [wait_ms]
import sys, json
from playwright.sync_api import sync_playwright
skin = sys.argv[1]; outp = sys.argv[2]; wait = int(sys.argv[3]) if len(sys.argv) > 3 else 2200
BASE = "http://127.0.0.1:8795/client.html"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000); pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid','skinview01'); set('code','QINGMAO-2026'); if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);} set('pass','view1234'); if(document.getElementById('nick')) set('nick','看皮01');}""")
    pg.click("#connect"); pg.wait_for_timeout(3000)
    for _ in range(12):
        c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length){bs[0].click(); return true;} return false; }""")
        if not c: break
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(1200)
    pg.evaluate("""()=>{ try{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length)bs[0].click(); }catch(e){} }""")
    pg.click("#qmSetBtn"); pg.wait_for_timeout(400)
    pg.click('#qmSetSkins button[data-skin="%s"]' % skin); pg.wait_for_timeout(1500)
    if pg.locator("#qmSetClose").is_visible(): pg.click("#qmSetClose")
    pg.wait_for_timeout(wait)
    try:
        a = pg.evaluate("()=>{ try{ var r=window.QM_TILE_ART.audit(); return JSON.stringify(r).slice(0,400); }catch(e){ return 'audit err '+e.message; } }")
        print("audit:", a)
        pos = pg.evaluate("()=>{ try{ return (window.me&&me.x!==undefined)?JSON.stringify({x:me.x,y:me.y,mapR:me.mapR,mapC:me.mapC}):'no me'; }catch(e){ return 'e:'+e.message; } }")
        print("pos:", pos)
    except Exception as e:
        print("eval err", e)
    pg.screenshot(path=outp)
    b.close()
print("saved", outp)