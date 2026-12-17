# -*- coding: utf-8 -*-
"""v6 全图示意图：直接从 grid 提取三江中心线，叠 51 个点位，出一张干净的示意图"""
import io, json, math, collections
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ROOT = Path(r'E:\安卓工程')
D = json.load(io.open(ROOT / 'runtime' / '大地图.json', encoding='utf-8'))
g = D['grid']
R, C = len(g), len(g[0])
SY = 1400.0 / 1450.0
SXp, SYp = 4.16667, 4.0278          # grid → 设计坐标
K = 1.3                              # 设计坐标 → 画布
W, H = int(2000 * K), int(1450 * K) + 400
FONT = 'C:/Windows/Fonts/msyh.ttc'
FONTB = 'C:/Windows/Fonts/msyhbd.ttc'


def f(sz, bold=False):
    try:
        return ImageFont.truetype(FONTB if bold else FONT, sz)
    except Exception:
        return ImageFont.truetype(FONT, sz)


def P(x, y):
    return (x * K, y * K + 110)


img = Image.new('RGB', (W, H), '#FBFAF5')
dr = ImageDraw.Draw(img)

# 底纹：极淡点阵
for x in range(0, 2001, 100):
    for y in range(0, 1451, 100):
        px, py = P(x, y)
        dr.ellipse([px - 1, py - 1, px + 1, py + 1], fill='#E6E3D8')

# 图框
x0, y0 = P(0, 0)
x1, y1 = P(2000, 1450)
dr.rectangle([x0, y0, x1, y1], outline='#C9C3B2', width=2)

# ---------- 三江中心线 ----------
def centerline(name, per_col=True):
    pts = []
    if per_col:
        box = collections.defaultdict(list)
        for r in range(R):
            for c in range(C):
                if g[r][c] == name:
                    box[c].append(r)
        for c in sorted(box):
            pts.append((c * SXp, float(np.mean(box[c])) * SYp))
    else:
        box = collections.defaultdict(list)
        for r in range(R):
            for c in range(C):
                if g[r][c] == name:
                    box[r].append(c)
        for r in sorted(box):
            pts.append((float(np.mean(box[r])) * SXp, r * SYp))
    # 平滑 + 抽稀
    if len(pts) > 9:
        a = np.array(pts)
        k = np.ones(7) / 7
        a[:, 1] = np.convolve(np.pad(a[:, 1], 3, mode='edge'), k, 'valid')
        pts = [tuple(p) for p in a[::4]]
    return pts


def ribbon(pts, width_px, color):
    a = np.array([P(x, y) for x, y in pts], float)
    if len(a) < 3:
        return
    n = np.zeros_like(a)
    d = np.gradient(a, axis=0)
    ln = np.hypot(d[:, 0], d[:, 1]) + 1e-9
    n[:, 0], n[:, 1] = -d[:, 1] / ln, d[:, 0] / ln
    hw = width_px / 2.0
    left = a + n * hw
    right = a - n * hw
    poly = [tuple(p) for p in left] + [tuple(p) for p in right[::-1]]
    dr.polygon(poly, fill=color)


RIV = [('赤龙江', 6, '#A34A3C'), ('碧龙江', 5, '#2E93A0'), ('黄龙江', 5, '#3A6FA8')]
lines = {}
for nm, w, col in RIV:
    pts = centerline(nm)
    lines[nm] = pts
    ribbon(pts, w * SXp * K * 1.05, col)
# 支流
pts = centerline('黄龙江支流', per_col=False)
ribbon(pts, 2 * SXp * K * 1.05, '#3A6FA8')

# ---------- 两处漩涡 ----------
riv = {'赤': '赤龙江', '碧': '碧龙江', '黄': '黄龙江'}
cellset = {k: set() for k in riv}
for r in range(R):
    for c in range(C):
        for k, v in riv.items():
            if g[r][c] == v:
                cellset[k].add((r, c))


def cross_center(a, b):
    s = []
    for (r, c) in cellset[a]:
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                if (r + dr, c + dc) in cellset[b]:
                    s.append((r, c))
    rs = sum(p[0] for p in s) / len(s)
    cs = sum(p[1] for p in s) / len(s)
    return cs * SXp, rs * SYp


SW = [(cross_center('赤', '碧'), '赤碧漩涡', (16, -38)),
      (cross_center('赤', '黄'), '赤黄漩涡', (4, 58))]
for (x, y), nm, off in SW:
    px, py = P(x, y)
    for rr, al in ((17, '#8C6A3F'), (11, '#C89B57'), (5, '#FBFAF5')):
        dr.ellipse([px - rr, py - rr, px + rr, py + rr], outline=al, width=3)
    px2, py2 = px + off[0], py + off[1]
    dr.line([px, py, px2, py2], fill='#8C6A3F', width=2)
    tw2 = dr.textlength(nm, font=f(19, True))
    dr.rounded_rectangle([px2 - tw2 / 2 - 7, py2 - 14, px2 + tw2 / 2 + 7, py2 + 14],
                         5, fill='#FBFAF5', outline='#C8A874')
    dr.text((px2, py2), nm, font=f(19, True), fill='#6B4A25', anchor='mm')

