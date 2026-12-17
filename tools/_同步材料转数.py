# -*- coding: utf-8 -*-
"""把 材料总表.json 的转数 T 同步进运行时材料表；只改 T（以及缺失的 品相/分类），
不碰 原材料侧 E、不碰 原型/配方/投料视图。
用法：python tools/_同步材料转数.py [--write]
"""
import json, os, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WRITE = '--write' in sys.argv
total = json.load(open(os.path.join(WB, '材料总表.json'), encoding='utf-8'))
mats = total.get('材料', total)
rt_p = os.path.join(WB, 'server', '自创蛊_运行时.json')
rt = json.load(open(rt_p, encoding='utf-8'))

changed = []
missing = []
for name, v in rt['材料'].items():
    g = mats.get(name)
    if not g:
        missing.append(name)
        continue
    t = int(g['转数'])
    if v.get('T') != t:
        changed.append((name, v.get('T'), t))
        v['T'] = t
    if g.get('品相') and v.get('品相') != g['品相']:
        v['品相'] = g['品相']
    if g.get('分类') and v.get('分类') != g['分类']:
        v['分类'] = g['分类']

print('材料表条目', len(rt['材料']), '改 T 的', len(changed), '总表里没有的', len(missing), missing[:8])
for c in changed[:10]:
    print('  ', c)
if WRITE:
    json.dump(rt, open(rt_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('已写', rt_p)
else:
    print('试运行（加 --write 落盘）')