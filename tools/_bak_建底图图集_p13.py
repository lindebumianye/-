# -*- coding: utf-8 -*-
"""建底图图集 v0.5.0（第 8 批：全套地形分层）
扁平文件名，全部放 client.html 同级（APK 里是 assets 根）：
  grass_tile.png      64×64   可无缝平铺的草地（整屏 pattern）
  pat_terrain.png     8×64×64 地表材质条：0草 1水 2竹 3岩 4山体 5夯土 6石地 7暗土
  edge_wang16.png     4×4×64  材质边缘羽化（黑色 alpha，掩码同路；只在内侧衰减）
  wall_wang16.png     4×8×128×68 墙体 Wang（行 0~3 城墙带垛口 / 行 4~7 山野石墙无垛口）
  road_wang16.png     4×5×128×68 道路 Wang 0~15 + 16 横木桥 / 17 竖木桥
  road_wang16.json    图集元数据
掩码约定：Bit0=北(1) Bit1=东(2) Bit2=南(4) Bit3=西(8)，1=该方向邻居同类。
用法：py -3 -X utf8 tools\\建底图图集.py [--out 输出目录]
"""
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw

CELL_W, CELL_H = 128, 68
COLS, ROWS = 4, 5                 # 第 5 行放木桥
HW = 21                            # 路面/墙体半宽

ROAD = (96, 99, 96, 255)          # 石板路底：中性灰，和石地/夯土拉开但不偏黄
ROAD_HI = (104, 107, 103, 255)     # 亮石板块
ROAD_LO = (88, 91, 89, 255)        # 暗石板块
JOINT = (70, 73, 71, 255)          # 石板缝
CURB = (112, 115, 108, 255)        # 路缘石
STONE = (128, 122, 108, 255)

WOOD = (108, 86, 62, 255)
WOOD_DARK = (78, 60, 44, 255)
WOOD_RAIL = (140, 116, 88, 255)

GRASS_TOP = (74, 107, 71)
GRASS_HI = (96, 132, 84)
GRASS_LO = (52, 80, 52)

# 材质表：下标 == engine 的 surface 码（0..11）。单块 256×256，
# 15 列视口约 551px，最多重复两次 —— 64px 版本铺 36.7px 的格子会出莫尔棋盘。
MAT_SIZE = 256
MAT_COLS, MAT_ROWS = 4, 4
SURF = [
    ("草", (74, 107, 71), (96, 132, 84), (52, 80, 52)),
    ("水", (47, 90, 99), (66, 118, 126), (34, 68, 78)),
    ("竹", (46, 66, 44), (60, 86, 56), (30, 48, 32)),
    ("岩", (90, 90, 86), (116, 116, 110), (64, 64, 62)),
    ("山体", (74, 78, 82), (96, 101, 106), (52, 56, 60)),
    ("夯土", (92, 85, 74), (110, 102, 90), (70, 65, 58)),
    ("石地", (96, 99, 97), (118, 121, 118), (74, 77, 76)),
    ("暗土", (56, 48, 54), (76, 64, 70), (38, 32, 38)),
    ("墙", (116, 110, 98), (140, 134, 118), (86, 80, 70)),
    ("竹深", (26, 40, 26), (36, 54, 34), (16, 28, 18)),
    ("花", (80, 104, 70), (98, 122, 84), (62, 86, 60)),
    ("林", (50, 64, 42), (62, 76, 50), (38, 50, 34)),
    ("花深", (58, 80, 52), (70, 96, 62), (44, 66, 44)),
    ("林深", (36, 48, 30), (46, 60, 38), (24, 34, 22)),
    ("青山", (58, 76, 54), (74, 94, 66), (42, 58, 42)),
    ("木地", (86, 66, 48), (104, 80, 56), (64, 50, 36)),
]


def _lerp(a, b, u):
    return tuple(int(a[i] + (b[i] - a[i]) * u) for i in range(3))


def _noise_tile(size, top, hi, lo, k1=(1, 1), k2=(2, 3), k3=(5, 2)):
    """整数周期正弦叠加 → 天然无缝；再按三级配色插值。
    行列因子分离（sin 只算 6*size 次），256×256 单块 ~0.2s。"""
    ks = (((k1, 0.55, 0.0), (k2, 0.30, 1.1), (k3, 0.15, 2.3)))
    cols, rows = [], []
    for (kx, ky), amp, ph in ks:
        cols.append([amp * math.sin(2 * math.pi * kx * x / size + ph) for x in range(size)])
        rows.append([math.sin(2 * math.pi * ky * y / size + ph * 1.7) for y in range(size)])
    lut = [_lerp(lo, top, i / 64.0) if i < 64 else _lerp(top, hi, (i - 64) / 64.0)
           for i in range(129)]
    img = Image.new("RGB", (size, size))
    px = img.load()
    c0, c1, c2 = cols
    for y in range(size):
        r0, r1, r2 = rows[0][y], rows[1][y], rows[2][y]
        for x in range(size):
            n = c0[x] * r0 + c1[x] * r1 + c2[x] * r2
            t = 0.5 + n * 0.5
            idx = 0 if t <= 0 else (128 if t >= 1 else int(t * 128))
            px[x, y] = lut[idx]
    return img


