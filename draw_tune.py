# -*- coding: utf-8 -*-
"""出图：青茅山局部放大 + 全图"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
meta = d['meta']
core = meta['青茅山核心区']
cr0, cc0 = core['中心']['r'], core['中心']['c']
CRX, CRY = core['半径']['rx'], core['半径']['ry']

C = {
    '草地': (107, 142, 78), '青茅山': (61, 90, 58), '竹林': (47, 79, 63),
    '山岩': (90, 90, 85), '寨墙': (139, 107, 63), '寨门': (212, 175, 55),
    '路': (201, 185, 138),
    '黄龙江': (59, 110, 165), '赤龙江': (139, 74, 63), '碧龙江': (46, 139, 139),
    '江滩': (127, 212, 212), '渡口': (214, 190, 120), '浅滩': (150, 200, 210),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'

def col(v):
    if v in C: return C[v]
    if v in ('寨内建筑',): return (120, 100, 80)
    return (150, 140, 120)   # 各种大区/山名 → 土黄

def load(sz):
    return ImageFont.truetype(FONT, sz)

def draw_region(path, r0, r1, c0, c1, S, title, labels, ellipse=True, node_labels=None):
    W, H = (c1-c0)*S, (r1-r0)*S
    img = Image.new('RGB', (W, H), (30, 30, 30))
    dr = ImageDraw.Draw(img)
    for r in range(r0, r1):
        for c in range(c0, c1):
            v = g[r][c]
            dr.rectangle([(c-c0)*S, (r-r0)*S, (c-c0+1)*S-1, (r-r0+1)*S-1], fill=col(v))
    # 椭圆
    if ellipse:
        box = [(cc0-CRY-c0)*S, (cr0-CRX-r0)*S, (cc0+CRY-c0)*S, (cr0+CRX-r0)*S]
        dr.ellipse(box, outline=(255, 235, 120), width=max(2, S//4))
    f = load(max(14, S*1.1))
    fo = load(max(14, S*1.1))
    for txt, r, c in labels:
        cl = (255, 245, 200)
        x, y = (c-c0)*S, (r-r0)*S
        for dx in (-2, -1, 0, 1, 2):
            for dy in (-2, -1, 0, 1, 2):
                dr.text((x+dx, y+dy), txt, font=f, fill=(0, 0, 0))
        dr.text((x, y), txt, font=f, fill=cl)
    if node_labels:
        for nm, r, c in node_labels:
            x, y = (c-c0)*S, (r-r0)*S
            dr.ellipse([x-S*1.5, y-S*1.5, x+S*1.5, y+S*1.5], fill=(255, 120, 200))
            for dx in (-2, -1, 0, 1, 2):
                for dy in (-2, -1, 0, 1, 2):
                    dr.text((x+S*2+dx, y-S+dy), nm, font=f, fill=(0, 0, 0))
            dr.text((x+S*2, y-S), nm, font=f, fill=(255, 230, 250))
    ft = load(max(20, S*1.8))
    dr.rectangle([0, 0, W, int(ft.size*1.9)], fill=(15, 15, 15))
    dr.text((12, int(ft.size*0.35)), title, font=ft, fill=(240, 230, 200))
    img.save(path)
    print('已出图', path, img.size)

regs = d['REGIONS']
vlab = []
for v in ('熊家寨', '古月寨', '白家寨'):
    R0, C0 = regs[v]['r0'], regs[v]['c0']
    vlab.append((v, R0-2, C0))

# ── 局部：青茅山 ──
draw_region(r'E:\压测\hotfix2\青茅山_新布局.png',
            52, 140, 48, 145, 11,
            '青茅山 · 三寨拉开（寨墙空隙 16 格，全在椭圆内）· 碧龙江 4 格宽',
            vlab)

# ── 全图 ──
nodes = [(nm, d['PLACES'][nm]['r'], d['PLACES'][nm]['c'])
         for nm in ('江口', '江湾', '深水', '碧口', '碧湾', '深潭')]
draw_region(r'E:\压测\hotfix2\南疆_江宽寨距.png',
            0, 300, 0, 400, 4,
            '南疆全图 · 碧龙江加宽至 4 格 + 三寨拉开 16 格',
            vlab, node_labels=nodes)