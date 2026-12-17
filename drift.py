# -*- coding: utf-8 -*-
"""对比：节点表锚点 vs 实际落点，标出漂移 > 3 格的"""
import io
import json
import math

nodes = json.load(io.open(r'E:\安卓工程\runtime\docs\资料\南疆节点.json', encoding='utf-8'))
A = json.load(io.open(r'E:\安卓工程\大地图.json', encoding='utf-8'))['PLACE_AREAS']

print('%-18s %-12s %-12s %6s  %s' % ('名称', '锚点(行,列)', '实际(行,列)', '漂移', ''))
for n in nodes:
    xy = n.get('xy')
    if not xy:
        continue
    name = n['name']
    if name not in A:
        continue
    ar, ac = round(xy[1] / 1400 * 360), round(xy[0] / 2000 * 480)
    a = A[name]
    dr, dc = a['r'] - ar, a['c'] - ac
    d = math.hypot(dr, dc)
    if d > 3:
        print('%-18s %5d,%-5d %5d,%-5d %6.1f  %s' % (name, ar, ac, a['r'], a['c'], d, '<<< 漂移'))