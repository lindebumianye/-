# -*- coding: utf-8 -*-
"""俯视化重做试点：旧源画 vs 新俯视源画，按真实 blob mask 裁切出联系表。"""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
SRC_OLD = os.path.join(ROOT, '美术源', '点位整体图', '源')
SRC_NEW = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点')
MAN = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
CELL = 40
THUMB = 14
PAD = 18
LABEL = 26
ITEMS = [
    ('w76', '轰雷山·禁地'),
    ('w73', '西部群山'),
    ('w38', '毒虫崖'),
    ('w58', '巴家'),
    ('w11', '黄龙江支流'),
    ('w26', '月兰花海'),
]
font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 18)
small = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 15)

def masked(name, srcdir):
    b = MAN['点位'][name]
    w, h = b['w'], b['h']
    im = Image.open(os.path.join(srcdir, name + '.png')).convert('RGB').resize((w*CELL, h*CELL), Image.LANCZOS)
    mask = Image.new('L', (w*CELL, h*CELL), 0)
    md = ImageDraw.Draw(mask)
    for r, row in enumerate(b['mask']):
        for c, ch in enumerate(row):
            if ch != '.':
                md.rectangle([c*CELL, r*CELL, (c+1)*CELL-1, (r+1)*CELL-1], fill=255)
    im.putalpha(mask)
    return im.resize((w*THUMB, h*THUMB), Image.LANCZOS)

cells = []
for slug, name in ITEMS:
    old = masked(name, SRC_OLD)
    new = masked(name, SRC_NEW)
    cells.append((slug, name, old, new))

cw = max(max(o.width, n.width) for _,_,o,n in cells)
ch = max(max(o.height, n.height) for _,_,o,n in cells)
colw, rowh = cw + PAD, ch + LABEL*2 + PAD
sheet = Image.new('RGBA', (len(ITEMS)*colw + PAD, 2*rowh + PAD*2 + 34), (235, 240, 236, 255))
d = ImageDraw.Draw(sheet)
d.text((PAD, 8), '上：旧版风景/侧视源画    下：俯视地形化试点（真实 blob 硬 mask）', font=font, fill=(28,38,34,255))
for i,(slug,name,old,new) in enumerate(cells):
    x = PAD + i*colw
    d.text((x, 38), f'{name} {slug}', font=small, fill=(28,38,34,255))
    y1 = 38 + LABEL
    sheet.paste(old, (x, y1), old)
    d.rectangle([x,y1,x+old.width-1,y1+old.height-1], outline=(150,90,90,255), width=1)
    y2 = y1 + ch + 10
    sheet.paste(new, (x, y2), new)
    d.rectangle([x,y2,x+new.width-1,y2+new.height-1], outline=(70,120,90,255), width=1)

out = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', '俯视化试点_6类对比.png')
os.makedirs(os.path.dirname(out), exist_ok=True)
sheet.convert('RGB').save(out)
print(out, sheet.size)
