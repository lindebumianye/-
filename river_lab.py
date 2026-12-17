# -*- coding: utf-8 -*-
"""江形试验台 v2：黄龙江保留几字内钩，赤龙江自西南向东北，碧龙江在东北汇入赤"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

ROWS, COLS = 360, 480
OUT = Path(r'E:\压测\预览')

POLY = {
    '黄龙江': [(12,44),(24,34),(32,30),(38,60),(34,100),(32,140),(38,180),(46,206),(44,226),(48,246),
              (84,236),(118,226),(146,218),(176,232),(206,256),(232,282),(238,296),
              (256,326),(276,362),(298,398),(318,444),(334,462),(348,474)],
    '赤龙江': [(354,44),(332,104),(308,166),(284,228),(262,272),(238,296),
              (214,342),(190,388),(170,428),(155,456),(146,480)],
    '碧龙江': [(6,268),(30,272),(54,282),(76,296),(96,316),(114,346),(134,382),(154,412),(170,432),(176,438)],
    '黄龙江支流': [(146,218),(143,196),(140,174),(138,160)],
}
W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4, '黄龙江支流': 2}
COL = {'黄龙江': (62, 114, 168), '赤龙江': (146, 78, 66), '碧龙江': (52, 142, 142), '黄龙江支流': (86, 140, 190)}

masks = {}
for name, pts in POLY.items():
    img = Image.new('L', (COLS, ROWS), 0)
    ImageDraw.Draw(img).line([(c, r) for r, c in pts], fill=255, width=W[name], joint='curve')
    masks[name] = np.array(img) > 0

img = Image.new('RGB', (COLS, ROWS), (104, 138, 80))
px = img.load()
for name in ('碧龙江', '赤龙江', '黄龙江支流', '黄龙江'):
    m = masks[name]
    for r, c in zip(*np.nonzero(m)):
        px[c, r] = COL[name]

dr = ImageDraw.Draw(img, 'RGBA')
A = {'青茅山': (113, 112, 40, 44), '白骨山': (155, 148, 9, 9), '铁家·万程山': (214, 382, 9, 9),
     '商家·商家城': (241, 346, 9, 9), '武家·武仪山': (319, 193, 9, 9), '尸皇芋': (231, 304, 7, 7),
     '黄果山': (17, 42, 8, 8), '龟背山': (54, 197, 8, 8), '玄冥山': (63, 20, 8, 8),
     '黄龙江入海口': (345, 470, 9, 9), '雷磁山': (318, 452, 8, 8)}
f = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 11)
for n, (r, c, rx, ry) in A.items():
    dr.ellipse([c - ry, r - rx, c + ry, r + rx], outline=(255, 255, 255, 220), width=1)
    dr.text((c + ry + 2, r - 7), n, font=f, fill=(255, 255, 255))
img.resize((COLS * 4, ROWS * 4), Image.NEAREST).save(OUT / '_lab.png')

def comps(m):
    from scipy import ndimage  # noqa
    return None

def pair(a, b):
    inter = masks[a] & masks[b]
    n = int(inter.sum())
    pts = [(int(r), int(c)) for r, c in zip(*np.nonzero(inter))]
    return n, pts[:4], pts[-4:] if pts else []

print('相交格数：')
for a, b in (('黄龙江','赤龙江'), ('黄龙江','碧龙江'), ('赤龙江','碧龙江'), ('黄龙江','黄龙江支流')):
    print(' ', a, '×', b, pair(a, b))

cr, cc, rx, ry = A['青茅山']
for name, m in masks.items():
    rs, cs = np.nonzero(m)
    d = np.hypot(np.maximum(0, np.abs(rs - cr) - rx), np.maximum(0, np.abs(cs - cc) - ry)).min()
    print('  %s 距青茅山椭圆 %.1f 格' % (name, d))

for n in ('尸皇芋', '雷磁山', '黄龙江入海口', '铁家·万程山', '商家·商家城', '武家·武仪山', '白骨山', '龟背山'):
    r, c = A[n][0], A[n][1]
    best = {}
    for name, m in masks.items():
        rs, cs = np.nonzero(m)
        dd = np.hypot(rs - r, cs - c).min()
        best[name] = round(float(dd), 1)
    print(' ', n, best)