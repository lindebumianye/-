# -*- coding: utf-8 -*-
"""量化挤压：所有大区两两距离 + 子地点两两距离，列出低于阈值的对"""
import io
import json
import math

d = json.load(io.open(r'E:\安卓工程\大地图.json', encoding='utf-8'))
A = d['PLACE_AREAS']

big = []
sub = []
for name, v in A.items():
    rec = (name, v['r'], v['c'], v.get('rx', 7.7), v.get('ry', 8.8))
    if str(v.get('流域', '')) == '青茅山·子地点':
        sub.append(rec)
    elif v.get('类别') in ('寨内建筑', '江滩'):
        continue
    else:
        big.append(rec)

def edge_gap(a, b):
    return math.hypot(a[1] - b[1], a[2] - b[2]) - a[3] - b[3]

print('=== 大区：中心距 < 40 的对（边缘净距 = 中心距 - 两半径）===')
rows = []
for i in range(len(big)):
    for j in range(i + 1, len(big)):
        cd = math.hypot(big[i][1] - big[j][1], big[i][2] - big[j][2])
        if cd < 40:
            rows.append((cd, big[i][0], big[j][0], edge_gap(big[i], big[j])))
for cd, a, b, eg in sorted(rows):
    print('距 %5.1f  净 %5.1f   %s  <->  %s' % (cd, eg, a, b))
print('共', len(rows), '对')

print()
print('=== 子地点：中心距 < 9 的对 ===')
rows2 = []
for i in range(len(sub)):
    for j in range(i + 1, len(sub)):
        cd = math.hypot(sub[i][1] - sub[j][1], sub[i][2] - sub[j][2])
        if cd < 9:
            rows2.append((cd, sub[i][0], sub[j][0]))
for cd, a, b in sorted(rows2):
    print('距 %5.1f   %s  <->  %s' % (cd, a, b))
print('共', len(rows2), '对 / 子地点', len(sub), '个')

print()
print('=== 大区：离图边 < 12 格的 ===')
for name, r, c, rx, ry in big:
    if r - rx < 12 or r + rx > 360 - 12 or c - ry < 12 or c + ry > 480 - 12:
        print('%-18s r=%3d c=%3d  上%5.1f 下%5.1f 左%5.1f 右%5.1f'
              % (name, r, c, r - rx, 360 - (r + rx), c - ry, 480 - (c + ry)))