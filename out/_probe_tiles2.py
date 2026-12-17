# -*- coding: utf-8 -*-
import json, os, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8795/client.html"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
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
    probe = """()=>{
      const ts=[...document.querySelectorAll('#mapGrid .tile')];
      const noArt=ts.filter(e=>!e.dataset.qmArt).length;
      const br=ts.filter(e=>/桥/.test(e.getAttribute('title')||'')).map(e=>e.getAttribute('title')+' art='+e.dataset.qmArt+' bdir='+(e.dataset.qmBdir||'-'));
      let sw=null, swErr=null; try{ sw=QM_TILE_ART.sweep(); }catch(e){ swErr=String(e); }
      const noArt2=[...document.querySelectorAll('#mapGrid .tile')].filter(e=>!e.dataset.qmArt).length;
      return {total:ts.length,noArt,br,sw,swErr,noArt2,audit:QM_TILE_ART.audit()};
    }"""
    print("T0", json.dumps(pg.evaluate(probe), ensure_ascii=False))
    pg.wait_for_timeout(1500)
    print("T1", json.dumps(pg.evaluate(probe), ensure_ascii=False))
    # 看有没有别的同名元素/多张 grid
    print("grids", pg.evaluate("document.querySelectorAll('#mapGrid').length"), "errs", errs[:3])
    b.close()