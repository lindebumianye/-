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
    pg.click("#qmSetBtn"); pg.wait_for_timeout(300); pg.click('#qmSetSkins button[data-skin="qingyan"]'); pg.wait_for_timeout(1500)
    if pg.locator("#qmSetClose").is_visible(): pg.click("#qmSetClose"); pg.wait_for_timeout(400)
    info = pg.evaluate("""()=>{
      const g=document.getElementById('mapGrid'); const ts=[...g.querySelectorAll('.tile')];
      const gr=g.getBoundingClientRect(); const t0=ts[0].getBoundingClientRect(); const t1=ts[1].getBoundingClientRect();
      const cv=document.querySelector('#mapGrid canvas')||[...document.querySelectorAll('canvas')].find(c=>c.width>300);
      const cr=cv?cv.getBoundingClientRect():null;
      const t20=ts[20]?ts[20].getBoundingClientRect():null; const t21=ts[21]?ts[21].getBoundingClientRect():null;
      let gm=null; try{ gm=window.QM_GROUND&&QM_GROUND.debug?QM_GROUND.debug():null; }catch(e){ gm=String(e); }
      return {grid:{x:gr.x,y:gr.y,w:gr.width,h:gr.height}, cv:cr?{x:cr.x,y:cr.y,w:cr.width,h:cr.height}:null,
        t0:{x:t0.x,y:t0.y,w:t0.width,h:t0.height}, t1:{x:t1.x,y:t1.y,w:t1.width,h:t1.height},
        t20:t20?{x:t20.x,y:t20.y}:null, t21:t21?{x:t21.x,y:t21.y}:null, n:ts.length, gm,
        z:cv?getComputedStyle(cv).zIndex:null, cvId:cv?cv.id:null, cvStyle:cv?cv.getAttribute('style'):null,
        cvParent:cv&&cv.parentNode?cv.parentNode.id||cv.parentNode.className:null};
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1))
    b.close()