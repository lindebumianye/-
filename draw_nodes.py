# -*- coding: utf-8 -*-
"""两条江的江滩刷怪节点分布图"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

m = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))

COL = {
 '草地': (168, 186, 132), '竹林': (110, 148, 96), '竹林深处': (66, 102, 66),
 '山岩': (148, 146, 140), '寨墙': (132, 92, 64), '路': (208, 190, 142),
 '寨门': (200, 74, 56), '渡口': (226, 200, 98), '浅滩': (218, 204, 168),
 '黄龙江': (72, 130, 198), '赤龙江': (198, 110, 84), '碧龙江': (86, 174, 160),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

R0, R1 = 100, 262
C0, C1 = 90, 372
S = 6
W, H = (C1-C0)*S, (R1-R0)*S
HDR, FTR = 92, 52

nodes = {k: v for k, v in m['PLACE_AREAS'].items() if v.get('类别') == '江滩'}

def color_of(t):
    if t in COL: return COL[t]
    if t == '青茅山': return (206, 216, 158)
    a = m['PLACE_AREAS'].get(t)
    if a:
        if a.get('类别') == '江滩':
            return (250, 214, 120) if a.get('所属江') == '赤龙江' else (150, 226, 214)
        return (232, 168, 96) if a.get('rx', 99) < 5.5 else (178, 152, 216)
    return (152, 150, 146)

img = Image.new('RGB', (W, H+HDR+FTR), (18, 17, 15))
px = img.load()
for r in range(R0, R1):
    base = (r-R0)*S + HDR
    for c in range(C0, C1):
        col = color_of(m['grid'][r][c])
        x0 = (c-C0)*S
        for y in range(base, base+S):
            for x in range(x0, x0+S):
                px[x, y] = col

d = ImageDraw.Draw(img)
d.text((16, 12), '赤龙江 / 碧龙江 · 江滩刷怪节点', font=F(26), fill=(255, 228, 150))
d.text((16, 52), '六处滩涂依附江边，玩家在此刷水系野怪；生态数值由另一条线补，本图只定点位', font=F(15), fill=(200, 196, 188))

ECO = {
 '江口': '鱼龙 · 鼍龙 · 赤鳞鲛',
 '江湾': '水蟒 · 鼍龙幼崽 · 河鳄',
 '深水': '鼍龙 · 蛟龙幼体',
 '碧口': '鱼龙 · 碧鳞鱼 · 水猿',
 '碧湾': '河鳄 · 水蟒 · 碧甲龟',
 '深潭': '蛟龙 · 鼍龙 · 龙鱼',
}
for name, a in nodes.items():
    r, c = a['r'], a['c']
    x, y = (c-C0)*S, (r-R0)*S+HDR
    is_red = a.get('所属江') == '赤龙江'
    ring = (230, 120, 70) if is_red else (70, 200, 180)
    d.ellipse([x-9, y-9, x+9, y+9], outline=ring, width=3)
    d.ellipse([x-3, y-3, x+3, y+3], fill=ring)
    lx, ly = x+13, y-9
    d.text((lx, ly), name, font=F(17), fill=(255, 255, 255), stroke_width=3, stroke_fill=(18, 16, 14))
    d.text((lx, ly+19), ECO.get(name, ''), font=F(13), fill=(236, 232, 222), stroke_width=3, stroke_fill=(18, 16, 14))

# 图例
ly = H+HDR+8
d.text((16, ly), '赤龙江：江口 / 江湾 / 深水', font=F(16), fill=(240, 160, 120))
d.text((300, ly), '碧龙江：碧口 / 碧湾 / 深潭', font=F(16), fill=(120, 220, 200))
d.text((600, ly), f'每处滩涂半径 4 格（约 57 格可走），紧贴江岸不占江面', font=F(15), fill=(190, 186, 178))

dst = Path(r'E:\压测\hotfix2\江滩节点.png')
img.save(dst, quality=95)
print(dst, img.size)