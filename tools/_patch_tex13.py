# -*- coding: utf-8 -*-
"""第13批 P0 贴图修：按 tools\审贴图.py 的客观指标定位问题，逐函数整段替换。
   ① _mat_rock / _mat_soil 噪声频率过低（k=(1,1)/(2,3)/(5,2)）→ 一块平色，重复感 1.4~1.6
   ② _mat_plank 板缝画在 y=0 与 y=size-1 → 每格一条横线，边缘能量 2.9（格内有框）
   ③ _mat_flower 花头白点过亮过密 → 对比度 64/68，「偏白偏碎」
   ④ SURF[7] 暗土偏紫偏黑 → 亮度 50、与草地反差过大
"""
import io
import re

p = r'E:\安卓工程\tools\建底图图集.py'
raw = io.open(p, 'rb').read().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
src = raw.replace('\r\n', '\n')


def replace_func(src, name, new_body):
    """整段替换 def name(...)：从 def 行到下一个顶层 def/常量。"""
    m = re.search(r'^def ' + re.escape(name) + r'\(.*?(?=^def |^[A-Z_]+ = |^# ---|\Z)', src, re.S | re.M)
    if not m:
        raise SystemExit('找不到 ' + name)
    return src[:m.start()] + new_body.strip('\n') + '\n\n\n' + src[m.end():]


# ---------- ① 岩 / 山体：加高频颗粒 ----------
old_rock_noise = "    img = _noise_tile(size, *palette)"
new_rock_noise = "    img = _noise_tile(size, palette[0], palette[1], palette[2], (3, 4), (7, 6), (13, 11))"
assert src.count(old_rock_noise) == 2  # _mat_rock 与 _mat_soil 都是这一行
idx_r = src.index('def _mat_rock(')
idx_s = src.index('def _mat_soil(')
head, mid, tail = src[:idx_r], src[idx_r:idx_s], src[idx_s:]
assert old_rock_noise in mid and old_rock_noise in tail
mid = mid.replace(old_rock_noise, new_rock_noise, 1)   # 只改 _mat_rock
src = head + mid + tail

# ---------- ② 暗土/夯土：_mat_soil 提频 + 土块改细 ----------
new_soil = '''def _mat_soil(size, rnd, palette):
    img = _noise_tile(size, palette[0], palette[1], palette[2], (3, 4), (7, 6), (13, 11))
    d = ImageDraw.Draw(img)
    lo = tuple(max(0, c - 12) for c in palette[2])
    hi = tuple(min(255, c + 10) for c in palette[1])
    for _ in range(90):                                    # 土块：变小变碎，别再是大色斑
        x, y = rnd.randrange(size), rnd.randrange(size)
        w, h = rnd.randint(2, 6), rnd.randint(1, 4)
        for ox in _offsets(size):
            for oy in _offsets(size):
                d.ellipse([x + ox, y + oy, x + ox + w, y + oy + h],
                          fill=hi if rnd.random() < 0.45 else lo)
    for _ in range(60):                                    # 颗粒：让 37px 一格也有东西可看
        x, y = rnd.randrange(size), rnd.randrange(size)
        r = 1 if rnd.random() < 0.7 else 2
        col = hi if rnd.random() < 0.4 else lo
        for ox in _offsets(size):
            for oy in _offsets(size):
                d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=col)
    return img'''
src = replace_func(src, '_mat_soil', new_soil)

# ---------- ③ 木地：板缝不再压在贴图上下边 ----------
new_plank = '''def _mat_plank(size, rnd):
    """木地：屋内地板。板缝**不能落在贴图的 y=0 / y=size-1 上**，
    否则每格边界都是一条横线，铺开后整片地都是方框（边缘能量会飙到 2.9）。
    做法：从随机半板高起步，只在内部画缝，上下边用同一块板跨过去。"""
    img = Image.new("RGB", (size, size), (92, 82, 70))
    d = ImageDraw.Draw(img)
    tones = [(102, 92, 79), (95, 85, 73), (108, 98, 84), (88, 78, 67)]
    seam = (58, 49, 41)
    y = rnd.randint(6, 18)
    while y < size - 6:
        h = rnd.randint(18, 26)
        t = rnd.choice(tones)
        d.rectangle([0, y, size, min(size, y + h)], fill=t)
        for _k in range(rnd.randint(3, 6)):                # 木纹
            gy = y + rnd.randint(2, max(3, h - 3))
            gx = rnd.randrange(size)
            d.line([gx, gy, gx + rnd.randint(20, 70), gy],
                   fill=tuple(max(0, c - 10) for c in t), width=1)
        for _k in range(rnd.randint(1, 3)):                # 板结疤
            bx, by = rnd.randrange(size), y + rnd.randint(2, max(3, h - 3))
            r = rnd.randint(1, 2)
            d.ellipse([bx - r, by - r, bx + r, by + r], fill=tuple(max(0, c - 16) for c in t))
        d.line([0, y, size, y], fill=seam, width=1)        # 只在内部画缝
        if rnd.random() < 0.7:                             # 错缝的板端
            sx = rnd.randrange(size)
            d.line([sx, y, sx, min(size, y + h)], fill=seam, width=1)
        y += h
    return img'''
