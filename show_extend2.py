# -*- coding: utf-8 -*-
import io, re
p = r'E:\安卓工程\runtime\建南疆地图.py'
s = io.open(p, encoding='utf-8', newline='').read()
for m in re.finditer(r'EXTEND', s):
    i = m.start()
    print('---', i)
    print(s[max(0, i - 260):i + 320].replace('\r', ''))
    print()