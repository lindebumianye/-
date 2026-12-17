# -*- coding: utf-8 -*-
# r14 水岸格：真实浏览器 + 本地真实服务端 E2E（主视口/小地图/大地图/格子详情）
import os, json, time
from playwright.sync_api import sync_playwright

PORT = 8799
BASE = f'http://127.0.0.1:{PORT}/client.html'
OUT = r'E:\安卓工程\预览\核查_1217'
os.makedirs(OUT, exist_ok=True)
res = []
def ok(name, cond, extra=''):
    res.append(bool(cond))
    print(('PASS ' if cond else 'FAIL ') + name + (('  ' + str(extra)) if extra != '' else ''))

def main():
    errs = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='msedge', headless=True)
        pg = b.new_page(viewport={'width': 1400, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"""
          (()=>{{const W=window.WebSocket; window.WebSocket=function(u,p){{ try{{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:{PORT}'; }}catch(e){{}} return p?new W(u,p):new W(u); }};
           window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING; window.WebSocket.CLOSING=W.CLOSING;}})();
        """)
        pg.goto(BASE, wait_until='load', timeout=30000)
        pg.wait_for_timeout(1800)
        pg.evaluate("""()=>{
          const set=(id,v)=>{const e=document.getElementById(id); if(e){e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}};
          set('aid','skinview01'); set('code','QINGMAO-2026');
          if(!document.getElementById('pass')){const e=document.createElement('input');e.id='pass';e.type='password';e.style.display='none';document.getElementById('login').appendChild(e);}
          set('pass','view1234');
          if(document.getElementById('nick')) set('nick','看皮01');
        }""")
        pg.click('#connect')
        pg.wait_for_function("()=>{try{return typeof me!=='undefined'&&me&&me.phase==='world'&&Array.isArray(me.explored)&&me.explored.length>0;}catch(e){return false;}}", timeout=15000)
        pg.wait_for_timeout(1500)
        try:
            sk = pg.get_by_text('跳过', exact=True)
            if sk.count() > 0 and sk.first.is_visible():
                sk.first.click(timeout=1500)
                pg.wait_for_timeout(350)
        except Exception as e:
            print('skip tutorial warn', e)

        st = pg.evaluate("""()=>{
          const t=(typeof tile!=='undefined'&&tile)||null;
          const tiles=[...document.querySelectorAll('#mapGrid .tile.shore')];
          const names=[...new Set(tiles.map(e=>e.textContent.trim()))];
          const first=tiles[0];
          const cs=first?getComputedStyle(first):null;
          const desc=[...document.querySelectorAll('#mapGrid .tile')].find(e=>e.textContent.trim()==='水岸');
          const mini=document.querySelector('#miniMap, #mmCanvas, #miniCanvas');
          const meObj=(typeof me!=='undefined'&&me)||window.me||{};
          return {tile:t?{r:t.r,c:t.c}:null, shoreDom:tiles.length, names:names,
            bg:cs&&cs.backgroundColor, color:cs&&cs.color, border:cs&&cs.borderColor,
            mmShore:(typeof mmColor==='function')?mmColor('水岸',true):null,
            riverSurf:(typeof E!=='undefined'&&E&&E.WORLD&&E.WORLD.surfaceOf)?E.WORLD.surfaceOf(t?t.r:233,t?t.c:297):null,
            tileName:(typeof E!=='undefined'&&E&&E.tileWorld)?E.tileWorld(t?t.r:233,t?t.c:297):null,
            marks:(meObj.marks||[]).length};
        }""")
        print('MAIN', st)
        ok('登录后落在水岸格 (233,297)，客户端识别为水岸', st['tile'] and st['tile']['r']==233 and st['tile']['c']==297 and st['tileName']=='水岸', st.get('tileName'))
        ok('主视口渲染 .tile.shore 水岸格（非 river）', st['shoreDom']>0 and st['names']==['水岸'], f"dom={st['shoreDom']} names={st['names']}")
        ok('水岸格默认暗色样式：沙色底/字（--qm-tile-shore）', st['bg'] not in (None, '', 'rgba(0, 0, 0, 0)'), f"bg={st['bg']} color={st['color']} border={st['border']}")
        ok('小地图/大地图统一水岸沙色 #b8a06a', st['mmShore']=='#b8a06a', st['mmShore'])
        pg.screenshot(path=os.path.join(OUT, '水岸格_主视口.png'))

        # 点格子看详情
        try:
            el = pg.locator('#mapGrid .tile.shore').first
            el.click(force=True)
            pg.wait_for_timeout(350)
        except Exception as e:
            print('click shore warn', e)
        desc = pg.evaluate("()=>({desc:(document.getElementById('tbDesc')||{}).textContent||'', sel:document.querySelectorAll('#mapGrid .tile.sel').length})")
        ok('点击水岸格详情显示水岸说明（可行走/走桥或渡口）', '水岸' in desc['desc'] and '可行走' in desc['desc'], desc['desc'][:70])

        # 大地图截图（缩放到玩家周边，能看到水岸沙边沿江）
        pg.evaluate("""()=>{
          try{closeBigMap();}catch(e){}
          openBigMap();
          const cv=document.getElementById('bmCanvas');
          MM.zoom=18;
          MM.ox=cv.width/2-(297+0.5)*18;
          MM.oy=cv.height/2-(233+0.5)*18;
          drawBig();
        }""")
        pg.wait_for_timeout(700)
        big = pg.evaluate("()=>({on:document.getElementById('bigMap').classList.contains('on'),z:MM.zoom})")
        ok('大地图正常打开并缩放到水岸附近', big['on'], big)
        pg.screenshot(path=os.path.join(OUT, '水岸格_大地图.png'))

        # 全图概览（低缩放）
        pg.evaluate("""()=>{
          const cv=document.getElementById('bmCanvas');
          MM.zoom=Math.min((cv.width-30)/mmCols(),(cv.height-30)/mmRows(),6);
          MM.ox=Math.max(10,(cv.width-mmCols()*MM.zoom)/2);
          MM.oy=Math.max(10,(cv.height-mmRows()*MM.zoom)/2);
          drawBig();
        }""")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, '水岸格_全图.png'))

        ok('页面无 JS 报错', len(errs)==0, errs[:3])
        b.close()
    print('SHORE_E2E PASS %d / FAIL %d' % (sum(res), len(res)-sum(res)))
    raise SystemExit(0 if all(res) else 1)

if __name__ == '__main__':
    main()