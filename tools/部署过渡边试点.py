# -*- coding: utf-8 -*-
"""把第七批俯视源画 + 硬过渡边直接生成到测试服，仅局内验收，不覆盖正式产物。"""
import importlib.util, os, sys

ROOT = r'E:\安卓工程'
TOOLS = os.path.join(ROOT, 'tools')
PILOT_SRC = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点')
TEST_ROOT = r'E:\压测\服_新系统'
GRASS = os.path.join(ROOT, 'grass_tile.png')
NAMES = ['西部群山', '东南群山', '人烟山脉', '轰雷山·禁地', '弑魂大凹地', '江心大漩涡·尸皇芋顶天']
FAMILY = {
    '西部群山': 'mountain', '东南群山': 'mountain', '人烟山脉': 'mountain',
    '轰雷山·禁地': 'dark', '弑魂大凹地': 'dark',
    '江心大漩涡·尸皇芋顶天': 'water',
}

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

g = load('place_gen', os.path.join(TOOLS, '建点位整体图.py'))
edge = load('place_edge', os.path.join(TOOLS, '点位过渡边.py'))
man = g.man

for name in NAMES:
    b = man['点位'][name]
    b['_name'] = name
    slug, w, h = b['slug'], b['w'], b['h']
    seed = int(slug[1:]) * 1009 + 17
    from PIL import Image
    src = Image.open(os.path.join(PILOT_SRC, name + '.png')).convert('RGB')
    for skin in ('qingyan', 'dark', 'pixel_a'):
        cell = g.CELL[skin]
        base = g.compose(src, b, cell, skin)
        edged = edge.apply_hard_edge(base, b['mask'], cell, seed, FAMILY[name], GRASS)
        if skin == 'dark':
            out = g.make_dark(edged)
        elif skin == 'pixel_a':
            out = g.make_pixel(edged, w, h, cell)
        else:
            out = edged
        p = os.path.join(TEST_ROOT, f'place_art_{skin}_{slug}.png')
        out.save(p, optimize=True)
        print(slug, name, skin, out.size, os.path.getsize(p) // 1024, 'KB')
print('edge pilot deployed ->', TEST_ROOT)
