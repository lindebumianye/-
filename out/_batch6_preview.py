# -*- coding: utf-8 -*-
"""第六批 land 点位：按真实 blob 裁透明，出 4x4 青岩预览联系表"""
import json, os
from PIL import Image, ImageDraw

ROOT = r'E:\安卓工程'
ART = os.path.join(ROOT, 'styles', 'place_art')
mask = json.load(open(r'E:\压测\out\_batch6_mask.json', encoding='utf-8'))
THUMB_CELL = 16
PAD = 16
LABEL = 24
items = [('w58','巴家'),('w59','乔家'),('w60','蟾鸣山·贾家'),('w61','罗家·天蓝山'),
         ('w62','武家·武仪山'),('w63','侯家'),('w64','影宗'),('w65','夏家'),
         ('w66','柴家·人烟山'),('w67','池家'),('w68','翼家'),('w69','羊家·鬼手山'),
         ('w70','五毒教'),('w71','姚家'),('w72','飞家')]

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
out = r'E:\安卓工程\预览\核查_1216\A1打样\batch6_land_contact.png'
sheet.convert('RGB').save(out)
print(out, sheet.size)
