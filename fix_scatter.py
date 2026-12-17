# -*- coding: utf-8 -*-
"""把子地点撒点收到「山上 + 山脚外环 15%」，并放宽间距"""
from pathlib import Path
p = Path(r'E:\安卓工程\runtime\建南疆地图.py')
s = p.read_text(encoding='utf-8-sig')
old = s
s = s.replace('SUB_GAP = 8.5', 'SUB_GAP = 7.5')
s = s.replace('rad = 0.30 + 0.68*math.sqrt(rnd.random())',
              'rad = 0.30 + 1.10*math.sqrt(rnd.random())')
s = s.replace('rad = 0.28 + 0.70*rnd.random()',
              'rad = 0.30 + 1.10*math.sqrt(rnd.random())')
if s == old:
    raise SystemExit('没有任何替换生效')
p.write_text(s, encoding='utf-8')
import re
print('SUB_GAP =', re.search(r'SUB_GAP = ([\d.]+)', s).group(1))
print('rad 行 =', re.search(r'rad = 0\.30[^\n]*', s).group(0))
