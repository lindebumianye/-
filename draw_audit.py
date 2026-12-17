# -*- coding: utf-8 -*-
"""画"原著对照"标注图：标出对不上的地点 + 应在的方向"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
P = d['PLACES']
R, C = 300, 400
S = 4
W, H = C*S, R*S

CL = {'草地': (74, 96, 62), '青茅山': (58, 86, 55), '竹林': (44, 74, 58), '竹林深处': (34, 60, 48),
      '山岩': (72, 72, 68), '寨墙': (139, 107, 63), '寨门': (212, 175, 55), '路': (150, 138, 104),
      '黄龙江': (79, 140, 205), '赤龙江': (176, 82, 70), '碧龙江': (46, 165, 165),
      '江滩': (127, 212, 212), '渡口': (214, 190, 120), '浅滩': (150, 200, 210)}
FONT = r'C:\Windows\Fonts\msyh.ttc'

img = Image.new('RGB', (W, H), (30, 30, 30))
dr = ImageDraw.Draw(img)
for r in range(R):
    for c in range(C):
        v = g[r][c]
        col = CL.get(v)
        if col is None:
            col = (52, 66, 46) if v != '草地' else CL['草地']
        dr.rectangle([c*S, r*S, c*S+S-1, r*S+S-1], fill=col)

f = ImageFont.truetype(FONT, 17)
fb = ImageFont.truetype(FONT, 22)
ft = ImageFont.truetype(FONT, 30)

def tag(txt, r, c, fill, ring=None, size=17, dx=8, dy=-20):
    x, y = c*S, r*S
    fo = ImageFont.truetype(FONT, size)
    for ox in (-2,-1,0,1,2):
        for oy in (-2,-1,0,1,2):
            dr.text((x+dx+ox, y+dy+oy), txt, font=fo, fill=(0,0,0))
    dr.text((x+dx, y+dy), txt, font=fo, fill=fill)
    if ring:
        dr.ellipse([x-ring, y-ring, x+ring, y+ring], outline=fill, width=3)

def dot(r, c, col, rad=6):
    dr.ellipse([c*S-rad, r*S-rad, c*S+rad, r*S+rad], fill=col, outline=(255,255,255))

def arrow(r1, c1, r2, c2, col):
    dr.line([c1*S, r1*S, c2*S, r2*S], fill=col, width=3)
    # 箭头
    import math
    ang = math.atan2((r2-r1)*S, (c2-c1)*S)
    for s in (0.5, -0.5):
        dr.line([c2*S, r2*S, c2*S-14*math.cos(ang+s), r2*S-14*math.sin(ang+s)], fill=col, width=3)

# 两江最近点
dot(154, 121, (255, 80, 80), 9)
tag('两江最近只差1格\n(不相交)', 154, 121, (255, 170, 170), dx=-150, dy=10)

# 尸皇芋顶天
r, c = P['江心大漩涡·尸皇芋顶天']['r'], P['江心大漩涡·尸皇芋顶天']['c']
dot(r, c, (255, 200, 80), 9)
tag('尸皇芋顶天+大漩涡\n应在两江交汇处', r, c, (255, 220, 140), dx=12, dy=-32)
arrow(r, c, 154, 121, (255, 200, 80))

# 武家
r, c = P['武家·武仪山']['r'], P['武家·武仪山']['c']
dot(r, c, (255, 120, 200), 9)
tag('武家·武仪山（现东北）\n原著：南疆极西南', r, c, (255, 170, 225), dx=12, dy=-30)
arrow(r, c, 258, 62, (255, 120, 200))
dot(258, 62, (255, 120, 200), 6)
tag('应在此', 258, 62, (255, 170, 225), dx=-70, dy=8)

# 商家
r, c = P['商家·商家城']['r'], P['商家·商家城']['c']
dot(r, c, (120, 255, 160), 8)
tag('商家城', r, c, (150, 255, 190), dx=12, dy=-8)

# 池家
r, c = P['池家']['r'], P['池家']['c']
dot(r, c, (140, 220, 255), 8)
tag('池家（应为极西）', r, c, (170, 235, 255), dx=12, dy=-8)

# 羊家
r, c = P['羊家']['r'], P['羊家']['c']
dot(r, c, (255, 160, 120), 8)
tag('「羊家」应为「杨家」', r, c, (255, 200, 160), dx=12, dy=6)

# 云竹山脉
r, c = P['云竹山脉']['r'], P['云竹山脉']['c']
dot(r, c, (200, 160, 255), 8)
tag('云竹山脉（现东北）\n原著：池家资源点', r, c, (215, 185, 255), dx=12, dy=-30)
arrow(r, c, 236, 118, (200, 160, 255))

# 白骨原（青茅山内）
r, c = P['白骨原']['r'], P['白骨原']['c']
dot(r, c, (230, 230, 230), 8)
tag('白骨原（在青茅山里）\n原著白骨山是独立山', r, c, (240, 240, 240), dx=12, dy=6)

# 白骨山
r, c = P['白骨山']['r'], P['白骨山']['c']
dot(r, c, (200, 200, 200), 8)
tag('白骨山（独立）', r, c, (220, 220, 220), dx=12, dy=-8)

# 三寨
for v in ('熊家寨', '古月寨', '白家寨'):
    vv = d['REGIONS'][v]
    dot(vv['r0']+7, vv['c0']+6, (255, 245, 150), 7)
    tag(v, vv['r0']-1, vv['c0'], (255, 250, 190), dx=2, dy=-26)

# 标题
dr.rectangle([0, 0, W, 46], fill=(12, 12, 12))
dr.text((14, 8), '当前地图 · 与原著对不上的 7 处（标注为现状，箭头为原著方向）', font=ft, fill=(250, 235, 200))

# 图例
lx, ly = 14, H-190
dr.rectangle([lx-6, ly-10, lx+430, ly+175], fill=(12, 12, 12), outline=(80,80,80))
dr.text((lx, ly), '图例', font=fb, fill=(250,235,200))
leg = [('红：两江未交汇', (255,170,170)), ('黄：漩涡位置错', (255,220,140)),
       ('粉：武家方位反了', (255,170,225)), ('紫：云竹山脉离池家太远', (215,185,255)),
       ('白：白骨原混进青茅山', (240,240,240)), ('橙：羊家应为杨家', (255,200,160))]
for i, (t, cl) in enumerate(leg):
    dr.text((lx, ly+34+i*23), t, font=f, fill=cl)

img.save(r'E:\压测\hotfix2\原著对照_问题标注.png')
print('已出图', img.size)