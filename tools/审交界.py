# -*- coding: utf-8 -*-
"""真实交界矩阵：统计全图相邻材质对（Top N），逐对铺一张「A A | B B」2×2 格条带，
   按客户端口径（256 单块 → 512 镜像周期 → 37px 格）1:1 呈现交界。
用法：py -3 -X utf8 tools\审交界.py [TopN]
"""
import os
import sys

from PIL import Image, ImageDraw

ROOT = r'E:\安卓工程'
NAMES = ["草", "水", "竹", "岩", "山体", "夯土", "石地", "暗土", "墙", "竹深",
         "花", "林", "花深", "林深", "青山", "木地"]
CELL = 37
ZOOM = 3
TOPN = int(sys.argv[1]) if len(sys.argv) > 1 else 30


def build_pairs():
    """用 engine 统计全图水平/垂直相邻且材质不同的对，返回 [(count, a, b)]。"""
    sys.path.insert(0, ROOT)
    import subprocess
    code = (
        "const E=require('./engine.js');const s=E.WORLD.surfaceOf;const m={};"
        "for(let r=0;r<256;r++)for(let c=0;c<256;c++){const a=s(r,c);"
        "for(const [dr,dc] of [[0,1],[1,0]]){const b=s(r+dr,c+dc);"
        "if(a===b)continue;const k=Math.min(a,b)+'-'+Math.max(a,b);m[k]=(m[k]||0)+1;}}"
        "console.log(JSON.stringify(m));"
    )
    out = subprocess.check_output(['node', '-e', code], cwd=ROOT, encoding='utf-8')
    import json
    m = json.loads(out)
    pairs = []
    for k, v in m.items():
        a, b = k.split('-')
        pairs.append((v, int(a), int(b)))
    pairs.sort(reverse=True)
    return pairs


def periodic(tile):
    per = Image.new('RGB', (512, 512))
    per.paste(tile, (0, 0))
    per.paste(tile.transpose(Image.FLIP_LEFT_RIGHT), (256, 0))
    per.paste(tile.transpose(Image.FLIP_TOP_BOTTOM), (0, 256))
    per.paste(tile.transpose(Image.ROTATE_180), (256, 256))
    return per


def main():
    atlas = Image.open(os.path.join(ROOT, 'pat_terrain.png')).convert('RGB')
    pers = []
    for s in range(16):
        sx, sy = (s % 4) * 256, (s // 4) * 256
        pers.append(periodic(atlas.crop((sx, sy, sx + 256, sy + 256))))

    pairs = build_pairs()[:TOPN]
    W = CELL * 4
    H = CELL * 2
    panels = []
    for cnt, a, b in pairs:
        v = Image.new('RGB', (W, H))
        for i in range(4):
            src = a if i < 2 else b
            for row in range(2):
                ox = (i * CELL) % 512
                oy = (row * CELL) % 512
                v.paste(pers[src].crop((ox, oy, ox + CELL, oy + CELL)), (i * CELL, row * CELL))
        v = v.resize((W * ZOOM, H * ZOOM), Image.NEAREST)
        d = ImageDraw.Draw(v)
        d.rectangle([0, 0, W * ZOOM, 14], fill=(0, 0, 0))
        d.text((3, 2), '%d %s | %d %s  ×%d' % (a, NAMES[a], b, NAMES[b], cnt), fill=(255, 255, 255))
        panels.append(v)

    PW, PH = panels[0].size
    cols = 3
    rows = (len(panels) + cols - 1) // cols
    sheet = Image.new('RGB', (PW * cols + 8 * (cols + 1), PH * rows + 8 * (rows + 1)), (14, 16, 18))
    for i, p in enumerate(panels):
        sheet.paste(p, (8 + (i % cols) * (PW + 8), 8 + (i // cols) * (PH + 8)))
    out = os.path.join(ROOT, '_审交界.png')
    sheet.save(out)
    print(out, sheet.size, 'pairs=', len(panels))
    for cnt, a, b in pairs:
        print('  %5d  %s | %s' % (cnt, NAMES[a], NAMES[b]))


if __name__ == '__main__':
    main()