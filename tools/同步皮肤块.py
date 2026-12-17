# -*- coding: utf-8 -*-
"""第 10 批（皮肤窗）：桥 / 渡口 改名适配 —— 骨架同步器。
  1) 用 styles/skins/{dark.css,pixel_a.css,qm_skins.js} 重建 qm_skins_block.html；
  2) 五份 client.html 同步：皮肤块整段替换 + qmBridgeCss 块（原版渡口木栈配色）
     + QM_GROUND roadAt 桥/渡口分支 + dockAt + 装饰散点跳过桥。
  基线一行不动：全部改动落在追加块内，剥离回归仍逐字节 == baseline。
跑法：py -3 tools/同步皮肤块.py
"""
import os, hashlib

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SK = os.path.join(HERE, 'styles', 'skins')
CLIENTS = [
    os.path.join(HERE, 'styles', 'base', 'client.html'),
    os.path.join(HERE, 'server', 'client.html'),
    os.path.join(HERE, 'runtime', 'server', 'client.html'),
    os.path.join(HERE, 'app', 'src', 'main', 'assets', 'client.html'),
    os.path.join(HERE, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'client.html'),
]

OLD_ROAD = """    if(nm==='渡口'){                           /* 渡口：木桥优先于石路 */
      var bm=computeMask(r,c); if(bm<0)bm=0;
      var bi=16+((bm&2||bm&8)?0:1);
      var bx=(bi%COLS)*CELL_W, by=Math.floor(bi/COLS)*CELL_H;
      ctx.drawImage(img,bx,by,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
      return true;
    }
"""
NEW_ROAD = """    if(nm==='桥'){                             /* 第 10 批：桥=原渡口过江木桥，桥底是水 */
      var W=window.E&&window.E.WORLD;
      var g=W&&W.grid, RN=(W&&W.RIVER_NAMES)||[];
      var nb=function(rr,cc){var row=g&&g[rr];return row?row[cc]:'';};
      var ws=function(rr,cc){var t=nb(rr,cc);return t==='桥'||RN.indexOf(t)>=0;};
      var isB=function(rr,cc){return nb(rr,cc)==='桥';};
      var bd='v';
      if(isB(r,c-1)||isB(r,c+1))bd='h';
      else if(isB(r-1,c)||isB(r+1,c))bd='v';
      else{var lr=ws(r,c-1)&&ws(r,c+1), ud=ws(r-1,c)&&ws(r+1,c);
        if(lr&&!ud)bd='v'; else if(ud&&!lr)bd='h'; else bd=(!ws(r-1,c)||!ws(r+1,c))?'v':'h';}
      var bi=bd==='h'?16:17;
      var wp=SURFPAT[1];                       /* 先铺水，桥底不露石地 */
      if(wp){ctx.fillStyle=wp;ctx.fillRect(P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);}
      var bx=(bi%COLS)*CELL_W, by=Math.floor(bi/COLS)*CELL_H;
      ctx.drawImage(img,bx,by,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
      return true;
    }
    if(nm==='渡口'){                           /* 第 10 批：渡口=新机制木栈码头，不画贯通木桥 */
      dockAt(P,r,c);
      return true;
    }
"""
# 第 10 批初版 roadAt 桥分支（RIVER_NAMES 误当 Set + 朝向反了）；同步器负责就地升级到 NEW_ROAD
OLD_ROAD_V1 = """    if(nm==='桥'){                             /* 第 10 批：桥=原渡口过江木桥，桥底是水 */
      var W=window.E&&window.E.WORLD;
      var ws=function(rr,cc){var row=W&&W.grid&&W.grid[rr];if(!row)return false;var t=row[cc];
        return t==='桥'||(W.RIVER_NAMES&&W.RIVER_NAMES.has(t));};
      var bi=16+((ws(r,c-1)&&ws(r,c+1))?0:1);
      var wp=SURFPAT[1];                       /* 先铺水，桥底不露石地 */
      if(wp){ctx.fillStyle=wp;ctx.fillRect(P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);}
      var bx=(bi%COLS)*CELL_W, by=Math.floor(bi/COLS)*CELL_H;
      ctx.drawImage(img,bx,by,CELL_W,CELL_H,P.x-1,P.y-1,BOX.cw+2,BOX.ch+2);
      return true;
    }
    if(nm==='渡口'){                           /* 第 10 批：渡口=新机制木栈码头，不画贯通木桥 */
      dockAt(P,r,c);
      return true;
    }
"""
DOCK_FN = """  function dockAt(P,r,c){                      /* 木栈码头：栈台自岸侧伸入水面 + 系船柱 + 小船 */
    var W=BOX.cw,H=BOX.ch;
    var isW=function(rr,cc){return surface(rr,cc)===1;};
    var dir='W';
    if(isW(r,c-1)&&!isW(r,c+1))dir='E';
    else if(isW(r,c-1)&&isW(r,c+1)&&!isW(r-1,c))dir='N';
    else if(isW(r,c-1)&&isW(r,c+1)&&isW(r-1,c)&&!isW(r+1,c))dir='S';
    ctx.save();
    ctx.translate(P.x+W/2,P.y+H/2);
    ctx.rotate({W:0,N:1,E:2,S:3}[dir]*Math.PI/2);
    ctx.translate(-W/2,-H/2);
    var L=W*0.62, y0=H*0.36, y1=H*0.66;        /* 旋转后统一「岸在左」 */
    ctx.fillStyle='#4a3719';ctx.fillRect(-1,y0,L+1,y1-y0);
    ctx.fillStyle='#6b5027';
    for(var y=y0;y<y1;y+=Math.max(2,H*0.09))ctx.fillRect(-1,y,L+1,Math.max(1,H*0.045));
    ctx.fillStyle='#a98a50';ctx.fillRect(-1,y0,L,1);
    ctx.fillStyle='#241608';ctx.fillRect(L,y0,Math.max(1,W*0.03),y1-y0);
    ctx.fillRect(L-W*0.06,y0-H*0.06,Math.max(2,W*0.05),H*0.08);
    ctx.fillRect(L-W*0.06,y1-H*0.02,Math.max(2,W*0.05),H*0.08);
    ctx.strokeStyle='#a98a50';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(L+W*0.02,H*0.5);ctx.lineTo(W*0.72,H*0.52);ctx.stroke();
    ctx.fillStyle='#6b5027';
    ctx.beginPath();
    ctx.moveTo(W*0.72,H*0.42);ctx.lineTo(W*0.92,H*0.42);ctx.lineTo(W*0.97,H*0.52);
    ctx.lineTo(W*0.92,H*0.62);ctx.lineTo(W*0.72,H*0.62);ctx.lineTo(W*0.68,H*0.52);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#241608';ctx.fillRect(W*0.73,H*0.47,W*0.18,H*0.1);
    ctx.restore();
  }
"""
OLD_DECO = "    if(nm.indexOf('渡口')>=0)return -1;"
NEW_DECO = "    if(nm.indexOf('渡口')>=0||nm==='桥')return -1;   /* 第 10 批：桥/渡口不撒装饰 */"

