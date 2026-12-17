# -*- coding: utf-8 -*-
"""把材质图集按客户端的方式（256 单块 → 2×2 镜像 512 周期、格 36.7px）铺成 7×7，
   1:1 看真实观感，再 2 倍放大拼成对比图。用完即弃的调参工具。"""
import sys
from PIL import Image, ImageDraw

ATLAS = sys.argv[1] if len(sys.argv) > 1 else "pat_terrain.png"
OUT = sys.argv[2] if len(sys.argv) > 2 else "_模拟格.png"
NAMES = ["草", "水", "竹", "岩", "山体", "夯土", "石地", "暗土", "墙", "竹深",
         "花", "林", "花深", "林深", "青山", "木地"]
CELL, N = 37, 7

atlas = Image.open(ATLAS).convert("RGB")
panels = []
for s in range(len(NAMES)):
    sx, sy = (s % 4) * 256, (s // 4) * 256
    tile = atlas.crop((sx, sy, sx + 256, sy + 256))
    per = Image.new("RGB", (512, 512))
    per.paste(tile, (0, 0))
    per.paste(tile.transpose(Image.FLIP_LEFT_RIGHT), (256, 0))
    per.paste(tile.transpose(Image.FLIP_TOP_BOTTOM), (0, 256))
    per.paste(tile.transpose(Image.ROTATE_180), (256, 256))
    view = Image.new("RGB", (CELL * N, CELL * N))
    for r in range(N):
        for c in range(N):
            view.paste(per.crop((c * CELL % 512, r * CELL % 512,
                                 c * CELL % 512 + CELL, r * CELL % 512 + CELL)), (c * CELL, r * CELL))
    view = view.resize((CELL * N * 2, CELL * N * 2), Image.NEAREST)
    d = ImageDraw.Draw(view)
    d.rectangle([0, 0, 62, 14], fill=(0, 0, 0))
    d.text((3, 2), "%d %s" % (s, NAMES[s]), fill=(255, 255, 255))
    panels.append(view)

PW, PH = panels[0].size
sheet = Image.new("RGB", (PW * 5, PH * 4), (12, 14, 16))
for i, p in enumerate(panels):
    sheet.paste(p, ((i % 5) * PW, (i // 5) * PH))
sheet.save(OUT)
print(OUT, sheet.size)