# ---------- 青茅山核心 ----------
cx, cy = 667.0, 1202.0 / SY
rx, ry = 40 * SXp, 44 * SYp
a0, b0 = P(cx - rx, cy - ry)
a1, b1 = P(cx + rx, cy + ry)
dr.ellipse([a0, b0, a1, b1], outline='#7C8B63', width=3)
dr.ellipse([a0 + 6, b0 + 6, a1 - 6, b1 - 6], outline='#C9D2B6', width=1)

# ---------- 点位 ----------
nodes = json.load(io.open(ROOT / 'runtime/docs/资料/南疆节点.json', encoding='utf-8'))
FACT = {'池家', '羊家·鬼手山', '乔家', '柴家·人烟山', '巴家', '夏家', '武家·武仪山', '商家·商家城',
        '铁家·万程山', '罗家·天蓝山', '翼家', '青茅山', '蟾鸣山·贾家', '江心大漩涡·尸皇芋顶天'}
SHORT = {'柴家·人烟山': '柴家·人烟山', '武家·武仪山': '武家·武仪山', '商家·商家城': '商家·商家城',
         '铁家·万程山': '铁家·万程山', '罗家·天蓝山': '罗家·天蓝山',
         '江心大漩涡·尸皇芋顶天': '尸皇芋顶天', '蟾鸣山·贾家': '贾家·蟾鸣山',
         '羊家·鬼手山': '羊家·鬼手山'}
boxes = []


def free(b):
    for o in boxes:
        if not (b[2] < o[0] or b[0] > o[2] or b[3] < o[1] or b[1] > o[3]):
            return False
    return True


def put(x, y, txt, fnt, col, dot=True, big=False):
    px, py = P(x, y)
    r = 7 if big else 4
    dr.ellipse([px - r, py - r, px + r, py + r], fill=col, outline='white', width=2)
    tw = dr.textlength(txt, font=fnt)
    th = fnt.size + 4
    cands = [(px + r + 6, py - th / 2), (px - r - 6 - tw, py - th / 2),
             (px - tw / 2, py - r - 6 - th), (px - tw / 2, py + r + 6)]
    for cx2, cy2 in cands:
        b = (cx2 - 2, cy2 - 2, cx2 + tw + 2, cy2 + th + 2)
        if b[0] > x0 + 2 and b[2] < x1 - 2 and b[1] > y0 + 2 and b[3] < y1 - 2 and free(b):
            boxes.append(b)
            dr.text((cx2, cy2), txt, font=fnt, fill=col, stroke_width=4, stroke_fill='#FBFAF5')
            return
    boxes.append((px - tw / 2, py + r + 6, px + tw / 2, py + r + 6 + th))
    dr.text((px - tw / 2, py + r + 6), txt, font=fnt, fill=col,
            stroke_width=4, stroke_fill='#FBFAF5')


for n in nodes:
    x, y = n['xy'][0], n['xy'][1] / SY
    nm = SHORT.get(n['name'], n['name'])
    if n['name'] in FACT or n['name'] == '黄龙江入海口':
        continue
    put(x, y, nm, f(16), '#6D6A5E', big=False)
for n in nodes:
    if n['name'] not in FACT:
        continue
    x, y = n['xy'][0], n['xy'][1] / SY
    put(x, y, SHORT.get(n['name'], n['name']), f(21, True), '#2B2B27', big=True)

# 三寨
for nm, (rr, cc) in [('白家寨', (288, 146)), ('古月寨', (288, 175)), ('熊家寨', (318, 159))]:
    put(cc * SXp, rr * SYp, nm, f(15), '#4C6B3C')

# ---------- 出海口 / 端点标注 ----------
for x, y, txt, tx, ty, anc in [
        (1900, 300, '碧龙江 源（北）', 1858, 278, 'rm'),
        (72, 818, '碧龙江 出界（西 · 原著无终点、无入海）', 108, 782, 'lm'),
        (1900, 820, '黄龙江 入海（原著明写「流入到海」）', 1858, 780, 'rm'),
        (1780, 1310, '赤龙江 至南疆东南端（出界域）', 1748, 1350, 'rm')]:
    px, py = P(x, y)
    qx, qy = P(tx, ty)
    dr.line([px, py, qx, qy], fill='#8A8574', width=2)
    dr.text((qx - 6 if anc == 'rm' else qx, qy), txt, font=f(17, True), fill='#3E4A56',
            anchor=anc, stroke_width=4, stroke_fill='#FBFAF5')

