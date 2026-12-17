# -*- coding: utf-8 -*-
"""第 15 批：五份 client 的 QM_GROUND 接入点位整体贴图（B1 水系 11 名）——幂等。"""
import os, hashlib
ROOT = r'E:\安卓工程'
CLIENTS = [
    r'styles\base\client.html', r'server\client.html', r'runtime\server\client.html',
    r'app\src\main\assets\client.html', r'runtime\android\app\src\main\assets\client.html',
]
BLOCK = """  /* ── 第 15 批：点位整体贴图（B1 水系 11 名）—— 青岩底图按格切整图 ──────
     与 qm_skins.js 同一张表、同一套 blob 算法；place_art/qingyan/<slug>.png 每格 40px，
     drawCell 末尾按格 drawImage 切出自己那一格，压掉 surfAt/decoAt 的通用材质。 */
  var PLACE_ART={'毒水瀑布':'w01','碧口':'w02','深水':'w03','碧湾':'w04','江湾':'w05','深潭':'w06','黄口':'w07','黄湾':'w08','深淤':'w09','江口':'w10','黄龙江支流':'w11'};
  var PLACE_CELL=40,PLACE_IMG={},_PBLOB={grid:null,box:{}};
  function placeBase(n){return n.length>1&&n.slice(-3)==='·深处'?n.slice(0,-3):n;}
  function placeBox(b){
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return null;
    if(_PBLOB.grid!==g){_PBLOB.grid=g;_PBLOB.box={};}
    if(Object.prototype.hasOwnProperty.call(_PBLOB.box,b))return _PBLOB.box[b];
    var deep=b+'·深处',r0=1e9,r1=-1,c0=1e9,c1=-1,n=0;
    for(var r=0;r<g.length;r++){var row=g[r];for(var c=0;c<row.length;c++){var t=row[c];if(t===b||t===deep){n++;if(r<r0)r0=r;if(r>r1)r1=r;if(c<c0)c0=c;if(c>c1)c1=c;}}}
    var o=n?{r0:r0,c0:c0,w:c1-c0+1,h:r1-r0+1}:null;
    _PBLOB.box[b]=o;return o;
  }
  function placeImg(slug){
    var im=PLACE_IMG[slug];
    if(im)return (im.complete&&im.naturalWidth)?im:null;
    im=new Image(); PLACE_IMG[slug]=im;
    im.onload=function(){schedule();};
    im.src='place_art/qingyan/'+slug+'.png';
    return null;
  }
  function placeAt(i,j,r,c){
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return false;
    var row=g[r]; if(!row)return false;
    var nm=row[c],b=placeBase(nm),slug=PLACE_ART[b]; if(!slug)return false;
    if(nm!==b&&nm!==b+'·深处')return false;
    var bx=placeBox(b); if(!bx)return false;
    var im=placeImg(slug); if(!im)return false;
    var P=cellRect(i,j);
    var sx=(c-bx.c0)*PLACE_CELL, sy=(r-bx.r0)*PLACE_CELL;
    try{ctx.drawImage(im,sx,sy,PLACE_CELL,PLACE_CELL,P.x-0.5,P.y-0.5,BOX.cw+1,BOX.ch+1);}catch(e){return false;}
    return true;
  }
"""
OLD_DRAW = """    roadAt(i,j,r,c);
    decoAt(i,j,r,c);                           /* 贴图最后压：竹子/树/摊棚/屋檐 */
  }"""
NEW_DRAW = """    roadAt(i,j,r,c);
    decoAt(i,j,r,c);                           /* 贴图最后压：竹子/树/摊棚/屋檐 */
    placeAt(i,j,r,c);                          /* 第 15 批：点位整体贴图（B1 水系）整块切片压顶 */
  }"""
ANCHOR = "  function drawCell(i,j){"

for rel in CLIENTS:
    p = os.path.join(ROOT, rel)
    t = open(p, encoding='utf-8').read()
    if '第 15 批：点位整体贴图' in t:
        print('skip(already)', rel); continue
    assert t.count(ANCHOR) == 1, (rel, 'drawCell anchor', t.count(ANCHOR))
    assert t.count(OLD_DRAW) == 1, (rel, 'drawCell body', t.count(OLD_DRAW))
    t = t.replace(ANCHOR, BLOCK + ANCHOR)
    t = t.replace(OLD_DRAW, NEW_DRAW)
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', rel, len(t), hashlib.sha256(t.encode()).hexdigest()[:12])