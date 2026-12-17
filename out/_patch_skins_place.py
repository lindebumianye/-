# -*- coding: utf-8 -*-
import re
p = r'E:\安卓工程\styles\skins\qm_skins.js'
t = open(p, encoding='utf-8').read()
assert '第 15 批：点位整体贴图' not in t, 'already patched'

# 1) 独立样式表：place 态通用规则（不沿用 mountain/water 的 ::after 水波等）
old1 = """  var st=document.createElement('style'); st.id='qmTileArtActive';
  document.head.appendChild(st);"""
new1 = old1 + """
  /* 第 15 批：点位整体贴图 · place 态通用规则（不套 mountain/water 的伪元素动效） */
  var stp=document.createElement('style'); stp.id='qmPlaceArtCss';
  stp.textContent=[
    'html[data-qm-tile-art-style="dark"] #mapGrid .tile[data-qm-art="place"]{background-color:#0d1411!important;border-color:#1f2b26!important;}',
    'html[data-qm-tile-art-style="pixel_a"] #mapGrid .tile[data-qm-art="place"]{border-color:#222a24!important;box-shadow:inset 0 0 4px rgba(0,0,0,.85)!important;}'
  ].join('\\n');
  document.head.appendChild(stp);"""
assert t.count(old1) == 1
t = t.replace(old1, new1)

# 2) 函数与表：插在运行态变量之前
old2 = "  var grid=null,obs=null,timer=null,on=false,cur=null;"
new2 = """  /* ── 第 15 批：点位整体贴图（B1 水系 11 名）────────────────────────────
     一个点位 = 点位名 + 点位名·深处 的全部格（一个 blob），整块共用一张范围图
     place_art/<skin>/<slug>.png；每格只显示自己那一格切片：
       background-size = w*100% h*100%
       background-position = col/(w-1) · row/(h-1)（百分比定位，与格子像素无关）
     青岩底图 QM_GROUND.placeAt 用同一张表、同一套 blob 算法按格 drawImage。 */
  var PLACE_ART={'毒水瀑布':'w01','碧口':'w02','深水':'w03','碧湾':'w04','江湾':'w05','深潭':'w06','黄口':'w07','黄湾':'w08','深淤':'w09','江口':'w10','黄龙江支流':'w11'};
  var _pBlob={grid:null,box:{}};
  function placeBase(n){return n.length>1&&n.slice(-3)==='·深处'?n.slice(0,-3):n;}
  function placeBox(b){
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return null;
    if(_pBlob.grid!==g){_pBlob.grid=g;_pBlob.box={};}
    if(Object.prototype.hasOwnProperty.call(_pBlob.box,b))return _pBlob.box[b];
    var deep=b+'·深处',r0=1e9,r1=-1,c0=1e9,c1=-1,n=0;
    for(var r=0;r<g.length;r++){var row=g[r];for(var c=0;c<row.length;c++){var t=row[c];if(t===b||t===deep){n++;if(r<r0)r0=r;if(r>r1)r1=r;if(c<c0)c0=c;if(c>c1)c1=c;}}}
    var o=n?{r0:r0,c0:c0,w:c1-c0+1,h:r1-r0+1}:null;
    _pBlob.box[b]=o;return o;
  }
  function placeAt(p){
    var b=placeBase(p.name),slug=PLACE_ART[b]; if(!slug)return null;
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return null;
    var row=g[p.r]; if(!row)return null;
    var t=row[p.c]; if(t!==b&&t!==b+'·深处')return null;
    var bx=placeBox(b); if(!bx)return null;
    return {slug:slug,row:p.r-bx.r0,col:p.c-bx.c0,w:bx.w,h:bx.h};
  }
  function applyPlaceBg(el,pa){
    var skin=(cur==='pixel_a')?'pixel_a':'dark';
    var key=skin+'|'+pa.slug+'|'+pa.row+','+pa.col;
    if(el.dataset.qmPlaceKey===key)return;
    el.dataset.qmPlaceKey=key;
    el.style.setProperty('background-image','url("place_art/'+skin+'/'+pa.slug+'.png")','important');
    el.style.setProperty('background-size',(pa.w*100)+'% '+(pa.h*100)+'%','important');
    el.style.setProperty('background-position',(pa.w>1?(pa.col/(pa.w-1)*100).toFixed(4):'0')+'% '+(pa.h>1?(pa.row/(pa.h-1)*100).toFixed(4):'0')+'%','important');
    el.style.setProperty('background-repeat','no-repeat','important');
  }
  function clearPlaceBg(el){
    if(!el||!el.style)return;
    if(el.dataset&&el.dataset.qmPlaceKey){
      el.style.removeProperty('background-image');
      el.style.removeProperty('background-size');
      el.style.removeProperty('background-position');
      el.style.removeProperty('background-repeat');
      delete el.dataset.qmPlaceKey;
    }
  }
  var grid=null,obs=null,timer=null,on=false,cur=null;"""
assert t.count(old2) == 1
t = t.replace(old2, new2)

# 3) deco()：命中点位整体贴图 → art='place' + inline 切片
old3 = """    if(cs>=0){art='city';if(el.dataset.qmCs!==String(cs))el.dataset.qmCs=String(cs);}
    else if(el.dataset.qmCs)delete el.dataset.qmCs;"""
new3 = old3 + """
    var pa=placeAt(p);
    if(pa){art='place';if(el.dataset.qmPlace!==pa.slug)el.dataset.qmPlace=pa.slug;applyPlaceBg(el,pa);}
    else{if(el.dataset.qmPlace)delete el.dataset.qmPlace;if(el.dataset.qmPlaceKey)clearPlaceBg(el);}"""
assert t.count(old3) == 1
t = t.replace(old3, new3)

# 4) clear()：清点位整体贴图 inline 属性
old4 = """      a[i].style.removeProperty('--qm-sp');
      delete a[i].dataset.qmTile;delete a[i].dataset.qmGrass;"""
new4 = """      a[i].style.removeProperty('--qm-sp');
      clearPlaceBg(a[i]);delete a[i].dataset.qmPlace;
      delete a[i].dataset.qmTile;delete a[i].dataset.qmGrass;"""
assert t.count(old4) == 1
t = t.replace(old4, new4)

# 5) audit()：place 计数
old5 = "          br=0,dk=0,o=0,sp=0,anim=0,motes=0,deep=0;"
new5 = "          br=0,dk=0,o=0,sp=0,anim=0,motes=0,deep=0,pl=0;"
assert t.count(old5) == 1
t = t.replace(old5, new5)
old6 = "        if(a[i].dataset.qmDeep==='1')deep++;"
new6 = "        if(a[i].dataset.qmDeep==='1')deep++;\n        if(a[i].dataset.qmPlace)pl++;"
assert t.count(old6) == 1
t = t.replace(old6, new6)
old7 = "board:bd,waterfall:fl,cave:cv,bridge:br,dock:dk,other:o,spCount:sp,deep:deep,motes:motes,"
new7 = "board:bd,waterfall:fl,cave:cv,bridge:br,dock:dk,other:o,place:pl,spCount:sp,deep:deep,motes:motes,"
assert t.count(old7) == 1
t = t.replace(old7, new7)

open(p, 'w', encoding='utf-8', newline='\n').write(t)
print('qm_skins.js patched, len', len(t))