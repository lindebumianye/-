# -*- coding: utf-8 -*-
"""放大两处渡口，确认两岸成对（渡口对从引擎读取）"""
import json, subprocess
from pathlib import Path
from PIL import Image

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']

js = "const E=require('E:/安卓工程/runtime/engine.js');console.log(JSON.stringify(E.WORLD.FERRY_PAIRS));"
pairs = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, encoding='utf-8').stdout)
print('pairs', len(pairs), [p.get('id') for p in pairs])
for p in pairs:
    print(p['id'], p['a'], p['b'], p.get('river'))

COL = {'草地': (104, 138, 80), '黄龙江': (62, 114, 168), '赤龙江': (146, 78, 66), '碧龙江': (52, 142, 142),
       '桥': (214, 176, 104), '渡口': (236, 138, 66), '浅滩': (146, 206, 206)}

for idx, p in enumerate(pairs[:3]):
    a, b = p['a'], p['b']
    r0 = min(a[0], b[0]) - 12; r1 = max(a[0], b[0]) + 13
    c0 = min(a[1], b[1]) - 14; c1 = max(a[1], b[1]) + 15
    S = 20
    img = Image.new('RGB', ((c1 - c0) * S, (r1 - r0) * S), (20, 20, 22))
    px = img.load()
    for r in range(max(0, r0), min(len(g), r1)):
        for c in range(max(0, c0), min(len(g[0]), c1)):
            col = COL.get(g[r][c], (140, 150, 120))
            for y in range((r - r0) * S, (r - r0 + 1) * S):
                for x in range((c - c0) * S, (c - c0 + 1) * S):
                    px[x, y] = col
    out = Path(r'E:\压测\预览') / ('_ferry%d.png' % idx)
    img.save(out)
    print('saved', out, img.size, p['id'])