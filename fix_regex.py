# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(r'E:\压测\地图预览\runtime\建南疆地图.py')
s = p.read_text(encoding='utf-8')

old_frag = "r'  /\\* === WORLD_GRID_BEGIN"
new_frag = "r'[ \\t]*/\\* === WORLD_GRID_BEGIN"

if old_frag not in s:
    print('未找到目标片段，当前正则行：')
    for i, ln in enumerate(s.splitlines(), 1):
        if 'WORLD_GRID_BEGIN ===.*' in ln:
            print(i, repr(ln))
else:
    s = s.replace(old_frag, new_frag)
    p.write_text(s, encoding='utf-8')
    print('fixed')