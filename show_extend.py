# -*- coding: utf-8 -*-
import io
p = r'E:\安卓工程\runtime\建南疆地图.py'
s = io.open(p, encoding='utf-8', newline='').read()
for kw in ('EXTEND', 'def paint_river', 'RIVER_W'):
    i = s.find(kw)
    print('=====', kw, i)
    print(s[max(0, i - 300):i + 900])