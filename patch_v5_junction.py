# -*- coding: utf-8 -*-
"""把黄赤交汇点北移到漩涡标记旁（两江同步改点）"""
import io, re
from pathlib import Path

GEN = Path(r'E:\安卓工程\runtime\建南疆地图.py')
s = io.open(GEN, encoding='utf-8', newline='').read()


def catmull(pts):
    out = ['M%.1f,%.1f' % pts[0]]
    ext = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i-1], ext[i], ext[i+1], ext[i+2]
        c1 = (p1[0] + (p2[0]-p0[0])/6.0, p1[1] + (p2[1]-p0[1])/6.0)
        c2 = (p2[0] - (p3[0]-p1[0])/6.0, p2[1] - (p3[1]-p1[1])/6.0)
        out.append('C%.1f,%.1f %.1f,%.1f %.1f,%.1f' % (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]))
    return ' '.join(out)


def sv(r, c):
    return (c * 2000 / 480.0, r * 1400 / 360.0)


HDJ = [(12,44),(24,34),(32,30),(38,60),(34,100),(32,140),(38,180),(46,206),(44,226),(48,246),
       (84,236),(118,226),(146,218),(176,232),(206,256),(218,274),(227,289),
       (256,326),(276,362),(298,398),(318,444),(334,462),(348,474)]
CLJ = [(354,44),(332,104),(308,166),(284,228),(262,272),(227,289),
       (214,342),(190,388),(170,428),(155,456),(146,480)]

p_h, p_c = [catmull([sv(*x) for x in cc]) for cc in (HDJ, CLJ)]
for name, path in (('黄龙江', p_h), ('赤龙江', p_c)):
    m = re.search(r" '%s': 'M[^']*',\n" % name, s)
    assert m
    s = s[:m.start()] + " '%s': '%s',\n" % (name, path) + s[m.end():]

io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
print('ok')