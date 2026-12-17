# -*- coding: utf-8 -*-
"""把 大地图.json 渲染成布局图（按地形着色 + 地点标注）"""
import json, math, os
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
grid = m['grid']
R, C = len(grid), len(grid[0])
S = 4                       # 每格像素
PAD_L, PAD_T, PAD_R, PAD_B = 70, 90, 190, 50
W, H = C * S + PAD_L + PAD_R, R * S + PAD_T + PAD_B

# ---------- 配色 ----------
def color_of(n):
    if '黄龙江' in n or '赤龙江' in n or '碧龙江' in n: return (63, 127, 176)
    if n == '浅滩': return (142, 197, 220)
    if n == '渡口': return (207, 167, 106)
    if n == '路': return (216, 201, 163)
    if n == '草地': return (134, 168, 90)
    if n == '寨墙': return (141, 141, 130)
    if n == '石墙': return (160, 159, 150)
    if n == '山岩': return (119, 119, 110)
    if n == '竹林': return (63, 122, 63)
    if n == '竹林深处': return (42, 90, 46)
    if n == '青茅山': return (111, 145, 66)
    deep = '深处' in n
    if '潭' in n or '溪' in n or '泉' in n or '瀑布' in n or '滩' in n or '漩涡' in n:
        return (86, 140, 168) if deep else (110, 168, 192)
    if '林' in n:
        return (44, 84, 48) if deep else (70, 118, 66)
    if any(k in n for k in ('城', '寨', '家')):
        return (150, 120, 92) if deep else (176, 146, 110)
    if '溶洞' in n or '凹地' in n or '峡谷' in n or '禁地' in n:
        return (74, 70, 64) if deep else (104, 98, 88)
    if any(k in n for k in ('山', '岭', '峰', '坡', '崖', '顶', '原', '草甸', '石林', '领地', '花海', '花田', '竹林')):
        return (66, 96, 58) if deep else (98, 128, 76)
    return (120, 152, 92) if not deep else (72, 96, 60)

buf = bytearray(C * R * 3)
for r in range(R):
    row = grid[r]
    base = r * C * 3
    for c in range(C):
        col = color_of(row[c])
        i = base + c * 3
        buf[i] = col[0]; buf[i+1] = col[1]; buf[i+2] = col[2]

small = Image.frombytes('RGB', (C, R), bytes(buf))
img = small.resize((C * S, R * S), Image.NEAREST)
canvas = Image.new('RGB', (W, H), (24, 26, 30))
canvas.paste(img, (PAD_L, PAD_T))

d = ImageDraw.Draw(canvas, 'RGBA')
F = lambda s, b=False: ImageFont.truetype(r'C:\Windows\Fonts\msyh%s.ttc' % ('bd' if b else ''), s)
f_title, f_big, f_mid, f_small = F(30, True), F(17, True), F(14, True), F(12)

def xy(r, c): return (PAD_L + c * S, PAD_T + r * S)

# ---------- 图层1：所有地点区域（淡框） ----------
areas = m['meta']['地点区域统计']
for a in areas:
    r0, c0 = a['中心']['r'], a['中心']['c']
    rx, ry = a['半径']['rx'], a['半径']['ry']
    x0 = PAD_L + (c0 - rx) * S; x1 = PAD_L + (c0 + rx) * S
    y0 = PAD_T + (r0 - ry) * S; y1 = PAD_T + (r0 + ry) * S
    big = rx > 10
    d.ellipse([x0, y0, x1, y1], outline=(255, 235, 120, 120 if big else 55), width=2 if big else 1)

# ---------- 图层2：青茅山核心区 ----------
qr = m['meta']['青茅山核心区']
cr, cc = qr['中心']['r'], qr['中心']['c']
rx, ry = qr['半径']['rx'], qr['半径']['ry']
d.ellipse([PAD_L + (cc-rx)*S, PAD_T + (cr-ry)*S, PAD_L + (cc+rx)*S, PAD_T + (cr+ry)*S],
          outline=(255, 210, 90, 235), width=3)

# ---------- 标签占位表 ----------
placed = []
def free(x, y, w, h):
    for (ax, ay, aw, ah) in placed:
        if not (x + w < ax or ax + aw < x or y + h < ay or ay + ah < y):
            return False
    return True

