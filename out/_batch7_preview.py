# -*- coding: utf-8 -*-
"""第七批 land 点位：按真实 blob 裁透明，出 4x2 青岩预览联系表"""
import json, os
from PIL import Image, ImageDraw

ROOT = r'E:\安卓工程'
ART = os.path.join(ROOT, 'styles', 'place_art')
mask = json.load(open(r'E:\压测\out\_batch7_mask.json', encoding='utf-8'))
THUMB_CELL = 16
PAD = 16
LABEL = 24
items = [('w73','西部群山'),('w74','东南群山'),('w75','人烟山脉'),
         ('w76','轰雷山·禁地'),('w77','弑魂大凹地'),('w78','江心大漩涡·尸皇芋顶天')]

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
rows = (len(thumbs)+cols-1)//cols
sheet_h = rows*(ch+LABEL) + (rows+1)*PAD
sheet = Image.new('RGBA', (sheet_w, sheet_h), (232,238,234,255))
d = ImageDraw.Draw(sheet)
for i,(name,slug,t) in enumerate(thumbs):
    r,c = divmod(i,cols)
    x = PAD + c*(cw+PAD); y = PAD + r*(ch+LABEL+PAD)
    d.text((x+4,y), f'{name} ({slug})', fill=(30,40,36,255))
    sheet.paste(t, (x, y+LABEL), t)
out = r'E:\安卓工程\预览\核查_1216\A1打样\batch7_land_contact.png'
sheet.convert('RGB').save(out)
print(out, sheet.size)
