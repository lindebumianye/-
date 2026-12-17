# -*- coding: utf-8 -*-
"""青茅山核心区放大图：三寨 + 寨门 + 寨内关键建筑 + 周边子地点"""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
grid = m['grid']
R, C = len(grid), len(grid[0])

R0, R1, C0, C1 = 52, 122, 52, 148     # 裁切范围
S = 13                                # 每格像素
PAD_L, PAD_T = 40, 96
PAD_R, PAD_B = 300, 60
GW, GH = (C1 - C0 + 1) * S, (R1 - R0 + 1) * S
W, H = GW + PAD_L + PAD_R, GH + PAD_T + PAD_B

def color_of(n):
    if '黄龙江' in n or '赤龙江' in n or '碧龙江' in n: return (63, 127, 176)
    if n == '浅滩': return (142, 197, 220)
    if n == '渡口': return (207, 167, 106)
    if n == '路': return (216, 201, 163)
    if n == '草地': return (134, 168, 90)
    if n == '寨墙': return (128, 128, 120)
    if n == '寨门': return (245, 205, 90)
    if n == '石墙': return (160, 159, 150)
    if n == '山岩': return (119, 119, 110)
    if n == '竹林': return (63, 122, 63)
    if n == '竹林深处': return (42, 90, 46)
    if n == '青茅山': return (111, 145, 66)
    deep = '深处' in n
    if '潭' in n or '溪' in n or '泉' in n or '瀑布' in n or '滩' in n:
        return (86, 140, 168) if deep else (110, 168, 192)
    if '林' in n: return (44, 84, 48) if deep else (70, 118, 66)
    if any(k in n for k in ('城', '寨', '家', '肆', '阁', '堂', '栈', '商铺', '蛊室', '广场', '榜', '坊', '场', '行商', '蜂箱', '鳞盘')):
        return (188, 138, 96)
    if any(k in n for k in ('山', '岭', '峰', '坡', '崖', '顶', '原', '草甸', '林', '领地', '花', '泉')):
        return (66, 96, 58) if deep else (98, 128, 76)
    return (120, 152, 92) if not deep else (72, 96, 60)

canvas = Image.new('RGB', (W, H), (22, 24, 28))
d = ImageDraw.Draw(canvas, 'RGBA')

# 底图
for r in range(R0, R1 + 1):
    for c in range(C0, C1 + 1):
        x = PAD_L + (c - C0) * S; y = PAD_T + (r - R0) * S
        d.rectangle([x, y, x + S - 1, y + S - 1], fill=color_of(grid[r][c]))

F = lambda s, b=False: ImageFont.truetype(r'C:\Windows\Fonts\msyh%s.ttc' % ('bd' if b else ''), s)
f_title, f_mid, f_small, f_tiny = F(28, True), F(15, True), F(13), F(11)

def xy(r, c): return (PAD_L + (c - C0) * S, PAD_T + (r - R0) * S)

# 网格坐标轴（每 10 格一条）
for c in range(C0, C1 + 1):
    if c % 10 == 0:
        x = PAD_L + (c - C0) * S
        d.line([x, PAD_T, x, PAD_T + GH], fill=(255, 255, 255, 28))
        d.text((x + 2, PAD_T + GH + 6), 'c%d' % c, font=f_tiny, fill=(150, 156, 162))
for r in range(R0, R1 + 1):
    if r % 10 == 0:
        y = PAD_T + (r - R0) * S
        d.line([PAD_L, y, PAD_L + GW, y], fill=(255, 255, 255, 28))
        d.text((PAD_L - 34, y + 3), 'r%d' % r, font=f_tiny, fill=(150, 156, 162))

# 三寨框 + 寨门 + 关键建筑
BUILD = ('演武广场', '商铺', '蛊室', '酒肆', '学堂', '客栈', '悬赏榜', '家主阁')
BUILD_SUB = ('醉肆', '花酒行商', '熊家酒场', '熊家聚材坊', '白家聚材坊', '东坡蜂箱',
             '东坡养鱼鳞盘')
REGCOL = {'熊家寨': (255, 120, 120), '古月寨': (140, 200, 255), '白家寨': (255, 215, 120)}

