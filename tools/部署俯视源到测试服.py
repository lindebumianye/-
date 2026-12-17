# -*- coding: utf-8 -*-
"""把指定俯视试点源画直接生成到压测服根目录，仅用于局内验收。
   用法：py -3 tools/部署俯视源到测试服.py [点位名 ...]
   不传参数时部署源_俯视试点目录内全部同名点位。"""
import importlib.util, os, sys, json

ROOT = r'E:\安卓工程'
GEN = os.path.join(ROOT, 'tools', '建点位整体图.py')
PILOT_SRC = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点')
TEST_ROOT = r'E:\压测\服_新系统'

spec = importlib.util.spec_from_file_location('place_gen', GEN)
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
g.SRC = PILOT_SRC
g.ART = TEST_ROOT

if len(sys.argv) > 1:
    names = sys.argv[1:]
else:
    man = json.load(open(os.path.join(g.ART, 'manifest.json'), encoding='utf-8')) if os.path.exists(os.path.join(g.ART, 'manifest.json')) else None
    names = [os.path.splitext(f)[0] for f in os.listdir(PILOT_SRC) if f.lower().endswith('.png')]

g.main(set(names))
print('deployed to', TEST_ROOT)
