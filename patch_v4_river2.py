# -*- coding: utf-8 -*-
"""修江形 v2：黄龙江无回头弯；碧龙江西端接图西缘（幂等）"""
import io, re
from pathlib import Path

GEN = Path(r'E:\安卓工程\runtime\建南疆地图.py')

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

HDJ = [(18, 16), (34, 28), (50, 55), (58, 95), (50, 140), (38, 190),
       (44, 250), (50, 292), (90, 265), (130, 220), (158, 192), (168, 176),
       (190, 196), (232, 232), (270, 273), (288, 320), (300, 370), (312, 415),
       (318, 452), (332, 465), (345, 472)]

p_hdj = catmull([sv(*x) for x in HDJ])

s = io.open(GEN, encoding='utf-8', newline='').read()
m = re.search(r" '黄龙江': 'M.*?',\n", s, re.S)
assert m, '黄龙江 path 未找到'
s = s[:m.start()] + " '黄龙江': '%s',\n" % p_hdj + s[m.end():]

if "'碧龙江': 'M367,700" in s:
    s = s.replace("'碧龙江': 'M367,700 C450,698",
                  "'碧龙江': 'M0,762.0 C125.0,747.0 250.0,723.0 366.7,704.0 C450,698", 1)
if "'碧龙江': ((367, 700)" in s:
    s = s.replace("'碧龙江': ((367, 700), (1833, 630))", "'碧龙江': ((0, 762), (1833, 630))", 1)

io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
print('ok', p_hdj[:80])