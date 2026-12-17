# -*- coding: utf-8 -*-
import io, re
s = io.open(r'E:\安卓工程\engine.js', encoding='utf-8').read()
for m in re.finditer('杨家', s):
    print('>>>', s[max(0, m.start()-90):m.start()+40].replace('\n', ' '))