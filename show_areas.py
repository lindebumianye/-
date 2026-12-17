# -*- coding: utf-8 -*-
import json
from pathlib import Path
d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
A = d['PLACE_AREAS']
for n in ('黄果山', '玄冥山', '鬼手山', '龟背山', '白骨山', '雷磁山', '青茅山', '铁家·万程山', '巴家', '侯家'):
    a = A.get(n)
    print(n, None if not a else (a['r'], a['c'], a.get('rx'), a.get('ry'), a.get('类别')))