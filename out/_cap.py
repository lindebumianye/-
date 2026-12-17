# -*- coding: utf-8 -*-
"""实机三/四皮肤截图：python _cap.py <tag>
假定当前角色已在目标坐标（先跑 _tp.js）。
"""
import json, os, sys, time
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216"
BASE = "http://127.0.0.1:8795/client.html"
ACC = "skinview01"; PASS = "view1234"; NICK = "看皮01"
TAG = sys.argv[1] if len(sys.argv) > 1 else "x"
SKINS = [("off", "原版"), ("dark", "dark"), ("pixel_a", "pixel"), ("qingyan", "青岩")]

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:240]))
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000)
    pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
      set('aid','%s'); set('code','QINGMAO-2026'); if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);} set('pass','%s'); if(document.getElementById('nick')) set('nick','%s');}""" % (ACC, PASS, NICK))
    pg.click("#connect")
    pg.wait_for_timeout(3000)
    # 关引导
    for _ in range(10):
        c = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent && /跳过/.test(b.innerText)); if(bs.length){bs[0].click(); return true;} return false; }""")
        if not c: break
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(700)
    info = pg.evaluate("()=>({r: me.mapR, c: me.mapC, tiles: document.querySelectorAll('#mapGrid .tile').length})")
    print("TAG", TAG, "pos", info)
    for key, label in SKINS:
        def close_panel():
            try:
                if pg.locator("#qmSetMask").count() and pg.locator("#qmSetMask").is_visible():
                    if pg.locator("#qmSetClose").count() and pg.locator("#qmSetClose").is_visible():
                        pg.click("#qmSetClose", timeout=1500)
                    else:
                        pg.mouse.click(8, 8)
                    pg.wait_for_timeout(350)
            except Exception:
                pass
        try:
            close_panel()
            pg.click("#qmSetBtn", timeout=3000)
            pg.wait_for_timeout(350)
            pg.click(f'#qmSetSkins button[data-skin="{key}"]', timeout=3000)
            pg.wait_for_timeout(1100)
            close_panel()
        except Exception as ex:
            print("UI switch failed for", key, str(ex)[:120])
            pg.evaluate("""(k)=>{ try{ if(k==='off'){ window.QM_TILE_ART.off(); } else if(k==='qingyan'){ window.QM_GROUND&&QM_GROUND.on&&QM_GROUND.on(); } else { window.QM_TILE_ART.apply(k); } if(typeof window.render==='function') window.render(); if(window.QM_TILE_ART&&QM_TILE_ART.sweep)QM_TILE_ART.sweep(); }catch(e){} }""", key)
            pg.wait_for_timeout(900)
            close_panel()
        pg.wait_for_timeout(500)
        au = pg.evaluate("""()=>{ try{ if(window.QM_TILE_ART&&QM_TILE_ART.audit){ const a=QM_TILE_ART.audit(); return {style:a.style,on:a.on,mountain:a.mountain,water:a.water,road:a.road,bridge:a.bridge,dock:a.dock,other:a.other,sp:a.spCount,anim:a.animatedWater,cssB:a.cssBytes}; } }catch(e){return String(e)} return null; }""")
        print(" ", key, json.dumps(au, ensure_ascii=False))
        pg.screenshot(path=os.path.join(OUT, f"{TAG}_{label}.png"))
    print("errs", errs[:5])
    b.close()