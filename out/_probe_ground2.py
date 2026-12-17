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
      const g=document.getElementById('mapGrid'); const cs=getComputedStyle(g); const gr=g.getBoundingClientRect();
      const ts=[...g.querySelectorAll('.tile')]; const vis=ts.filter(t=>t.offsetParent!==null);
      const tops=[...new Set(ts.map(t=>Math.round(t.getBoundingClientRect().top)))].sort((a,b)=>a-b);
      const lefts=[...new Set(ts.map(t=>Math.round(t.getBoundingClientRect().left)))].sort((a,b)=>a-b);
      const cv=document.getElementById('qmGround'); const c=document.getElementById('mapCard').getBoundingClientRect();
      return {cols:cs.gridTemplateColumns.split(' ').length, rows:cs.gridTemplateRows.split(' ').length,
        tplCols:cs.gridTemplateColumns, w:cs.width, pad:cs.padding, border:cs.borderLeftWidth, gap:cs.columnGap,
        rect:{x:gr.x,w:gr.width}, cardX:c.x, cv:{style:cv.getAttribute('style'), x:cv.getBoundingClientRect().x, y:cv.getBoundingClientRect().y},
        ntiles:ts.length, vis:vis.length, ntop:tops.length, nleft:lefts.length, left0:lefts[0], top0:tops[0], leftN:lefts.slice(0,4), topN:tops.slice(0,4),
        styleWidth:g.style.getPropertyValue('width'), styleCols:g.style.getPropertyValue('grid-template-columns'), styleJustify:g.style.getPropertyValue('justify-content'), styleML:g.style.getPropertyValue('margin-left'),
        parentId:g.parentNode.id, gOffL:g.offsetLeft, gClientL:g.clientLeft};
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1))
    pg.screenshot(path=r"E:\安卓工程\预览\核查_1216\_probe_ground.png")
    b.close()