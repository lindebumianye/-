# -*- coding: utf-8 -*-
"""v6.1 点位订正：羊家合并、杨家删除、翼家挪东北角"""
import io, json
from pathlib import Path

NJ = Path(r'E:\安卓工程\runtime\docs\资料\南疆节点.json')
nodes = json.load(io.open(NJ, encoding='utf-8'))
out = []
for n in nodes:
    if n['name'] == '杨家':
        print('删除 杨家')
        continue
    if n['name'] == '鬼手山':
        n['name'] = '羊家·鬼手山'
        n['cat'] = '势力'
        n['basin'] = '黄龙江源·鬼手山'
        n['note'] = '魂道·南疆超级势力，大本营鬼手山，黄龙江发源处（原文「羊家」72 处；「杨家」属北原王庭之争，不在此）'
        print('改名 鬼手山 → 羊家·鬼手山，cat=势力')
    if n['name'] == '翼家':
        n['xy'] = [1872.0, round(248 * 1400.0 / 1450.0, 1)]
        n['basin'] = '南疆东北角'
        n['note'] = '鳞翅山，南疆东北角、离东海最近，与东海联系紧密'
        print('翼家 →', n['xy'])
    out.append(n)
io.open(NJ, 'w', encoding='utf-8', newline='').write(json.dumps(out, ensure_ascii=False, indent=1))
print('节点数', len(nodes), '→', len(out))