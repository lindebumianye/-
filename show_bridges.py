# -*- coding: utf-8 -*-
import io, re
p = r'E:\安卓工程\runtime\建南疆地图.py'
s = io.open(p, encoding='utf-8', newline='').read()
for kw in ('def extra_bridges', 'def place_ferries', 'def banks_of', 'def resample'):
    i = s.find(kw)
    print('=====', kw, i)
    print(s[i:i + 1100].replace('\r', ''))
    print()