src = replace_func(src, '_mat_plank', new_plank)

# ---------- ④ 花海：降白度、降密度、加月色微光 ----------
new_flower = '''def _mat_flower(size, rnd, deep=False):
    """月兰花海 v5：上一版花头太白太密，37px 一格读成「撒了糖霜」。
    本版把花头往月蓝/青蓝偏、亮度压一档、密度放松，微光反而加一点，
    目标是「深蓝底 + 稀疏冷光」，不是「白点铺满」。"""
    if deep:
        t, hi, lo = (26, 37, 54), (31, 44, 62), (21, 31, 47)
        cols = [(126, 164, 216), (108, 146, 202), (146, 182, 228), (94, 132, 190)]
        step, glow_p = 7.2, 0.12
        h1, h2 = (96, 158, 232, 26), (150, 196, 246, 40)
    else:
        t, hi, lo = (35, 50, 68), (41, 57, 76), (29, 42, 59)
        cols = [(144, 178, 224), (122, 158, 212), (162, 194, 236), (108, 144, 200)]
        step, glow_p = 8.0, 0.10
        h1, h2 = (96, 158, 232, 18), (150, 196, 246, 30)
    img = _noise_tile(size, t, hi, lo, k1=(19, 16), k2=(31, 27), k3=(47, 41))
    offs = _offsets(size)
    d = ImageDraw.Draw(img)
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    soft = Image.new("RGBA", (size, size), (0, 0, 0, 0))   # 低压降的一层碎花，负责"密"而不"亮"
    sd = ImageDraw.Draw(soft)
    soft_cols = [(52, 78, 118, 150), (46, 70, 108, 150), (60, 88, 128, 140)]

    def head(x, y):
        col = rnd.choice(cols)
        r = 1 if rnd.random() < 0.66 else 2
        if rnd.random() < glow_p:
            for ox in offs:
                for oy in offs:
                    gd.ellipse([x + ox - 3, y + oy - 3, x + ox + 3, y + oy + 3], fill=h1)
                    gd.ellipse([x + ox - 1, y + oy - 1, x + ox + 1, y + oy + 1], fill=h2)
        for ox in offs:
            for oy in offs:
                d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=col)

    n = int(round(size / step))
    for gy in range(n):
        for gx in range(n):
            if rnd.random() < 0.10:                        # 缺位打散网格
                continue
            x = int((gx + 0.1 + 0.8 * rnd.random()) * step) % size
            y = int((gy + 0.1 + 0.8 * rnd.random()) * step) % size
            head(x, y)
    for _ in range(size * size // 900):                    # 暗调碎花，铺密度不铺亮度
        x, y = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(1, 2)
        col = rnd.choice(soft_cols)
        for ox in offs:
            for oy in offs:
                sd.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=col)
    img = Image.alpha_composite(Image.alpha_composite(img.convert("RGBA"), soft), glow).convert("RGB")
    return img'''
src = replace_func(src, '_mat_flower', new_flower)

# ---------- ⑤ 暗土提亮去紫 ----------
old_dark = '    ("暗土", (56, 48, 54), (76, 64, 70), (38, 32, 38)),'
new_dark = '    ("暗土", (62, 58, 60), (82, 77, 78), (44, 40, 42)),'
assert old_dark in src
src = src.replace(old_dark, new_dark, 1)

# ---------- ⑥ 木地整体去艳 ----------
old_wood = '    ("木地", (86, 66, 48), (104, 80, 56), (64, 50, 36)),'
new_wood = '    ("木地", (92, 82, 70), (108, 98, 84), (74, 64, 54)),'
assert old_wood in src
src = src.replace(old_wood, new_wood, 1)

io.open(p, 'wb').write(src.replace('\n', nl).encode('utf-8'))
print('patched 建底图图集.py: rock/soil grain, plank seam, flower v5, dark soil, wood tone')