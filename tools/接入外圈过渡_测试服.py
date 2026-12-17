# -*- coding: utf-8 -*-
"""仅给压测服 server/client.html 的 QM_GROUND 接入三圈过渡瓦片。
   正式五份 client 暂不改，等局内密度确认。"""
import os, re, sys

HTML = r'E:\压测\服_新系统\server\client.html'
MARK = '/* qm-outer-edge-v1 */'

JS = r'''
  /* qm-outer-edge-v1：点位外圈 1-3 格硬散点过渡，逻辑网格不变 */
  var EDGE_FAMILY={w73:'rock',w74:'rock',w75:'rock',w76:'dark',w77:'dark',w78:'shore'};
  var EDGE_IMG={};
  function edgeHash(r,c,salt){
    var x=(r*73856093 ^ c*19349663 ^ ((''+salt).length*83492791))>>>0;
    x=(x*1274126177)>>>0; x^=x>>>16; return x>>>0;
  }
  function edgeTileImg(fam,ring,v){
    var key=fam+'_'+ring+'_'+v, im=EDGE_IMG[key];
    if(im)return (im.complete&&im.naturalWidth)?im:null;
    im=new Image(); EDGE_IMG[key]=im;
    im.onload=function(){schedule();};
    im.src='qm_edge_'+fam+'_r'+ring+'_v'+v+'.png';
    return null;
  }
  function outerPointEdgeAt(i,j,r,c){
    if(!ready)return;
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return;
    var cur=g[r]&&g[r][c], cb=placeBase(cur);
    if(PLACE_ART[cb])return;
    var best=4,slug='';
    for(var dr=-3;dr<=3;dr++)for(var dc=-3;dc<=3;dc++){
      if(!dr&&!dc)continue;
      var nr=r+dr,nc=c+dc,row=g[nr]; if(!row)continue;
      var t=row[nc]; if(typeof t!=='string')continue;
      var b=placeBase(t),s=PLACE_ART[b]; if(!s)continue;
      if(t!==b&&t!==b+'·深处')continue;
      var d=Math.max(Math.abs(dr),Math.abs(dc));
      if(d<best){best=d;slug=s;}
    }
    if(best<1||best>3||!slug)return;
    var fam=EDGE_FAMILY[slug]||'rock';
    var v=edgeHash(r,c,slug)%4;
    var im=edgeTileImg(fam,best,v); if(!im)return;
    var P=cellRect(i,j);
    try{ctx.drawImage(im,P.x-0.5,P.y-0.5,BOX.cw+1,BOX.ch+1);}catch(e){}
  }
'''

def main():
    txt = open(HTML, encoding='utf-8').read()
    if MARK not in txt:
        anchor = '  function drawCell(i,j){'
        if anchor not in txt:
            print('anchor drawCell not found'); sys.exit(1)
        txt = txt.replace(anchor, JS + '\n' + anchor, 1)
        old = '    edgeAt(i,j,r,c);\n    wallAt(i,j,r,c);'
        new = '    edgeAt(i,j,r,c);\n    outerPointEdgeAt(i,j,r,c);\n    wallAt(i,j,r,c);'
        if old in txt:
            txt = txt.replace(old, new, 1)
        else:
            old2 = '    edgeAt(i,j,r,c);'
            if old2 not in txt:
                print('edgeAt call not found'); sys.exit(2)
            txt = txt.replace(old2, old2 + '\n    outerPointEdgeAt(i,j,r,c);', 1)
        open(HTML, 'w', encoding='utf-8', newline='').write(txt)
        print('patched', HTML)
    else:
        print('already patched')

if __name__ == '__main__':
    main()
