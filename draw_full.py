# -*- coding: utf-8 -*-
"""大地图全览：300×400 全格，含 38 大区 / 24 子地点 / 三寨 / 两城 / 三江"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

MAP = Path(r'E:\安卓工程\大地图.json')
m = json.loads(MAP.read_text(encoding='utf-8'))
g = m['grid']; R, C = len(g), len(g[0])
reg, places = m['REGIONS'], m['PLACES']
core = m['meta']['青茅山核心区']
cr0, cc0, RX, RY = core['中心']['r'], core['中心']['c'], core['半径']['rx'], core['半径']['ry']
river_names = set(m['meta']['大江']['名称'])

COL = {
 '草地': (168, 186, 132), '竹林': (110, 148, 96), '竹林深处': (66, 102, 66),
 '山岩': (148, 146, 140), '寨墙': (132, 92, 64), '路': (208, 190, 142),
 '寨门': (200, 74, 56), '渡口': (226, 200, 98), '浅滩': (218, 204, 168),
 '黄龙江': (72, 130, 198), '赤龙江': (198, 110, 84), '碧龙江': (86, 174, 160),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

# 城池 bbox（从 grid 统计）
city_bbox = {}
for r in range(R):
    for c in range(C):
        t = g[r][c]
        if '商家城' in t or '铁家城' in t:
            city = '商家城' if '商家城' in t else '铁家城'
            b = city_bbox.get(city)
            if b is None: city_bbox[city] = [r, c, r, c]
            else:
                b[0] = min(b[0], r); b[1] = min(b[1], c)
                b[2] = max(b[2], r); b[3] = max(b[3], c)

def color_of(r, c):
    t = g[r][c]
    if '商家城' in t or '铁家城' in t: return (112, 98, 84)
    if t in COL: return COL[t]
    if t == '青茅山': return (204, 214, 156)
    if t in places: return (232, 168, 96) if places[t].get('区域', {}).get('类型') == '青茅山子地点' else (176, 150, 214)
    return (152, 150, 146)

S = 6
LEG = 340
img = Image.new('RGB', (C*S + LEG, R*S), (22, 21, 19))
px = img.load()
for r in range(R):
    for c in range(C):
        col = color_of(r, c)
        for y in range(r*S, r*S+S):
            for x in range(c*S, c*S+S):
                px[x, y] = col
d = ImageDraw.Draw(img)

# 大区框
for a in m['meta']['地点区域统计']:
    if a['半径']['rx'] >= 5 and a['名称'] != '青茅山':
        r, c = a['中心']['r'], a['中心']['c']
        rx, ry = a['半径']['rx'], a['半径']['ry']
        d.ellipse([(c-ry)*S, (r-rx)*S, (c+ry)*S, (r+rx)*S], outline=(236, 232, 220), width=1)

# 核心区椭圆
d.ellipse([(cc0-RY)*S, (cr0-RX)*S, (cc0+RY)*S, (cr0+RX)*S], outline=(250, 214, 60), width=3)

# 三寨
f14, f16, f18 = F(14), F(16), F(18)
for k, v in reg.items():
    d.rectangle([v['c0']*S, v['r0']*S, (v['c0']+v['w'])*S, (v['r0']+v['h'])*S],
                outline=(255, 255, 255), width=2)
    d.text(((v['c0']+v['w']/2)*S-22, (v['r0']+v['h']/2)*S-9), k, font=f16,
           fill=(255, 255, 255), stroke_width=3, stroke_fill=(20, 18, 16))

# 两城
for city, b in city_bbox.items():
    d.rectangle([b[1]*S, b[0]*S, (b[3]+1)*S, (b[2]+1)*S], outline=(255, 210, 90), width=2)
    d.text((b[1]*S-2, b[0]*S-20), city, font=f16, fill=(255, 218, 110),
           stroke_width=3, stroke_fill=(20, 18, 16))

# 大区名
for a in m['meta']['地点区域统计']:
    if a['半径']['rx'] >= 5 and a['名称'] != '青茅山':
        r, c = a['中心']['r'], a['中心']['c']
        d.text((c*S-len(a['名称'])*7, (r-SY if False else r)*S+9), a['名称'], font=f14,
               fill=(255, 244, 214), stroke_width=3, stroke_fill=(20, 18, 16))

# 子地点
_k = 0
for a in m['meta']['地点区域统计']:
    if a['半径']['rx'] < 5:
        r, c = a['中心']['r'], a['中心']['c']
        d.ellipse([c*S-3, r*S-3, c*S+3, r*S+3], fill=(255, 130, 50))
        dy = -16 if _k % 2 == 0 else 6
        d.text((c*S+6, r*S+dy), a['名称'], font=F(13), fill=(255, 218, 190),
               stroke_width=3, stroke_fill=(20, 18, 16))
        _k += 1

# 青茅山名
d.text((cc0*S-24, (cr0+RY-3)*S), '青茅山', font=f18, fill=(255, 226, 120),
       stroke_width=3, stroke_fill=(20, 18, 16))

# 图例
lx = C*S + 18
d.rectangle([C*S, 0, C*S+LEG, R*S], fill=(26, 25, 22))
d.text((lx, 20), '蛊仙传 · 南疆全览', font=F(26), fill=(255, 232, 160))
d.text((lx, 58), '300 × 400 = 120,000 格', font=F(15), fill=(190, 186, 178))
y = 96
items = [('草地', COL['草地']), ('竹林', COL['竹林']), ('竹林深处', COL['竹林深处']),
         ('山岩', COL['山岩']), ('寨墙', COL['寨墙']), ('路', COL['路']),
         ('黄龙江', COL['黄龙江']), ('赤龙江', COL['赤龙江']), ('碧龙江', COL['碧龙江']),
         ('渡口', COL['渡口']), ('浅滩', COL['浅滩'])]
for name, col in items:
    d.rectangle([lx, y, lx+22, y+16], fill=col, outline=(70, 66, 60))
    d.text((lx+32, y-2), name, font=F(15), fill=(226, 222, 214))
    y += 26
y += 10
d.ellipse([lx, y, lx+22, y+16], outline=(250, 214, 60), width=3)
d.text((lx+32, y-2), '青茅山核心区', font=F(15), fill=(226, 222, 214)); y += 26
d.rectangle([lx, y, lx+22, y+16], outline=(255, 255, 255), width=2)
d.text((lx+32, y-2), '山寨（三寨）', font=F(15), fill=(226, 222, 214)); y += 26
d.rectangle([lx, y, lx+22, y+16], outline=(255, 210, 90), width=2)
d.text((lx+32, y-2), '城池（两城）', font=F(15), fill=(226, 222, 214)); y += 26
d.ellipse([lx+8, y+4, lx+14, y+10], fill=(255, 130, 50))
d.text((lx+32, y-2), '青茅山子地点', font=F(15), fill=(226, 222, 214)); y += 26
d.ellipse([lx, y, lx+22, y+16], outline=(236, 232, 220), width=1)
d.text((lx+32, y-2), '南疆大区（38）', font=F(15), fill=(226, 222, 214)); y += 40

d.text((lx, y), '地形格数', font=F(17), fill=(255, 232, 160)); y += 30
cnt = m['meta']['地形计数']
for k in ('草地','竹林','竹林深处','山岩','寨墙','路','寨门','黄龙江','赤龙江','碧龙江','渡口','浅滩'):
    if k in cnt:
        d.text((lx, y), '%-6s %7d' % (k, cnt[k]), font=F(15), fill=(206, 202, 194)); y += 24

y += 16
d.text((lx, y), '三寨出生点', font=F(17), fill=(255, 232, 160)); y += 30
for k, v in reg.items():
    d.text((lx, y), '%s  (%d, %d)' % (k, v['birth']['r'], v['birth']['c']), font=F(14), fill=(206, 202, 194)); y += 22

img.save(r'E:\压测\hotfix2\南疆全览.png')
print('全览图', img.size)