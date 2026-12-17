# -*- coding: utf-8 -*-
"""从大地图.json 读实际江格，检查 X 形交汇。"""
import json, math
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
ROWS, COLS = len(g), len(g[0])
print('grid', ROWS, 'x', COLS)

RIVER = ('黄龙江', '赤龙江', '碧龙江')
pos = {k: [] for k in RIVER}
for r in range(ROWS):
    row = g[r]
    for c in range(COLS):
        v = row[c]
        if v in pos:
            pos[v].append((r, c))

for k in RIVER:
    p = pos[k]
    if not p:
        print(k, '无'); continue
    rs = [x[0] for x in p]; cs = [x[1] for x in p]
    print('%-4s 行 %3d~%3d 列 %3d~%3d 格 %5d' % (k, min(rs), max(rs), min(cs), max(cs), len(p)))

print()
print('--- 两两最近 ---')
for i in range(3):
    for j in range(i+1, 3):
        a, b = pos[RIVER[i]], pos[RIVER[j]]
        best, bp = 1e9, None
        for r, c in a[::5]:
            for rr, cc in b[::9]:
                dd = (rr-r)**2+(cc-c)**2
                if dd < best: best, bp = dd, ((r, c), (rr, cc))
        print('%s <-> %s 最近 %.0f 格 最近点对 %s %s' % (RIVER[i], RIVER[j], math.sqrt(best), bp[0], bp[1]))

print()
print('--- 逐列看黄/赤的行位置（判断交叉）---')
bycol = {k: {} for k in ('黄龙江', '赤龙江')}
for k in bycol:
    for r, c in pos[k]:
        bycol[k].setdefault(c, []).append(r)
print(' 列  黄龙江行     赤龙江行    差(赤-黄)')
for c in range(0, COLS, 20):
    h = bycol['黄龙江'].get(c); ch = bycol['赤龙江'].get(c)
    if not h and not ch: continue
    hs = '%d~%d' % (min(h), max(h)) if h else '-'
    cs = '%d~%d' % (min(ch), max(ch)) if ch else '-'
    diff = ''
    if h and ch:
        diff = '%+d' % (sum(ch)/len(ch) - sum(h)/len(h))
    print('%4d  %-12s %-12s %s' % (c, hs, cs, diff))

print()
print('--- 碧龙江逐列 ---')
bc = {}
for r, c in pos['碧龙江']:
    bc.setdefault(c, []).append(r)
for c in range(0, COLS, 30):
    if c in bc:
        print(' 列%3d 行 %d~%d' % (c, min(bc[c]), max(bc[c])))