for name, Rg in m['REGIONS'].items():
    col = REGCOL[name]
    x0, y0 = xy(Rg['r0'], Rg['c0'])
    x1, y1 = xy(Rg['r0'] + Rg['h'] - 1, Rg['c0'] + Rg['w'] - 1)
    d.rectangle([x0 - 2, y0 - 2, x1 + S + 1, y1 + S + 1], outline=col + (255,), width=3)
    d.text((x0, y0 - 26), name, font=f_mid, fill=col)
    # 寨门
    gr, gc = Rg['gate']['r'], Rg['gate']['c']
    gx, gy = xy(gr, gc)
    d.rectangle([gx, gy, gx + S - 1, gy + S - 1], outline=(255, 255, 255), width=2)
    d.text((gx + S + 4, gy - 2), '寨门', font=f_tiny, fill=(255, 255, 255))
    # 出生点
    br, bc = Rg['birth']['r'], Rg['birth']['c']
    bx, by = xy(br, bc)
    d.ellipse([bx + 3, by + 3, bx + S - 4, by + S - 4], outline=(255, 255, 255), width=2)
    # 建筑
    hits, subs = [], []
    for r in range(Rg['r0'], Rg['r0'] + Rg['h']):
        for c in range(Rg['c0'], Rg['c0'] + Rg['w']):
            t = grid[r][c]
            if t in BUILD: hits.append((t, r, c))
            elif t in BUILD_SUB: subs.append((t, r, c))
    for (t, r, c) in hits + subs:
        hx, hy = xy(r, c)
        fill = (255, 255, 255, 235) if t in BUILD else (255, 200, 120, 235)
        d.ellipse([hx + 1, hy + 1, hx + S - 2, hy + S - 2], fill=fill, outline=(190, 60, 60), width=2)
    # 名称：分两行
    labels = [t for t, _, _ in hits]
    for i, t in enumerate(labels[:4]):
        d.text((x0 + i * 44, y1 + S + 8), t, font=f_tiny, fill=(255, 255, 255))
    for i, t in enumerate(labels[4:]):
        d.text((x0 + i * 44, y1 + S + 24), t, font=f_tiny, fill=(255, 255, 255))

# 核心区椭圆
qr = m['meta']['青茅山核心区']
cr, cc, rx, ry = qr['中心']['r'], qr['中心']['c'], qr['半径']['rx'], qr['半径']['ry']
d.ellipse([PAD_L + (cc - rx - C0) * S, PAD_T + (cr - ry - R0) * S,
           PAD_L + (cc + rx - C0) * S, PAD_T + (cr + ry - R0) * S],
          outline=(255, 210, 90, 220), width=3)

# 周边子地点名
subs = [a for a in m['meta']['地点区域统计'] if a['半径']['rx'] < 10 and
        abs(a['中心']['r'] - cr) < 70 and abs(a['中心']['c'] - cc) < 70]
for a in subs:
    r0, c0 = a['中心']['r'], a['中心']['c']
    x, y = xy(r0, c0)
    nm = a['名称']
    d.rectangle([x - len(nm) * 6 - 3, y - 8, x + len(nm) * 6 + 3, y + 8], fill=(16, 16, 16, 175))
    d.text((x - len(nm) * 6, y - 7), nm, font=f_tiny, fill=(226, 220, 190))

# 标题
d.text((PAD_L, 24), '青茅山核心区 · 三寨布局（每格 %d 像素）' % S, font=f_title, fill=(240, 240, 240))
d.text((PAD_L, 62), '裁切 r%d..r%d / c%d..c%d   ·   熊家寨 (r65 c94)   古月寨 (r65 c113)   白家寨 (r85 c103)   三寨间距 6 格，呈品字'
       % (R0, R1, C0, C1), font=f_small, fill=(168, 174, 182))

# 右侧图例
lx = PAD_L + GW + 22; ly = PAD_T
d.text((lx, ly - 24), '三寨对照', font=f_mid, fill=(232, 232, 232))
rows = [
    ('熊家寨', '力道 / 奴道', '熊力蛊'),
    ('古月寨', '月道 / 光道', '月光蛊'),
    ('白家寨', '冰道 / 水道', '溪流蛊'),
]
yy = ly + 4
for nm, liupai, ben in rows:
    d.rectangle([lx, yy, lx + 14, yy + 14], fill=REGCOL[nm])
    d.text((lx + 22, yy - 1), nm, font=f_small, fill=(240, 240, 240))
    d.text((lx + 22, yy + 18), liupai, font=f_small, fill=(180, 186, 192))
    d.text((lx + 22, yy + 36), '本命：' + ben, font=f_tiny, fill=(150, 156, 162))
    yy += 64

yy += 16
d.text((lx, yy), '寨内建筑（白点）', font=f_mid, fill=(232, 232, 232)); yy += 24
for t in ['家主阁', '商铺', '演武广场', '蛊室', '酒肆', '学堂', '客栈', '悬赏榜']:
    d.ellipse([lx + 3, yy + 3, lx + 15, yy + 15], fill=(255, 255, 255, 235), outline=(200, 60, 60), width=2)
    d.text((lx + 22, yy), t, font=f_small, fill=(214, 218, 222)); yy += 22

yy += 14
d.text((lx, yy), '结构说明', font=f_mid, fill=(232, 232, 232)); yy += 24
for line in ['外圈 13×14：寨墙一圈，正上方 1 格寨门',
             '内城 9×10：住宅与功能建筑，横向 1 格路',
             '出生点：寨门内侧 1 格（白圈标出）',
             '寨下 4 行：后排建筑群（无通路）',
             '寨外竹林环绕，出寨即遇怪区',
             '橙点＝各寨独有建筑（酒场/聚材坊/蜂箱等）']:
    d.text((lx, yy), line, font=f_tiny, fill=(178, 184, 190)); yy += 19

out = os.path.join(ROOT, 'hotfix', '大地图_三寨放大.png')
canvas.save(out)
print('OK', out, canvas.size, os.path.getsize(out))