# ---------- 江名 ----------
for nm, (x, y) in {'赤龙江': (430, 400), '碧龙江': (420, 778),
                   '黄龙江': (800, 1010)}.items():
    px, py = P(x, y)
    col = {'赤龙江': '#A34A3C', '碧龙江': '#2E93A0', '黄龙江': '#3A6FA8'}[nm]
    box = dr.textbbox((0, 0), nm, font=f(24, True))
    dr.rounded_rectangle([px - 10, py - 22, px + box[2] + 10, py + 10], 6,
                         fill='#FBFAF5', outline=col, width=2)
    dr.text((px, py - 6), nm, font=f(24, True), fill=col, anchor='lm')

# ---------- 标题 ----------
dr.rectangle([0, 0, W, 104], fill='#2F3A34')
dr.text((34, 20), '蛊仙传 · 南疆全图（v6 示意图）', font=f(34, True), fill='#F6F3E9')
dr.text((34, 66), '赤一 / 碧二 / 黄三　·　赤×碧 1 次、赤×黄 1 次、碧×黄 0 次　·　14 势力按原著方位　·　上北下南',
        font=f(18), fill='#B9C4B6')

# ---------- 图例 ----------
lx, ly = x0 + 4, y1 + 16
dr.text((lx, ly), '图例', font=f(18, True), fill='#2B2B27')
ly += 30
items = [('赤龙江 2,603 格', '#A34A3C', 'line'), ('碧龙江 2,306 格', '#2E93A0', 'line'),
         ('黄龙江 2,020 格', '#3A6FA8', 'line'), ('黄龙江支流 45 格', '#3A6FA8', 'thin'),
         ('势力 / 大区中心', '#2B2B27', 'dot'), ('其他地点 · 山脉', '#6D6A5E', 'smalldot'),
         ('山寨', '#4C6B3C', 'smalldot'), ('江心漩涡', '#8C6A3F', 'ring'),
         ('青茅山核心区 40×44 格', '#7C8B63', 'ellipse')]
cx3 = lx
for txt, col, kind in items:
    tw = dr.textlength(txt, font=f(15))
    if cx3 + tw + 46 > x1:
        cx3 = lx
        ly += 34
    if kind == 'line':
        dr.line([cx3, ly + 9, cx3 + 34, ly + 9], fill=col, width=8)
    elif kind == 'thin':
        dr.line([cx3, ly + 9, cx3 + 34, ly + 9], fill=col, width=4)
    elif kind == 'dot':
        dr.ellipse([cx3 + 11, ly + 3, cx3 + 25, ly + 17], fill=col)
    elif kind == 'smalldot':
        dr.ellipse([cx3 + 14, ly + 6, cx3 + 22, ly + 14], fill=col)
    elif kind == 'ring':
        dr.ellipse([cx3 + 10, ly + 2, cx3 + 26, ly + 18], outline=col, width=3)
    else:
        dr.ellipse([cx3 + 7, ly + 4, cx3 + 29, ly + 16], outline=col, width=2)
    dr.text((cx3 + 40, ly), txt, font=f(15), fill='#4A473F')
    cx3 += tw + 62
ly += 46
JUDGE = [
    ('引擎自制（非原著）', '#8C6A3F',
     '江面中心线与江宽由 360×480 实际 grid 1:1 提取（赤 6 / 碧 5 / 黄 5 / 支流 2 格），桥 50 格、渡口 7 对、浅滩 18 格；点位为引擎 xy 换算的设计坐标。'),
    ('原著明写', '#3E6B4A',
     '三江排名（赤 > 碧 > 黄）；铁家「身居南疆东北」；赤黄×「下口＝武家、右边＝商家」；翼家大本营鳞翅山「位于南疆东北角，和东海最为相近」；碧龙江源在北，原著未写终点与入海处。'),
    ('补全 / 存疑', '#9A5B3E',
     '仅黄龙江原著明写「最后流入到海」；赤龙江原文止于「直至南疆的东南端」，图中按出界域处理；碧龙江无入海处，图中只标源与出界。花果山/雷流山/紫竹山/凤凰山等沿岸小点来自整理资料（原文未出现）。'),
    ('已知偏离', '#6B5B8A',
     '赤黄最小间距 208px（约 50 格；计划值 300px 在 X 处做不到）；青茅山核心相对依据表下移约 250px（大椭圆不能穿江）。乔家/武家「与赤龙江接壤」属领土范围层，点位图不表达。'),
]
for tag, col, body in JUDGE:
    tw = dr.textlength(tag, font=f(15, True))
    dr.rounded_rectangle([lx, ly - 1, lx + tw + 16, ly + 22], 4, fill=col)
    dr.text((lx + 8, ly + 2), tag, font=f(15, True), fill='#FBFAF5')
    dr.text((lx + tw + 26, ly + 2), body, font=f(15), fill='#55524A')
    ly += 30

img.save(r'E:\压测\预览\南疆示意图_v6.png')
print('saved', img.size)