# -*- coding: utf-8 -*-
"""检查 51 个节点到三条江的垂距（设计坐标），标出贴线/压线的"""
import io, json
from pathlib import Path
import numpy as np

SY = 1400.0 / 1450.0
P_CHI = [(250, 250), (450, 375), (650, 500), (850, 620), (1030, 750),
         (1150, 830), (1290, 935), (1450, 1060), (1600, 1180), (1780, 1310)]
P_BI = [(150, 830), (330, 780), (550, 745), (800, 680), (1050, 610),
        (1300, 520), (1550, 430), (1680, 380), (1900, 300)]
P_HUANG = [(390, 1130), (470, 1108), (560, 1085), (660, 1048), (760, 1008),
           (870, 980), (950, 950), (1020, 912), (1080, 882), (1112, 876),
           (1150, 890), (1200, 930), (1245, 952), (1290, 935),
           (1345, 888), (1420, 845), (1550, 824), (1720, 816), (1900, 820)]


def sample(P, n=40):
    q = [P[0]] + list(P) + [P[-1]]
    pts = []
    for i in range(len(P)-1):
        p0, p1, p2, p3 = q[i], q[i+1], q[i+2], q[i+3]
        for t in np.linspace(0, 1, n):
            def cr(a, b, c, d):
                return 0.5*((2*b) + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t**3)
            pts.append((cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])))
    return np.array(pts)

R = {'赤龙江': sample(P_CHI), '碧龙江': sample(P_BI), '黄龙江': sample(P_HUANG)}
nodes = json.loads(io.open(r'E:\安卓工程\runtime\docs\资料\南疆节点.json', encoding='utf-8').read())

SEC = ['池家', '羊家', '乔家', '柴家', '巴家', '夏家', '武家', '商家', '铁家', '罗家', '翼家',
       '青茅山', '贾家', '尸皇芋']
rows = []
for n in nodes:
    nm = n['name']
    x, y = n['xy'][0], n['xy'][1]/SY
    d = {k: float(np.min(np.hypot(v[:, 0]-x, v[:, 1]-y))) for k, v in R.items()}
    k = min(d, key=d.get)
    rows.append((d[k], nm, k, d))
rows.sort()
print('%-22s %-6s %6s  %6s %6s %6s' % ('节点', '最近江', '距离', '赤', '碧', '黄'))
for dd, nm, k, d in rows:
    flag = ' <<<' if dd < 45 else (' <-' if dd < 70 else '')
    mark = '*' if any(s in nm for s in SEC) else ' '
    print('%s%-20s %-6s %6.0f  %6.0f %6.0f %6.0f%s' % (mark, nm, k, dd, d['赤龙江'], d['碧龙江'], d['黄龙江'], flag))
print('\n贴线(<45) 共', sum(1 for r in rows if r[0] < 45))