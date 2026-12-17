# -*- coding: utf-8 -*-
# 只截青岩层：登录测试服 8795，切 qingyan，出主视口截图。
import os, sys
from playwright.sync_api import sync_playwright

tag = sys.argv[1] if len(sys.argv) > 1 else "shot"
OUT = r"E:\安卓工程\预览\核查_1216\A1打样"
os.makedirs(OUT, exist_ok=True)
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
    pg.wait_for_timeout(800)

    pg.click("#qmSetBtn"); pg.wait_for_timeout(400)
    pg.click('#qmSetSkins button[data-skin="qingyan"]'); pg.wait_for_timeout(1600)
    if pg.locator("#qmSetClose").is_visible(): pg.click("#qmSetClose")
    pg.wait_for_timeout(1600)
    p = os.path.join(OUT, "青岩_实机_%s.png" % tag)
    pg.screenshot(path=p)
    print("->", p)
    b.close()
