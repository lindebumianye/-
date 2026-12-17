# -*- coding: utf-8 -*-
"""把青茅山重排参数写进仓库生成器 runtime/建南疆地图.py"""
from pathlib import Path

SRC = Path(r'E:\安卓工程\runtime\建南疆地图.py')
s = SRC.read_text(encoding='utf-8')

reps = [
    # 1) 青茅山中心：黄龙江东侧、碧龙江以北
    ('CORE_SVG = (470, 440)', 'CORE_SVG = (660, 327)'),
    # 2) 半径：南北 30、东西 52（东西向长条山）
    ('CORE_RX, CORE_RY = 30, 34', 'CORE_RX, CORE_RY = 30, 52'),
    # 3) 子地点撒点半径 0.40~1.70 -> 0.28~0.98，全部落回山内
    ('rad = 0.40 + 1.30*rnd.random()', 'rad = 0.28 + 0.70*rnd.random()'),
    # 4) 撒不下时不再静默跳过
    ('        if not found: continue',
     "        if not found:\n            print('  !! 子地点撒不下：', name); continue"),
    # 5) 后山瀑布/花酒传承 改为按熊家寨相对定位，不再写死 (81,109)
    ("    g[81][109] = '后山瀑布'; g[82][109] = '花酒传承'",
     "    _v = extra['meta']['三寨']['熊家寨']\n"
     "    g[_v['r0']+16][_v['c0']+13] = '后山瀑布'; g[_v['r0']+17][_v['c0']+13] = '花酒传承'"),
    # 6) meta 文案与事实对齐
    ("'山跨江': True", "'山跨江': False"),
    ("'说明': '阶段2m：南疆整图 300×400 / 青茅山核心区 2880 格 / 三寨品字聚拢（寨间距 6）/ '",
     "'说明': '阶段2n：南疆整图 300×400 / 青茅山核心区 %d 格（江贴山脚、山不再跨江）/ 三寨品字聚拢（寨间距 6）/ ' % core_cells +"),
    ("'尺度方案': '2m/B+：整张图为南疆全图；青茅山升核心大区，三寨聚拢其内（不再横跨地图）'",
     "'尺度方案': '2n：整张图为南疆全图；青茅山整块覆盖黄龙江东侧至碧龙江北侧，三寨聚拢其内'"),
]
for a, b in reps:
    if a not in s:
        raise SystemExit('未找到片段：' + a[:70])
    s = s.replace(a, b, 1)

SRC.write_text(s, encoding='utf-8')
print('已改写入库生成器：6 处')