# -*- coding: utf-8 -*-
import json, os
mp = r'E:\安卓工程\styles\place_art\manifest.json'
m = json.load(open(mp, encoding='utf-8'))
m['格像素']['pixel_a'] = 32
open(mp, 'w', encoding='utf-8', newline='\n').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
print('pixel_a cell ->', m['格像素']['pixel_a'])
# 把生成器默认注释同步（避免误导）
gp = r'E:\安卓工程\tools\建点位整体图.py'
g = open(gp, encoding='utf-8').read()
g = g.replace('· pixel_a  CELL=16px/格', '· pixel_a  CELL=32px/格')
open(gp, 'w', encoding='utf-8', newline='\n').write(g)