# -*- coding: utf-8 -*-
"""对比新旧地图所有片区中心位移"""
import json, io
from pathlib import Path

old = json.loads(Path(r'E:\安卓工程\大地图_备份_20261215.json').read_text(encoding='utf-8'))
new = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))

def centers(m):
    out = {}
    for a in m['meta']['地点区域统计']:
        out[a['名称']] = (a['中心']['r'], a['中心']['c'])
    return out

o, n = centers(old), centers(new)
print('旧 %d 片 / 新 %d 片' % (len(o), len(n)))
print('\n%-22s %-12s %-12s %s' % ('片区', '旧(r,c)', '新(r,c)', '位移'))
big = []
for k in sorted(o, key=lambda x: -abs(n.get(x, (0,0))[0]-o[x][0]) if x in n else 0):
    if k not in n:
        print('%-22s 消失' % k); continue
    dr = n[k][0]-o[k][0]; dc = n[k][1]-o[k][1]
    d = (dr*dr+dc*dc) ** 0.5
    if d > 2:
        big.append((d, k, o[k], n[k], dr, dc))
print('位移 > 2 格的片区：%d 个' % len(big))
for d, k, ov, nv, dr, dc in sorted(big, reverse=True)[:30]:
    print('%-22s (%3d,%3d) -> (%3d,%3d)  dr%+4d dc%+4d  距离 %5.1f' % (k, ov[0], ov[1], nv[0], nv[1], dr, dc, d))
print('\n原地不动的片区数：', sum(1 for k in o if k in n and o[k] == n[k]))