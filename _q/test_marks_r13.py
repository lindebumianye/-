# -*- coding: utf-8 -*-
# r13 大地图资源点名 + 新标点系统：真实浏览器 + 本地真实服务端 E2E
import os, json, time, sys, traceback
from playwright.sync_api import sync_playwright

PORT = 8797
BASE = f'http://127.0.0.1:{PORT}/client.html'
OUT = r'E:\安卓工程\预览\核查_1216'
os.makedirs(OUT, exist_ok=True)
MAP = json.load(open(r'E:\安卓工程\大地图.json', encoding='utf-8'))
RES = sorted([k for k, v in MAP['PLACES'].items() if v.get('类别') == '资源'])
res_out = []
def ok(name, cond, extra=''):
    res_out.append((bool(cond), name, extra))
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
        pg.wait_for_timeout(1200)
        info = pg.evaluate("()=>{try{const m=(typeof me!=='undefined'&&me)||window.me||{};const t=(typeof tile!=='undefined'&&tile)||null;return {r:t&&t.r,c:t&&t.c,phase:m.phase,marks:(m.marks||[]).slice(),exp0:(m.explored||[])[0],hasModule:!!window.qmDrawMarkCallout,hasTag:!!window.qmDrawPlaceTag};}catch(e){return {err:e.message};}}")
        print('LOGIN', info)
        ok('登录进入世界且标点模块已加载', info.get('hasModule') and info.get('hasTag') and info.get('phase') == 'world' and info.get('r') == 307 and info.get('c') == 209, info)
        ok('初始标点为空', info.get('marks') == [])

        # 挂桩收集资源点名与标点浮层绘制参数
        pg.evaluate("""()=>{
          window.__tagCalls=[]; window.__calloutCalls=[];
          if(window.qmDrawPlaceTag && !window.qmDrawPlaceTag.__testWrap){
            const _t=window.qmDrawPlaceTag;
            window.qmDrawPlaceTag=function(g,ax,ay,name,opt){window.__tagCalls.push({name:name,ax:ax,ay:ay});return _t.apply(this,arguments);};
            window.qmDrawPlaceTag.__testWrap=1;
          }
          if(window.qmDrawMarkCallout && !window.qmDrawMarkCallout.__testWrap){
            const _c=window.qmDrawMarkCallout;
            window.qmDrawMarkCallout=function(g,ax,ay,text,color,opt){window.__calloutCalls.push({text:text,color:color,fs:(opt&&opt.fontSize)||0,opt:opt||{}});return _c.apply(this,arguments);};
            window.qmDrawMarkCallout.__testWrap=1;
          }
        }""")
        # 打开大地图：全图已探索 → 低缩放下应显示全部 23 个资源点名字
        pg.evaluate("()=>{ try{closeBigMap();}catch(e){} openBigMap(); }")
        pg.wait_for_timeout(1400)
        big = pg.evaluate("""()=>{const cv=document.getElementById('bmCanvas');MM.zoom=Math.min((cv.width-60)/mmCols(),(cv.height-60)/mmRows(),6);MM.ox=Math.max(10,(cv.width-mmCols()*MM.zoom)/2);MM.oy=Math.max(10,(cv.height-mmRows()*MM.zoom)/2);window.__tagCalls=[];drawBig();return {z:MM.zoom,tags:[...new Set((window.__tagCalls||[]).map(x=>x.name))],hasMap:document.getElementById('bigMap').classList.contains('on'),hint:document.getElementById('bmMarkHint')&&document.getElementById('bmMarkHint').textContent};}""")
        ok('大地图已打开且手动缩到全图低缩放(<=6)仍显示资源点名', big['hasMap'] and big['z'] <= 6, 'zoom=' + str(big['z']))
        ok('已探索资源点 23 个名字全部标出（无遗漏无多余）', set(big['tags']) == set(RES), 'got=' + str(len(big['tags'])) + ' expect=' + str(len(RES)) + ' diff=' + str(sorted(set(RES) ^ set(big['tags']))))
        ok('底部旧输入栏已移除，改为操作说明与计数', '标记文字' not in big.get('hint', '') and '点地图落点' in big.get('hint', ''), big.get('hint'))
        pg.screenshot(path=os.path.join(OUT, '资源点名_全图低缩放.png'))

        # 只探索资源区域边缘一格（中心未探索）也应显示资源名字
        partial = pg.evaluate("""()=>{
          const area=E.WORLD.PLACE_AREAS['月兰花田'];
          const cols=mmCols(),rows=mmRows();
          const old=me.explored.slice();
          me.explored=new Array(old.length).fill(0);
          let tr=-1,tc=-1;
          const rr=Math.ceil(area.ry||0),rc=Math.ceil(area.rx||0);
          for(let r=Math.max(0,area.r-rr);r<=Math.min(rows-1,area.r+rr)&&tr<0;r++)
            for(let c=Math.max(0,area.c-rc);c<=Math.min(cols-1,area.c+rc);c++){
              const ar=E.placeAreaOf(E.tileWorld(r,c));
              if(ar&&ar.名称==='月兰花田'&&(r!==area.r||c!==area.c)){tr=r;tc=c;break;}
            }
          if(tr>=0){const i=tr*cols+tc;me.explored[i>>>5]=(me.explored[i>>>5]||0)|(1<<(i&31));}
          window.__tagCalls=[];drawBig();
          const got=window.__tagCalls.map(x=>x.name);
          const centerSeen=mmExplored(area.r,area.c);
          me.explored=old;drawBig();
          return {tr:tr,tc:tc,got:got,centerSeen:centerSeen};
        }""")
        ok('资源点边缘探索过即显示名字（不要求中心格已探索）', (not partial['centerSeen']) and '月兰花田' in partial['got'] and partial['tr'] >= 0, partial)

        # 切到玩家周边高缩放，便于点格子
        pg.evaluate("""()=>{
          const cv=document.getElementById('bmCanvas');
          MM.zoom=24;
          MM.ox=cv.width/2-(211+0.5)*24;
          MM.oy=cv.height/2-(307+0.5)*24;
          drawBig();
        }""")
        pg.click('#bmMark')
        st = pg.evaluate("()=>({mode:MM.markMode,btn:document.getElementById('bmMark').textContent})")
        ok('打开标记模式按钮生效', st['mode'] and '开' in st['btn'], st)
        pt = pg.evaluate("""()=>{const cv=document.getElementById('bmCanvas'),r=cv.getBoundingClientRect();return {x:r.left+MM.ox+(211+0.5)*MM.zoom,y:r.top+MM.oy+(307+0.5)*MM.zoom};}""")
        pg.mouse.click(pt['x'], pt['y'])
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks.length===1;}catch(e){return false;}}", timeout=8000)
        m1 = pg.evaluate("()=>me.marks[0]")
        ok('标记模式直接点大地图即可落点（无需输入栏）', m1.get('r') == 307 and m1.get('c') == 211, m1)
        ok('新标点默认白色、初始文字 标记1', m1.get('color') == '#ffffff' and m1.get('text') == '标记1', m1)
        pg.wait_for_function("()=>window.QM_BIG_MARK_HITS&&window.QM_BIG_MARK_HITS.length===1&&window.QM_MINI_HITS&&window.QM_MINI_HITS.length===1&&document.querySelectorAll('#qmViewMarks .qmMarkPin').length===1", timeout=5000)
        views = pg.evaluate("""()=>{
          const pin=document.querySelector('#qmViewMarks .qmMarkPin');
          const bub=pin&&pin.querySelector('.qmMarkBubble');
          const tile=document.querySelector('#mapGrid .tile[data-r="307"][data-c="211"]');
          const pr=pin&&pin.getBoundingClientRect(), tr=tile&&tile.getBoundingClientRect();
          const bigHit=window.QM_BIG_MARK_HITS[0]&&window.QM_BIG_MARK_HITS[0].box;
          const miniHit=window.QM_MINI_HITS[0]&&window.QM_MINI_HITS[0].box;
          const calls=window.__calloutCalls||[];
          return {bubble:bub&&bub.textContent,bg:bub&&getComputedStyle(bub).backgroundColor,
            pinDist:pr&&tr?Math.hypot((pr.left+pr.width/2)-(tr.left+tr.width/2),(pr.top+pr.height/2)-(tr.top+tr.height/2)):999,
            bigBox:!!(bigHit&&bigHit.w>0&&bigHit.h>0),miniBox:!!(miniHit&&miniHit.w>0&&miniHit.h>0),
            bigCall:calls.filter(x=>x.fs===12&&x.text==='标记1'&&x.color==='#ffffff').length,
            miniCall:calls.filter(x=>x.fs===7.5&&x.text==='标记1'&&x.color==='#ffffff').length};
        }""")
        ok('大地图标点为指向点位的小浮层（含文字/颜色/命中盒）', views['bigBox'] and views['bigCall'] > 0 and views['bubble'] == '标记1' and views['bg'] == 'rgb(255, 255, 255)', views)
        ok('主视口显示标点浮层且指向对应格子', views['pinDist'] < 2 and views['bubble'] == '标记1', 'dist=' + str(round(views['pinDist'], 2)))
        ok('小地图也绘制标点浮层（文字/颜色/命中盒）', views['miniBox'] and views['miniCall'] > 0, views)
        pg.screenshot(path=os.path.join(OUT, '标点_大地图_白标.png'))

        # 点击大地图上的标点 → 编辑浮层
        hitpt = pg.evaluate("""()=>{const cv=document.getElementById('bmCanvas'),r=cv.getBoundingClientRect();const b=window.QM_BIG_MARK_HITS[0].box;return {x:r.left+b.x+b.w/2,y:r.top+b.y+b.h/2};}""")
        pg.mouse.click(hitpt['x'], hitpt['y'])
        pg.wait_for_timeout(300)
        ed = pg.evaluate("()=>({on:document.getElementById('qmMarkEditor').classList.contains('on'),val:document.getElementById('qmMarkInput').value,coord:document.getElementById('qmMarkCoord').textContent})")
        ok('点击已标点打开编辑浮层并带出原文字', ed['on'] and ed['val'] == '标记1', ed)
        # 输入 6 字应被截到 5 字
        pg.evaluate("""()=>{const i=document.getElementById('qmMarkInput');i.value='一二三四五六';i.dispatchEvent(new Event('input',{bubbles:true}));}""")
        lim = pg.evaluate("()=>({val:document.getElementById('qmMarkInput').value,cnt:document.getElementById('qmMarkCount').textContent})")
        ok('标点文字最多 5 个字（输入 6 字截为 5 字）', lim['val'] == '一二三四五' and lim['cnt'] == '5/5', lim)
        pg.fill('#qmMarkInput', '宝地')
        pg.click('#qmMarkSwatches [data-color="#ff5c5c"]')
        cname = pg.evaluate("()=>document.getElementById('qmMarkColorName').textContent")
        ok('编辑浮层可选颜色（红）', cname == '红', cname)
        pg.click('#qmMarkSave')
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks[0]&&me.marks[0].text==='宝地'&&me.marks[0].color==='#ff5c5c';}catch(e){return false;}}", timeout=8000)
        pg.wait_for_timeout(500)
        edited = pg.evaluate("""()=>{const calls=window.__calloutCalls||[];const pin=document.querySelector('#qmViewMarks .qmMarkPin');const bub=pin&&pin.querySelector('.qmMarkBubble');return {m:me.marks[0],bubble:bub&&bub.textContent,bg:bub&&getComputedStyle(bub).backgroundColor,big:calls.filter(x=>x.fs===12&&x.text==='宝地'&&x.color==='#ff5c5c').length,mini:calls.filter(x=>x.fs===7.5&&x.text==='宝地'&&x.color==='#ff5c5c').length};}""")
        ok('编辑保存后文字/颜色同步到大地图、主视口、小地图', edited['m'].get('text') == '宝地' and edited['m'].get('color') == '#ff5c5c' and edited['bubble'] == '宝地' and edited['bg'] == 'rgb(255, 92, 92)' and edited['big'] > 0 and edited['mini'] > 0, edited)

        # 关闭大地图，验证主视口标点可点击打开编辑，且不触发地图移动
        pg.evaluate("()=>closeBigMap()")
        pg.wait_for_timeout(600)
        pin_visible = pg.locator('#qmViewMarks .qmMarkPin').is_visible()
        ok('关闭大地图后主视口标点浮层仍显示', pin_visible)
        pos0 = pg.evaluate("()=>({r:tile.r,c:tile.c})")
        pg.locator('#qmViewMarks .qmMarkBubble').first.click()
        pg.wait_for_timeout(300)
        ed2 = pg.evaluate("()=>({on:document.getElementById('qmMarkEditor').classList.contains('on'),val:document.getElementById('qmMarkInput').value,pos:{r:tile.r,c:tile.c}})")
        ok('点击主视口标点浮层也能打开编辑（不误触走路）', ed2['on'] and ed2['val'] == '宝地' and ed2['pos'] == pos0, ed2)
        pg.click('#qmMarkCancel')
        # 小地图点击浮层打开编辑
        mini_pt = pg.evaluate("""()=>{const cv=document.getElementById('miniMap'),r=cv.getBoundingClientRect();const h=window.QM_MINI_HITS&&window.QM_MINI_HITS[0];if(!h||!r.width)return null;const b=h.box;return {x:r.left+(b.x+b.w/2)*r.width/cv.width,y:r.top+(b.y+b.h/2)*r.height/cv.height};}""")
        if mini_pt:
            pg.mouse.click(mini_pt['x'], mini_pt['y'])
            pg.wait_for_timeout(300)
            ed3 = pg.evaluate("()=>({on:document.getElementById('qmMarkEditor').classList.contains('on'),val:document.getElementById('qmMarkInput').value,bigOn:document.getElementById('bigMap').classList.contains('on')})")
            ok('点击小地图标点浮层可打开编辑且不误放大', ed3['on'] and ed3['val'] == '宝地' and not ed3['bigOn'], ed3)
            pg.click('#qmMarkCancel')
        else:
            ok('小地图标点命中盒可点击', False, 'no mini hit or rect')

        # 快速连续添加 9 处（合计 10 处），验证初始文字不重复、最多 10 处
        cells = [(306,210),(306,211),(306,212),(308,210),(308,211),(308,212),(307,210),(307,212),(305,211)]
        pg.evaluate("""cells=>{ cells.forEach(([r,c])=>window.qmCreateMarkAt(r,c)); }""", cells)
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks.length===10;}catch(e){return false;}}", timeout=10000)
        allm = pg.evaluate("()=>me.marks.map(m=>({r:m.r,c:m.c,text:m.text,color:m.color}))")
        labels = [m['text'] for m in allm]
        ok('最多可标 10 处且全部落库', len(allm) == 10 and len({(m['r'], m['c']) for m in allm}) == 10, allm)
        ok('默认初始文字按 标记1/标记2… 递增且不重复', labels.count('标记1') == 1 and all(('标记%d' % i) in labels for i in range(1, 10)) and '宝地' in labels, labels)
        # 第 11 处应被拦
        pg.evaluate("()=>window.qmCreateMarkAt(305,212)")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>{send({type:'map_mark',r:310,c:210,text:'十一',color:'#ffffff',kind:'其他'});}")
        pg.wait_for_timeout(700)
        c11 = pg.evaluate("()=>me.marks.length")
        ok('满 10 处后第 11 处被拒（客户端+服务端双重拦截）', c11 == 10, c11)
        # 满 10 处时仍可编辑已有标点
        pg.evaluate("""()=>{const m=me.marks.find(x=>x.text==='标记2');window.qmOpenMarkEditor(m,{x:600,y:400});}""")
        pg.wait_for_timeout(250)
        pg.fill('#qmMarkInput', '林场')
        pg.click('#qmMarkSwatches [data-color="#57d68a"]')
        pg.click('#qmMarkSave')
        pg.wait_for_function("()=>{try{return me.marks.some(m=>m.text==='林场'&&m.color==='#57d68a');}catch(e){return false;}}", timeout=8000)
        ok('满 10 处时编辑已有标点文字与颜色仍成功', True)

        # 服务端校验：超过 5 字拒绝、非法颜色回退白色、空文字删除
        pg.evaluate("()=>{send({type:'map_mark',r:305,c:212,text:'超过五字啦',color:'#ffffff',kind:'其他'});}")
        pg.wait_for_timeout(600)
        n_after6 = pg.evaluate("()=>me.marks.length")
        ok('服务端拒绝超过 5 个字的标点文字', n_after6 == 10, n_after6)
        # 删除一处再以非法颜色新增
        pg.evaluate("""()=>{send({type:'map_mark',r:305,c:211,text:'',color:''});}""")
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks.length===9;}catch(e){return false;}}", timeout=8000)
        pg.evaluate("()=>{send({type:'map_mark',r:305,c:212,text:'白点',color:'not-a-color',kind:'其他'});}")
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks.length===10;}catch(e){return false;}}", timeout=8000)
        col_bad = pg.evaluate("()=>{const m=me.marks.find(x=>x.r===305&&x.c===212);return m&&m.color;}")
        ok('服务端非法颜色回退默认白色 #ffffff', col_bad == '#ffffff', col_bad)

        # 打开编辑面板截图 + 大地图多色标点截图
        pg.evaluate("()=>{openBigMap();}"); pg.wait_for_timeout(900)
        pg.evaluate("""()=>{const cv=document.getElementById('bmCanvas');MM.zoom=24;MM.ox=cv.width/2-(211+0.5)*24;MM.oy=cv.height/2-(307+0.5)*24;drawBig();
          const m=me.marks.find(x=>x.text==='林场')||window.me.marks[0];window.qmOpenMarkEditor(m,{x:700,y:360});}""")
        pg.wait_for_timeout(350)
        pg.screenshot(path=os.path.join(OUT, '标点_编辑面板.png'))
        pg.click('#qmMarkCancel')
        pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(OUT, '标点_大地图_10标多色.png'))
        # 关闭大地图截图：主视口+小地图浮层
        pg.evaluate("()=>closeBigMap()"); pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(OUT, '标点_主视口与小地图.png'))
        vis_pins = pg.evaluate("()=>document.querySelectorAll('#qmViewMarks .qmMarkPin').length")
        ok('主视口显示多枚标点浮层', vis_pins >= 7, vis_pins)

        # 删除按钮
        pg.evaluate("""()=>{const m=me.marks.find(x=>x.text==='林场');window.qmOpenMarkEditor(m,{x:600,y:400});}""")
        pg.wait_for_timeout(250)
        pg.click('#qmMarkDel')
        pg.wait_for_function("()=>{try{return me&&me.marks&&me.marks.length===9;}catch(e){return false;}}", timeout=8000)
        ok('编辑浮层删除按钮可移除标点', True)

        ok('全流程无 pageerror', len(errs) == 0, errs[:3])
        b.close()

    p = sum(1 for x in res_out if x[0]); f = len(res_out) - p
    print(f'== 结论：PASS {p} / FAIL {f} ==')
    return 0 if f == 0 else 1

try:
    rc = main()
except Exception:
    traceback.print_exc()
    rc = 2
sys.exit(rc)