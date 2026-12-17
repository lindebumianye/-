# -*- coding: utf-8 -*-
import io
p = r'E:\安卓工程\runtime\建南疆地图.py'
s = io.open(p, encoding='utf-8', newline='').read()
i = s.find("'黄龙江'")
print('idx', i, 'len', len(s))
print(s[max(0, i - 600):i + 1500])