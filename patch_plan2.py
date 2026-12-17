# -*- coding: utf-8 -*-
"""方案2 v3：黄龙江绕青茅山脚 —— 纯 C 命令路径，避免 bezier 解析错乱"""
from pathlib import Path
import shutil

SRC = Path(r'E:\安卓工程\runtime\建南疆地图.py')
p = Path(r'E:\压测\地图预览\runtime\建南疆地图.py')
shutil.copyfile(SRC, p)
s = p.read_text(encoding='utf-8')

OLD_RIVER = "'黄龙江': 'M320,260 C380,380 460,480 520,560 C580,640 620,700 680,740 C760,790 900,800 1040,780 C1140,765 1220,760 1300,820 C1360,860 1420,940 1500,1040 C1560,1100 1620,1160 1700,1200'"

NEW_RIVER = ("'黄龙江': 'M320,260 "
             "C316.67,276.67 313.33,293.33 310,310 "
             "C306.67,325 303.33,340 300,355 "
             "C296.67,368.33 293.33,381.67 290,395 "
             "C287.33,410 284.67,425 282,440 "
             "C283,455 284,470 285,485 "
             "C289.33,498.33 293.67,511.67 298,525 "
             "C305.33,538.33 312.67,551.67 320,565 "
             "C330,576.67 340,588.33 350,600 "
             "C365,611.67 380,623.33 395,635 "
             "C415,646 435,657 455,668 "
             "C481.67,678.67 508.33,689.33 535,700 "
             "C570,710 605,720 640,730 "
             "C683.33,740 726.67,750 770,760 "
             "C813.33,771.67 856.67,783.33 900,795 "
             "C946.67,790 993.33,785 1040,780 "
             "C1140,765 1220,760 1300,820 "
             "C1360,860 1420,940 1500,1040 "
             "C1560,1100 1620,1160 1700,1200'")
assert OLD_RIVER in s, '找不到黄龙江原路径'
s = s.replace(OLD_RIVER, NEW_RIVER)

# 撒点：面积均匀，东岸约束
OLD_RAD = '            rad = 0.40 + 1.30*rnd.random()'
NEW_RAD = '            rad = 0.35 + 1.20*math.sqrt(rnd.random())'
assert OLD_RAD in s
s = s.replace(OLD_RAD, NEW_RAD)

OLD_LOOP = '    sub_centers = []\n    for name in sub_names:'
NEW_LOOP = '''    def west_river(r):
        for c in range(COLS):
            if g[r][c] == '黄龙江':
                return c
        return None

    _wcache = {}
    def river_west(r):
        if r not in _wcache: _wcache[r] = west_river(r)
        return _wcache[r]

    sub_centers = []
    for name in sub_names:'''
assert OLD_LOOP in s
s = s.replace(OLD_LOOP, NEW_LOOP)

OLD_CHECK = '''            a, b = math.ceil(SUB_RX)+2, math.ceil(SUB_RY)+2
            if not (a <= x < ROWS-a and b <= y < COLS-b): continue'''
NEW_CHECK = '''            a, b = math.ceil(SUB_RX)+2, math.ceil(SUB_RY)+2
            if not (a <= x < ROWS-a and b <= COLS-b): continue
            _wr = river_west(x)
            if _wr is not None and y < _wr + 4: continue'''
assert OLD_CHECK in s
s = s.replace(OLD_CHECK, NEW_CHECK)

s = s.replace('for _attempt in range(3000):', 'for _attempt in range(9000):')
s = s.replace('SUB_RX, SUB_RY = 4.2, 4.8', 'SUB_RX, SUB_RY = 3.8, 4.2')
s = s.replace('SUB_GAP = 8.5', 'SUB_GAP = 7.4')

OLD_SKIP = '        if not found: continue'
NEW_SKIP = '        if not found:\n            print("!! 撒点失败:", name)\n            continue'
assert OLD_SKIP in s
s = s.replace(OLD_SKIP, NEW_SKIP)

# engine.js 标记块正则：兼容任意缩进
s = s.replace("r'  /\\* === WORLD_GRID_BEGIN", "r'[ \\t]*/\\* === WORLD_GRID_BEGIN")

# 山跨江：改成按实际判定
s = s.replace("'倍率': round(core_cells/210, 1), '山跨江': True,",
              "'倍率': round(core_cells/210, 1), '山跨江': _core_river_gt0,")
OLD_META_HEAD = "    meta = {"
NEW_META_HEAD = """    _core_river_gt0 = any(
        g[r][c] in RIVER_NAMES
        for r in range(max(0, cr0-CORE_RX), min(ROWS, cr0+CORE_RX+1))
        for c in range(max(0, cc0-CORE_RY), min(COLS, cc0+CORE_RY+1))
        if ((r-cr0)/CORE_RX)**2 + ((c-cc0)/CORE_RY)**2 <= 1.0)
    meta = {"""
assert OLD_META_HEAD in s
s = s.replace(OLD_META_HEAD, NEW_META_HEAD, 1)

p.write_text(s, encoding='utf-8')
print('patched v3 ok')