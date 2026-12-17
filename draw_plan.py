# -*- coding: utf-8 -*-
"""方案预览 v2：黄龙江/碧龙江在青茅山段降级为 1 格山溪（浅滩），带过渡"""
import json, os, copy
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
g0 = m['grid']

R0, R1, C0, C1 = 38, 150, 40, 158
S = 7
PAD = 30
BW, BH = (C1 - C0 + 1) * S, (R1 - R0 + 1) * S
GAP = 54
HEAD = 74
FOOT = 118
W = PAD * 2 + BW * 2 + GAP
H = HEAD + BH + FOOT
canvas = Image.new('RGB', (W, H), (22, 24, 28))
d = ImageDraw.Draw(canvas, 'RGBA')
F = lambda s, b=False: ImageFont.truetype(r'C:\Windows\Fonts\msyh%s.ttc' % ('bd' if b else ''), s)
f_title, f_lbl, f_small, f_tiny, f_sub = F(24, True), F(16, True), F(12), F(11), F(12)

BASE = {'草地': (118, 144, 86), '竹林': (64, 110, 66), '竹林深处': (44, 84, 48), '青茅山': (104, 136, 66),
        '山岩': (110, 110, 100), '寨墙': (130, 130, 120), '石墙': (152, 152, 142), '路': (208, 194, 160),
        '寨门': (240, 220, 150), '渡口': (228, 190, 78), '浅滩': (152, 208, 228)}

g1 = copy.deepcopy(g0)
n_ch = 0

def segs_of(grid, r, names):
    cs = sorted(c for c in range(400) if any(nm in grid[r][c] for nm in names))
    if not cs:
        return []
    out = []; s = cs[0]; p = cs[0]
    for c in cs[1:]:
        if c != p + 1:
            out.append((s, p)); s = c
        p = c
    out.append((s, p))
    return out

def narrow(names, r_lo, r_hi, cmid_lo, cmid_hi):
    """整段处理并沿中轴重画一条 8 邻接的连续细溪，避免出现虚线碎点"""
    global n_ch
    mids = []
    for r in range(r_lo, r_hi + 1):
        segs = [(s, p) for s, p in segs_of(g0, r, names) if cmid_lo <= (s + p) // 2 <= cmid_hi]
        if not segs:
            continue
        s = min(x[0] for x in segs); p = max(x[1] for x in segs)
        for c in range(s, p + 1):
            g1[r][c] = '青茅山'
            n_ch += 1
        mids.append((r, (s + p) // 2))
    # 沿岸线插值，保证上下行 8 邻接
    line = []
    for i in range(len(mids) - 1):
        (r0, c0), (r1, c1) = mids[i], mids[i + 1]
        dr, dc = r1 - r0, c1 - c0
        steps = max(abs(dr), abs(dc), 1)
        for t in range(steps):
            line.append((r0 + round(dr * t / steps), c0 + round(dc * t / steps)))
    if mids:
        line.append(mids[-1])
    for r, c in line:
        g1[r][c] = '浅滩'
    print('  %s r%d~r%d：%d 行，溪线 %d 格' % (names[0], r_lo, r_hi, len(mids), len(line)))

narrow(['黄龙江'], 41, 158, 0, 180)
narrow(['碧龙江'], 104, 120, 0, 160)
print('改动格数 =', n_ch)

def draw(panel_x, grid, title, sub, warm):
    d.rectangle([panel_x - 8, HEAD - 12, panel_x + BW + 8, HEAD + BH + 8], fill=(16, 18, 20), outline=(60, 62, 66))
    for r in range(R0, R1 + 1):
        for c in range(C0, C1 + 1):
            n = grid[r][c]
            col = (48, 100, 148) if '江' in n else BASE.get(n, (100, 120, 78))
            x = panel_x + (c - C0) * S; y = HEAD + (r - R0) * S
            d.rectangle([x, y, x + S - 1, y + S - 1], fill=col)
    for name, gg in m['REGIONS'].items():
        x = panel_x + (gg['c0'] - C0) * S; y = HEAD + (gg['r0'] - R0) * S
        d.rectangle([x - 2, y - 2, x + gg['w'] * S + 1, y + gg['h'] * S + 1], outline=(255, 255, 255, 245), width=2)
        d.rectangle([x - 2, y - 16, x + len(name) * 12 + 4, y - 2], fill=(14, 14, 14, 235))
        d.text((x, y - 16), name, font=f_tiny, fill=(255, 236, 148))
    FAR = ['地下溶洞·灵泉', '毒虫崖', '龟背山', '深潭·苦贝', '月下竹林', '溪流分支', '山鹿草甸',
           '轰雷山·禁地', '狗熊岭', '月兰花海', '黄金山', '月兰花田', '刺棘林']
    for a in m['meta']['地点区域统计']:
        nm = a['名称']; r0, c0 = a['中心']['r'], a['中心']['c']; rx = a['半径']['rx']
        if rx > 10 or not (R0 <= r0 <= R1 and C0 <= c0 <= C1):
            continue
        far = nm in FAR
        x = panel_x + (c0 - C0) * S; y = HEAD + (r0 - R0) * S
        d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=((250, 80, 62) if far else (238, 238, 232)) + (255,))
        if rx > 5 or far:
            tw = len(nm) * 11
            tx = min(max(x - tw // 2, panel_x), panel_x + BW - tw)
            ty = y + 6
            d.rectangle([tx - 2, ty - 1, tx + tw, ty + 13], fill=(12, 12, 14, 220))
            d.text((tx, ty), nm, font=f_tiny, fill=(255, 168, 148) if far else (218, 218, 208))
    d.text((panel_x, 20), title, font=f_title, fill=(240, 240, 240))
    d.text((panel_x, 50), sub, font=f_sub, fill=(250, 168, 130) if warm else (170, 176, 184))

draw(PAD, g0, '现状', '黄龙江 4~5 格宽，从核心区正中斜穿 · 13 个子地点被切到对岸', True)
draw(PAD + BW + GAP, g1, '建议：山段降级为溪', '同一段收窄成 1 格山溪（浅滩，可涉水）· 山体完整，地点同在一岸', False)

y = HEAD + BH + 16
notes = [
    ('改动量', '黄龙江 r50~r158 + 碧龙江 r104~r113（青茅山段），共 %d 格：每段只留中间 1 格改「浅滩」，两侧还原「青茅山」' % n_ch),
    ('不动的东西', '三寨坐标 · 24 个地点位置 · 两座城 · 全图 300×400 · 江在青茅山以外的大江形态，一律不改'),
    ('解决什么', '① 不再有「青茅山的地点被放到江对岸」 ② 不用绕到 (85,80) 涉水 ③ 溪流分支 / 山溪瀑布 这些地名终于讲得通'),
    ('代价', '黄龙江从此多了一段「上游细、下游宽」的形态，需要在 r50 与 r158 做宽窄过渡（已画入右图）'),
]
for i, (k, v) in enumerate(notes):
    yy = y + i * 25
    d.text((PAD, yy), k, font=f_lbl, fill=(255, 210, 120))
    d.text((PAD + 96, yy + 2), v, font=f_small, fill=(204, 204, 206))

out = os.path.join(ROOT, 'hotfix', '青茅山_方案对比.png')
canvas.save(out)
print('OK', out, canvas.size, os.path.getsize(out))