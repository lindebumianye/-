# -*- coding: utf-8 -*-
"""江宽 + 寨距 参数调整"""
import io, re
from pathlib import Path

P = Path(r'E:\安卓工程\runtime\建南疆地图.py')
t = io.open(P, encoding='utf-8').read()
orig = t

# 1) 碧龙江加宽 2 -> 4
t = t.replace("RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 2}",
              "RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4}")
# 2) 三寨拉开：VILLAGE_GAP 2 -> 12（寨墙空隙 6 -> 16 格）
t = t.replace("VILLAGE_GAP = 2                # 品字排布参数，实际寨间距 6 格",
              "VILLAGE_GAP = 12               # 品字排布参数，寨墙空隙 6 -> 16 格")

assert t != orig, '没有任何替换命中'
io.open(P, 'w', encoding='utf-8', newline='\n').write(t)
print('已改：')
for l in t.splitlines():
    if 'RIVER_W' in l or 'VILLAGE_GAP' in l:
        print('   ', l.strip())