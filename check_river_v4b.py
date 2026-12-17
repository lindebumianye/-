# -*- coding: utf-8 -*-
import json, math
from pathlib import Path
d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
A = d['PLACE_AREAS']['青茅山']
cr, cc, rx, ry = A['r'], A['c'], A['rx'], A['ry']
best = (1e9, None)
pts = {'黄果山': (17, 42), '玄冥山': (63, 20), '龟背山': (54, 197), '白骨山': (155, 148),
       '青茅山': (cr, cc), '铁家': (214, 382)}
riv = {'黄龙江': [], '赤龙江': [], '碧龙江': []}
for r in range(len(g)):
    for c in range(len(g[0])):
        t = g[r][c]
        if t in riv:
            riv[t].append((r, c))
            dr = max(0, abs(r - cr) - rx); dc = max(0, abs(c - cc) - ry)
            dd = math.hypot(dr, dc)
            if dd < best[0]:
                best = (dd, (r, c))
print('核心椭圆最近江格', best)
for n, (r, c) in pts.items():
    if n == '青茅山':
        continue
    bestn = min(riv['黄龙江'], key=lambda t: (t[0] - r) ** 2 + (t[1] - c) ** 2)
    print(n, (r, c), '最近江格', bestn, '距离', round(math.hypot(bestn[0] - r, bestn[1] - c), 1))