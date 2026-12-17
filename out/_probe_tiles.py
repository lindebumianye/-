# -*- coding: utf-8 -*-
import json, os, sys
from playwright.sync_api import sync_playwright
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
    for _ in range(10):
        c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length){bs[0].click(); return true;} return false; }""")
        if not c: break
        pg.wait_for_timeout(300)
    pg.click("#qmSetBtn"); pg.wait_for_timeout(300); pg.click('#qmSetSkins button[data-skin="dark"]'); pg.wait_for_timeout(1200); pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    rows = pg.evaluate("""()=>[...document.querySelectorAll('#mapGrid .tile')].filter(e=>/桥|渡口/.test(e.getAttribute('title')||'')).map(e=>({title:e.getAttribute('title'), cls:e.className, ds:JSON.stringify(e.dataset), bg:getComputedStyle(e).backgroundImage.slice(0,80), bs:getComputedStyle(e).backgroundSize}))""")
    print(json.dumps(rows, ensure_ascii=False, indent=1)[:3000])
    b.close()