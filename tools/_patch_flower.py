# -*- coding: utf-8 -*-
import sys
sys.stdout.reconfigure(encoding='utf-8')
p = 'tools/建底图图集.py'
s = open(p, encoding='utf-8').read()
old_head = '''    if deep:
        t, hi, lo = (30, 42, 58), (37, 50, 68), (23, 33, 47)
        cols = [(166, 202, 250), (146, 186, 242), (188, 220, 255), (128, 170, 236)]
        step, glow_p = 6.4, 0.07
        h1, h2 = (104, 170, 248, 26), (172, 214, 255, 40)
        fog = (46, 74, 126, 26)
    else:
        t, hi, lo = (40, 56, 74), (49, 66, 86), (31, 45, 61)
        cols = [(190, 222, 252), (166, 204, 248), (206, 232, 255), (148, 188, 240)]
        step, glow_p = 7.4, 0.05
        h1, h2 = (104, 170, 248, 18), (172, 214, 255, 30)
        fog = (76, 116, 182, 22)'''
new_head = '''    if deep:
        t, hi, lo = (30, 42, 58), (35, 48, 65), (25, 36, 51)
        cols = [(166, 202, 250), (146, 186, 242), (188, 220, 255), (128, 170, 236)]
        step, glow_p = 6.4, 0.07
        h1, h2 = (104, 170, 248, 22), (172, 214, 255, 34)
    else:
        t, hi, lo = (40, 56, 74), (46, 63, 82), (34, 48, 64)
        cols = [(190, 222, 252), (166, 204, 248), (206, 232, 255), (148, 188, 240)]
        step, glow_p = 7.4, 0.05
        h1, h2 = (104, 170, 248, 15), (172, 214, 255, 26)'''
assert old_head in s
s = s.replace(old_head, new_head)

old_body = '''    img = _noise_tile(size, t, hi, lo, k1=(3, 2), k2=(5, 4), k3=(9, 7))
    ov = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    offs = _offsets(size)
    for _ in range(5):                                     # 极淡的雾：只让色调有一点起伏，不做大色斑
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        r = rnd.randint(14, 22)
        for ox in offs:
            for oy in offs:
                od.polygon(_blob(cx + ox, cy + oy, r, rnd, 9), fill=fog)
    img = Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(img)'''
new_body = '''    img = _noise_tile(size, t, hi, lo, k1=(6, 5), k2=(11, 9), k3=(17, 14))
    offs = _offsets(size)
    d = ImageDraw.Draw(img)'''
assert old_body in s
s = s.replace(old_body, new_body)

old_head_fn = '''    def head(x, y):                                        # 一朵小花：2~4px 花心 + 偶尔一圈微光
        col = rnd.choice(cols)
        r = 1 if rnd.random() < 0.55 else 2'''
new_head_fn = '''    def head(x, y):                                        # 一朵小花：2~4px 花心 + 偶尔一圈微光
        col = rnd.choice(cols)
        r = 1 if rnd.random() < 0.5 else 2'''
assert old_head_fn in s
s = s.replace(old_head_fn, new_head_fn)

old_loop = '''    n = int(round(size / step))                            # 抖动网格：每格一朵，位置抖开，密度处处相同
    for gy in range(n):
        for gx in range(n):
            x = int((gx + 0.15 + 0.7 * rnd.random()) * step) % size
            y = int((gy + 0.15 + 0.7 * rnd.random()) * step) % size
            head(x, y)'''
new_loop = '''    n = int(round(size / step))                            # 抖动网格：每格一朵，位置抖开，密度处处相同
    for gy in range(n):
        for gx in range(n):
            if rnd.random() < 0.06:                        # 少量缺位，打散网格感
                continue
            x = int((gx + 0.1 + 0.8 * rnd.random()) * step) % size
            y = int((gy + 0.1 + 0.8 * rnd.random()) * step) % size
            head(x, y)'''
assert old_loop in s
s = s.replace(old_loop, new_loop)
open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('flower v4 ok')