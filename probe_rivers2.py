# -*- coding: utf-8 -*-
"""量三江几何：范围、走向、两江最近点。不改任何文件。"""
import re, math
import numpy as np
from PIL import Image, ImageDraw

ROWS, COLS = 360, 480
VIEW_W, VIEW_H = 2000, 1400
PATHS = {
 '黄龙江': 'M320,260 C316.67,276.67 313.33,293.33 310,310 C306.67,325 303.33,340 300,355 C296.67,368.33 293.33,381.67 290,395 C287.33,410 284.67,425 282,440 C283,455 284,470 285,485 C289.33,498.33 293.67,511.67 298,525 C305.33,538.33 312.67,551.67 320,565 C330,576.67 340,588.33 350,600 C365,611.67 380,623.33 395,635 C415,646 435,657 455,668 C481.67,678.67 508.33,689.33 535,700 C570,710 605,720 640,730 C683.33,740 726.67,750 770,760 C813.33,771.67 856.67,783.33 900,795 C946.67,790 993.33,785 1040,780 C1140,765 1220,760 1300,820 C1360,860 1420,940 1500,1040 C1560,1100 1620,1160 1700,1200',
 '赤龙江': 'M260,820 C420,780 620,720 820,700 C1020,680 1180,720 1300,820 C1380,890 1460,980 1540,1060 C1600,1120 1660,1160 1740,1200',
 '碧龙江': 'M540,600 C700,570 880,560 1060,570 C1200,580 1320,620 1420,680',
}
EXTEND = {
 '黄龙江': ((0, 200), (1850, 1400)),
 '赤龙江': ((0, 860), (1850, 1400)),
 '碧龙江': ((0, 620), (2000, 650)),
}
RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4}

def s2g(x, y):
    return (y / VIEW_H * ROWS, x / VIEW_W * COLS)

def bezier(d, per=90):
    nums = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', d)]
    cur = (nums[0], nums[1]); pts = [cur]; i = 2
    while i + 6 <= len(nums):
        p1, p2, p3 = (nums[i],nums[i+1]), (nums[i+2],nums[i+3]), (nums[i+4],nums[i+5])
        for k in range(1, per+1):
            t = k/per; u = 1-t
            pts.append((u**3*cur[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],
                        u**3*cur[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
        cur = p3; i += 6
    return pts

lines, cells = {}, {}
for name, d in PATHS.items():
    pts = bezier(d)
    pts = [EXTEND[name][0]] + pts + [EXTEND[name][1]]
    gp = [s2g(x, y) for x, y in pts]
    lines[name] = gp
    img = Image.new('L', (COLS, ROWS), 0)
    ImageDraw.Draw(img).line([(c, r) for r, c in gp], fill=255, width=RIVER_W[name], joint='curve')
    arr = (np.array(img) > 0)
    cells[name] = arr
    rs, cs = np.where(arr)
    print('%-4s 行 %3d~%3d  列 %3d~%3d  格 %5d' % (name, rs.min(), rs.max(), cs.min(), cs.max(), arr.sum()))

print()
print('--- 采样走向（每 8%% 一个点）---')
for name, gp in lines.items():
    pts = [gp[min(len(gp)-1, int(len(gp)*k/12))] for k in range(13)]
    print(name, ' '.join('(%.0f,%.0f)' % (r, c) for r, c in pts))

print()
print('--- 两两最小距离 ---')
names = list(cells)
for i in range(len(names)):
    for j in range(i+1, len(names)):
        a, b = cells[names[i]], cells[names[j]]
        ra, ca = np.where(a); rb, cb = np.where(b)
        # 降采样加速
        ra2, ca2 = ra[::7], ca[::7]
        best, bp = 1e9, None
        for r, c in zip(ra2, ca2):
            d2 = (rb-r)**2 + (cb-c)**2
            k = int(np.argmin(d2))
            if d2[k] < best:
                best = d2[k]; bp = ((r, c), (rb[k], cb[k]))
        print('%s <-> %s  最近 %.1f 格  点 %s / %s' % (names[i], names[j], math.sqrt(best), bp[0], bp[1]))

print()
print('--- 列->行 走向函数（黄龙江）---')
for c in range(0, COLS, 40):
    rs = np.where(cells['黄龙江'][:, min(c, COLS-1)])[0]
    print('  列%3d 行%s' % (c, (str(rs.min())+'~'+str(rs.max())) if len(rs) else '-'))
print('--- 列->行 走向函数（赤龙江）---')
for c in range(0, COLS, 40):
    rs = np.where(cells['赤龙江'][:, min(c, COLS-1)])[0]
    print('  列%3d 行%s' % (c, (str(rs.min())+'~'+str(rs.max())) if len(rs) else '-'))