def _leaf(d, cx, cy, ang, ln, wd, col):
    """一片竹叶/树叶：沿 ang 方向的梭形。"""
    ca, sa = math.cos(ang), math.sin(ang)
    pts = []
    for side in (1, -1):
        rng = (0.0, 0.12, 0.3, 0.5, 0.72, 0.88, 1.0)
        if side < 0:
            rng = rng[::-1]
        for u in rng:
            half = wd * math.sin(math.pi * min(1.0, u * 1.05)) * 0.5
            pts.append((cx + ca * ln * u - sa * half * side,
                        cy + sa * ln * u + ca * half * side))
    d.polygon(pts, fill=col)


def _offsets(size):
    return (-size, 0, size)


def _mat_grass(size, rnd, top=GRASS_TOP, hi=GRASS_HI, lo=GRASS_LO, k1=(3, 2), k2=(6, 4), k3=(11, 9)):
    img = _noise_tile(size, top, hi, lo, k1, k2, k3)
    d = ImageDraw.Draw(img)
    mid = _lerp(lo, hi, 0.62)                              # 草叶只用中间调，避免出现一排排亮点
    for _ in range(size * size // 60):
        x, y = rnd.randrange(size), rnd.randrange(size)
        c = mid if rnd.random() < 0.7 else _lerp(lo, top, 0.75)
        dx = 1 if rnd.random() < 0.5 else -1
        h = rnd.randint(3, 6)
        d.line([x, y, x + dx, y - h], fill=c, width=1)
    for _ in range(size * size // 320):                    # 零星暗点，压掉规则感
        x, y = rnd.randrange(size), rnd.randrange(size)
        d.point([x, y], fill=_lerp(lo, top, 0.3))
    return img


def _mat_water(size, rnd):
    img = _noise_tile(size, (50, 72, 80), (57, 80, 88), (43, 64, 72), k1=(2, 2), k2=(4, 3), k3=(7, 5))
    d = ImageDraw.Draw(img)
    for _ in range(90):                                    # 波纹：横向短弧，明暗成对
        x, y = rnd.randrange(size), rnd.randrange(size)
        ln = rnd.randint(9, 26)
        hi = (70, 94, 102) if rnd.random() < 0.65 else (56, 78, 88)
        lo = (40, 60, 68)
        for ox in (-size, 0, size):
            d.arc([x + ox, y - 3, x + ox + ln, y + 3], 205, 335, fill=hi, width=1)
            d.arc([x + ox, y + 3, x + ox + ln, y + 9], 205, 335, fill=lo, width=1)
    return img


def _bamboo_pole(d, x, y0, w, hi, lo, node, leaf_a, leaf_b, rnd, size, gate=17):
    drift = rnd.randint(-2, 2)                             # 微斜，破掉绝对竖直的壁纸感
    d.polygon([(x, y0), (x + w, y0), (x + w + drift, y0 + size), (x + drift, y0 + size)], fill=hi)
    d.line([(x, y0), (x + drift, y0 + size)], fill=lo, width=1)
    d.line([(x + w, y0), (x + w + drift, y0 + size)], fill=lo, width=1)
    yy = y0 + rnd.randint(1, 9)
    while yy < y0 + size:
        d.line([(x + drift * (yy - y0) // size, yy),
                (x + w + drift * (yy - y0) // size, yy)], fill=node, width=1)
        side = 1 if rnd.random() < 0.5 else -1                 # 一侧抽枝，另一侧留白，避免左右对称
        bx = x + (w if side > 0 else 0) + drift * (yy - y0) // size
        tw = rnd.randint(4, 9)                                 # 竹枝
        d.line([(bx, yy), (bx + side * tw, yy - rnd.randint(1, 4))], fill=node, width=1)
        for _k in range(rnd.randint(3, 6)):                     # 枝端叶簇：一次抽出 3~6 片
            ang = (side * 0.85) + rnd.uniform(-0.7, 0.7)
            _leaf(d, bx + side * tw * rnd.uniform(0.4, 1.0), yy + rnd.randint(-4, 4),
                  ang, rnd.randint(9, 17), rnd.randint(2, 4),
                  leaf_a if rnd.random() < 0.55 else leaf_b)
        yy += rnd.randint(gate - 3, gate + 4)


def _bamboo_spray(d, cx, cy, rnd, leaf_a, leaf_b, leaf_c, size, n=4):
    """一簇竹叶：从一点扇形抽出，方向和长短都散开 —— 远看是一片叶冠。"""
    base = rnd.uniform(-math.pi, math.pi)
    for _k in range(n):
        ang = base + rnd.uniform(-1.1, 1.1)
        _leaf(d, cx + rnd.randint(-2, 2), cy + rnd.randint(-2, 2),
              ang, rnd.randint(9, 18), rnd.randint(2, 4),
              leaf_a if rnd.random() < 0.45 else (leaf_b if rnd.random() < 0.6 else leaf_c))


def _mat_bamboo(size, rnd, dark=False):
    """竹林：竖向竹竿贯穿上下（跨格连续）+ 竹节抽枝 + 大量叶簇。
    1 格≈37px＝整幅的 1/7。竿距 13~16px 才像一丛；叶簇铺满才有"一片竹林"的冠层感，
    只画竿不画叶会变成竖条纹栅栏。深处更暗、竿更多、叶更密。"""
    if dark:
        img = _noise_tile(size, (32, 46, 32), (44, 60, 42), (20, 32, 22), k1=(3, 2), k2=(6, 5), k3=(10, 8))
        pole_hi, pole_lo, node = (100, 122, 76), (66, 88, 52), (40, 56, 34)
        leaf_a, leaf_b, leaf_c = (78, 104, 58), (58, 82, 46), (42, 62, 36)
        n_pole, n_spray, gate = 22, 205, 15
    else:
        img = _noise_tile(size, (40, 58, 40), (54, 76, 50), (26, 40, 28), k1=(3, 2), k2=(6, 5), k3=(10, 8))
        pole_hi, pole_lo, node = (126, 152, 98), (88, 114, 68), (62, 88, 48)
        leaf_a, leaf_b, leaf_c = (124, 156, 92), (96, 128, 70), (70, 100, 52)
        n_pole, n_spray, gate = 16, 175, 18
    d = ImageDraw.Draw(img)
    offs = _offsets(size)
    for _ in range(n_spray // 3):                           # 冠层暗块，先垫一层，压出林下的阴影
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(10, 22)
        for ox in offs:
            for oy in offs:
                d.polygon(_blob(cx + ox, cy + oy, r, rnd, 9), fill=leaf_c)
    xs = []                                                # 等距 + 抖动撒竿（避免拒绝采样卡死）
    step = size / float(n_pole)
    for i in range(n_pole):
        xs.append(int(i * step + rnd.uniform(0.2, 0.8) * step) % size)
    for x in xs:
        top = rnd.randrange(size)
        w = 2 if rnd.random() < 0.65 else 3
        for oy in (-size, 0, size):
            _bamboo_pole(d, x, top + oy, w, pole_hi, pole_lo, node, leaf_a, leaf_b, rnd, size, gate)
    for _ in range(n_spray):                               # 独立叶簇，把竿间的空补成叶冠
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        _bamboo_spray(d, cx, cy, rnd, leaf_a, leaf_b, leaf_c, size, rnd.randint(3, 5))
    return img


def _blob(cx, cy, r, rnd, n=10):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        rr = r * (0.72 + 0.5 * rnd.random())
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


def _mat_forest(size, rnd, deep=False):
    """树林：低对比叠冠 —— 冠体只用三档相近的绿，亮面只零星点几笔。
    1 格≈37px 能看到 4~8 团冠，连成一片林子而不是一颗颗绿蛋；深处更暗更密。"""
    if deep:
        img = _noise_tile(size, (30, 40, 26), (40, 52, 34), (20, 28, 18))
        body = [(46, 62, 36), (56, 74, 44), (40, 54, 32)]
        gap, lit = (24, 32, 20), (74, 94, 52)
        n_crown, n_gap, n_lit = 160, 46, 50
    else:
        img = _noise_tile(size, (50, 64, 42), (62, 76, 50), (38, 50, 34))
        body = [(62, 84, 48), (74, 98, 58), (56, 76, 44)]
        gap, lit = (38, 50, 34), (94, 118, 68)
        n_crown, n_gap, n_lit = 120, 46, 70
    d = ImageDraw.Draw(img)
    offs = _offsets(size)
    crowns = []
    for _ in range(n_crown):
        crowns.append((rnd.randrange(size), rnd.randrange(size), rnd.randint(5, 12)))
    for cx, cy, r in crowns:                               # 冠体：三档相近绿
        col = rnd.choice(body)
        for ox in offs:
            for oy in offs:
                d.polygon(_blob(cx + ox, cy + oy, r, rnd), fill=col)
    for _ in range(n_gap):                                 # 冠间暗缝
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(4, 10)
        for ox in offs:
            for oy in offs:
                d.polygon(_blob(cx + ox, cy + oy, r, rnd), fill=gap)
    for _ in range(n_lit):                                 # 零星受光叶簇
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(2, 4)
        for ox in offs:
            for oy in offs:
                d.polygon(_blob(cx + ox, cy + oy, r, rnd, 7), fill=lit)
    return img


def _mat_flower(size, rnd, deep=False):
    """月兰花海：月夜下的蓝色花海。
    关键在「任何一格取出来的样子都一样」：花头按抖动网格均匀撒（不聚成大色块），
    底色是细噪声，只留极淡的雾与零星微光。这样 37px 的格与邻居接得上，
    不会一格亮一格暗。深处只是底色更暗、花稍密，靠客户端按格距压暗做过渡。"""
    if deep:
        t, hi, lo = (30, 42, 58), (35, 48, 65), (25, 36, 51)
        cols = [(166, 202, 250), (146, 186, 242), (188, 220, 255), (128, 170, 236)]
        step, glow_p = 6.4, 0.07
        h1, h2 = (104, 170, 248, 22), (172, 214, 255, 34)
    else:
        t, hi, lo = (40, 56, 74), (46, 63, 82), (34, 48, 64)
        cols = [(190, 222, 252), (166, 204, 248), (206, 232, 255), (148, 188, 240)]
        step, glow_p = 7.4, 0.05
        h1, h2 = (104, 170, 248, 15), (172, 214, 255, 26)
    img = _noise_tile(size, t, hi, lo, k1=(19, 16), k2=(31, 27), k3=(47, 41))
    offs = _offsets(size)
    d = ImageDraw.Draw(img)
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)

    def head(x, y):                                        # 一朵小花：2~4px 花心 + 偶尔一圈微光
        col = rnd.choice(cols)
        r = 1 if rnd.random() < 0.5 else 2
        if rnd.random() < glow_p:
            for ox in offs:
                for oy in offs:
                    gd.ellipse([x + ox - 3, y + oy - 3, x + ox + 3, y + oy + 3], fill=h1)
                    gd.ellipse([x + ox - 1, y + oy - 1, x + ox + 1, y + oy + 1], fill=h2)
        for ox in offs:
            for oy in offs:
                d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=col)

    n = int(round(size / step))                            # 抖动网格：每格一朵，位置抖开，密度处处相同
    for gy in range(n):
        for gx in range(n):
            if rnd.random() < 0.06:                        # 少量缺位，打散网格感
                continue
            x = int((gx + 0.1 + 0.8 * rnd.random()) * step) % size
            y = int((gy + 0.1 + 0.8 * rnd.random()) * step) % size
            head(x, y)
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    return img


def _mat_qingshan(size, rnd):
    """青山：长草的山坡（青茅山这类）。底色比山体偏青绿，叠苔草斑 + 稀疏草簇 + 零碎石子，
    而不是纯灰岩——灰色在整张图上会读成"没上色"。"""
    img = _noise_tile(size, (58, 76, 54), (74, 94, 66), (42, 58, 42), k1=(2, 2), k2=(5, 4), k3=(9, 6))
    d = ImageDraw.Draw(img)
    offs = _offsets(size)
    for _ in range(30):                                    # 苔草斑
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        col = rnd.choice([(54, 74, 50), (66, 90, 58), (48, 66, 46)])
        r = rnd.randint(10, 24)
        for ox in offs:
            for oy in offs:
                d.polygon(_blob(cx + ox, cy + oy, r, rnd, 10), fill=col)
    for _ in range(size * size // 90):                     # 疏草
        x, y = rnd.randrange(size), rnd.randrange(size)
        d.line([x, y, x + (1 if rnd.random() < 0.5 else -1), y - rnd.randint(2, 4)],
               fill=(80, 104, 62), width=1)
    for _ in range(26):                                    # 零星碎石，别太多否则又变灰
        x, y = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(1, 3)
        for ox in offs:
            for oy in offs:
                d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=(96, 98, 90))
    return img


def _mat_plank(size, rnd):
    """木地：屋内地板（阁堂楼肆栈铺民居）。横向长板 + 板缝 + 木纹，
    暖褐调，和石地的灰石板明确分开——寨里的屋子不能看着像石板地。"""
    img = Image.new("RGB", (size, size), (86, 74, 60))
    d = ImageDraw.Draw(img)
    y = 0
    tones = [(98, 85, 68), (90, 78, 62), (104, 91, 74), (82, 71, 57)]
    while y < size:
        h = rnd.randint(18, 26)
        t = rnd.choice(tones)
        d.rectangle([0, y, size, min(size, y + h)], fill=t)
        for _k in range(rnd.randint(3, 6)):                # 木纹
            gy = y + rnd.randint(2, max(3, h - 3))
            gx = rnd.randrange(size)
            d.line([gx, gy, gx + rnd.randint(20, 70), gy],
                   fill=tuple(max(0, c - 12) for c in t), width=1)
        for _k in range(rnd.randint(1, 3)):                # 板结疤
            bx, by = rnd.randrange(size), y + rnd.randint(2, max(3, h - 3))
            r = rnd.randint(1, 2)
            d.ellipse([bx - r, by - r, bx + r, by + r], fill=tuple(max(0, c - 18) for c in t))
        d.line([0, y, size, y], fill=(52, 40, 30), width=1)   # 板缝
        if rnd.random() < 0.7:                              # 错缝的板端
            sx = rnd.randrange(size)
            d.line([sx, y, sx, min(size, y + h)], fill=(54, 42, 32), width=1)
        y += h
    d.rectangle([0, size - 1, size, size], fill=(52, 40, 30))
    return img


def _mat_rock(size, rnd, palette, cracks=True):
    img = _noise_tile(size, *palette)
    d = ImageDraw.Draw(img)
    base = palette[0]
    lo = tuple(max(0, c - 16) for c in base)
    hi = tuple(min(255, c + 14) for c in base)
    top = tuple(min(255, c + 26) for c in base)          # 石块受光面
    # 巨石：一格 37px 只取到 256 贴图的 ~18px，所以石块必须做到 20~34px 才有形
    for _ in range(14):
        x, y = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(9, 17)
        pts = []
        n = rnd.randint(6, 9)
        for i in range(n):
            a = 2 * math.pi * i / n
            rr = r * (0.62 + 0.62 * rnd.random())
            pts.append((math.cos(a) * rr, math.sin(a) * rr))
        for ox in _offsets(size):
            for oy in _offsets(size):
                d.polygon([(x + ox + px + 4, y + oy + py + 3) for px, py in pts], fill=lo)
                d.polygon([(x + ox + px, y + oy + py) for px, py in pts], fill=hi)
                rim = [(x + ox + px, y + oy + py) for px, py in pts]
                d.line(rim + [rim[0]], fill=top, width=2)
    for _ in range(70):                                    # 碎石：更小的块，只做点缀
        x, y = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(2, 5)
        col = hi if rnd.random() < 0.5 else lo
        for ox in _offsets(size):
            for oy in _offsets(size):
                pts = []
                n = rnd.randint(5, 7)
                for i in range(n):
                    a = 2 * math.pi * i / n
                    rr = r * (0.6 + 0.7 * rnd.random())
                    pts.append((x + ox + math.cos(a) * rr, y + oy + math.sin(a) * rr))
                d.polygon(pts, fill=col)
    if cracks:
        for _ in range(9):                                 # 裂纹：短折线，别拉成电线
            x, y = rnd.randrange(size), rnd.randrange(size)
            pts = [(x, y)]
            for _k in range(rnd.randint(1, 2)):
                x += rnd.randint(-16, 16)
                y += rnd.randint(9, 20)
                pts.append((x, y))
            for ox in (-size, 0, size):
                for oy in (-size, 0, size):
                    sh = [(px + ox, py + oy) for px, py in pts]
                    d.line(sh, fill=lo, width=1)
                    if rnd.random() < 0.5:
                        d.line([(px, py + 1) for px, py in sh], fill=top, width=1)
    return img


def _mat_slab(size, rnd):
    """石地：错缝石板 32×22，缝 1px，四向 wrap —— 1 格≈37px 正好两块，不再是大方块。"""
    img = Image.new("RGB", (size, size), (86, 89, 87))
    d = ImageDraw.Draw(img)
    tones = [(96, 99, 97), (103, 106, 103), (90, 93, 91), (99, 102, 99)]
    row, y = 0, 0
    while y < size:
        x = -(row % 2) * 16
        while x < size:
            t = rnd.choice(tones)
            for ox in (-size, 0, size):
                for oy in (-size, 0, size):
                    d.rectangle([x + ox, y + oy, x + ox + 31, y + oy + 21], fill=t)
                    d.line([x + ox, y + oy, x + ox + 31, y + oy],
                           fill=tuple(min(255, c + 6) for c in t), width=1)
            x += 32
        y += 22
        row += 1
    return img


def _mat_soil(size, rnd, palette):
    img = _noise_tile(size, *palette)
    d = ImageDraw.Draw(img)
    lo = tuple(max(0, c - 14) for c in palette[2])
    hi = tuple(min(255, c + 12) for c in palette[1])
    for _ in range(46):                                    # 土块
        x, y = rnd.randrange(size), rnd.randrange(size)
        w, h = rnd.randint(3, 9), rnd.randint(2, 6)
        for ox in _offsets(size):
            for oy in _offsets(size):
                d.ellipse([x + ox, y + oy, x + ox + w, y + oy + h],
                          fill=hi if rnd.random() < 0.45 else lo)
    return img


def material_atlas(size=MAT_SIZE):
    """12 种材质，4 列 × 3 行；下标即 surface 码。"""
    out = Image.new("RGB", (size * MAT_COLS, size * MAT_ROWS), (0, 0, 0))
    for i, (name, top, hi, lo) in enumerate(SURF):
        rnd = random.Random(0x5A17 + i * 977)
        if i == 0:
            cell = _mat_grass(size, rnd)
        elif i == 1:
            cell = _mat_water(size, rnd)
        elif i == 2:
            cell = _mat_bamboo(size, rnd, False)
        elif i == 3:
            cell = _mat_rock(size, rnd, (top, hi, lo))
        elif i == 4:
            cell = _mat_rock(size, rnd, (top, hi, lo), cracks=False)
        elif i == 5:
            cell = _mat_soil(size, rnd, (top, hi, lo))
        elif i == 6:
            cell = _mat_slab(size, rnd)
        elif i == 7:
            cell = _mat_soil(size, rnd, (top, hi, lo))
        elif i == 8:
            cell = _mat_slab(size, rnd)
        elif i == 9:
            cell = _mat_bamboo(size, rnd, True)
        elif i == 10:
            cell = _mat_flower(size, rnd)
        elif i == 11:
            cell = _mat_forest(size, rnd)
        elif i == 12:
            cell = _mat_flower(size, rnd, True)
        elif i == 13:
            cell = _mat_forest(size, rnd, True)
        elif i == 14:
            cell = _mat_qingshan(size, rnd)
        elif i == 15:
            cell = _mat_plank(size, rnd)
        else:
            cell = _mat_grass(size, rnd)
        out.paste(cell, ((i % MAT_COLS) * size, (i // MAT_COLS) * size))
    return out


def _slab_field(seed):
    """整格石板：错缝铺法，行高 15、板宽 26、缝 2px；三种石色随机插花。"""
    rnd = random.Random(seed)
    img = Image.new("RGBA", (CELL_W, CELL_H), JOINT)
    d = ImageDraw.Draw(img)
    row, y = 0, 0
    while y < CELL_H:
        x = -(row % 2) * 13
        while x < CELL_W:
            tone = rnd.choice((ROAD, ROAD, ROAD_HI, ROAD_LO))
            d.rectangle([x, y, x + 24, y + 13], fill=tone)
            d.line([x, y, x + 24, y], fill=tuple(min(255, c + 9) for c in tone[:3]) + (255,))
            x += 26
        y += 15
        row += 1
    return img


def road_cell(mask):
    """路 = 石板铺面，形状仍按 Wang 十字/转角裁切；闭合侧压 1px 路缘石。"""
    cx, cy = CELL_W // 2, CELL_H // 2
    m = Image.new("L", (CELL_W, CELL_H), 0)
    dm = ImageDraw.Draw(m)
    dm.rectangle([cx - HW, cy - HW, cx + HW, cy + HW], fill=255)
    if mask & 1:
        dm.rectangle([cx - HW, 0, cx + HW, cy], fill=255)
    if mask & 2:
        dm.rectangle([cx, cy - HW, CELL_W - 1, cy + HW], fill=255)
    if mask & 4:
        dm.rectangle([cx - HW, cy, cx + HW, CELL_H - 1], fill=255)
    if mask & 8:
        dm.rectangle([0, cy - HW, cx, cy + HW], fill=255)

    img = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    img.paste(_slab_field(1009), (0, 0), m)
    d = ImageDraw.Draw(img)

    def vline(x, y0, y1):
        d.line([x, y0, x, y1], fill=CURB, width=1)

    def hline(y, x0, x1):
        d.line([x0, y, x1, y], fill=CURB, width=1)

    up, rt, dn, lf = mask & 1, mask & 2, mask & 4, mask & 8
    if up:
        if not lf: vline(cx - HW, 0, cy)
        if not rt: vline(cx + HW, 0, cy)
    if dn:
        if not lf: vline(cx - HW, cy, CELL_H - 1)
        if not rt: vline(cx + HW, cy, CELL_H - 1)
    if lf:
        if not up: hline(cy - HW, 0, cx)
        if not dn: hline(cy + HW, 0, cx)
    if rt:
        if not up: hline(cy - HW, cx, CELL_W - 1)
        if not dn: hline(cy + HW, cx, CELL_W - 1)
    return img


def bridge_cell(horizontal):
    """木桥：横向铺板 + 两侧栏杆；竖向则旋转。"""
    w, h = (CELL_W, CELL_H) if horizontal else (CELL_H, CELL_W)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    half = HW
    cy = h // 2
    d.rectangle([0, cy - half, w - 1, cy + half], fill=WOOD)
    for x in range(0, w, 9):                        # 木板缝
        d.line([x, cy - half, x, cy + half], fill=WOOD_DARK, width=1)
    d.line([0, cy - half, w - 1, cy - half], fill=WOOD_RAIL, width=2)
    d.line([0, cy + half, w - 1, cy + half], fill=WOOD_RAIL, width=2)
    if not horizontal:
        img = img.rotate(-90, expand=True)
    return img


WALL_CITY = {"base": (130, 125, 113), "block": (144, 139, 125), "seam": (90, 85, 76),
             "light": (188, 182, 164), "dark": (50, 46, 40), "shade": (84, 79, 70)}
WALL_FIELD = {"base": (110, 105, 93), "block": (124, 119, 105), "seam": (76, 71, 62),
              "light": (160, 154, 138), "dark": (44, 40, 34), "shade": (78, 73, 64)}


def _masonry(kind, seed):
    """整格 128×68 石面：错缝砌块。city=规整条石，field=乱石（块宽随机、块内再切缝）。"""
    rnd = random.Random(seed)
    pal = WALL_CITY if kind == "city" else WALL_FIELD
    img = Image.new("RGBA", (CELL_W, CELL_H), pal["seam"] + (255,))
    d = ImageDraw.Draw(img)
    bh = 16 if kind == "city" else 14
    row, y = 0, 0
    while y < CELL_H:
        x = -((row % 2) * (13 if kind == "city" else 9))
        while x < CELL_W:
            w = 26 if kind == "city" else rnd.choice((18, 23, 28, 33))
            tone = pal["base"] if rnd.random() < 0.62 else pal["block"]
            d.rectangle([x, y, x + w - 2, y + bh - 3], fill=tone + (255,))
            d.line([x, y, x + w - 2, y], fill=pal["light"] + (255,), width=1)
            if kind == "field" and rnd.random() < 0.4:
                d.line([x + 2, y + bh // 2, x + w - 4, y + bh // 2],
                       fill=pal["seam"] + (255,), width=1)
            x += w
        y += bh
        row += 1
    return img


def wall_cell(mask, kind='city'):
    """墙体：整格铺石面（不再只画十字臂）。

    第 9 批返工：旧版按 Wang 掩码只画有邻居的那几条臂，mask==0 时只剩中间一块
    43×43 小方块 —— 数据里零散的「石墙」因此渲染成小方点，看上去断断续续。
    现在整格都是墙体，掩码只决定「哪几条边是墙的外沿」：
      · 外沿（没有邻居的那一侧）= 2px 压暗收边 + 内侧 3px 受光倒角；
      · city（城墙/寨墙/黑石城墙）在外沿加垛口暗齿，远看是锯齿城垛；
      · field（山野石墙）不加齿，改用乱石纹理 + 更矮的顶沿，避免和城墙混同。
    相邻两格共用的那一侧不封边，因此 3 连格天然连成一条带。"""
    base = WALL_CITY if kind == 'city' else WALL_FIELD
    img = _masonry(kind, mask * 7919 + (13 if kind == 'city' else 991))
    d = ImageDraw.Draw(img)
    up, rt, dn, lf = mask & 1, mask & 2, mask & 4, mask & 8
    dark = base["dark"] + (255,)
    light = base["light"] + (255,)
    shade = base["shade"] + (255,)

    # 外沿收边 + 受光倒角
    if not up:
        d.rectangle([0, 0, CELL_W - 1, 2], fill=dark)
        d.rectangle([0, 3, CELL_W - 1, 5], fill=light)
        if kind == "field":
            d.rectangle([0, 6, CELL_W - 1, 8], fill=shade)
    if not dn:
        d.rectangle([0, CELL_H - 3, CELL_W - 1, CELL_H - 1], fill=dark)
        d.rectangle([0, CELL_H - 6, CELL_W - 1, CELL_H - 4], fill=shade)
    if not lf:
        d.rectangle([0, 0, 2, CELL_H - 1], fill=dark)
        d.rectangle([3, 0, 5, CELL_H - 1], fill=light)
        if kind == "field":
            d.rectangle([6, 0, 8, CELL_H - 1], fill=shade)
    if not rt:
        d.rectangle([CELL_W - 3, 0, CELL_W - 1, CELL_H - 1], fill=dark)
        d.rectangle([CELL_W - 6, 0, CELL_W - 4, CELL_H - 1], fill=shade)

    if kind == "field":                         # 山野石墙：外沿点到为止，不加垛口
        if mask == 0:                           # 孤立一格：四边都收一遍，读成一堵短墙
            d.rectangle([0, 0, CELL_W - 1, CELL_H - 1], outline=dark, width=2)
        return img

    # 垛口：外沿上开暗齿（齿宽 8、步距 22），齿顶再补 1px 受光
    tooth_w, pitch = 8, 22

    def notch_n(y0, y1):
        x = 6
        while x + tooth_w <= CELL_W - 6:
            d.rectangle([x, y0, x + tooth_w - 1, y1], fill=dark)
            d.rectangle([x, y0, x + tooth_w - 1, y0 + 1], fill=(236, 230, 210, 255))
            x += pitch

    def notch_v(x0, x1):
        y = 8
        while y + tooth_w <= CELL_H - 8:
            d.rectangle([x0, y, x1, y + tooth_w - 1], fill=dark)
            y += pitch

    if not up:
        notch_n(6, 13)                          # 北面：压在受光倒角外侧，锯齿立起来
    elif not lf:
        notch_v(6, 13)                          # 竖墙：光从西来，垛口落在西侧
    elif not dn:
        notch_n(CELL_H - 13, CELL_H - 6)        # 只有南面闭口的短墙
    elif not rt:
        notch_v(CELL_W - 14, CELL_W - 7)
    return img


DECO_SIZE = 64
DECO_NAMES = ["竹丛", "阔叶树", "松树", "草丛", "石堆", "摊棚", "屋檐", "木栅"]


def deco_sprite(idx):
    """64×64 贴图精灵，内容落在格底（y 24~62），上方透明，方便压在格子里。"""
    img = Image.new("RGBA", (DECO_SIZE, DECO_SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if idx == 0:                                    # 竹丛
        for bx, top in ((17, 12), (32, 8), (47, 14)):
            d.line([bx + 2, 62, bx - 1, top], fill=(101, 128, 70, 255), width=3)
            for k in range(3):
                yy = top + 10 + k * 13
                d.line([bx - 1, yy, bx - 13, yy - 7], fill=(118, 146, 78, 255), width=2)
                d.line([bx - 1, yy + 4, bx + 10, yy - 5], fill=(86, 114, 58, 255), width=2)
    elif idx == 1:                                  # 阔叶树
        d.rectangle([30, 38, 34, 62], fill=(84, 64, 44, 255))
        for cx, cy, r, c in ((32, 30, 18, (56, 90, 52, 255)),
                             (23, 35, 12, (70, 106, 62, 255)),
                             (41, 35, 12, (48, 80, 46, 255))):
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
    elif idx == 2:                                  # 松树
        d.rectangle([30, 50, 34, 62], fill=(78, 58, 40, 255))
        for i, (y, w) in enumerate(((26, 19), (36, 23), (46, 27))):
            d.polygon([(32, y - 14), (32 - w, y + 8), (32 + w, y + 8)],
                      fill=(46, 78, 50, 255) if i % 2 else (58, 92, 58, 255))
    elif idx == 3:                                  # 草丛
        for x in (15, 23, 32, 41, 49):
            d.line([x, 62, x - 3, 50], fill=(72, 102, 52, 255), width=2)
            d.line([x, 62, x + 4, 53], fill=(94, 126, 66, 255), width=2)
    elif idx == 4:                                  # 石堆（压暗，免得在山体上像一块白斑）
        d.ellipse([16, 43, 38, 61], fill=(86, 89, 86, 255))
        d.ellipse([31, 47, 52, 63], fill=(100, 103, 99, 255))
        d.ellipse([24, 38, 35, 50], fill=(112, 115, 109, 255))
    elif idx == 5:                                  # 摊棚（商铺）
        d.rectangle([8, 20, 56, 27], fill=(122, 96, 66, 255))
        d.rectangle([6, 27, 58, 33], fill=(152, 62, 50, 255))
        for x in range(6, 58, 13):
            d.rectangle([x, 27, x + 6, 33], fill=(196, 88, 70, 255))
        d.rectangle([12, 33, 52, 56], fill=(96, 80, 58, 255))
        d.rectangle([12, 33, 52, 37], fill=(74, 62, 46, 255))
        d.rectangle([9, 56, 55, 61], fill=(66, 58, 48, 255))
    elif idx == 6:                                  # 屋檐（青灰瓦顶薄带，只压在格子上沿，不挡地名）
        d.rectangle([2, 27, 62, 30], fill=(52, 56, 60, 255))
        d.rectangle([2, 30, 62, 32], fill=(112, 114, 108, 255))
        for i, y in enumerate((32, 37, 42)):
            d.rectangle([1, y, 63, y + 5], fill=(58, 64, 68, 255) if i % 2 else (70, 76, 80, 255))
            d.line([1, y + 5, 63, y + 5], fill=(38, 42, 46, 255), width=1)
        for x in range(3, 63, 10):
            d.line([x, 32, x + 3, 47], fill=(44, 48, 52, 255), width=1)
        d.rectangle([1, 47, 63, 49], fill=(30, 33, 35, 255))
    elif idx == 7:                                  # 木栅
        d.rectangle([10, 32, 54, 36], fill=(126, 100, 66, 255))
        d.rectangle([10, 46, 54, 50], fill=(126, 100, 66, 255))
        for x in (13, 26, 39, 50):
            d.rectangle([x, 24, x + 4, 60], fill=(104, 82, 54, 255))
    return img


def build_deco_atlas():
    atlas = Image.new("RGBA", (DECO_SIZE * len(DECO_NAMES), DECO_SIZE), (0, 0, 0, 0))
    for i in range(len(DECO_NAMES)):
        atlas.paste(deco_sprite(i), (i * DECO_SIZE, 0))
    return atlas


def edge_atlas(size=64, feather=10, peak=120):
    """16 格黑色羽化遮罩：closed 侧（无同类邻居）从边界向内衰减。"""
    atlas = Image.new("RGBA", (size * 4, size * 4), (0, 0, 0, 0))
    for mask in range(16):
        cell = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        px = cell.load()
        for y in range(size):
            for x in range(size):
                a = 0
                if not (mask & 1):                      # 北侧无邻居
                    a = max(a, peak * max(0, feather - y) // feather)
                if not (mask & 4):                      # 南
                    a = max(a, peak * max(0, feather - (size - 1 - y)) // feather)
                if not (mask & 8):                      # 西
                    a = max(a, peak * max(0, feather - x) // feather)
                if not (mask & 2):                      # 东
                    a = max(a, peak * max(0, feather - (size - 1 - x)) // feather)
                if a:
                    px[x, y] = (0, 0, 0, a)
        atlas.paste(cell, ((mask % 4) * size, (mask // 4) * size))
    return atlas


def build_road_atlas():
    atlas = Image.new("RGBA", (CELL_W * COLS, CELL_H * ROWS), (0, 0, 0, 0))
    for mask in range(16):
        atlas.paste(road_cell(mask), ((mask % COLS) * CELL_W, (mask // COLS) * CELL_H))
    atlas.paste(bridge_cell(True), (0, 4 * CELL_H))
    atlas.paste(bridge_cell(False), (CELL_W, 4 * CELL_H))
    return atlas


def build_wall_atlas():
    """8 行：行 0~3 = 城墙组（带垛口），行 4~7 = 山野石墙组（无垛口）。"""
    atlas = Image.new("RGBA", (CELL_W * COLS, CELL_H * 8), (0, 0, 0, 0))
    for i, kind in enumerate((("city", 0), ("field", 4))):
        k, base_row = kind
        for mask in range(16):
            atlas.paste(wall_cell(mask, k),
                        ((mask % COLS) * CELL_W, (base_row + mask // COLS) * CELL_H))
    return atlas


def main():
    out = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    argv = sys.argv[1:]
    if "--out" in argv:
        out = os.path.abspath(argv[argv.index("--out") + 1])
    os.makedirs(out, exist_ok=True)

    road = build_road_atlas()
    wall = build_wall_atlas()
    edge = edge_atlas()
    grass = _mat_grass(MAT_SIZE, random.Random(0x6C0F))
    strip = material_atlas()
    deco = build_deco_atlas()

    road.save(os.path.join(out, "road_wang16.png"), optimize=True)
    wall.save(os.path.join(out, "wall_wang16.png"), optimize=True)
    edge.save(os.path.join(out, "edge_wang16.png"), optimize=True)
    grass.save(os.path.join(out, "grass_tile.png"), optimize=True)
    strip.save(os.path.join(out, "pat_terrain.png"), optimize=True)
    deco.save(os.path.join(out, "deco_atlas.png"), optimize=True)

    meta = {
        "version": "v0.5.0",
        "file": "road_wang16.png",
        "cellW": CELL_W, "cellH": CELL_H, "cols": COLS, "rows": ROWS,
        "order": "row-major",
        "index": "mask",
        "mask": {"bit0": "北", "bit1": "东", "bit2": "南", "bit3": "西", "one": "邻居也是道路"},
        "bridge": {"16": "横木桥", "17": "竖木桥"},
        "grass": {"file": "grass_tile.png", "size": MAT_SIZE, "mode": "repeat"},
        "surface": {"file": "pat_terrain.png", "cell": MAT_SIZE, "cols": MAT_COLS, "rows": MAT_ROWS,
                    "order": [n for (n, _t, _h, _l) in SURF],
                    "note": "0草 1水 2竹 3岩 4山体 5夯土 6石地 7暗土 8墙 9竹深 10花 11林 12花深 13林深；"
                            "竹/竹深/林/林深/花/花深是整幅连片纹理，跨格无缝，客户端按世界坐标锚定取样"},
        "wall": {"file": "wall_wang16.png", "cellW": CELL_W, "cellH": CELL_H, "cols": 4, "rows": 8,
                 "group": {"city": [0, 3], "field": [4, 7]},
                 "note": "整格铺石面；掩码只决定外沿。city 带垛口（城墙/寨墙/黑石城墙），field 无垛口（石墙）"},
        "edge": {"file": "edge_wang16.png", "cell": 64, "cols": 4, "rows": 4, "note": "黑色 alpha，closed 侧向内衰减"},
        "road_style": {"base": list(ROAD[:3]), "hi": list(ROAD_HI[:3]), "lo": list(ROAD_LO[:3]),
                       "joint": list(JOINT[:3]), "curb": list(CURB[:3]), "note": "石板路：错缝铺 26×15 板，缝 2px"},
        "deco": {"file": "deco_atlas.png", "cell": 64, "cols": len(DECO_NAMES),
                 "order": DECO_NAMES,
                 "pick": {"竹": 0, "树林": 1, "松": 2, "草": 3, "岩": 4, "商铺": 5, "寨内": 6, "栅": 7}},
    }
    with open(os.path.join(out, "road_wang16.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print("ok ->", out)
    for f in ("road_wang16.png", "wall_wang16.png", "edge_wang16.png", "grass_tile.png",
              "pat_terrain.png", "deco_atlas.png"):
        p = os.path.join(out, f)
        print("  %-18s %s %d bytes" % (f, Image.open(p).size, os.path.getsize(p)))


if __name__ == "__main__":
    main()