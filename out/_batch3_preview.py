# -*- coding: utf-8 -*-
"""第三批 land 点位：按真实 blob 裁透明，出 4x2 青岩预览联系表"""
import json, os
from PIL import Image, ImageDraw

ROOT = r'E:\安卓工程'
ART = os.path.join(ROOT, 'styles', 'place_art')
mask = json.load(open(r'E:\压测\out\_batch3_mask.json', encoding='utf-8'))
THUMB_CELL = 20
PAD = 16
LABEL = 24
items = [('w24','白骨原'),('w25','黄金山'),('w26','月兰花海'),('w27','地下溶洞·灵泉'),
         ('w28','月兰花田'),('w29','大瀑布'),('w30','深潭·苦贝'),('w31','溪流分支')]

thumbs = []
for slug, name in items:
    m = mask[slug]; w, h = m['w'], m['h']
    im = Image.open(os.path.join(ART, f'place_art_qingyan_{slug}.png')).convert('RGBA')
    px = im.load()
    for r in range(h):
        for c in range(w):
            if not m['mask'][r][c]:
                for y in range(r*40,(r+1)*40):
                    for x in range(c*40,(c+1)*40):
                        px[x,y]=(0,0,0,0)
    thumbs.append((name, slug, im.resize((w*THUMB_CELL,h*THUMB_CELL), Image.LANCZOS)))

cols = 4
cw = max(t.width for _,_,t in thumbs)
ch = max(t.height for _,_,t in thumbs)
sheet_w = cols*cw + (cols+1)*PAD
rows = 2
sheet_h = rows*(ch+LABEL) + (rows+1)*PAD
sheet = Image.new('RGBA', (sheet_w, sheet_h), (232,238,234,255))
d = ImageDraw.Draw(sheet)
for i,(name,slug,t) in enumerate(thumbs):
    r,c = divmod(i,cols)
    x = PAD + c*(cw+PAD); y = PAD + r*(ch+LABEL+PAD)
    d.text((x+4,y), f'{name} ({slug})', fill=(30,40,36,255))
    sheet.paste(t, (x, y+LABEL), t)
out = r'E:\安卓工程\预览\核查_1216\A1打样\batch3_land_contact.png'
sheet.convert('RGB').save(out)
print(out, sheet.size)
