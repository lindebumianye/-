# -*- coding: utf-8 -*-
"""v6 江形试验台 v2：路点 → Catmull-Rom → 贝塞尔路径串；圆钝几字 + 间距断言"""
import math, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont

DW, DH = 2000.0, 1450.0
ROWS, COLS = 360, 480
VW, VH = 2000.0, 1400.0
SY = VH / DH
FONT = r'C:\Windows\Fonts\msyh.ttc'
OUT_IMG = r'E:\压测\预览\_lab_v6.png'

# ---------- 路点（设计空间）----------
P_CHI = [(250, 250), (450, 375), (650, 500), (850, 620), (1030, 750),
         (1150, 830), (1290, 935), (1450, 1060), (1600, 1180), (1780, 1310)]
P_BI = [(150, 830), (330, 780), (550, 745), (800, 680), (1050, 610),
        (1300, 520), (1550, 430), (1680, 380), (1900, 300)]
P_HUANG = [(390, 1130), (470, 1108), (560, 1085), (660, 1048), (760, 1008),
           (870, 980), (950, 950), (1020, 912), (1080, 882), (1112, 876),
           (1150, 890), (1200, 930), (1245, 952), (1290, 935),
           (1345, 888), (1420, 845), (1550, 824), (1720, 816), (1900, 820)]


def catmull_path(P, dec=1):
    """路点 → SVG 三次贝塞尔路径串（经过每个路点，C1 连续）"""
    q = [P[0]] + list(P) + [P[-1]]
    d = ['M %.*f %.*f' % (dec, P[0][0], dec, P[0][1])]
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = q[i], q[i+1], q[i+2], q[i+3]
        c1 = (p1[0] + (p2[0]-p0[0])/6.0, p1[1] + (p2[1]-p0[1])/6.0)
        c2 = (p2[0] - (p3[0]-p1[0])/6.0, p2[1] - (p3[1]-p1[1])/6.0)
        d.append('C %.*f %.*f %.*f %.*f %.*f %.*f' % (dec, c1[0], dec, c1[1],
                                                       dec, c2[0], dec, c2[1],
                                                       dec, p2[0], dec, p2[1]))
    return ' '.join(d)


STR_CHI, STR_BI, STR_HUANG = catmull_path(P_CHI), catmull_path(P_BI), catmull_path(P_HUANG)
print('赤:', STR_CHI)
print('碧:', STR_BI)
print('黄:', STR_HUANG)


def bez(d, n=120):
    nums = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', d)]
    cur = (nums[0], nums[1]); pts = [cur]; i = 2
    while i + 6 <= len(nums):
        p1, p2, p3 = (nums[i], nums[i+1]), (nums[i+2], nums[i+3]), (nums[i+4], nums[i+5])
        for k in range(1, n + 1):
            t = k/n; u = 1-t
            pts.append((u**3*cur[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],
                        u**3*cur[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
        cur = p3; i += 6
    return pts


def eng(pts):
    return [(x, y*SY) for x, y in pts]


chi, bi, huang = eng(bez(STR_CHI)), eng(bez(STR_BI)), eng(bez(STR_HUANG))


def cross(A, B):
    out = []
    for i in range(len(A)-1):
        a, b = A[i], A[i+1]
        for j in range(len(B)-1):
            c, d = B[j], B[j+1]
            d1 = (d[0]-c[0])*(a[1]-c[1]) - (d[1]-c[1])*(a[0]-c[0])
            d2 = (d[0]-c[0])*(b[1]-c[1]) - (d[1]-c[1])*(b[0]-c[0])
            d3 = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
            d4 = (b[0]-a[0])*(d[1]-a[1]) - (b[1]-a[1])*(d[0]-a[0])
            if ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0)):
                t = d1/(d1-d2)
                p = (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
                if not out or math.hypot(p[0]-out[-1][0], p[1]-out[-1][1]) > 6:
                    out.append(p)
    return out


X_BS, X_BH, X_BB = cross(bi, chi), cross(huang, chi), cross(huang, bi)
print('赤x碧', len(X_BS), [(round(p[0]), round(p[1])) for p in X_BS])
print('赤x黄', len(X_BH), [(round(p[0]), round(p[1])) for p in X_BH])
print('碧x黄', len(X_BB), [(round(p[0]), round(p[1])) for p in X_BB])

X = X_BH[0][0] if X_BH else 1290
prof = []
for x in range(1300, 1901, 50):
    pa = min(huang, key=lambda p: abs(p[0]-x))
    prof.append((x, round(pa[1]), round(min(math.hypot(pa[0]-q[0], pa[1]-q[1]) for q in chi))))
print('赤-黄剖面:', prof)
outside = [p[2] for p in prof if abs(p[0]-X) > 200]
print('±200 外最小 %d px（%.0f 格）／出口差 %.0f px' % (
    min(outside), min(outside)/4.1667, chi[-1][1]-huang[-1][1]))
print('碧-黄 最小 %.0f px' % min(math.hypot(p[0]-q[0], p[1]-q[1]) for p in bi for q in huang[::2]))

# 栅格化
grid = np.zeros((ROWS, COLS), dtype=np.int8)
own = {}
for nm, pts, w in [('赤龙江', chi, 6), ('碧龙江', bi, 5), ('黄龙江', huang, 5)]:
    img = Image.new('L', (COLS, ROWS), 0)
    gp = [(y/VH*ROWS, x/VW*COLS) for x, y in pts]
    ImageDraw.Draw(img).line([(c, r) for r, c in gp], fill=1, width=w, joint='curve')
    arr = np.array(img)
    own[nm] = np.argwhere(arr > 0)
for a, b in [('赤龙江', '碧龙江'), ('赤龙江', '黄龙江'), ('碧龙江', '黄龙江')]:
    sa, sb = set(map(tuple, own[a])), set(map(tuple, own[b]))
    adj = [(r, c) for (r, c) in sa if any((r+dr, c+dc) in sb for dr in (-1, 0, 1) for dc in (-1, 0, 1))]
    print('  %s x %s 相邻 %d 格' % (a, b, len(adj)))
print('  江格 赤%d 碧%d 黄%d' % (len(own['赤龙江']), len(own['碧龙江']), len(own['黄龙江'])))

S = 0.82
img = Image.new('RGB', (int(DW*S), int(DH*S)), (72, 90, 64))
dr = ImageDraw.Draw(img, 'RGBA')
f = ImageFont.truetype(FONT, 20); fs = ImageFont.truetype(FONT, 15)
def T(p): return (p[0]*S, p[1]/SY*S)
for pts, col, w in [(chi, (170, 42, 46), 9), (bi, (30, 130, 118), 7), (huang, (188, 140, 52), 7)]:
    dr.line([T(p) for p in pts], fill=col+(255,), width=w, joint='curve')
for p in X_BH:
    x, y = T(p); dr.ellipse([x-10, y-10, x+10, y+10], outline=(255, 160, 120, 255), width=3)
for p in X_BS:
    x, y = T(p); dr.ellipse([x-9, y-9, x+9, y+9], outline=(255, 236, 140, 255), width=3)
img.save(OUT_IMG)
print('saved', OUT_IMG)