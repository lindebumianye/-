# -*- coding: utf-8 -*-
import json
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))
print('顶层键：', list(d.keys()))
print()
print('REGIONS 数量：', len(d['REGIONS']))
k0 = list(d['REGIONS'])[:6]
for k in k0:
    print('  ', k, '->', json.dumps(d['REGIONS'][k], ensure_ascii=False)[:200])
print()
print('PLACES 数量：', len(d['PLACES']))
p0 = list(d['PLACES'])[:6]
for k in p0:
    print('  ', k, '->', json.dumps(d['PLACES'][k], ensure_ascii=False)[:160])
print()
print('PLACE_AREAS 数量：', len(d.get('PLACE_AREAS', {})))

# 全部地名（PLACES）
print('\n=== PLACES 全名单（按类别）===')
from collections import defaultdict
bycat = defaultdict(list)
for k, v in d['PLACES'].items():
    bycat[v.get('类别', '?')].append(k)
for cat, names in bycat.items():
    print(f'[{cat}] {len(names)} 个')
    print('   ', '、'.join(names))