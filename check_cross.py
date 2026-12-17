# -*- coding: utf-8 -*-
import json
from pathlib import Path
d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
R, C = len(g), len(g[0])
S = {'黄龙江': set(), '赤龙江': set(), '碧龙江': set()}
for r in range(R):
    for c in range(C):
        t = g[r][c]
        if t in S:
            S[t].add((r, c))
def touch(a, b):
    n = 0; pts = []
    for (r, c) in S[a]:
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                if (r + dr, c + dc) in S[b]:
                    n += 1; pts.append((r, c))
    return n, pts[:5]
print('黄×碧 相邻格数', touch('黄龙江', '碧龙江'))
print('黄×赤 相邻格数', touch('黄龙江', '赤龙江'))
print('赤×碧 相邻格数', touch('赤龙江', '碧龙江'))