# -*- coding: utf-8 -*-
# r13：大地图资源点名 + 新标点系统（客户端五副本 + 服务端 map_mark）
import os, hashlib, shutil, time, sys

ROOT = r'E:\安卓工程'
Q = r'E:\压测\_q'
BAK = r'E:\压测\备份_标点r13_1216'
MOD = open(os.path.join(Q, 'mark_r13_module.js'), encoding='utf-8').read()
CSS = open(os.path.join(Q, 'mark_r13.css'), encoding='utf-8').read()

def rd(p):
    with open(p, encoding='utf-8', newline='') as f:
        return f.read()

def wr(p, s):
    tmp = p + '.tmp_r13'
    with open(tmp, 'w', encoding='utf-8', newline='') as f:
        f.write(s)
    os.replace(tmp, p)

def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]

def must_replace(s, old, new, tag):
    c = s.count(old)
    if c != 1:
        raise RuntimeError(f'{tag}: expected 1 occurrence, got {c}')
    return s.replace(old, new, 1)

def patch_client(s):
    if 'qmMarkJs' in s or 'id="qmMarkEditor"' in s:
        raise RuntimeError('client already patched (qmMarkJs exists)')
    # 0) 顶部提示
    s = must_replace(s,
        '<span class="bmHint">只显示已探索区域 · 未探索有迷雾 · 拖拽平移 · 滚轮缩放</span>',
        '<span class="bmHint">已探索资源点显示名称 · 未探索有迷雾 · 拖拽平移 · 滚轮缩放</span>',
        'bmHint')
    # 1) 底部标记输入栏 → 说明 + 计数
    old_foot = '''  <div class="bmFoot"><span class="lb">标记文字</span>
    <input id="bmMarkText" placeholder="开标记模式后点格子写入；留空=删除该格标记">
    <select id="bmMarkKind" class="mini"><option>资源</option><option>危险</option><option>任务</option><option selected>其他</option></select>
    <button class="mini" id="bmTravel">直达：关</button>
    <span id="bmInfo" class="lb"></span></div>'''
    new_foot = '''  <div class="bmFoot">
    <span id="bmMarkHint" class="lb">标点：开启「标记模式」后直接点地图落点（默认白色 · 标记1/标记2… · 最多10处）；点标点可改颜色和文字（≤5字）</span>
    <span id="bmMarkCount" class="lb">标点 0/10</span>
    <button class="mini" id="bmTravel">直达：关</button>
    <span id="bmInfo" class="lb"></span></div>'''
    s = must_replace(s, old_foot, new_foot, 'bmFoot')
    # 2) 基础 renderMap 加 data-r/c
    s = must_replace(s,
        "    d.className=cl;d.textContent=onEv?'◆':(t||'·');\n    d.title='r'+r+'c'+c+' '+(t||'空白')",
        "    d.setAttribute('data-r',String(r));d.setAttribute('data-c',String(c));\n    d.className=cl;d.textContent=onEv?'◆':(t||'·');\n    d.title='r'+r+'c'+c+' '+(t||'空白')",
        'base renderMap data-r/c')
    # 3) 增量 renderMap 加 data-r/c
    s = must_replace(s,
        "          if(SIG[idx]!==sig){\n            d.className=cl;",
        "          if(SIG[idx]!==sig){\n            d.setAttribute('data-r',String(r));d.setAttribute('data-c',String(c));\n            d.className=cl;",
        'fast renderMap data-r/c')
    # 4) drawBig：资源点名 + 新标点浮层 + 信息
    old_big = '''  if(z>=14){
    const areas=(cfg&&cfg.placeAreas)||E.WORLD.PLACE_AREAS;
    g.font='11px sans-serif';g.textAlign='center';
    Object.keys(areas).forEach(k=>{const a=areas[k];if(!mmExplored(a.r,a.c))return;
      g.fillStyle='rgba(232,220,168,.92)';g.fillText(a.名称,MM.ox+(a.c+0.5)*z,MM.oy+(a.r+0.5)*z);
      g.strokeStyle='rgba(185,154,91,.45)';
      g.strokeRect(MM.ox+(a.c-a.ry)*z,MM.oy+(a.r-a.rx)*z,a.ry*2*z,a.rx*2*z);});
  }
  g.font='10px sans-serif';g.textAlign='left';
  ((me&&me.marks)||[]).forEach(m=>{const x=MM.ox+(m.c+0.5)*z,y=MM.oy+(m.r+0.5)*z;
    g.fillStyle=markColor(m.kind);g.beginPath();g.arc(x,y,Math.max(2,z*.3),0,Math.PI*2);g.fill();
    if(z>=10){g.fillStyle='#ffe9a8';g.fillText(m.text,x+6,y-4);}});
  if(tile){const x=MM.ox+(tile.c+0.5)*z,y=MM.oy+(tile.r+0.5)*z;
    g.fillStyle='#fff4c0';g.beginPath();g.arc(x,y,Math.max(4,z*0.36),0,Math.PI*2);g.fill();
    g.strokeStyle='#7a5a20';g.lineWidth=2;g.stroke();}
  const info=$('#bmInfo');if(info)info.textContent='缩放 '+z.toFixed(1)+' px/格 · '+
    (MM.markMode?'标记模式：开（点格子写入标记文字，留空=删除）':'标记模式：关');
}'''
    new_big = '''  const _places=(cfg&&cfg.places)||(E&&E.WORLD&&E.WORLD.PLACES)||{};
  const areas=(cfg&&cfg.placeAreas)||E.WORLD.PLACE_AREAS;
  const seenCache={};
  const areaSeen=(k,a)=>{
    if(seenCache[k]!=null)return seenCache[k];
    let seen=mmExplored(a.r,a.c);
    if(!seen&&E&&E.placeAreaOf&&E.tileWorld){
      const rr=Math.ceil(a.ry||0),rc=Math.ceil(a.rx||0);
      for(let rr2=Math.max(0,a.r-rr);rr2<=Math.min(rows-1,a.r+rr)&&!seen;rr2++)
        for(let cc2=Math.max(0,a.c-rc);cc2<=Math.min(cols-1,a.c+rc);cc2++){
          const ar=E.placeAreaOf(E.tileWorld(rr2,cc2));
          if(ar&&(ar===a||ar.名称===a.名称)&&mmExplored(rr2,cc2)){seen=true;break;}
        }
    }
    seenCache[k]=seen;return seen;
  };
  Object.keys(areas).forEach(k=>{
    const a=areas[k];if(!a)return;
    const info0=_places[k]||{};
    const isRes=(info0.类别||a.类别)==='资源';
    if(!areaSeen(k,a))return;
    const ax=MM.ox+(a.c+0.5)*z,ay=MM.oy+(a.r+0.5)*z;
    if(isRes){
      if(ax>-120&&ax<W+120&&ay>-60&&ay<H+60){
        if(window.qmDrawPlaceTag)window.qmDrawPlaceTag(g,ax,ay,a.名称,{boundsW:W,boundsH:H});
        else{g.font='600 11px sans-serif';g.textAlign='center';g.fillStyle='#f4e5b4';g.fillText(a.名称,ax,ay-8);}
      }
    }else if(z>=14){
      g.font='11px sans-serif';g.textAlign='center';
      g.fillStyle='rgba(232,220,168,.92)';g.fillText(a.名称,ax,ay);
    }
    if(z>=14){
      g.strokeStyle=isRes?'rgba(232,196,106,.38)':'rgba(185,154,91,.45)';g.lineWidth=1;
      g.strokeRect(MM.ox+(a.c-a.ry)*z,MM.oy+(a.r-a.rx)*z,a.ry*2*z,a.rx*2*z);
    }
  });
  if(tile){const x=MM.ox+(tile.c+0.5)*z,y=MM.oy+(tile.r+0.5)*z;
    g.fillStyle='#fff4c0';g.beginPath();g.arc(x,y,Math.max(4,z*0.36),0,Math.PI*2);g.fill();
    g.strokeStyle='#7a5a20';g.lineWidth=2;g.stroke();}
  const markHits=[];
  ((me&&me.marks)||[]).forEach(m=>{
    const x=MM.ox+(m.c+0.5)*z,y=MM.oy+(m.r+0.5)*z;
    if(x<-60||x>W+60||y<-40||y>H+40)return;
    const txt=(window.qmMarkText?window.qmMarkText(m.text):String(m.text||'').slice(0,5));
    const col=(window.qmMarkColor?window.qmMarkColor(m.color):'#ffffff');
    if(window.qmDrawMarkCallout){
      const box=window.qmDrawMarkCallout(g,x,y,txt,col,{fontSize:12,padX:6,boxH:20,tail:5,gap:3,dot:3.2,boundsW:W,boundsH:H,maxW:92});
      markHits.push({r:m.r,c:m.c,mark:m,box:box});
    }else{
      g.fillStyle=col;g.beginPath();g.arc(x,y,3.2,0,Math.PI*2);g.fill();
      g.font='600 12px sans-serif';g.textAlign='left';g.fillStyle='#f4f6f7';g.fillText(txt,x+7,y-5);
    }
  });
  window.QM_BIG_MARK_HITS=markHits;
  cv.style.cursor=MM.markMode?'crosshair':'grab';
  const markCount=((me&&me.marks)||[]).length;
  const cntEl=$('#bmMarkCount');if(cntEl)cntEl.textContent='标点 '+markCount+'/10';
  const info=$('#bmInfo');if(info)info.textContent='缩放 '+z.toFixed(1)+' px/格 · 标点 '+markCount+'/10 · '+
    (MM.markMode?'标记模式：开（点地图落点）':'标记模式：关（点标点可编辑）');
}'''
    s = must_replace(s, old_big, new_big, 'drawBig marks')
    # 5) 最终生效的小地图 drawMini（qm3b 版）标点改浮层
    old_mini = '''  var me=(window.me||{});
  (me.marks||[]).forEach(function(m){
    var dc=m.c-c0,dr=m.r-r0;if(dc<0||dr<0||dc>=SX||dr>=SY)return;
    g.fillStyle=(typeof markColor==='function')?markColor(m.kind):'#e8c46a';
    g.fillRect(dc*cw-1,dr*ch-1,3,3);
  });'''
    new_mini = '''  var me=(window.me||{});
  var miniHits=[];
  (me.marks||[]).forEach(function(m){
    var dc=Number(m.c)-c0,dr=Number(m.r)-r0;if(dc<0||dr<0||dc>=SX||dr>=SY)return;
    var ax=(dc+0.5)*cw,ay=(dr+0.5)*ch;
    var txt=(window.qmMarkText?window.qmMarkText(m.text):String(m.text||'').slice(0,5));
    var col=(window.qmMarkColor?window.qmMarkColor(m.color):'#ffffff');
    if(window.qmDrawMarkCallout){
      var box=window.qmDrawMarkCallout(g,ax,ay,txt,col,{fontSize:7.5,padX:2.5,boxH:11,tail:3,gap:1.5,dot:2,boundsW:W,boundsH:H,maxW:54,lineWidth:0.8});
      miniHits.push({r:m.r,c:m.c,mark:m,box:box});
    }else{
      g.fillStyle=col;g.fillRect(ax-1.5,ay-1.5,3,3);
    }
  });
  window.QM_MINI_HITS=miniHits;'''
    s = must_replace(s, old_mini, new_mini, 'drawMini final marks')
    # 6) closeBigMap 关闭编辑浮层
    s = must_replace(s,
        "function closeBigMap(){const el=$('#bigMap');if(el)el.classList.remove('on');MM.big=false;}",
        "function closeBigMap(){const el=$('#bigMap');if(el)el.classList.remove('on');MM.big=false;try{if(window.qmCloseMarkEditor)window.qmCloseMarkEditor();}catch(e){}}",
        'closeBigMap')
    # 7) 标记模式开关按钮
    old_btn = '''  const mk=$('#bmMark');if(mk)mk.onclick=()=>{MM.markMode=!MM.markMode;
    mk.textContent='标记模式：'+(MM.markMode?'开':'关');mk.classList.toggle('on',MM.markMode);drawBig();};'''
    new_btn = '''  const mk=$('#bmMark');if(mk)mk.onclick=()=>{MM.markMode=!MM.markMode;
    mk.textContent='标记模式：'+(MM.markMode?'开':'关');mk.classList.toggle('on',MM.markMode);
    try{if(window.qmCloseMarkEditor)window.qmCloseMarkEditor();}catch(e){}drawBig();};'''
    s = must_replace(s, old_btn, new_btn, 'bmMark btn')
    # 8) 大地图点击：先判直达，再判是否点到已有标点（打开编辑），否则开标点模式时直接落点
    old_click = '''  cv.addEventListener('click',e=>{if(!MM.big||MM.moved||!MM.markMode)return;
    const rect=cv.getBoundingClientRect?cv.getBoundingClientRect():{left:0,top:0};
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const c=Math.floor((x-MM.ox)/MM.zoom),r=Math.floor((y-MM.oy)/MM.zoom);
    const inp=$('#bmMarkText');
    if(travelMode){ send({type:'travel_mark',r,c,gu:window.QM3B_TELE_GU||''}); travelMode=false;
      const bt=$('#bmTravel');if(bt)bt.textContent='直达：关'; return; }
    const kk=$('#bmMarkKind');
    send({type:'map_mark',r,c,text:inp?inp.value:'',kind:kk?kk.value:'其他'});});'''
    new_click = '''  cv.addEventListener('click',e=>{
    if(!MM.big||MM.moved)return;
    const rect=cv.getBoundingClientRect?cv.getBoundingClientRect():{left:0,top:0};
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const c=Math.floor((x-MM.ox)/MM.zoom),r=Math.floor((y-MM.oy)/MM.zoom);
    if(travelMode){
      if(r<0||r>=mmRows()||c<0||c>=mmCols())return;
      send({type:'travel_mark',r,c,gu:window.QM3B_TELE_GU||''}); travelMode=false;
      const bt=$('#bmTravel');if(bt)bt.textContent='直达：关'; return;
    }
    if(typeof u2TeleportMode!=='undefined'&&u2TeleportMode)return;
    const hit=(window.qmHitMarkBig?window.qmHitMarkBig(x,y):null);
    if(hit){
      if(window.qmOpenMarkEditor)window.qmOpenMarkEditor(hit.mark||hit,{x:e.clientX,y:e.clientY});
      return;
    }
    if(!MM.markMode)return;
    if(r<0||r>=mmRows()||c<0||c>=mmCols())return;
    if(window.qmCreateMarkAt)window.qmCreateMarkAt(r,c);
  });'''
    s = must_replace(s, old_click, new_click, 'bigMap click handler')
    # 9) 追加 CSS + 模块
    add = '\n<style id="qmMarkCss">\n' + CSS + '\n</style>\n<script id="qmMarkJs">\n' + MOD + '\n</script>\n'
    s = must_replace(s, '\n</body>\n</html>', add + '\n</body>\n</html>', 'append tail')
    return s

