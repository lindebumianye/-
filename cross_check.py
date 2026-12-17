# -*- coding: utf-8 -*-
"""核对 PLACES 与 PLACE_AREAS 的坐标是否一致。"""
import json
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
pl, ar = d['PLACES'], d['PLACE_AREAS']
bad = 0
for name in pl:
    if name not in ar:
        continue
    a, b = pl[name], ar[name]
    if (a['r'], a['c']) != (b['r'], b['c']):
        bad += 1
        print('%-22s PLACES(%d,%d)  AREAS(%d,%d)' % (name, a['r'], a['c'], b['r'], b['c']))
print('不一致条数', bad, '/ 共', len(pl))
print()
print('毒水瀑布 PLACES:', pl.get('毒水瀑布', {}).get('r'), pl.get('毒水瀑布', {}).get('c'))
print('毒水瀑布 AREAS :', ar.get('毒水瀑布', {}).get('r'), ar.get('毒水瀑布', {}).get('c'))