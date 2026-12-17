# -*- coding: utf-8 -*-
# 探针：登录 8795 青岩皮肤，站在 96,407，导出视口内 水岸/水格 邻接判定与画布像素采样。
import os, sys, json
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216\A1打样"
BASE = "http://127.0.0.1:8795/client.html"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING;})();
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

    report = pg.evaluate("""()=>{
      const g=window.E.WORLD.grid;
      const rows=[];
      for(let r=91;r<=100;r++){let line=''; for(let c=398;c<=402;c++){const t=g[r]&&g[r][c]; line+= t==='水岸'?'岸':(window.E.WORLD.surfaceOf(r,c)===1?'~':(t==='草地'?'·':'#'));} rows.push(r+':'+line);}
      const probe={g92:g[92].slice(398,403), g95:g[95]?g[95].slice(390,403):null, g96:g[96]?g[96].slice(390,403):null};
      const chk={west92_401:g[92][400], eq:(g[92][400]==='水岸'), w92_401:g[92][399]};
      const src={riverAt:(window.riverAt||'n/a'), hasE:!!window.E, hasWORLD:!!(window.E&&window.E.WORLD), grid:!!(window.E&&window.E.WORLD&&window.E.WORLD.grid)};
      const tiles=[...document.querySelectorAll('#mapGrid .tile')].map(t=>{const b=t.getBoundingClientRect();return{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),t:t.innerText.trim()};}).filter(x=>x.x<620&&x.y>120&&x.y<600);
      return {rows, probe, chk, src, tiles, dbg:(window.__dbg||[]).slice(-400)};
    }""")
    print(json.dumps(report, ensure_ascii=False, indent=1))
    pg.screenshot(path=os.path.join(OUT, "探针_岸格.png"))
    b.close()