# ---------- 图层3：三寨 ----------
for name, g in m['REGIONS'].items():
    x0, y0 = xy(g['r0'], g['c0'])
    x1, y1 = x0 + g['w'] * S, y0 + g['h'] * S
    d.rectangle([x0-3, y0-3, x1+3, y1+3], outline=(255, 255, 255, 240), width=2)
    tw = len(name) * 12
    bx0, by0 = x0 - 4, y1 + 6
    d.rectangle([bx0, by0, bx0 + tw + 8, by0 + 16], fill=(16, 16, 16, 240), outline=(255, 210, 90, 255))
    d.text((bx0 + 4, by0 + 1), name, font=f_small, fill=(255, 238, 150))
    placed.append((bx0, by0, tw + 8, 16))

# ---------- 图层4：两座城 ----------
city_boxes = [
    ('商家城 32×32', 171, 74, 202, 105, (255, 150, 90)),
    ('铁家城 15×15', 106, 145, 120, 159, (255, 150, 90)),
]
for name, r0, c0, r1, c1, col in city_boxes:
    x0, y0 = xy(r0, c0); x1, y1 = xy(r1 + 1, c1 + 1)
    d.rectangle([x0-2, y0-2, x1+2, y1+2], outline=col + (255,), width=2)
    tw = len(name) * 12
    bx, by = x0 - 2, y1 + 6
    d.rectangle([bx, by, bx + tw + 8, by + 16], fill=(16, 16, 16, 240), outline=col + (255,))
    d.text((bx + 4, by + 1), name, font=f_small, fill=col)
    placed.append((bx, by, tw + 8, 16))

# ---------- 图层5：地点名 ----------

# 核心区标签先占位，避免大区名压上来
qx = PAD_L + (cc - rx) * S
qy = PAD_T + (cr + ry) * S + 6
d.rectangle([qx - 4, qy, qx + 4 + 13 * 13, qy + 22], fill=(20, 20, 20, 235), outline=(255, 210, 90, 255))
d.text((qx, qy + 3), '青茅山 · 三寨核心区', font=f_mid, fill=(255, 224, 120))
placed.append((qx - 4, qy, 4 + 13 * 13, 22))

# 先标大区
for a in sorted(areas, key=lambda x: -x['总格数']):
    nm = a['名称']
    if nm == '青茅山':
        continue
    r0, c0 = a['中心']['r'], a['中心']['c']
    x, y = xy(r0, c0)
    tw = len(nm) * 12
    tx, ty = x - tw // 2, y - 7
    if not free(tx, ty, tw, 16):
        continue
    placed.append((tx, ty, tw, 16))
    d.rectangle([tx-2, ty-1, tx+tw, ty+14], fill=(16, 18, 16, 170))
    d.text((tx, ty), nm, font=f_small, fill=(238, 232, 200))

# ---------- 标题 ----------
d.text((PAD_L, 22), '蛊仙传 · 南疆大地图  300 × 400 = 120,000 格', font=f_title, fill=(240, 240, 240))
d.text((PAD_L, 58), '三寨聚于青茅山核心区（中心 r94 c94，半径 30×34）· 38 片南疆大区 + 24 个子地点 + 2 座城 · 三条大江贯通',
       font=f_small, fill=(170, 176, 184))

# ---------- 图例 ----------
lx, ly = PAD_L + C * S + 18, PAD_T
legend = [('草地', '草地'), ('竹林', '竹林'), ('竹林深处', '竹林深处'), ('青茅山', '青茅山'),
          ('山岩', '山岩'), ('寨墙', '寨墙(三寨)'), ('石墙', '石墙(大寨)'), ('路', '路'),
          ('渡口', '渡口'), ('浅滩', '浅滩'), ('黄龙江', '三江'), ('深处', '山里深处')]
d.text((lx, ly - 26), '图例', font=f_mid, fill=(230, 230, 230))
for i, (key, label) in enumerate(legend):
    col = color_of(key)
    yy = ly + i * 26
    d.rectangle([lx, yy, lx + 16, yy + 16], fill=col, outline=(90, 90, 90))
    d.text((lx + 24, yy + 1), label, font=f_small, fill=(216, 216, 216))

# 统计
st = m['meta']['地形计数']
yy = ly + len(legend) * 26 + 18
d.text((lx, yy), '地形格数', font=f_mid, fill=(230, 230, 230))
yy += 24
for k in ['草地', '竹林', '竹林深处', '青茅山', '山岩', '寨墙', '石墙', '路', '黄龙江', '赤龙江', '碧龙江', '渡口', '浅滩', '寨门']:
    if k not in st: continue
    d.text((lx, yy), '%s  %s' % (k, format(st[k], ',')), font=f_small, fill=(190, 196, 200))
    yy += 20

out = os.path.join(ROOT, 'hotfix', '大地图_布局.png')
canvas.save(out)
print('OK', out, canvas.size, os.path.getsize(out))