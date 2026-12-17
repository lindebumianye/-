# -*- coding: utf-8 -*-
"""B1 点位整体贴图总览：11 点位 × 3 皮肤（dark/qingyan/pixel_a），按 manifest 顺序排。"""
import json, os
from PIL import Image, ImageDraw
ROOT = r'E:\安卓工程'
man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
skins = ['dark', 'qingyan', 'pixel_a']
CW, CH = 250, 190
PAD = 8
rows = list(man['点位'].items())
W = PAD + len(skins) * (CW + PAD)
H = PAD + len(rows) * (CH + PAD)
sheet = Image.new('RGB', (W, H), (18, 22, 20))
d = ImageDraw.Draw(sheet)
for i, (name, b) in enumerate(rows):
    for j, skin in enumerate(skins):
        fp = os.path.join(ROOT, 'styles', 'place_art', 'place_art_%s_%s.png' % (skin, b['slug']))
        im = Image.open(fp).convert('RGB')
        im.thumbnail((CW, CH), Image.LANCZOS)
        x = PAD + j * (CW + PAD) + (CW - im.width) // 2
        y = PAD + i * (CH + PAD) + (CH - im.height) // 2
        sheet.paste(im, (x, y))
        d.text((PAD + j * (CW + PAD) + 4, PAD + i * (CH + PAD) + 2), b['slug'] + ' ' + skin, fill=(190, 200, 190))
out = os.path.join(ROOT, '预览', '核查_1216', '点位整体贴图_B1总览.png')
sheet.save(out)
print(out, sheet.size)