def patch_server(s):
    if '最多标记 10 处点位' in s or '最多 5 个字' in s:
        raise RuntimeError('server already patched')
    old_mig = "    for (const m of (p.marks || [])) if (!m.kind) m.kind = '其他';"
    new_mig = """    if (!Array.isArray(p.marks)) p.marks = [];
    for (const m of p.marks) {
      if (!m.kind) m.kind = '其他';
      if (!/^#[0-9a-fA-F]{6}$/.test(String(m.color || ''))) m.color = '#ffffff';
      else m.color = String(m.color).toLowerCase();
      const _t = Array.from(String(m.text == null ? '' : m.text).trim()).slice(0, 5).join('');
      m.text = _t || '标记';
    }
    if (p.marks.length > 10) p.marks = p.marks.slice(-10);"""
    s = must_replace(s, old_mig, new_mig, 'server marks migration')
    old_case = """    case 'map_mark': {
      // 阶段2c：放大地图的标记，服务端权威存档；text 为空 = 删除该格标记
      const r = Number(msg.r), c = Number(msg.c);
      if (!Number.isInteger(r) || !Number.isInteger(c) ||
          r < 0 || r >= EXPL_ROWS || c < 0 || c >= EXPL_COLS) break;
      const text = String(msg.text == null ? '' : msg.text).trim().slice(0, 24);
      const kind = E.markKindOf(msg.kind);   // B23：分类颜色区分
      p.marks = (p.marks || []).filter(m => !(m.r === r && m.c === c));
      if (text) p.marks.push({ r, c, text, kind });
      if (p.marks.length > 60) p.marks = p.marks.slice(-60);
      log(p, text ? ('地图标记 r' + r + 'c' + c + '：' + text)
                  : ('移除地图标记 r' + r + 'c' + c));
      savePlayer(p); push(p); break;
    }"""
    new_case = """    case 'map_mark': {
      // r13：标点改为「浮层 + 颜色 + ≤5字 + 最多10处」；text 为空 = 删除该格标记（兼容旧客户端）
      const r = Number(msg.r), c = Number(msg.c);
      if (!Number.isInteger(r) || !Number.isInteger(c) ||
          r < 0 || r >= EXPL_ROWS || c < 0 || c >= EXPL_COLS) break;
      if (!Array.isArray(p.marks)) p.marks = [];
      const rawText = String(msg.text == null ? '' : msg.text).trim();
      const existingIdx = p.marks.findIndex(m => m.r === r && m.c === c);
      if (!rawText) {
        if (existingIdx >= 0) {
          p.marks.splice(existingIdx, 1);
          log(p, '移除地图标记 r' + r + 'c' + c);
          savePlayer(p); push(p);
        }
        break;
      }
      const chars = Array.from(rawText);
      if (chars.length > 5) {
        client.send({ type: 'toast', msg: '标点文字最多 5 个字', warn: true, ms: 1800 });
        break;
      }
      const text = chars.join('');
      const color = /^#[0-9a-fA-F]{6}$/.test(String(msg.color || ''))
        ? String(msg.color).toLowerCase() : '#ffffff';
      const kind = E.markKindOf(msg.kind);
      if (existingIdx < 0 && p.marks.length >= 10) {
        client.send({ type: 'toast', msg: '最多标记 10 处点位', warn: true, ms: 1800 });
        break;
      }
      if (existingIdx >= 0) p.marks.splice(existingIdx, 1);
      p.marks.push({ r, c, text, color, kind });
      if (p.marks.length > 10) p.marks = p.marks.slice(-10);
      log(p, '地图标记 r' + r + 'c' + c + '：' + text);
      savePlayer(p); push(p); break;
    }"""
    s = must_replace(s, old_case, new_case, 'server map_mark case')
    return s

def main():
    os.makedirs(BAK, exist_ok=True)
    clients = [
        r'styles\base\client.html',
        r'server\client.html',
        r'runtime\server\client.html',
        r'app\src\main\assets\client.html',
        r'runtime\android\app\src\main\assets\client.html',
    ]
    server = r'server\index.js'
    # backup (only first time)
    for rel in clients + [server]:
        src = os.path.join(ROOT, rel)
        dst = os.path.join(BAK, rel.replace('\\', '_'))
        if not os.path.exists(dst):
            shutil.copy2(src, dst)
    # read all first
    texts = {rel: rd(os.path.join(ROOT, rel)) for rel in clients}
    sv = rd(os.path.join(ROOT, server))
    new = {rel: patch_client(t) for rel, t in texts.items()}
    nsv = patch_server(sv)
    # dry run checks done; write
    for rel, t in new.items():
        wr(os.path.join(ROOT, rel), t)
    wr(os.path.join(ROOT, server), nsv)
    print('PATCHED_OK')
    for rel in clients + [server]:
        p = os.path.join(ROOT, rel)
        print(rel, os.path.getsize(p), sha(p))

if __name__ == '__main__':
    main()