# -*- coding: utf-8 -*-
"""逐行输出三条江的横向范围，看清江的走向"""
import json, os
from collections import defaultdict

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
g = m['grid']
R, C = len(g), len(g[0])

ROW = defaultdict(lambda: defaultdict(list))   # 江名 -> r -> [c...]
for r in range(R):
    for c in range(C):
        n = g[r][c]
        if '江' in n:
            ROW[n][r].append(c)

for name in ROW:
    print('====', name, ' 总格', sum(len(v) for v in ROW[name].values()))
    rs = sorted(ROW[name])
    print('  r 范围 %d..%d' % (rs[0], rs[-1]))
    for r in rs:
        cs = ROW[name][r]
        segs = []
        s = cs[0]; p = cs[0]
        for c in cs[1:]:
            if c != p + 1:
                segs.append((s, p)); s = c
            p = c
        segs.append((s, p))
        print('   r%-4d %s' % (r, '  '.join('%d-%d' % x if x[0]!=x[1] else str(x[0]) for x in segs)))
    print()