# -*- coding: utf-8 -*-
import io, json
d = json.load(io.open(r'E:\安卓工程\runtime\docs\资料\南疆节点.json', encoding='utf-8'))
want = ['池家', '鬼手山', '乔家', '柴家·人烟山', '巴家', '夏家', '武家·武仪山', '商家·商家城',
        '铁家·万程山', '罗家·天蓝山', '翼家', '青茅山', '蟾鸣山·贾家', '江心大漩涡·尸皇芋顶天',
        '黄龙江入海口', '悬磁山·雷磁山', '侯家', '姚家', '影宗', '飞家']
for n in d:
    if n['name'] in want:
        print('%-18s %s' % (n['name'], n['xy']))