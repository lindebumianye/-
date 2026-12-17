# -*- coding: utf-8 -*-
"""乙方案全图预览：三江 X 形 + 49 大区 + 三寨。"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
ROWS, COLS = len(g), len(g[0])
SCALE = 1600 / COLS
W, H = int(COLS * SCALE), int(ROWS * SCALE)
print('画布', W, H, '每格 %.2f px' % SCALE)

C = {
    '草地': (107, 142, 78),
    '青茅山': (58, 86, 55),
    '黄龙江': (59, 110, 165),
    '赤龙江': (139, 74, 63),
    '碧龙江': (46, 139, 139),
    '浅滩': (127, 212, 212),
    '渡口': (196, 178, 128),
    '寨墙': (86, 76, 64),
    '路': (150, 140, 116),
    '寨门': (210, 190, 140),
    '山岩': (70, 70, 74),
}
CAT_COL = {
    '资源': (214, 184, 92),
    '危险': (184, 92, 84),
    '势力': (146, 116, 186),
    '群山': (128, 132, 120),
    '禁地': (78, 70, 92),
    '核心': (110, 168, 96),
}

img = Image.new('RGB', (W, H), (26, 28, 30))
px = img.load()
for r in range(ROWS):
    for c in range(COLS):
        v = g[r][c]
        col = C.get(v)
        if col is None:
            if '·深处' in v:
                base = v.split('·深处')[0]
                col = CAT_COL.get('资源')
            else:
                col = None
        if col is None:
            # 大区格：按类别上色，名字里含类别线索
            cat = None
            for k in CAT_COL:
                pass
            areas = d['PLACE_AREAS']
            col = (120, 150, 100)
        x0, y0 = int(c * SCALE), int(r * SCALE)
        x1, y1 = int((c + 1) * SCALE) + 1, int((r + 1) * SCALE) + 1
        for y in range(y0, min(y1, H)):
            for x in range(x0, min(x1, W)):
                px[x, y] = col

dr = ImageDraw.Draw(img, 'RGBA')
fb = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 13)
fs = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 11)
ft = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 26)

areas = d['PLACE_AREAS']
for name, a in areas.items():
    cat = a.get('类别', '')
    if cat == '寨内建筑':
        continue
    r, c = a['r'], a['c']
    x, y = c * SCALE, r * SCALE
    if cat == '核心':
        continue
    col = CAT_COL.get(cat, (140, 150, 120))
    # 片区轮廓
    rx, ry = a.get('rx', 7.7), a.get('ry', 8.8)
    dr.ellipse([(c - ry) * SCALE, (r - rx) * SCALE, (c + ry) * SCALE, (r + rx) * SCALE],
               outline=col + (200,), width=1)
    if cat == '江滩':
        continue
    label = name.replace('·深处', '')
    tw = dr.textlength(label, font=fs)
    dr.rectangle([x - tw / 2 - 2, y - 14, x + tw / 2 + 2, y + 1], fill=(20, 20, 22, 170))
    dr.text((x - tw / 2, y - 13), label, font=fs, fill=(240, 238, 230))

# 三寨
for name, v in d['REGIONS'].items():
    r, c = v['gate']['r'], v['gate']['c']
    x, y = c * SCALE, r * SCALE
    dr.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 230, 120))
    dr.text((x + 6, y - 6), name, font=fb, fill=(255, 236, 150))

# 青茅山核心圈
core = areas['青茅山']
dr.ellipse([(core['c'] - core['ry']) * SCALE, (core['r'] - core['rx']) * SCALE,
            (core['c'] + core['ry']) * SCALE, (core['r'] + core['rx']) * SCALE],
           outline=(255, 255, 255, 220), width=3)
dr.text((core['c'] * SCALE - 34, (core['r'] - core['rx']) * SCALE - 20), '青茅山',
        font=fb, fill=(255, 255, 255))

# 江名
for nm, (r, c) in [('黄龙江', (60, 20)), ('赤龙江', (352, 30)), ('碧龙江', (176, 300))]:
    dr.text((c * SCALE, r * SCALE), nm, font=fb, fill=(180, 220, 255))

# 交点
Xr, Xc = 270, 273
x, y = Xc * SCALE, Xr * SCALE
dr.line([x - 26, y, x + 26, y], fill=(255, 90, 90), width=2)
dr.line([x, y - 26, x, y + 26], fill=(255, 90, 90), width=2)
dr.text((x + 10, y + 8), '两江交汇', font=fb, fill=(255, 150, 150))

# 标题
dr.rectangle([0, 0, W, 46], fill=(16, 16, 18, 220))
dr.text((18, 6), '南疆 · 乙方案：赤龙江左上来、与黄龙江交成 X', font=ft, fill=(240, 236, 220))
dr.text((18, 40), '49 片大区 / 三江 / X 下半为武家领地', font=fs, fill=(170, 168, 160))

out = Path(r'E:\压测\hotfix3')
out.mkdir(parents=True, exist_ok=True)
p = out / '南疆_乙方案_X形交汇.png'
img.save(p)
print('saved', p, img.size)

# 青茅山局部
CX, CY, R = 120, 120, 90
x0, y0 = int((CX - R) * SCALE), int((CY - R) * SCALE)
x1, y1 = int((CX + R) * SCALE), int((CY + R) * SCALE)
crop = img.crop((x0, y0, x1, y1)).resize(((x1 - x0) * 2, (y1 - y0) * 2), Image.LANCZOS)
p2 = out / '青茅山_乙方案_局部.png'
crop.save(p2)
print('saved', p2, crop.size)