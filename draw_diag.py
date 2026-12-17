# -*- coding: utf-8 -*-
"""青茅山周边诊断图：陆地分块 + 隔江地点 + 过江点"""
import json, os
from collections import deque
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
g = m['grid']
R, C = len(g), len(g[0])

def blocked(n):
    return ('江' in n) or n in ('渡口', '浅滩')

comp = [[-1] * C for _ in range(R)]
sizes = []
for r in range(R):
    for c in range(C):
        if comp[r][c] != -1 or blocked(g[r][c]):
            continue
        idx = len(sizes); q = deque([(r, c)]); comp[r][c] = idx; n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                ny, nx = y+dy, x+dx
                if 0 <= ny < R and 0 <= nx < C and comp[ny][nx] == -1 and not blocked(g[ny][nx]):
                    comp[ny][nx] = idx; q.append((ny, nx))
        sizes.append(n)

HOME = comp[72][100]
# 找西侧域(#1)与西南域(#3)
def dom_of(name):
    for a in m['meta']['地点区域统计']:
        if a['名称'] == name:
            return comp[a['中心']['r']][a['中心']['c']]
D1 = dom_of('龟背山'); D3 = dom_of('月兰花海'); D2 = dom_of('铁家·万程山')

PAL = {HOME: (86, 150, 96), D1: (198, 92, 84), D3: (214, 148, 70), D2: (92, 122, 168)}
BASE = {'草地': (120, 146, 88), '竹林': (64, 110, 66), '竹林深处': (44, 84, 48), '青茅山': (104, 136, 66),
        '山岩': (110, 110, 100), '寨墙': (128, 128, 118), '石墙': (150, 150, 140), '路': (206, 192, 158),
        '寨门': (240, 220, 150)}

R0, R1, C0, C1 = 36, 152, 36, 164
S = 8
PAD_L, PAD_T, PAD_R, PAD_B = 70, 96, 300, 46
W = (C1 - C0 + 1) * S + PAD_L + PAD_R
H = (R1 - R0 + 1) * S + PAD_T + PAD_B
canvas = Image.new('RGB', (W, H), (24, 26, 30))
d = ImageDraw.Draw(canvas, 'RGBA')
F = lambda s, b=False: ImageFont.truetype(r'C:\Windows\Fonts\msyh%s.ttc' % ('bd' if b else ''), s)
f_title, f_mid, f_small, f_tiny = F(26, True), F(14, True), F(12), F(11)

def xy(r, c):
    return (PAD_L + (c - C0) * S, PAD_T + (r - R0) * S)

for r in range(R0, R1 + 1):
    for c in range(C0, C1 + 1):
        n = g[r][c]
        x, y = xy(r, c)
        if '江' in n:
            col = (52, 104, 150)
        elif n in ('渡口', '浅滩'):
            col = (230, 190, 70)
        elif n in BASE:
            col = BASE[n]
        elif comp[r][c] in PAL:
            col = tuple(int(v * 0.72) for v in PAL[comp[r][c]])
        else:
            col = (110, 128, 84)
        d.rectangle([x, y, x + S - 1, y + S - 1], fill=col)

# 三寨
for name, gg in m['REGIONS'].items():
    x0, y0 = xy(gg['r0'], gg['c0'])
    x1 = x0 + gg['w'] * S; y1 = y0 + gg['h'] * S
    d.rectangle([x0 - 2, y0 - 2, x1 + 1, y1 + 1], outline=(255, 255, 255, 245), width=2)
    d.rectangle([x0 - 2, y1 + 4, x0 + len(name) * 13 + 6, y1 + 21], fill=(16, 16, 16, 240), outline=(255, 210, 90, 255))
    d.text((x0 + 2, y1 + 6), name, font=f_small, fill=(255, 238, 150))

# 地点
FAR = ['地下溶洞·灵泉', '毒虫崖', '龟背山', '深潭·苦贝', '月下竹林', '溪流分支', '山鹿草甸',
       '轰雷山·禁地', '狗熊岭', '月兰花海', '黄金山', '月兰花田', '刺棘林']