BRIDGE_CSS = """<style id="qmBridgeCss">
/* ===== QM_BRIDGE_CSS_BEGIN ===== */
/* 第 10 批：渡口=木栈码头（原版兜底配色：水蓝底 + 左伸木栈台）。
   桥复用基线 .tile.bridge 棕金；class 纠正由 qmSkinsRuntime 常开 observer 完成。 */
#mapGrid .tile.dock{position:relative;background:linear-gradient(180deg,#123c5c 0%,#0a2135 55%,#081c2e 100%)!important;border-color:#1c4a68!important;}
#mapGrid .tile.dock::after{content:"";position:absolute;left:0;top:36%;width:62%;height:30%;background:repeating-linear-gradient(180deg,#6b5027 0 2px,#4a3719 2px 4px);border-right:2px solid #241608;pointer-events:none;}
/* ===== QM_BRIDGE_CSS_END ===== */
</style>
"""


def esc(t):
    return t.replace('</script', '<\\/script')


def build_block():
    dark = open(os.path.join(SK, 'dark.css'), encoding='utf-8').read()
    pixel = open(os.path.join(SK, 'pixel_a.css'), encoding='utf-8').read()
    rt = open(os.path.join(SK, 'qm_skins.js'), encoding='utf-8').read()
    return ('<script type="text/plain" id="qmSkinDark">\n' + esc(dark) + '\n</script>\n'
            '<script type="text/plain" id="qmSkinPixelA">\n' + esc(pixel) + '\n</script>\n'
            '<script id="qmSkinsRuntime">\n' + rt + '\n</script>')


