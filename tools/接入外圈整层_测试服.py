# -*- coding: utf-8 -*-
"""测试服 QM_GROUND：把逐格随机过渡替换为按 blob 对齐的三格外扩整层。"""
import re

HTML = r'E:\压测\服_新系统\server\client.html'
MARK = '/* qm-outer-edge-v2 */'

JS = r'''
  /* qm-outer-edge-v2：点位外圈 3 格连续硬过渡整层；逻辑网格不变 */
  var OUTER_PAD=3, OUTER_IMG={};
  function outerImg(slug){
    var im=OUTER_IMG[slug];
    if(im)return (im.complete&&im.naturalWidth)?im:null;
    im=new Image(); OUTER_IMG[slug]=im;
    im.onload=function(){schedule();};
    im.src='qm_outer_qingyan_'+slug+'.png';
    return null;
  }
  function outerPointEdgeAt(i,j,r,c){
    if(!ready)return;
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return;
    var cur=g[r]&&g[r][c], cb=placeBase(cur);
    if(PLACE_ART[cb])return;
    var best=4,b='',slug='';
    for(var dr=-OUTER_PAD;dr<=OUTER_PAD;dr++)for(var dc=-OUTER_PAD;dc<=OUTER_PAD;dc++){
      if(!dr&&!dc)continue;
      var nr=r+dr,nc=c+dc,row=g[nr]; if(!row)continue;
      var t=row[nc]; if(typeof t!=='string')continue;
      var bb=placeBase(t),s=PLACE_ART[bb]; if(!s)continue;
      if(t!==bb&&t!==bb+'·深处')continue;
      var d=Math.max(Math.abs(dr),Math.abs(dc));
      if(d<best){best=d;b=bb;slug=s;}
    }
    if(best<1||best>OUTER_PAD||!slug)return;
    var bx=placeBox(b); if(!bx)return;
    var im=outerImg(slug); if(!im)return;
    var sx=(c-(bx.c0-OUTER_PAD))*PLACE_CELL;
    var sy=(r-(bx.r0-OUTER_PAD))*PLACE_CELL;
    if(sx<0||sy<0||sx+PLACE_CELL>im.width||sy+PLACE_CELL>im.height)return;
    var P=cellRect(i,j);
    try{ctx.drawImage(im,sx,sy,PLACE_CELL,PLACE_CELL,P.x-0.5,P.y-0.5,BOX.cw+1,BOX.ch+1);}catch(e){}
  }
'''

txt = open(HTML, encoding='utf-8').read()
pat = re.compile(r'  /\* qm-outer-edge-v1.*?\n  function drawCell\(i,j\)\{', re.S)
if MARK in txt:
    print('v2 already present')
elif pat.search(txt):
    txt = pat.sub(JS + '\n  function drawCell(i,j){', txt, count=1)
    open(HTML, 'w', encoding='utf-8', newline='').write(txt)
    print('replaced v1 -> v2')
else:
    anchor = '  function drawCell(i,j){'
    if anchor not in txt:
        raise SystemExit('drawCell anchor missing')
    txt = txt.replace(anchor, JS + '\n' + anchor, 1)
    old = '    edgeAt(i,j,r,c);\n    wallAt(i,j,r,c);'
    if old in txt:
        txt = txt.replace(old, '    edgeAt(i,j,r,c);\n    outerPointEdgeAt(i,j,r,c);\n    wallAt(i,j,r,c);', 1)
    open(HTML, 'w', encoding='utf-8', newline='').write(txt)
    print('inserted v2')
