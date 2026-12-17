# -*- coding: utf-8 -*-
"""列出当前大区实际落点，按原著目标方位排版对照。"""
import json
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
areas = d['PLACE_AREAS']
rows = []
for name, a in areas.items():
    if a.get('类别') in ('寨内建筑',):
        continue
    rows.append((a['r'], a['c'], name, a.get('类别'), a.get('流域', '')))
rows.sort()
print('%-4s %-4s %-22s %-6s %s' % ('r', 'c', '名称', '类别', '流域'))
for r, c, n, cat, bas in rows:
    print('%-4d %-4d %-22s %-6s %s' % (r, c, n, cat, bas))
print()
print('总数', len(rows))