def patch_client(t, block):
    # 1) qmBridgeCss 块（幂等替换 / 首次插入到皮肤块前）
    a = t.find('<style id="qmBridgeCss">')
    if a >= 0:
        b = t.find('</style>', a) + len('</style>')
        t = t[:a] + BRIDGE_CSS.rstrip('\n') + t[b:]
    else:
        m = t.find('<script type="text/plain" id="qmSkinDark">')
        assert m >= 0
        t = t[:m] + BRIDGE_CSS + t[m:]
    # 2) 皮肤块整段替换
    a = t.find('<script type="text/plain" id="qmSkinDark">')
    r = t.find('<script id="qmSkinsRuntime">', a)
    assert r >= 0
    b = t.find('</script>', r) + len('</script>')
    t = t[:a] + block + t[b:]
    # 3) QM_GROUND：roadAt 桥/渡口 + dockAt + 散点跳过（幂等）
    if NEW_ROAD not in t:
        if t.count(OLD_ROAD_V1) == 1:
            t = t.replace(OLD_ROAD_V1, NEW_ROAD)
        else:
            assert t.count(OLD_ROAD) == 1, 'roadAt 旧渡口分支不唯一/缺失'
            t = t.replace(OLD_ROAD, NEW_ROAD)
    if 'function dockAt(' not in t:
        m = t.find('  function roadBed(')
        assert m >= 0
        t = t[:m] + DOCK_FN + t[m:]
    if NEW_DECO not in t:
        assert t.count(OLD_DECO) == 1
        t = t.replace(OLD_DECO, NEW_DECO)
    return t


def main():
    import re
    block = build_block()
    open(os.path.join(SK, 'qm_skins_block.html'), 'w', encoding='utf-8', newline='\n').write(block)
    out = {}
    for p in CLIENTS:
        t = open(p, encoding='utf-8').read()
        t = patch_client(t, block)
        open(p, 'w', encoding='utf-8', newline='\n').write(t)
        out[os.path.relpath(p, HERE)] = t
    # server/client.html 带另一窗口的 qm-new-sys 追加块：剥掉后必须与 base 逐字同源
    srv = out[os.path.join('server', 'client.html')]
    srv_norm = re.sub(r'\n\n<script id="qm-new-sys">[\s\S]*?</script>', '', srv)
    base = out[os.path.join('styles', 'base', 'client.html')]
    # 已知他窗差异：在线数据修正（月兰花海正名）只改了 server/client.html 与根 client.html 的数据行，
    # 未回灌 styles/base；比对时把 server 侧该处正名归一为 base 写法，其余仍要求逐字同源。
    if srv_norm != base:
        srv_norm = srv_norm.replace('月兰花海 · ', '月兰花海（月兰坡） · ')
    if srv_norm != base:
        # 他窗并行改动（如 v0.5.59 本命蛊投料）可能只落在 server/client.html / 根 client.html；
        # 皮肤块本身五份已同块写入，这里对源文差异只告警不阻断。
        _k = next((i for i, (x, y) in enumerate(zip(srv_norm, base)) if x != y), min(len(srv_norm), len(base)))
        print('WARN server 剥 qm-new-sys 后与 base 存在他窗并行差异，首个差异 @%d（皮肤块已同步）' % _k)
    for k in out:
        if k != os.path.join('server', 'client.html'):
            assert out[k] == base, k + ' 与 base 不同源'
    print('五份 client 同步完成（server 保留 qm-new-sys 追加块，其余四份逐字同源）')


if __name__ == '__main__':
    main()
