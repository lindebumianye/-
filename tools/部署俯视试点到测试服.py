# -*- coding: utf-8 -*-
"""把俯视试点源画直接生成到压测服根目录，仅用于局内验收；不覆盖工程 styles 正式产物。"""
import importlib.util, os

ROOT = r'E:\安卓工程'
GEN = os.path.join(ROOT, 'tools', '建点位整体图.py')
PILOT_SRC = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点')
TEST_ROOT = r'E:\压测\服_新系统'
NAMES = ['轰雷山·禁地', '西部群山', '毒虫崖', '巴家', '黄龙江支流', '月兰花海']

spec = importlib.util.spec_from_file_location('place_gen', GEN)
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
g.SRC = PILOT_SRC
g.ART = TEST_ROOT
g.main(set(NAMES))
print('deployed to', TEST_ROOT)
