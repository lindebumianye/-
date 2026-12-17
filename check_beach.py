# -*- coding: utf-8 -*-
"""江滩三江分布核对：每处到本江的垂距（设计坐标）"""
import io, json, math
import numpy as np

SY = 1400.0 / 1450.0
P = {
    '赤龙江': [(250, 250), (450, 375), (650, 500), (850, 620), (1030, 750),
             (1150, 830), (1290, 935), (1450, 1060), (1600, 1180), (1780, 1310)],
    '碧龙江': [(150, 830), (330, 780), (550, 745), (800, 680), (1050, 610),
             (1300, 520), (1550, 430), (1680, 380), (1900, 300)],
    '黄龙江': [(390, 1130), (470, 1108), (560, 1085), (660, 1048), (760, 1008),
             (870, 980), (950, 950), (1020, 912), (1080, 882), (1112, 876),
             (1150, 890), (1200, 930), (1245, 952), (1290, 935),
             (1345, 888), (1420, 845), (1550, 824), (1720, 816), (1900, 820)],
}


def sample(pts, n=60):
    q = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = q[i], q[i+1], q[i+2], q[i+3]
        for t in np.linspace(0, 1, n):
            def cr(a, b, c, d):
                return 0.5*((2*b) + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t**3)
            out.append((cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])))
    return np.array(out)


R = {k: sample(v) for k, v in P.items()}
d = json.load(io.open(r'E:\安卓工程\runtime\大地图.json', encoding='utf-8'))
print('%-4s %-6s %5s %5s  %s' % ('江滩', '本江', 'r', 'c', '到本江距离(设计px)'))
tot = {}
for k, v in d['PLACES'].items():
    if v.get('类别') != '江滩':
        continue
    x = v['c'] * 4.16667
    y = v['r'] * 4.0278
    own = '赤龙江' if k in ('江口', '江湾', '深水') else ('碧龙江' if k in ('碧口', '碧湾', '深潭') else '黄龙江')
    dist = float(np.min(np.hypot(R[own][:, 0] - x, R[own][:, 1] - y)))
    tot[own] = tot.get(own, 0) + 1
    print('%-4s %-6s %5d %5d  %5.0f' % (k, own, v['r'], v['c'], dist))
print('每江江滩数', tot)
cells = {}
for row in d['grid']:
    for v in row:
        if v in ('江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤'):
            cells[v] = cells.get(v, 0) + 1
print('格数', cells, '合计', sum(cells.values()))