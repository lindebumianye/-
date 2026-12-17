# -*- coding: utf-8 -*-
import json
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8795/client.html"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CLOSING=W.CLOSED;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000); pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid','skinview01'); set('code','QINGMAO-2026'); if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);} set('pass','view1234'); if(document.getElementById('nick')) set('nick','看皮01');}""")
    pg.click("#connect"); pg.wait_for_timeout(3000)
    for _ in range(12):
        c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length){bs[0].click(); return true;} return false; }""")
        if not c: break
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(1500)
    out = pg.evaluate("""()=>{
      const W=window.E.WORLD, cv=document.querySelector('canvas');
      const r=cv.getBoundingClientRect();
      const me=window.E.me||{};
      const N=15, half=Math.floor(N/2);
      const pr=me.r!=null?me.r:69, pc=me.c!=null?me.c:470;
      const cells=[];
      for(let i=0;i<N;i++)for(let j=0;j<N;j++){
        const rr=pr-half+i, cc=pc-half+j;
        if(W.surfaceOf(rr,cc)!==1)continue;
        const Nl=W.surfaceOf(rr-1,cc)!==1, Sl=W.surfaceOf(rr+1,cc)!==1, El=W.surfaceOf(rr,cc+1)!==1, Wl=W.surfaceOf(rr,cc-1)!==1;
        if(!Nl&&!Sl&&!El&&!Wl)continue;
        cells.push({r:rr,c:cc,i,j,N:Nl,S:Sl,E:El,W:Wl});
      }
      return {rect:{x:r.x,y:r.y,w:r.width,h:r.height}, pr,pc, cells};
    }""")
    print(json.dumps(out, ensure_ascii=False))
    b.close()
