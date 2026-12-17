# -*- coding: utf-8 -*-
"""乙方案对照图：X 四象限、武家领地、商家位置、漩涡，全部标出来。"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
ROWS, COLS = len(g), len(g[0])
SCALE = 1600 / COLS
W, H = int(COLS * SCALE), int(ROWS * SCALE)
SCALE_Y = H / ROWS

C = {'草地': (107, 142, 78), '青茅山': (58, 86, 55),
     '黄龙江': (59, 110, 165), '赤龙江': (139, 74, 63), '碧龙江': (46, 139, 139),
     '浅滩': (127, 212, 212), '渡口': (196, 178, 128), '寨墙': (86, 76, 64),
     '路': (150, 140, 116), '寨门': (210, 190, 140), '山岩': (70, 70, 74)}
CAT_COL = {'资源': (214, 184, 92), '危险': (184, 92, 84), '势力': (146, 116, 186),
           '群山': (128, 132, 120), '禁地': (78, 70, 92), '核心': (110, 168, 96)}

img = Image.new('RGB', (W, H), (26, 28, 30))
px = img.load()
for r in range(ROWS):
    for c in range(COLS):
        v = g[r][c]
        col = C.get(v, (120, 150, 100))
        x0, y0 = int(c * SCALE), int(r * SCALE_Y)
        x1, y1 = int((c + 1) * SCALE) + 1, int((r + 1) * SCALE_Y) + 1
        for y in range(y0, min(y1, H)):
            for x in range(x0, min(x1, W)):
                px[x, y] = col

dr = ImageDraw.Draw(img, 'RGBA')
fs = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 11)
fb = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 14)
ft = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 24)

areas = d['PLACE_AREAS']
for name, a in areas.items():
    cat = a.get('类别', '')
    if cat in ('寨内建筑', '江滩', '核心'):
        continue
    r, c = a['r'], a['c']
    x, y = c * SCALE, r * SCALE_Y
    col = CAT_COL.get(cat, (140, 150, 120))
    rx, ry = a.get('rx', 7.7), a.get('ry', 8.8)
    dr.ellipse([(c - ry) * SCALE, (r - rx) * SCALE_Y, (c + ry) * SCALE, (r + rx) * SCALE_Y],
               outline=col + (210,), width=1)
    tw = dr.textlength(name, font=fs)
    dr.rectangle([x - tw / 2 - 2, y - 14, x + tw / 2 + 2, y + 1], fill=(20, 20, 22, 175))
    dr.text((x - tw / 2, y - 13), name, font=fs, fill=(240, 238, 230))

core = areas['青茅山']
dr.ellipse([(core['c'] - core['ry']) * SCALE, (core['r'] - core['rx']) * SCALE_Y,
            (core['c'] + core['ry']) * SCALE, (core['r'] + core['rx']) * SCALE_Y],
           outline=(255, 255, 255, 230), width=3)
for v, reg in d['REGIONS'].items():
    x, y = reg['gate']['c'] * SCALE, reg['gate']['r'] * SCALE_Y
    dr.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 230, 120))
    dr.text((x + 5, y - 15), v, font=fb, fill=(255, 236, 150))

# X 象限标注
lab = [
    (52, 168, 'X 西北臂 · 青茅山与黄龙江上游', (200, 220, 240)),
    (330, 52, 'X 西南臂 · 池家 / 杨家', (230, 200, 160)),
    (330, 150, 'X 下半 —— 武家领地（赤龙江东南 + 黄龙江西南）', (255, 200, 200)),
    (200, 408, 'X 右侧 —— 商家城', (210, 190, 255)),
    (118, 372, 'X 东北臂 · 影宗 / 铁家万程山', (190, 230, 200)),
]
for r, c, t, col in lab:
    dr.text((c * SCALE, r * SCALE_Y), t, font=fb, fill=col)

# 交点亮框
Xr, Xc = 270, 273
x, y = Xc * SCALE, Xr * SCALE_Y
dr.ellipse([x - 30, y - 30, x + 30, y + 30], outline=(255, 80, 80, 240), width=2)
dr.line([x - 40, y, x + 40, y], fill=(255, 90, 90), width=1)
dr.line([x, y - 40, x, y + 40], fill=(255, 90, 90), width=1)

# 漩涡
if '江心大漩涡·尸皇芋顶天' in areas:
    a = areas['江心大漩涡·尸皇芋顶天']
    dr.ellipse([(a['c'] - 9) * SCALE, (a['r'] - 9) * SCALE_Y,
                (a['c'] + 9) * SCALE, (a['r'] + 9) * SCALE_Y],
               outline=(255, 210, 120, 240), width=2)

dr.rectangle([0, 0, W, 44], fill=(16, 16, 18, 225))
dr.text((18, 5), '南疆 · 乙方案（原著 X 形两江交汇）', font=ft, fill=(240, 236, 220))
dr.text((18, 33), '赤龙江自左下向右上 · 与黄龙江交于 (270,273) · 碧龙江由黄龙江分出、东汇赤龙江 · 49 片大区',
        font=fs, fill=(170, 168, 160))

out = Path(r'E:\压测\hotfix3')
out.mkdir(parents=True, exist_ok=True)
p = out / '南疆_乙方案_象限标注.png'
img.save(p)
print('saved', p)