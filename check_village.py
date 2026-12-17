# -*- coding: utf-8 -*-
"""检查新三寨内部：寨墙/寨门/出生点/建筑"""
import json
from pathlib import Path

m = json.loads(Path(r'E:\压测\地图预览\runtime\大地图.json').read_text(encoding='utf-8'))
g = m['grid']

for k, v in m['REGIONS'].items():
    r0, c0, h, w = v['r0'], v['c0'], v['h'], v['w']
    print('\n== %s  r%d..%d  c%d..%d  出生 %s' % (k, r0, r0+h-1, c0, c0+w-1, v['birth']))
    names = {}
    for r in range(r0, r0+h):
        for c in range(c0, c0+w):
            t = g[r][c]
            names[t] = names.get(t, 0) + 1
    print('   格名:', names)
    br, bc = v['birth']['r'], v['birth']['c']
    print('   出生格周围:', [(g[br+dy][bc+dx]) for dy, dx in ((0,0),(-1,0),(1,0),(0,-1),(0,1))])
    gates = [(r, c) for r in range(r0, r0+h) for c in range(c0, c0+w) if g[r][c] == '寨门']
    print('   寨门:', gates)