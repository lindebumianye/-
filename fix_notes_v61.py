# -*- coding: utf-8 -*-
import io, json
from pathlib import Path
NJ = Path(r'E:\安卓工程\runtime\docs\资料\南疆节点.json')
nodes = json.load(io.open(NJ, encoding='utf-8'))
for n in nodes:
    if n['name'] == '羊家·鬼手山':
        n['note'] = '魂道·南疆超级势力，大本营鬼手山，黄龙江发源处'
        print('羊家', n['note'])
    if n['name'] == '姚家':
        n['note'] = '南疆超级势力，与武家因炎道真传结怨千年，曾占据尸皇芋顶天'
        print('姚家', n['note'])
io.open(NJ, 'w', encoding='utf-8', newline='').write(json.dumps(nodes, ensure_ascii=False, indent=1))