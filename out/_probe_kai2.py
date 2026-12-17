# -*- coding: utf-8 -*-
"""走完开窍三次并选天赋，进世界后拍一张默认皮肤截图，打印各面板状态。"""
import json, os, sys, time
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216"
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
    print("status", pg.inner_text("#status")[:90])
    if pg.locator("#kai").is_visible():
        for _ in range(8):
            c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过|下一步|知道了/.test(b.innerText)); if(bs.length){bs[0].click(); return bs[0].innerText;} return ''; }""")
            if not c: break
            pg.wait_for_timeout(350)
        ks = pg.evaluate("window.me && window.me.kai ? {round:me.kai.round, done:me.kai.done, step:me.kai.step} : null")
        print("kai start state", ks)
        for rnd in range(ks["round"], 3):
            box = pg.locator("#hold").bounding_box()
            pg.mouse.move(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
            pg.mouse.down()
            t0 = time.time(); st = None
            while time.time() - t0 < 25:
                pg.wait_for_timeout(500)
                st = pg.evaluate("window.me && me.kai ? {round:me.kai.round, done:me.kai.done, step:me.kai.step, holding:me.kai.holding} : null")
                if st and (st["round"] > rnd or st["done"]): break
            pg.mouse.up()
            print(" round", rnd, "->", st, "t=%.1fs" % (time.time()-t0))
            pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(OUT, "k1_开窍三次结果.png"))
        picks = pg.locator("#kaiResults > div")
        print("result cards:", picks.count())
        if picks.count() >= 3:
            picks.nth(0).click()
            pg.wait_for_timeout(2500)
    print("after kai: kai vis", pg.locator("#kai").is_visible(), "world vis", pg.locator("#world").is_visible())
    print("status:", pg.inner_text("#status")[:100])
    pg.screenshot(path=os.path.join(OUT, "w0_进世界.png"))
    info = pg.evaluate("""()=>{ const g=document.getElementById('mapGrid'); const t=g?g.querySelectorAll('.tile').length:0; const me=window.me||{}; return {tiles:t, r:me.mapR, c:me.mapC, phase:me.phase, nick:me.nick, ls:Object.keys(localStorage).filter(k=>k.startsWith('qm'))}; }""")
    print("info", json.dumps(info, ensure_ascii=False))
    print("errs", errs[:4])
    b.close()