# -*- coding: utf-8 -*-
"""两个方案的示意图：基于真实地形模拟效果"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

m = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))
G = m['grid']; R, C = len(G), len(G[0])
places = m['PLACES']
core = m['meta']['青茅山核心区']
CR0, CC0, RX, RY = core['中心']['r'], core['中心']['c'], core['半径']['rx'], core['半径']['ry']
RIVER = set(m['meta']['大江']['名称'])

COL = {
 '草地': (168, 186, 132), '竹林': (110, 148, 96), '竹林深处': (66, 102, 66),
 '山岩': (148, 146, 140), '寨墙': (132, 92, 64), '路': (208, 190, 142),
 '寨门': (200, 74, 56), '渡口': (226, 200, 98), '浅滩': (218, 204, 168),
 '黄龙江': (72, 130, 198), '赤龙江': (198, 110, 84), '碧龙江': (86, 174, 160),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

def color_of(g, r, c):
    t = g[r][c]
    if t in COL: return COL[t]
    if t == '青茅山': return (206, 216, 158)
    if t in places: return (232, 168, 96) if places[t].get('区域', {}).get('类型') == '青茅山子地点' else (178, 152, 216)
    return (152, 150, 146)

def inside(r, c, cr0, cc0, rx, ry):
    return ((r-cr0)/rx)**2 + ((c-cc0)/ry)**2 <= 1.0

DR, DC = -30, 38
def move_mountain(g):
    dr, dc = DR, DC
    out = [row[:] for row in g]
    tiles = []
    for r in range(CR0-RX-2, CR0+RX+3):
        for c in range(CC0-RY-2, CC0+RY+3):
            if not (0 <= r < R and 0 <= c < C): continue
            if not inside(r, c, CR0, CC0, RX, RY): continue
            t = g[r][c]
            if t in RIVER or t in ('渡口', '浅滩', '草地'): continue
            tiles.append((r+dr, c+dc, t))
            out[r][c] = '草地'
    for nr, nc, t in tiles:
        if 0 <= nr < R and 0 <= nc < C and out[nr][nc] not in RIVER:
            out[nr][nc] = t
    return out

def reroute_river(g):
    out = [row[:] for row in g]
    for r in range(48, 145):
        for c in range(35, 125):
            if out[r][c] == '黄龙江': out[r][c] = '草地'
    pts = [(54, 66), (64, 57), (76, 51), (90, 48), (104, 50), (116, 56),
           (126, 65), (134, 78), (141, 96), (146, 118)]
    for i in range(len(pts)-1):
        r0, c0 = pts[i]; r1, c1 = pts[i+1]
        n = max(2, int(max(abs(r1-r0), abs(c1-c0))*3))
        for k in range(n+1):
            rr = r0 + (r1-r0)*k/n; cc = c0 + (c1-c0)*k/n
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if dy*dy + dx*dx > 6: continue
                    y, x = int(rr+dy), int(cc+dx)
                    if 0 <= y < R and 0 <= x < C:
                        out[y][x] = '黄龙江'
    return out

R0, R1, C0, C1 = 18, 172, 18, 214
S = 7
W, H = (C1-C0)*S, (R1-R0)*S

def panel(g, title, sub, note, ghost=None):
    HDR = 96
    img = Image.new('RGB', (W, H+HDR), (20, 19, 17))
    px = img.load()
    for r in range(R0, R1):
        for c in range(C0, C1):
            col = color_of(g, r, c)
            for y in range((r-R0)*S+HDR, (r-R0)*S+HDR+S):
                for x in range((c-C0)*S, (c-C0)*S+S):
                    px[x, y] = col
    d = ImageDraw.Draw(img)
    if ghost:
        gr0, gc0 = ghost
        d.ellipse([(gc0-RY-C0)*S, (gr0-RX-R0)*S+HDR, (gc0+RY-C0)*S, (gr0+RX-R0)*S+HDR],
                  outline=(150, 146, 138), width=2)
        d.text(((gc0-C0)*S-30, (gr0-RX-R0)*S+HDR-22), '原地（已空出）', font=F(13),
               fill=(176, 172, 164), stroke_width=3, stroke_fill=(18, 16, 14))
        cr0, cc0 = gr0 + DR, gc0 + DC
    else:
        cr0, cc0 = CR0, CC0
    d.ellipse([(cc0-RY-C0)*S, (cr0-RX-R0)*S+HDR, (cc0+RY-C0)*S, (cr0+RX-R0)*S+HDR],
              outline=(250, 214, 60), width=3)
    for k, v in m['REGIONS'].items():
        d.text(((v['c0']+6-C0)*S, (v['r0']+5-R0)*S+HDR), k, font=F(13),
               fill=(255, 255, 255), stroke_width=3, stroke_fill=(18, 16, 14))
    d.text((16, 12), title, font=F(26), fill=(255, 228, 150))
    d.text((16, 50), sub, font=F(15), fill=(200, 196, 188))
    d.text((16, H+HDR-34), note, font=F(15), fill=(255, 236, 170))
    return img

base = panel(G, '现状', '黄龙江从青茅山正中穿过，24 个子地点有 13 个被切到对岸', '')
p1 = panel(move_mountain(G), '方案1：整座山搬到江东岸',
           '山体 + 3 寨 + 24 子地点整体平移（+38 列 / −30 行）',
           '代价：顶开 60 片南疆大区（商家城要挪 52 格、柴家·人烟山要挪 86 格）',
           ghost=(CR0, CC0))
p2 = panel(reroute_river(G), '方案2：只把江往西推开',
           '山纹丝不动，黄龙江在青茅山段向西改道 8~12 格，沿山脚流过',
           '代价：江会擦过人烟山脉东缘（c44 附近），三寨 / 大区 / 出生点全部不动')

def join(a, b, out, cap):
    HDR = 92
    img = Image.new('RGB', (a.width + b.width + 24, a.height + HDR + 40), (15, 14, 12))
    img.paste(a, (0, HDR)); img.paste(b, (a.width + 24, HDR))
    d = ImageDraw.Draw(img)
    d.text((16, 18), cap, font=F(30), fill=(255, 232, 160))
    d.text((16, 58), '基于真实地形数据模拟，未写入工程', font=F(15), fill=(176, 172, 164))
    img.save(out)
    print(out, img.size)

join(base, p1, r'E:\压测\hotfix2\方案1_搬山.png', '方案 1：整座青茅山搬到黄龙江东岸')
join(base, p2, r'E:\压测\hotfix2\方案2_改江.png', '方案 2：山不动，黄龙江向西改道贴山脚')
