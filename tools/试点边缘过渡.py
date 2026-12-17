# -*- coding: utf-8 -*-
"""L3 边缘过渡试点：不羽化，用反射延展 + 噪声硬阈值 + 散点打破阶梯边。
   仅用于静态效果验收；验收后再决定是否进入运行时绘制。"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
SLUG = 'w76'
NAME = '轰雷山·禁地'
CELL = 40
man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
b = man['点位'][NAME]
w, h = b['w'], b['h']
mask_rows = b['mask']

art = Image.open(os.path.join(ROOT, 'styles', 'place_art', f'place_art_qingyan_{SLUG}.png')).convert('RGB')
grass = Image.open(os.path.join(ROOT, 'grass_tile.png')).convert('RGB').resize((CELL, CELL), Image.LANCZOS)

# 外扩一圈的逻辑画布
Wc, Hc = w + 2, h + 2
W, H = Wc * CELL, Hc * CELL

def grass_bg():
    bg = Image.new('RGB', (W, H))
    for r in range(Hc):
        for c in range(Wc):
            bg.paste(grass, (c * CELL, r * CELL))
    return bg

# 逻辑 mask 放大到像素
cell_mask = np.zeros((h, w), dtype=np.uint8)
for r, row in enumerate(mask_rows):
    for c, ch in enumerate(row):
        if ch in '#B':
            cell_mask[r, c] = 1
S = np.kron(cell_mask, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)
Spad = np.zeros((H, W), dtype=bool)
Spad[CELL:CELL+h*CELL, CELL:CELL+w*CELL] = S

# 反射延展点位源画一圈
arr = np.asarray(art)
ext = np.pad(arr, ((CELL, CELL), (CELL, CELL), (0, 0)), mode='reflect')

# chamfer 近似到点位内部的像素距离（外部距离）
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

# 低频形状噪声：双线性放大后只用于硬阈值，不做 alpha 渐变
rng = np.random.default_rng(76076)
gw, gh = Wc + 2, Hc + 2
low = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
nlow = np.asarray(low).astype(np.float32) / 255.0
# 高频颗粒：让边缘呈碎石/岩块锯齿，而不是平滑曲线
yy, xx = np.mgrid[0:H, 0:W]
high = ((xx * 73856093) ^ (yy * 19349663) ^ 0x51A7) & 65535
nhigh = high.astype(np.float32) / 65535.0

outside = (~Spad) & (d <= CELL * 1.05)
depth = np.clip(d / CELL, 0, 1)
cutoff = 0.18 + 0.72 * depth
# 近处基本连续，越远越稀疏；阈值是硬的，无羽化
protrude = outside & (nlow + (nhigh - 0.5) * 0.28 > cutoff)
# 少量脱离主体的碎石散点
scatter = outside & (d > CELL * 0.25) & (nhigh > 0.9925) & (nlow > 0.45)
mask = Spad | protrude | scatter

proposed = grass_bg()
proposed.paste(Image.fromarray(ext), (0, 0), Image.fromarray((mask * 255).astype(np.uint8)))

# 对照：当前实现（外扩草地 + 原矩形/原 mask 点位）
current = grass_bg()
cur_mask = Image.fromarray((Spad * 255).astype(np.uint8))
current.paste(art, (CELL, CELL), cur_mask.crop((CELL, CELL, CELL+w*CELL, CELL+h*CELL)))

# 放大 2 倍并排
scale = 2
pad = 24
label_h = 44
cw, ch = W * scale, H * scale
sheet = Image.new('RGB', (cw * 2 + pad * 3, ch + label_h + pad * 2), (238, 242, 238))
font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 24)
d0 = ImageDraw.Draw(sheet)
for i, (im, title) in enumerate([(current, '当前：逻辑格硬切阶梯'), (proposed, '试点：反射延展 + 硬锯齿外溢 + 碎石散点')]):
    x = pad + i * (cw + pad)
    y = pad + label_h
    im2 = im.resize((cw, ch), Image.NEAREST)
    sheet.paste(im2, (x, y))
    d0.text((x, pad), title, fill=(28, 38, 34), font=font)
    d0.rectangle([x, y, x+cw-1, y+ch-1], outline=(90, 104, 96), width=2)

out = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', '边缘过渡试点_w76_轰雷山.png')
os.makedirs(os.path.dirname(out), exist_ok=True)
sheet.save(out)
print(out, sheet.size)
