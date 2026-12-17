# -*- coding: utf-8 -*-
"""L3 边缘过渡试点 v2：
   不用点位源画反射（边缘云雾会脏），改用同族自然地表材质（暗土/岩/土/水）
   沿 blob 外沿做 0.3~0.8 格的不规则侵入，阈值硬切 + 少量散点。"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
SLUG = 'w76'
NAME = '轰雷山·禁地'
FAMILY_TEX = r'美术源\地表\成品\darksoil_seam.png'
CELL = 40

man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
b = man['点位'][NAME]
w, h = b['w'], b['h']

art = Image.open(os.path.join(ROOT, 'styles', 'place_art', f'place_art_qingyan_{SLUG}.png')).convert('RGB')
grass_src = Image.open(os.path.join(ROOT, 'grass_tile.png')).convert('RGB').resize((CELL, CELL), Image.LANCZOS)
fam_src = Image.open(os.path.join(ROOT, FAMILY_TEX)).convert('RGB').resize((CELL, CELL), Image.LANCZOS)

Wc, Hc = w + 2, h + 2
W, H = Wc * CELL, Hc * CELL

def tile_bg(tile):
    bg = Image.new('RGB', (W, H))
    for r in range(Hc):
        for c in range(Wc):
            bg.paste(tile, (c * CELL, r * CELL))
    return bg

cell_mask = np.zeros((h, w), dtype=np.uint8)
for r, row in enumerate(b['mask']):
    for c, ch in enumerate(row):
        if ch in '#B':
            cell_mask[r, c] = 1
S = np.kron(cell_mask, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)
Spad = np.zeros((H, W), dtype=bool)
Spad[CELL:CELL+h*CELL, CELL:CELL+w*CELL] = S

# 外部到点位的近似距离
INF = 1e4
d = np.where(Spad, 0.0, INF)
for y in range(1, H):
    d[y, :] = np.minimum(d[y, :], d[y-1, :] + 1.0)
    d[y, 1:] = np.minimum(d[y, 1:], d[y, :-1] + 1.0)
    d[y, 1:] = np.minimum(d[y, 1:], d[y-1, :-1] + 1.414)
    d[y, :-1] = np.minimum(d[y, :-1], d[y-1, 1:] + 1.414)
for y in range(H-2, -1, -1):
    d[y, :] = np.minimum(d[y, :], d[y+1, :] + 1.0)
    d[y, :-1] = np.minimum(d[y, :-1], d[y, 1:] + 1.0)
    d[y, :-1] = np.minimum(d[y, :-1], d[y+1, 1:] + 1.414)
    d[y, 1:] = np.minimum(d[y, 1:], d[y+1, :-1] + 1.414)

# 中频团块噪声（约 1/3 格），双线性只用于形状场，最终 alpha 仍二值
rng = np.random.default_rng(76076)
step = 13
gh, gw = H // step + 3, W // step + 3
low = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
n = np.asarray(low).astype(np.float32) / 255.0
yy, xx = np.mgrid[0:H, 0:W]
hashv = (((xx * 73856093) ^ (yy * 19349663) ^ 0x51A7) & 65535).astype(np.float32) / 65535.0

ring = (~Spad) & (d <= CELL * 0.95)
depth = np.clip((d - 3) / (CELL * 0.9), 0, 1)
cutoff = 0.10 + 0.82 * depth
lobes = ring & (n + (hashv - 0.5) * 0.10 > cutoff)
# 离主体稍远的独立碎石/土块散点
scatter = (~Spad) & (d > CELL * 0.22) & (d < CELL * 1.05) & (hashv > 0.986) & (n > 0.50)
edge_mask = Spad | lobes | scatter

fam_bg = tile_bg(fam_src)
grass_bg = tile_bg(grass_src)
proposed = Image.composite(fam_bg, grass_bg, Image.fromarray((edge_mask * 255).astype(np.uint8)))
proposed.paste(art, (CELL, CELL), Image.fromarray((S * 255).astype(np.uint8)).crop((0, 0, w*CELL, h*CELL)))

current = grass_bg
current.paste(art, (CELL, CELL), Image.fromarray((S * 255).astype(np.uint8)))

scale = 2
pad = 24
label_h = 44
cw, ch = W * scale, H * scale
sheet = Image.new('RGB', (cw * 2 + pad * 3, ch + label_h + pad * 2), (238, 242, 238))
font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 24)
dr = ImageDraw.Draw(sheet)
for i, (im, title) in enumerate([(current, '当前：点位矩形硬切'), (proposed, 'v2：暗土材质不规则侵入 + 碎石散点（无羽化）')]):
    x = pad + i * (cw + pad)
    y = pad + label_h
    sheet.paste(im.resize((cw, ch), Image.NEAREST), (x, y))
    dr.text((x, pad), title, fill=(28, 38, 34), font=font)
    dr.rectangle([x, y, x+cw-1, y+ch-1], outline=(90, 104, 96), width=2)

out = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', '边缘过渡试点v2_w76_轰雷山.png')
sheet.save(out)
print(out, sheet.size)
