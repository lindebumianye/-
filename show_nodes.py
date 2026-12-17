# -*- coding: utf-8 -*-
import json, io
p = r'E:\安卓工程\runtime\docs\资料\南疆节点.json'
d = json.loads(io.open(p, encoding='utf-8').read())
print(type(d), list(d)[:6] if isinstance(d, dict) else len(d))
nodes = d['nodes'] if isinstance(d, dict) and 'nodes' in d else d
for n in nodes:
    nm = n.get('name') or n.get('名')
    if nm in ('黄果山', '玄冥山', '鬼手山', '白骨山', '龟背山', '铁家·万程山', '雷磁山', '青茅山'):
        print(nm, n.get('xy'), {k: v for k, v in n.items() if k not in ('xy', 'name')})