# -*- coding: utf-8 -*-
"""把新地图块同步进其余三份 engine.js，保留各自其它改动"""
import re
from pathlib import Path

PAT = re.compile(r'[ \t]*/\* === WORLD_GRID_BEGIN ===.*?/\* === WORLD_GRID_END === \*/', re.S)

srcp = Path(r'E:\安卓工程\runtime\engine.js')
src = srcp.read_text(encoding='utf-8')
m = PAT.search(src)
if not m:
    raise SystemExit('runtime/engine.js 找不到地图块')
block = m.group(0)
print('新块长度', len(block))

targets = [
    r'E:\安卓工程\engine.js',
    r'E:\安卓工程\app\src\main\assets\engine.js',
    r'E:\安卓工程\runtime\android\app\src\main\assets\engine.js',
]
for t in targets:
    p = Path(t)
    s = p.read_text(encoding='utf-8')
    mm = PAT.search(s)
    if not mm:
        print('跳过（无标记块）', t)
        continue
    if mm.group(0) == block:
        print('已一致', t)
        continue
    s2 = s[:mm.start()] + block + s[mm.end():]
    p.write_text(s2, encoding='utf-8')
    print(f'已替换 {t}  {len(s)} -> {len(s2)}')