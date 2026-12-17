# -*- coding: utf-8 -*-
# 连测试服 8795，登录后导出可见区 ASCII：1=水，.=陆；水格标注岸侧 N/S/E/W/o
import sys, os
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
    pg.wait_for_timeout(1200)
    out = pg.evaluate("""()=>{
      const W=window.E.WORLD; const N=15, half=Math.floor(N/2);
      // 找玩家所在格
      const me = window.E && window.E.me;
      const pr = me && me.r!=null? me.r : 69, pc = me && me.c!=null? me.c : 470;
      const r0=pr-half, c0=pc-half, rows=[];
      for(let r=r0;r<r0+N;r++){
        let line='r'+String(r).padStart(3)+' ';
        for(let c=c0;c<c0+N;c++){
          if(W.surfaceOf(r,c)!==1){line+='.';continue;}
          const N=W.surfaceOf(r-1,c)!==1, S=W.surfaceOf(r+1,c)!==1, E=W.surfaceOf(r,c+1)!==1, Wk=W.surfaceOf(r,c-1)!==1;
          line += N?'N':(S?'S':(E?'E':(Wk?'W':'o')));
        }
        rows.push(line);
      }
      return {pr,pc,r0,c0,rows};
    }""")
    print("player", out["pr"], out["pc"], "origin", out["r0"], out["c0"])
    for x in out["rows"]: print(x)
    b.close()
