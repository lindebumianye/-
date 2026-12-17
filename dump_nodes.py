# -*- coding: utf-8 -*-
import json, io
from pathlib import Path

d = json.loads(io.open(r'E:\安卓工程\runtime\docs\资料\南疆节点.json', encoding='utf-8').read())
print('name'.ljust(22), 'cat'.ljust(6), 'xy(SVG)'.ljust(16), '-> 格(r,c)')
for x in d:
    xy = x.get('xy')
    if xy:
        r = xy[1]/1400*300
        c = xy[0]/2000*400
        print(x['name'].ljust(22), x['cat'].ljust(6), str(xy).ljust(16), f'-> ({r:.0f},{c:.0f})')
    else:
        print(x['name'].ljust(22), x['cat'].ljust(6), 'TEXT_XY'.ljust(16), '-> 见生成器 TEXT_XY')