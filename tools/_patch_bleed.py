# -*- coding: utf-8 -*-
"""第12批补丁：修 depthTint 键名（键成浅档码）+ 加植被向草地渗色的 bleedAt 后处理。"""
import io

p = r'E:\安卓工程\server\client.html'
raw = io.open(p, 'rb').read().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
src = raw.replace('\r\n', '\n')

# 1) depthTint 改键 + 分档更细
old_tint = """  function depthTint(s){                       /* 每族的压暗色调（竹深/花深/林深） */
    if(s===9)return '12,26,12';
    if(s===12)return '8,16,34';
    if(s===11)return '10,20,8';
    return '';
  }"""
new_tint = """  function depthTint(s){                       /* 每族的压暗色调：键是浅档码 2 竹 / 10 花 / 11 林 */
    if(s===2)return '12,26,12';
    if(s===10)return '8,16,34';
    if(s===11)return '10,20,8';
    return '';
  }"""
assert old_tint in src
src = src.replace(old_tint, new_tint)

# 2) depthAt：三档衰减
old_a = "    if(m>2)return false;\n    var a=(m===1)?0.26:0.13;                  /* 贴边 0.26，退一格 0.13，再远不压 */"
new_a = "    if(m>3)return false;\n    var a=(m===1)?0.30:((m===2)?0.19:0.09);   /* 贴边 0.30，退一格 0.19，退两格 0.09 */"
assert old_a in src
src = src.replace(old_a, new_a)
src = src.replace("    var m=9;\n    for(var dr=-2;dr<=2;dr++)for(var dc=-2;dc<=2;dc++){",
                  "    var m=9;\n    for(var dr=-3;dr<=3;dr++)for(var dc=-3;dc<=3;dc++){")

# 3) 新增 bleedAt：植被往相邻非植被格渗一圈，破掉「贴纸硬边」
anchor = "  function redrawAll(){"
bleed = """  function bleedColor(s){                      /* 三族植被的渗色用色 */
    if(s===2||s===9)return '40,62,38';
    if(s===10||s===12)return '30,46,68';
    if(s===11||s===13)return '34,52,30';
    return '';
  }
  function bleedAt(i,j,r,c){                   /* 只在植被与非植被的交界上往外抹一圈，破硬边 */
    if(!ready)return false;
    var s=surface(r,c), col=bleedColor(s);
    if(!col)return false;
    var P=cellRect(i,j), W=BOX.cw, H=BOX.ch, T=Math.max(6,Math.round(W*0.22));
    var drew=false, g;
    var pairs=[[-1,0],[1,0],[0,-1],[0,1]];
    for(var k=0;k<4;k++){
      var dr=pairs[k][0], dc=pairs[k][1];
      if(bleedColor(surface(r+dr,c+dc)))continue;      /* 同类/另一族植被：不渗 */
      if(dr===-1){
        g=ctx.createLinearGradient(0,P.y,0,P.y-T);
        g.addColorStop(0,'rgba('+col+',0.34)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-2,P.y-T,W+4,T+1);
      }else if(dr===1){
        g=ctx.createLinearGradient(0,P.y+H,0,P.y+H+T);
        g.addColorStop(0,'rgba('+col+',0.34)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-2,P.y+H-1,W+4,T+1);
      }else if(dc===-1){
        g=ctx.createLinearGradient(P.x,0,P.x-T,0);
        g.addColorStop(0,'rgba('+col+',0.34)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x-T,P.y-2,T+1,H+4);
      }else{
        g=ctx.createLinearGradient(P.x+W,0,P.x+W+T,0);
        g.addColorStop(0,'rgba('+col+',0.34)'); g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g; ctx.fillRect(P.x+W-1,P.y-2,T+1,H+4);
      }
      drew=true;
    }
    return drew;
  }
"""
src = src.replace(anchor, bleed + anchor, 1)

# 4) redrawAll：逐格画完后补一轮渗色
old_ra = """    var n=0;
    for(var i=0;i<N;i++)for(var j=0;j<N;j++){ drawCell(i,j); n++; }
    return n;
  }"""
new_ra = """    var n=0;
    for(var i=0;i<N;i++)for(var j=0;j<N;j++){ drawCell(i,j); n++; }
    for(var i2=0;i2<N;i2++)for(var j2=0;j2<N;j2++){ bleedAt(i2,j2,TOP.r+i2,TOP.c+j2); }
    return n;
  }"""
assert old_ra in src
src = src.replace(old_ra, new_ra, 1)

# 5) refreshTile：3×3 重画后，把周围两圈重新渗色
old_rt = """      n++;
    }
    return n;
  }
  function schedule(){"""
new_rt = """      n++;
    }
    for(var dr2=-2;dr2<=2;dr2++)for(var dc2=-2;dc2<=2;dc2++){
      var i3=r+dr2-TOP.r, j3=c+dc2-TOP.c;
      if(i3<0||j3<0||i3>=N||j3>=N)continue;
      bleedAt(i3,j3,TOP.r+i3,TOP.c+j3);
    }
    return n;
  }
  function schedule(){"""
assert old_rt in src
src = src.replace(old_rt, new_rt, 1)

io.open(p, 'wb').write(src.replace('\n', nl).encode('utf-8'))
print('patched client: depthTint keys + bleedAt')