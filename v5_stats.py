# -*- coding: utf-8 -*-
import json, re, math
from pathlib import Path
d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']; A = d['PLACE_AREAS']
ROWS, COLS = len(g), len(g[0])
RIV = {'黄龙江': [], '赤龙江': [], '碧龙江': [], '黄龙江支流': []}
for r in range(ROWS):
    for c in range(COLS):
        if g[r][c] in RIV: RIV[g[r][c]].append((r, c))
for k, v in RIV.items(): print(k, len(v))

def near(name, setname, ellipse=False):
    a = A[name]
    best = 1e9; bp = None
    for (r, c) in RIV[setname]:
        if ellipse:
            dx = max(0, abs(c - a['c']) - a['ry']); dy = max(0, abs(r - a['r']) - a['rx'])
            dd = math.hypot(dx, dy)
        else:
            dd = math.hypot(r - a['r'], c - a['c'])
        if dd < best: best, bp = dd, (r, c)
    print('  %s -> %s %.1f 格 @ %s' % (name, setname, best, bp))

for nm in ['黄果山', '玄冥山', '龟背山', '白骨山']:
    near(nm, '黄龙江')
near('白骨山', '黄龙江支流')
near('青茅山', '黄龙江', True)
near('青茅山', '黄龙江支流', True)
near('铁家·万程山', '赤龙江')
near('巴家', '碧龙江')

W = {}
src = Path(r'E:\安卓工程\runtime\engine.js').read_text(encoding='utf-8', errors='ignore')
m = re.search(r"FERRY_PAIRS:\s*(\[.*?\])\s*,", src, re.S)
print('FERRY:', m.group(1)[:600] if m else 'NOT FOUND')
j = (227, 289)
print('漩涡', A['江心大漩涡·尸皇芋顶天']['r'], A['江心大漩涡·尸皇芋顶天']['c'])