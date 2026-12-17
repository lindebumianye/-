# -*- coding: utf-8 -*-
"""把「江心大漩涡·尸皇芋顶天」移到黄赤交汇点东北岸"""
import json, io, shutil, time

p = r'E:\安卓工程\runtime\docs\资料\南疆节点.json'
ts = time.strftime('%Y%m%d_%H%M')
shutil.copy2(p, p.replace('.json', '_备份_乙v4_' + ts + '.json'))

d = json.loads(io.open(p, encoding='utf-8').read())
hit = 0
for n in d:
    if n.get('name') == '江心大漩涡·尸皇芋顶天':
        n['xy'] = [1300.0, 949.0]
        hit += 1
print('改动', hit)
io.open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1))