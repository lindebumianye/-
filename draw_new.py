# -*- coding: utf-8 -*-
"""画新图：全局 + 青茅山放大"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

P = Path(r'E:\安卓工程\大地图.json')
m = json.loads(P.read_text(encoding='utf-8'))
g = m['grid']; R, C = len(g), len(g[0])
reg, areas = m['REGIONS'], m['meta']['地点区域统计']
core = m['meta']['青茅山核心区']
cr0, cc0, RX, RY = core['中心']['r'], core['中心']['c'], core['半径']['rx'], core['半径']['ry']

COL = {
 '草地': (166, 190, 130), '竹林': (108, 150, 96), '竹林深处': (62, 102, 64),
 '山岩': (146, 144, 138), '寨墙': (128, 88, 62), '路': (206, 188, 138),
 '寨门': (198, 72, 56), '黄龙江': (76, 132, 196), '赤龙江': (196, 108, 82),
 '碧龙江': (86, 172, 158), '渡口': (222, 196, 96), '浅滩': (216, 202, 166),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

def color_of(r, c):
    t = g[r][c]
    if t in COL: return COL[t]
    if t == '青茅山': return (196, 210, 152)
    if t in m['PLACES']:
        p = m['PLACES'][t]
        if p.get('type') == 'sub' or p.get('kind') == 'sub': return (232, 168, 96)
        return (176, 150, 214)
    return (150, 150, 150)

# ---------- 全局 ----------
S = 3
img = Image.new('RGB', (C*S, R*S), (30, 28, 26))
px = img.load()
for r in range(R):
    for c in range(C):
        col = color_of(r, c)
        for y in range(r*S, r*S+S):
            for x in range(c*S, c*S+S):
                px[x, y] = col
d = ImageDraw.Draw(img)
for k, v in reg.items():
    r0, c0, h, w = v['r0'], v['c0'], v['h'], v['w']
    d.rectangle([c0*S, r0*S, (c0+w)*S-1, (r0+h)*S-1], outline=(255, 255, 255), width=1)
d.ellipse([(cc0-RY)*S, (cr0-RX)*S, (cc0+RY)*S, (cr0+RX)*S], outline=(250, 220, 70), width=2)
f12 = F(13)
for a in areas:
    if a['半径']['rx'] >= 5:
        x, y = a['中心']['c']*S, a['中心']['r']*S
        d.ellipse([x-2, y-2, x+2, y+2], fill=(250, 220, 70))
        d.text((x+4, y-7), a['名称'], font=f12, fill=(252, 246, 226),
               stroke_width=2, stroke_fill=(28, 26, 24))
for k, v in reg.items():
    x, y = (v['c0']+v['w']/2)*S, (v['r0']+v['h']/2)*S
    d.text((x-14, y-6), k, font=F(13), fill=(255, 216, 120), stroke_width=2, stroke_fill=(28, 26, 24))
img.save(r'E:\压测\hotfix2\全局.png')
print('全局', img.size)

# ---------- 青茅山放大 ----------
R0, R1, C0, C1 = 24, 122, 68, 208
S2 = 11
W, H = (C1-C0)*S2, (R1-R0)*S2
img2 = Image.new('RGB', (W, H), (26, 24, 22))
p2 = img2.load()
for r in range(R0, R1):
    for c in range(C0, C1):
        col = color_of(r, c)
        for y in range((r-R0)*S2, (r-R0)*S2+S2):
            for x in range((c-C0)*S2, (c-C0)*S2+S2):
                p2[x, y] = col
d2 = ImageDraw.Draw(img2)
# 椭圆边界
pts = []
for i in range(721):
    a = i/720*2*math.pi
    rr = cr0 + RX*math.sin(a); cc = cc0 + RY*math.cos(a)
    pts.append(((cc-C0)*S2, (rr-R0)*S2))
d2.line(pts, fill=(250, 220, 70), width=2)
for k, v in reg.items():
    r0, c0, h, w = v['r0'], v['c0'], v['h'], v['w']
    d2.rectangle([(c0-C0)*S2, (r0-R0)*S2, (c0+w-C0)*S2-1, (r0+h-R0)*S2-1], outline=(255, 255, 255), width=2)
    d2.text(((c0+w/2-C0)*S2-18, (r0+h/2-R0)*S2-8), k, font=F(15), fill=(255, 255, 255),
            stroke_width=2, stroke_fill=(20, 18, 16))
for a in areas:
    if a['半径']['rx'] < 5:
        x, y = (a['中心']['c']-C0)*S2, (a['中心']['r']-R0)*S2
        d2.ellipse([x-3, y-3, x+3, y+3], fill=(255, 140, 60))
        d2.text((x+5, y-8), a['名称'], font=F(15), fill=(255, 232, 200),
                stroke_width=2, stroke_fill=(20, 18, 16))
img2.save(r'E:\压测\hotfix2\青茅山新.png')
print('青茅山', img2.size)