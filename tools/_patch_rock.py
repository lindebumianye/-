# -*- coding: utf-8 -*-
"""整段替换 _mat_rock：加巨石块与长裂纹，让 256 贴图在 37px 格子上也能看出石头。"""
import io

p = r'E:\安卓工程\tools\建底图图集.py'
raw = io.open(p, 'rb').read().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
src = raw.replace('\r\n', '\n')

new = '''def _mat_rock(size, rnd, palette, cracks=True):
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
        for _ in range(16):                                # 裂纹：长、带一条亮侧
            x, y = rnd.randrange(size), rnd.randrange(size)
            pts = [(x, y)]
            for _k in range(rnd.randint(2, 3)):
                x += rnd.randint(-30, 30)
                y += rnd.randint(12, 34)
                pts.append((x, y))
            for ox in (-size, 0, size):
                for oy in (-size, 0, size):
                    sh = [(px + ox, py + oy) for px, py in pts]
                    d.line(sh, fill=lo, width=2)
                    d.line([(px + 1, py) for px, py in sh], fill=top, width=1)
    return img


'''

i = src.index('def _mat_rock(')
j = src.index('def _mat_slab(')
src = src[:i] + new + src[j:]
io.open(p, 'wb').write(src.replace('\n', nl).encode('utf-8'))
print('patched _mat_rock')