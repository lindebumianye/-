# -*- coding: utf-8 -*-
"""v5 江形：黄龙江几字（内钩）、赤龙江西南→东北、碧龙江东北汇入赤、新增青茅山支流"""
import io, re, shutil, time
from pathlib import Path

GEN = Path(r'E:\安卓工程\runtime\建南疆地图.py')
ts = time.strftime('%Y%m%d_%H%M')

# ---- 备份 ----
for src in (GEN, Path(r'E:\安卓工程\runtime\大地图.json'), Path(r'E:\安卓工程\大地图.json')):
    if src.exists():
        bak = src.with_name(src.stem + '_备份_乙v4_' + ts + src.suffix)
        shutil.copy2(src, bak)
        print('backup', bak.name)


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
       (84,236),(118,226),(146,218),(176,232),(206,256),(232,282),(238,296),
       (256,326),(276,362),(298,398),(318,444),(334,462),(348,474)]
CLJ = [(354,44),(332,104),(308,166),(284,228),(262,272),(238,296),
       (214,342),(190,388),(170,428),(155,456),(146,480)]
BLJ = [(6,268),(30,272),(54,282),(76,296),(96,316),(114,346),(134,382),(154,412),(170,432),(176,438)]
ZL = [(146,218),(143,196),(140,174),(138,152)]

p_h, p_c, p_b, p_z = [catmull([sv(*x) for x in cc]) for cc in (HDJ, CLJ, BLJ, ZL)]

s = io.open(GEN, encoding='utf-8', newline='').read()

for name, path in (('黄龙江', p_h), ('赤龙江', p_c), ('碧龙江', p_b)):
    pat = re.compile(r" '%s': 'M[^']*',\n" % name)
    m = pat.search(s)
    assert m, name
    s = s[:m.start()] + " '%s': '%s',\n" % (name, path) + s[m.end():]

# 插入支流（放在碧龙江之后）
m = re.search(r" '碧龙江': 'M[^']*',\n", s)
s = s[:m.end()] + " '黄龙江支流': '%s',\n" % p_z + s[m.end():]

# EXTEND
ext_new = """EXTEND = {
 '黄龙江': (%r, %r),
 '赤龙江': (%r, %r),
 '碧龙江': (%r, %r),
 '黄龙江支流': (%r, %r),
}""" % (tuple(round(v, 1) for v in sv(0, 60)), tuple(round(v, 1) for v in sv(348, 474)),
        tuple(round(v, 1) for v in sv(360, 34)), tuple(round(v, 1) for v in sv(142, 486)),
        tuple(round(v, 1) for v in sv(0, 266)), tuple(round(v, 1) for v in sv(176, 438)),
        tuple(round(v, 1) for v in sv(146, 218)), tuple(round(v, 1) for v in sv(138, 152)))
s = re.sub(r"EXTEND = \{[^}]*\}", ext_new, s, count=1)

s = s.replace("RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4}",
              "RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4, '黄龙江支流': 2}", 1)

# 桥/渡口不铺在 2 格宽的支流上
s = s.replace("    for name, pts in lines.items():\n        for frac in (0.18, 0.40, 0.62, 0.84):",
              "    for name, pts in lines.items():\n        if name.endswith('支流'):\n            continue\n        for frac in (0.18, 0.40, 0.62, 0.84):", 1)
s = s.replace("    for name, pts in lines.items():\n        for frac in ([0.30, 0.72] if per_river == 2 else [0.5]):",
              "    for name, pts in lines.items():\n        if name.endswith('支流'):\n            continue\n        for frac in ([0.30, 0.72] if per_river == 2 else [0.5]):", 1)

# 元数据里的「三条大江」只列三条
s = s.replace("'大江': {'名称': RIVER_NAMES,", "'大江': {'名称': ['黄龙江', '赤龙江', '碧龙江'],", 1)

io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
print('patched', len(s))
print('黄龙江 head', p_h[:60])