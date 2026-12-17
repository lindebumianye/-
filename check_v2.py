# -*- coding: utf-8 -*-
"""乙v2 落点核对：全区位置 + 与江的距离 + 白骨原/三寨相对关系"""
import io
import json
import math

d = json.load(io.open(r'E:\安卓工程\大地图.json', encoding='utf-8'))
g = d['grid']
ROWS, COLS = len(g), len(g[0])
VIEW_W, VIEW_H = 2000, 1400


def g2s(r, c):
    return [round(c * VIEW_W / COLS, 1), round(r * VIEW_H / ROWS, 1)]


def s2g(x, y):
    return (int(round(y / VIEW_H * ROWS)), int(round(x / VIEW_W * COLS)))


# 江的逐列行号
river = {}
for name in ('黄龙江', '赤龙江'):
    col = {}
    for c in range(COLS):
        rs = [r for r in range(ROWS) if g[r][c] == name]
        if rs:
            col[c] = (min(rs) + max(rs)) / 2.0
    river[name] = col


def river_row(name, c):
    col = river[name]
    if c in col:
        return col[c]
    best = min(col, key=lambda k: abs(k - c))
    return col[best]


print('=== 大区落点（行,列）与两江距离 ===')
rows = []
for name, v in d['PLACE_AREAS'].items():
    r, c = v['r'], v['c']
    if '子地点' in str(v.get('流域', '')):
        continue
    dy_h = r - river_row('黄龙江', c)
    dy_c = r - river_row('赤龙江', c)
    rows.append((name, r, c, dy_h, dy_c, v.get('流域', '')))
for name, r, c, dy_h, dy_c, basin in sorted(rows, key=lambda t: (t[1], t[2])):
    flag = ''
    if abs(dy_h) < 12 or abs(dy_c) < 12:
        flag = '  <<< 贴江'
    print('%-16s r=%3d c=%3d  黄%+6.1f 赤%+6.1f  %s%s' % (name, r, c, dy_h, dy_c, basin, flag))

print()
print('=== 两江交点与关键点 ===')
cross = None
for c in range(COLS):
    a = river['黄龙江'].get(c)
    b = river['赤龙江'].get(c)
    if a is None or b is None:
        continue
    if cross is None:
        prev = (c, b - a)
    if b - a <= 0:
        cross = (c, a)
        break
print('交点约', cross)

for key in ('武家·武仪山', '商家·商家城', '铁家·万程山', '乔家', '江心大漩涡·尸皇芋顶天'):
    v = d['PLACE_AREAS'][key]
    r, c = v['r'], v['c']
    dist = math.hypot(r - cross[0], c - cross[1])
    print('%-22s r=%3d c=%3d  距交点 %5.1f 格' % (key, r, c, dist))

print()
print('=== 青茅山子地点 ===')
for name, v in d['PLACE_AREAS'].items():
    if str(v.get('流域', '')) != '青茅山·子地点':
        continue
    print('%-14s r=%3d c=%3d  总格%4d' % (name, v['r'], v['c'], v['总格数']))

print()
print('=== 三寨 ===')
for name in ('白家寨', '古月寨', '熊家寨'):
    v = d['REGIONS'][name]
    b = v['birth']
    print('%-8s birth r=%3d c=%3d' % (name, b['r'], b['c']))