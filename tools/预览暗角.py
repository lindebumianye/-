# -*- coding: utf-8 -*-
"""底图视口暗角对比图：把 #mapCard::after 的径向渐变按三档强度叠到同一张预览上。

用法： py -3 -X utf8 tools\\预览暗角.py [源图] [放大倍数]
输出： 对比_暗角_10.png / 对比_暗角_14.png / 对比_暗角_18.png

渐变参数与 client.html 里一致：
  radial-gradient(ellipse at 50% 50%, rgba(20,24,28,0) 52%, rgba(20,24,28,var(--qm-vig)) 100%)
  → 半径 t = hypot(dx/rx, dy/ry)，t<=0.52 完全透明，t=1 时达到满强度，中间按 t 线性过渡。
"""
import sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '预览_寨内.png'
K = int(sys.argv[2]) if len(sys.argv) > 2 else 3
TINT = (20, 24, 28)
START = 0.52
LEVELS = [(0.10, '对比_暗角_10.png'), (0.14, '对比_暗角_14.png'), (0.18, '对比_暗角_18.png')]


def vignette(im, strength):
    im = im.convert('RGB')
    w, h = im.size
    px = im.load()
    cx, cy = w / 2.0, h / 2.0
    rx, ry = cx, cy
    span = 1.0 - START
    for y in range(h):
        ny = ((y + 0.5 - cy) / ry) ** 2
        for x in range(w):
            nx = ((x + 0.5 - cx) / rx) ** 2
            t = (nx + ny) ** 0.5
            if t <= START:
                continue
            k = (t - START) / span
            if k > 1.0:
                k = 1.0
            a = strength * k
            r, g, b = px[x, y]
            px[x, y] = (int(r + (TINT[0] - r) * a),
                        int(g + (TINT[1] - g) * a),
                        int(b + (TINT[2] - b) * a))
    return im


def main():
    base = Image.open(SRC)
    if K != 1:
        base = base.resize((base.width * K, base.height * K), Image.NEAREST)
    for s, out in LEVELS:
        vignette(base.copy(), s).save(out)
        print('写出 %s  强度 %.2f  %dx%d' % (out, s, base.width, base.height))


if __name__ == '__main__':
    main()