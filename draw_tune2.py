# -*- coding: utf-8 -*-
"""核对碧龙江与青茅山南缘的距离，并重画（子地点分色 + 标注）"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
meta = d['meta']
core = meta['青茅山核心区']
cr0, cc0 = core['中心']['r'], core['中心']['c']
CRX, CRY = core['半径']['rx'], core['半径']['ry']

# 碧龙江最北的行（只看青茅山附近列 60~130）
rows = [r for r in range(300) for c in range(60, 131) if g[r][c] == '碧龙江']
print('青茅山正下方 碧龙江最北行：', min(rows) if rows else '无')
print('椭圆南缘行：', cr0 + CRX)
print('白家寨下边行：', 102 + 14)
print('间距（江-椭圆）：', (min(rows) - (cr0 + CRX)) if rows else '?')

# 三寨之间是否有路连通
def flood(sr, sc, target_set):
    from collections import deque
    seen = {(sr, sc)}
    q = deque([(sr, sc)])
    BLOCK = ('寨墙', '山岩', '黄龙江', '赤龙江', '碧龙江')
    while q:
        r, c = q.popleft()
        if (r, c) in target_set:
            return True
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
            nr, nc = r+dr, c+dc
            if 0 <= nr < 300 and 0 <= nc < 400 and (nr, nc) not in seen:
                if g[nr][nc] not in BLOCK:
                    seen.add((nr, nc)); q.append((nr, nc))
    return False

regs = d['REGIONS']
gates = {v: (regs[v]['gateOuter']['r'], regs[v]['gateOuter']['c']) for v in ('熊家寨','古月寨','白家寨')}
print()
for a in gates:
    for b in gates:
        if a < b:
            print(f'{a}({gates[a]}) -> {b}: 步行连通 {flood(*gates[a], {gates[b]})}')

C = {
    '草地': (107, 142, 78), '青茅山': (58, 86, 55), '竹林': (44, 74, 58),
    '竹林深处': (34, 60, 48),
    '山岩': (90, 90, 85), '寨墙': (139, 107, 63), '寨门': (212, 175, 55),
    '路': (201, 185, 138),
    '黄龙江': (59, 110, 165), '赤龙江': (139, 74, 63), '碧龙江': (46, 139, 139),
    '江滩': (127, 212, 212), '渡口': (214, 190, 120),
}
SUB = (150, 178, 118)      # 子地点：浅苔绿
FONT = r'C:\Windows\Fonts\msyh.ttc'

def col(v):
    if v in C: return C[v]
    if v.endswith('·深处'): return (128, 156, 100)
    if v.startswith('寨') or v in ('蛊室','酒肆','学堂','演武广场','客栈','悬赏榜','商铺','家主阁'): return (120, 100, 80)
    return SUB

def load(sz): return ImageFont.truetype(FONT, sz)

def draw(path, r0, r1, c0, c1, S, title, marks, subs_mark=None):
    W, H = (c1-c0)*S, (r1-r0)*S
    img = Image.new('RGB', (W, H), (30, 30, 30)); dr = ImageDraw.Draw(img)
    for r in range(r0, r1):
        for c in range(c0, c1):
            dr.rectangle([(c-c0)*S, (r-r0)*S, (c-c0+1)*S-1, (r-r0+1)*S-1], fill=col(g[r][c]))
    dr.ellipse([(cc0-CRY-c0)*S, (cr0-CRX-r0)*S, (cc0+CRY-c0)*S, (cr0+CRX-r0)*S],
               outline=(255, 235, 120), width=max(2, S//4))
    f = load(max(13, int(S*0.95)))
    def txt(s, r, c, fill, anchor='lm'):
        x, y = (c-c0)*S, (r-r0)*S
        for dx in (-2,-1,0,1,2):
            for dy in (-2,-1,0,1,2):
                dr.text((x+dx, y+dy), s, font=f, fill=(0,0,0), anchor=anchor)
        dr.text((x, y), s, font=f, fill=fill, anchor=anchor)
    if subs_mark:
        for nm, r, c in subs_mark:
            txt(nm, r, c, (235, 245, 200))
    for nm, r, c, fill in marks:
        txt(nm, r, c, fill)
    ft = load(max(18, int(S*1.7)))
    dr.rectangle([0, 0, W, int(ft.size*1.9)], fill=(15, 15, 15))
    dr.text((12, int(ft.size*0.35)), title, font=ft, fill=(240, 230, 200))
    img.save(path); print('已出图', path, img.size)

# 24 子地点标注
subs = []
for nm, p in d['PLACES'].items():
    if p.get('类别') == '寨内建筑': continue
    if nm in ('熊家寨','古月寨','白家寨','青茅山','黄龙江','赤龙江','碧龙江'): continue
    if nm in ('江口','江湾','深水','碧口','碧湾','深潭'): continue
    subs.append((nm, p['r'], p['c']))

vlab = []
for v in ('熊家寨','古月寨','白家寨'):
    vlab.append((v, regs[v]['r0']-3, regs[v]['c0'], (255, 245, 200)))

draw(r'E:\压测\hotfix2\青茅山_新布局2.png', 52, 142, 48, 148, 12,
     '青茅山 · 三寨拉开至 16 格（全在椭圆内）· 碧龙江加宽到 4 格',
     vlab, subs_mark=[s for s in subs if 55 <= s[1] <= 140 and 50 <= s[2] <= 145])

draw(r'E:\压测\hotfix2\南疆_江宽寨距2.png', 0, 300, 0, 400, 4,
     '南疆全图 · 碧龙江 4 格宽 / 三寨拉开 16 格',
     vlab + [('黄龙江', 100, 62, (180, 220, 255)),
             ('赤龙江', 200, 240, (255, 190, 180)),
             ('碧龙江', 140, 300, (170, 240, 240))],
     subs_mark=[(nm, r, c) for nm, r, c in subs if nm in ('江口','江湾','深水','碧口','碧湾','深潭')])