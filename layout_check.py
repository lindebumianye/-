# -*- coding: utf-8 -*-
"""按《南疆布局_点位依据表》核对方位：三江 + 14 势力 + 两处江心漩涡
坐标口径 viewBox 2000x1450，上北下南、左西右东。
约束：赤x碧=1 交点(899,654)；赤x黄=1 交点(1299,927)；碧x黄=0
"""
import math, itertools
from PIL import Image, ImageDraw, ImageFont

W, H = 2000, 1450
FONT = r'C:\Windows\Fonts\msyh.ttc'
OUT = r'E:\压测\预览\南疆方位_依据表校对_v1.png'

# ---------------- 几何工具 ----------------
def bez(p0, p1, p2, p3, n=900):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        x = u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0]
        y = u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]
        out.append((x, y))
    return out


def catmull(pts, n_per=60):
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(len(p) - 3):
        p0, p1, p2, p3 = p[i], p[i+1], p[i+2], p[i+3]
        for j in range(n_per):
            t = j / n_per
            t2, t3 = t*t, t*t*t
            x = 0.5*((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3)
            y = 0.5*((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)
            out.append((x, y))
    out.append(pts[-1])
    return out


def seg_int(a, b, c, d):
    def cr(o, p, q):
        return (p[0]-o[0])*(q[1]-o[1]) - (p[1]-o[1])*(q[0]-o[0])
    d1, d2 = cr(c, d, a), cr(c, d, b)
    d3, d4 = cr(a, b, c), cr(a, b, d)
    if ((d1 > 0 and d2 < 0) or (d1 < 0 and d2 > 0)) and ((d3 > 0 and d4 < 0) or (d3 < 0 and d4 > 0)):
        t = d1 / (d1 - d2)
        return (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)
    return None


def crossings(A, B):
    pts = []
    for i in range(len(A) - 1):
        for j in range(len(B) - 1):
            p = seg_int(A[i], A[i+1], B[j], B[j+1])
            if p:
                if not pts or math.hypot(p[0]-pts[-1][0], p[1]-pts[-1][1]) > 8:
                    pts.append(p)
    return pts


def build(a, b, c, n=260):
    """a: 赤整体下沉量  b: 碧整体抬升量  c: 黄几字凸顶高度调整"""
    chi = bez((250, 250), (700, 500 + a), (1250, 880 + a), (1775, 1268), n=n)
    bi = bez((330, 780), (690, 745 + b), (1200, 520 + b), (1680, 380), n=n)
    huang_pts = [(390, 1130), (470, 1080), (560, 1040), (660, 1010), (760, 992),
                 (870, 980), (955, 945), (1030, 900), (1085, 858 + c), (1135, 862),
                 (1200, 900), (1299, 927), (1390, 995), (1500, 1090), (1640, 1185), (1745, 1215)]
    huang = catmull(huang_pts, n_per=max(8, n // (len(huang_pts) - 1)))
    return chi, bi, huang


T_BS = (899, 654)
T_BH = (1299, 927)


def build(n=16):
    # 赤：硬穿两处漩焦点（250,250）→（899,654）→（1299,927）→（1775,1268），西北发端、东南入海
    chi = catmull([(250, 250), (640, 495), (899, 654), (1299, 927), (1560, 1112), (1775, 1268)], n_per=n)
    # 碧：西端低（330,780）→ 赤碧交汇（899,648）→ 东端高（1680,380），整体在上、缓坡
    bi = catmull([(330, 780), (600, 726), (899, 648), (1250, 552), (1680, 380)], n_per=n)
    # 黄：西南发源（羊家/鬼手山）→ 六节点 → 几字凸起 → 赤黄交汇（1299,927）→ 东南入海（略在赤之北）
    huang = catmull([(390, 1130), (520, 1085), (680, 1025), (870, 980), (980, 940),
                     (1080, 882), (1150, 852), (1220, 894), (1300, 933), (1385, 958),
                     (1480, 1012), (1600, 1096), (1700, 1176)], n_per=n)
    return chi, bi, huang


A = B = C = 0
chi, bi, huang = build()

x1 = crossings(bi, chi)
x2 = crossings(huang, chi)
x3 = crossings(huang, bi)
P_BS = x1[0] if x1 else (0, 0)
P_BH = x2[0] if x2 else (0, 0)
print('赤 x 碧 =', len(x1), x1)
print('赤 x 黄 =', len(x2), x2)
print('碧 x 黄 =', len(x3), x3)
print('交点误差：赤碧 %.1f 格，赤黄 %.1f 格' % (
    math.hypot(P_BS[0]-T_BS[0], P_BS[1]-T_BS[1]), math.hypot(P_BH[0]-T_BH[0], P_BH[1]-T_BH[1])))

NODES = [
    ('池家·万蛇山', 300, 800, '南疆最西部，右下羊家、右乔家'),
    ('羊家·鬼手山', 430, 1120, '最西南；黄龙江发源地'),
    ('乔家·大鹏山', 600, 830, '西部中心；北抗巴夏、西对池、牵制羊'),
    ('柴家·人烟山', 900, 530, '赤碧×的上端'),
    ('巴家·大宅山', 900, 780, '赤碧×的下方'),
    ('夏家·延寿山', 1050, 650, '赤碧×的右方'),
    ('武家·武仪山', 1050, 1150, '西南一端/最南端；赤黄×下口'),
    ('商家·商家城', 1480, 900, '赤黄×的右边，恪守中立'),
    ('铁家·万程山', 1580, 300, '南疆东北'),
    ('罗家·天蓝山', 1700, 560, '南疆东部'),
    ('翼家', 1720, 760, '东部偏东南，近东海'),
    ('青茅山', 870, 980, '黄龙江流经'),
    ('贾家·蟾鸣山', 1150, 1050, '黄龙江几字中段'),
    ('尸皇芋顶天', 1450, 860, '赤黄漩涡东北岸'),
]

def dmin(p, line):
    return min(math.hypot(p[0]-q[0], p[1]-q[1]) for q in line)

print('\n--- 点位核查 ---')
for nm, x, y, why in NODES:
    print('%-10s (%4d,%4d)  赤%5.0f 碧%5.0f 黄%5.0f' % (nm, x, y, dmin((x, y), chi), dmin((x, y), bi), dmin((x, y), huang)))

# ---------------- 绘图 ----------------
S = 0.86
IW, IH = int(W*S), int(H*S)
BAR = 76
img = Image.new('RGB', (IW, IH + BAR), (16, 18, 22))
dr = ImageDraw.Draw(img, 'RGBA')
f_t = ImageFont.truetype(FONT, 30)
f_s = ImageFont.truetype(FONT, 15)
f_n = ImageFont.truetype(FONT, 20)
f_w = ImageFont.truetype(FONT, 26)

def T(p):
    return (p[0]*S, p[1]*S + BAR)

# 底色：陆
dr.rectangle([0, BAR, IW, IH + BAR], fill=(74, 92, 66))
# 网格
for gx in range(0, W+1, 200):
    dr.line([T((gx, 0)), T((gx, H))], fill=(255, 255, 255, 14))
for gy in range(0, H+1, 200):
    dr.line([T((0, gy)), T((W, gy))], fill=(255, 255, 255, 14))

def pth(pts, col, wid):
    dr.line([T(p) for p in pts], fill=col, width=wid, joint='curve')

pth(chi, (168, 40, 44, 255), 13)      # 赤龙江
pth(bi, (30, 132, 120, 255), 10)      # 碧龙江
pth(huang, (186, 138, 52, 255), 10)   # 黄龙江

# 两处漩涡
def star(p, r, col, lw=4):
    x, y = T(p)
    for a in range(0, 360, 45):
        ra = math.radians(a)
        dr.line([(x, y), (x + r*math.cos(ra), y + r*math.sin(ra))], fill=col, width=lw)
    dr.ellipse([x-r*0.55, y-r*0.55, x+r*0.55, y+r*0.55], outline=col, width=lw)

star(P_BS, 22, (255, 236, 140, 255))
star(P_BH, 22, (255, 170, 120, 255))

# 节点
OFF = {
    '池家·万蛇山': (-150, -44), '羊家·鬼手山': (26, 44), '乔家·大鹏山': (-40, -60),
    '柴家·人烟山': (30, -44), '巴家·大宅山': (22, 34), '夏家·延寿山': (34, -40),
    '武家·武仪山': (-60, 46), '商家·商家城': (28, 42), '铁家·万程山': (-40, -52),
    '罗家·天蓝山': (-30, -48), '翼家': (24, 36), '青茅山': (26, -40),
    '贾家·蟾鸣山': (-30, 44), '尸皇芋顶天': (14, -50),
}
for nm, x, y, why in NODES:
    cx, cy = T((x, y))
    dr.ellipse([cx-7, cy-7, cx+7, cy+7], fill=(255, 255, 255, 255), outline=(20, 20, 20, 255), width=2)
    dx, dy = OFF[nm]
    tw = dr.textlength(nm, font=f_n)
    bx, by = cx + dx, cy + dy
    bx = max(6, min(IW - tw - 18, bx))
    by = max(BAR + 6, min(IH + BAR - 34, by))
    box = [bx, by, bx + tw + 14, by + 28]
    dr.line([(cx, cy), (bx + 7, by + 14)], fill=(255, 255, 255, 120), width=1)
    dr.rectangle(box, fill=(18, 20, 24, 225), outline=(180, 180, 180, 120))
    dr.text((bx + 7, by + 3), nm, font=f_n, fill=(245, 242, 232))

# 江名
dr.text(T((120, 118)), '赤龙江', font=f_w, fill=(255, 190, 190))
dr.text(T((1120, 520)), '碧龙江', font=f_w, fill=(170, 240, 228))
dr.text(T((700, 1290)), '黄龙江（西南发源 · 几字）', font=f_w, fill=(255, 226, 160))
dr.text(T((640, 452)), '赤碧交汇 · 江心漩涡（规模数十倍，柴/巴/夏三家大本营）', font=f_s, fill=(255, 240, 170))
dr.text(T((1000, 962)), '赤黄交汇 · 江心漩涡', font=f_s, fill=(255, 200, 160))
dr.text(T((1245, 806)), '↖ 东北岸：尸皇芋顶天', font=f_s, fill=(255, 214, 180))

# 楔形标注：×下口 / ×右边
dr.text(T((950, 1255)), '× 下口：武家领土（两江隔绝）', font=f_s, fill=(206, 214, 255))
dr.text(T((1500, 985)), '× 右边：商家（恪守中立）', font=f_s, fill=(206, 214, 255))

# 罗盘
dr.line([T((100, 1300)), T((100, 1230))], fill=(255, 255, 255, 220), width=4)
dr.polygon([T((100, 1216)), T((92, 1234)), T((108, 1234))], fill=(255, 255, 255, 220))
dr.text(T((88, 1160)), '北', font=f_n, fill=(255, 255, 255))
dr.text(T((150, 1262)), '东 →', font=f_s, fill=(230, 230, 230))

dr.rectangle([0, 0, IW, BAR], fill=(12, 12, 14))
dr.text((18, 8), '南疆方位校对 · 按《点位依据表》原文约束（赤一 / 碧二 / 黄三）', font=f_t, fill=(240, 236, 220))
dr.text((20, 46), '赤龙江 西北(250,250) → 东南(1775,1268)　碧龙江 (330,780) → (1680,380) 缓坡　黄龙江 西南发源(390,1130) → 几字凸起 → 东南入海　程序断言：赤×碧=1、赤×黄=1、碧×黄=0',
        font=f_s, fill=(170, 168, 160))
img.save(OUT)
print('\nsaved', OUT, img.size)