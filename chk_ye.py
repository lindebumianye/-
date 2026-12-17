# -*- coding: utf-8 -*-
import io
s = io.open(r'E:\安卓工程\engine.js', encoding='utf-8').read()
for k in ['"杨家"', '杨家', '羊家·鬼手山', '鳞翅山', '赤龙江流域']:
    print(k, s.count(k))