# -*- coding: utf-8 -*-
import time, sys, json
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216"
import os; os.makedirs(OUT, exist_ok=True)
BASE = "http://127.0.0.1:8795/client.html"
ACC = "skinview01"; PASS = "view1234"; NICK = "看皮01"

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000)
    pg.wait_for_timeout(2500)
    print("title", pg.title())
    print("vis login", pg.locator("#login").is_visible(), "pass exists", pg.locator("#pass").count(), "url val", pg.input_value("#url"))
    pg.screenshot(path=os.path.join(OUT, "p0_登录页.png"))
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid',%s); set('pass',%s); set('nick',%s); set('code','QINGMAO-2026');}""" % (json.dumps(ACC), json.dumps(PASS), json.dumps(NICK)))
    # 如果密码框不存在于DOM（被折叠），手动注入
    pg.evaluate("""()=>{ if(!document.getElementById('pass')){ const e=document.createElement('input'); e.id='pass'; e.type='password'; e.style.display='none'; document.getElementById('login').appendChild(e); e.value=%s; } }""" % json.dumps(PASS))
    pg.click("#connect")
    pg.wait_for_timeout(2500)
    print("after connect status:", pg.inner_text("#status")[:120])
    print("login vis", pg.locator("#login").is_visible(), "kai vis", pg.locator("#kai").is_visible())
    pg.screenshot(path=os.path.join(OUT, "p1_连接后.png"))
    txt = pg.evaluate("document.body.innerText.slice(0,600)")
    print("body:", txt.replace("\n"," | ")[:500])
    print("errs", errs[:4])
    b.close()