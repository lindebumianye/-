# -*- coding: utf-8 -*-
"""生成地图生成器的预览版（只改参数，不碰仓库文件）"""
from pathlib import Path

SRC = Path(r'E:\安卓工程\runtime\建南疆地图.py')
DST = Path(r'E:\压测\地图预览\runtime')
DST.mkdir(parents=True, exist_ok=True)

s = SRC.read_text(encoding='utf-8')
reps = [
    ('CORE_SVG = (470, 440)', 'CORE_SVG = (660, 327)'),
    ('CORE_RX, CORE_RY = 30, 34', 'CORE_RX, CORE_RY = 30, 52'),
    ('rad = 0.40 + 1.30*rnd.random()', 'rad = 0.28 + 0.70*rnd.random()'),
    ('        if not found: continue',
     "        if not found:\n            print('  !! 子地点撒不下：', name); continue"),
    ("    g[81][109] = '后山瀑布'; g[82][109] = '花酒传承'",
     "    _p0 = extra['meta']['三寨']['熊家寨']['r0']; _pc = extra['meta']['三寨']['熊家寨']['c0']\n"
     "    g[_p0+16][_pc+13] = '后山瀑布'; g[_p0+17][_pc+13] = '花酒传承'"),
    ("    p = ROOT/'engine.js'; s = p.read_text(encoding='utf-8')",
     "    p = None; s = ''"),
    ("    js = world_js(g, regions, places, areas, tile_map, deep_tiles, extra)\n"
     "    pat = re.compile(r'  /\\* === WORLD_GRID_BEGIN ===.*?/\\* === WORLD_GRID_END === \\*/', re.S)\n"
     "    if not pat.search(s): raise SystemExit('engine.js 缺 WORLD_GRID 标记块')\n"
     "    p.write_text(pat.sub(lambda m: js, s, count=1), encoding='utf-8')",
     "    pass  # 预览模式：不改 engine.js"),
]
for a, b in reps:
    if a not in s:
        raise SystemExit('未找到片段：' + a[:60])
    s = s.replace(a, b, 1)
(DST / '建南疆地图.py').write_text(s, encoding='utf-8')
print('已写出预览版生成器')
