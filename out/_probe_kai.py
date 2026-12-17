# -*- coding: utf-8 -*-
import time, sys, json, os
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216"
os.makedirs(OUT, exist_ok=True)
BASE = "http://127.0.0.1:8795/client.html"
ACC = "skinview01"; PASS = "view1234"; NICK = "看皮01"

def login(pg):
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000)
    pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid','%s'); set('code','QINGMAO-2026'); if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);} set('pass','%s'); if(document.getElementById('nick')) set('nick','%s');}""" % (ACC, PASS, NICK))
    pg.click("#connect")
    pg.wait_for_timeout(2500)

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    login(pg)
    print("status", pg.inner_text("#status")[:100])
    print("login vis", pg.locator("#login").is_visible(), "kai vis", pg.locator("#kai").is_visible())
    # 关掉引导
    for _ in range(8):
        clicked = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过|下一步|知道了/.test(b.innerText)); if(bs.length){bs[0].click(); return bs[0].innerText;} return ''; }""")
        print("tut click:", repr(clicked))
        if not clicked: break
        pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, "k0_开窍.png"))
    # 找按住按钮
    info = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>({id:b.id,t:(b.innerText||'').replace(/\\s+/g,'').slice(0,20)})); return bs; }""")
    print("visible buttons:", info)
    b.close()
print("errs", errs[:4])