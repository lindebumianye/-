# -*- coding: utf-8 -*-
"""核对：黄龙江与青茅山核心椭圆的距离、三江是否只交一次、六个途经点顺序"""
import json, math
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
R, C = len(g), len(g[0])
A = d['PLACE_AREAS']['青茅山']
cr, cc, rx, ry = A['r'], A['c'], A['rx'], A['ry']
print('青茅山核心 r,c', cr, cc, 'rx,ry', rx, ry)

rivers = {'黄龙江': [], '赤龙江': [], '碧龙江': []}
inside = []
mind = 1e9
for r in range(R):
    for c in range(C):
        t = g[r][c]
        if t in rivers:
            rivers[t].append((r, c))
            e = ((r - cr) / rx) ** 2 + ((c - cc) / ry) ** 2
            if e <= 1.0:
                inside.append((t, r, c))
            # 椭圆外近似距离（格）
            dr = max(0, abs(r - cr) - rx); dc = max(0, abs(c - cc) - ry)
            mind = min(mind, math.hypot(dr, dc))
print('三江格数', {k: len(v) for k, v in rivers.items()})
print('核心椭圆内江格', len(inside), inside[:6])
print('黄龙江到核心椭圆最近距离(格)', round(mind, 2))

# 六途经点：找出黄龙江格中离各点最近者
pts = {'黄果山': (19, 42), '玄冥山': (71, 16), '龟背山': (34, 196), '青茅山': (cr, cc), '白骨山': (155, 147), '雷磁山': (318, 452)}
h = rivers['黄龙江']
for n, (r, c) in pts.items():
    best = min(h, key=lambda t: (t[0] - r) ** 2 + (t[1] - c) ** 2)
    print(' 途经', n, '最近江格', best, '距', round(math.hypot(best[0] - r, best[1] - c), 1))

# 交点计数：黄龙江与赤龙江相邻的格子对数
hs = set(h)
inter = set()
for (r, c) in rivers['赤龙江']:
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        if (r + dr, c + dc) in hs:
            inter.add((r + dr, c + dc))
print('黄×赤 交接点', len(inter), sorted(inter)[:8])