areas = {a['名称']: a for a in m['meta']['地点区域统计']}
for a in m['meta']['地点区域统计']:
    nm = a['名称']
    r0, c0 = a['中心']['r'], a['中心']['c']
    rx, ry = a['半径']['rx'], a['半径']['ry']
    if rx > 10:
        d.ellipse([PAD_L + (c0 - rx - C0) * S, PAD_T + (r0 - ry - R0) * S,
                   PAD_L + (c0 + rx - C0) * S, PAD_T + (r0 + ry - R0) * S],
                  outline=(255, 236, 120, 200), width=2)
        continue
    far = nm in FAR
    col = (255, 90, 70) if far else (235, 235, 235)
    s = 5
    d.ellipse([PAD_L + (c0 - C0) * S - s, PAD_T + (r0 - R0) * S - s,
               PAD_L + (c0 - C0) * S + s, PAD_T + (r0 - R0) * S + s], fill=col + (255,))
    tw = len(nm) * 11
    tx = PAD_L + (c0 - C0) * S - tw // 2
    ty = PAD_T + (r0 - R0) * S + 8
    d.rectangle([tx - 2, ty - 1, tx + tw, ty + 13], fill=(14, 14, 16, 215))
    d.text((tx, ty), nm, font=f_tiny, fill=(255, 170, 150) if far else (222, 222, 210))

# 过江点
for r in range(R0, R1 + 1):
    for c in range(C0, C1 + 1):
        if g[r][c] in ('渡口', '浅滩'):
            x, y = xy(r, c)
            d.rectangle([x - 3, y - 3, x + S + 2, y + S + 2], outline=(255, 240, 120, 255), width=2)
            d.text((x + 8, y - 4), '过江点', font=f_tiny, fill=(255, 240, 140))

# 标题
d.text((PAD_L, 20), '青茅山周边诊断（每格 8 像素）', font=f_title, fill=(240, 240, 240))
d.text((PAD_L, 58), '大江把青茅山周边切成 3 块互不相通的陆地：三寨独占一块，13 个“青茅山子地点”落在另外两块',
       font=f_small, fill=(170, 176, 184))

# 图例
lx = PAD_L + (C1 - C0 + 1) * S + 20
ly = PAD_T
d.text((lx, ly - 24), '陆地分块', font=f_mid, fill=(232, 232, 232))
items = [(PAL[HOME], '三寨所在块  %s 格' % format(sizes[HOME], ',')),
         (PAL[D1], '西侧块  %s 格（8 个点）' % format(sizes[D1], ',')),
         (PAL[D3], '西南块  %s 格（5 个点）' % format(sizes[D3], ',')),
         (PAL[D2], '东南块  %s 格（含铁家城）' % format(sizes[D2], ','))]
for i, (col, lab) in enumerate(items):
    yy = ly + i * 30
    d.rectangle([lx, yy + 4, lx + 22, yy + 22], fill=col)
    d.text((lx + 30, yy + 5), lab, font=f_small, fill=(212, 212, 212))
yy = ly + 4 * 30 + 20
more = [((52, 104, 150), '大江（不可通行）'), ((230, 190, 70), '渡口 / 浅滩（唯一过江处）'),
        ((255, 90, 70), '被隔在江对岸的青茅山子地点'), ((235, 235, 235), '已与三寨同侧的地点')]
for i, (col, lab) in enumerate(more):
    Y = yy + i * 26
    d.rectangle([lx, Y + 4, lx + 22, Y + 22], fill=col)
    d.text((lx + 30, Y + 5), lab, font=f_small, fill=(212, 212, 212))

yy = yy + 4 * 26 + 26
d.text((lx, yy), '过江点只有 2 处', font=f_mid, fill=(255, 200, 140)); yy += 24
for line in ['(85,80) 浅滩', '(89,85) 浅滩', '', '商家城周边同类江段', '渡口密度：12 处']:
    d.text((lx, yy), line, font=f_small, fill=(196, 196, 196)); yy += 19
yy += 14
d.text((lx, yy), '结果', font=f_mid, fill=(232, 232, 232)); yy += 24
for line in ['· 熊家寨去毒虫崖：必须先涉水', '· 去月兰花海：无过江点，绕行极远',
             '· 去铁家城：同样被碧龙江隔断', '· 24 个山内地点散了 98×109 格']:
    d.text((lx, yy), line, font=f_small, fill=(196, 196, 196)); yy += 19

out = os.path.join(ROOT, 'hotfix', '青茅山_诊断.png')
canvas.save(out)
print('OK', out, canvas.size, os.path.getsize(out))