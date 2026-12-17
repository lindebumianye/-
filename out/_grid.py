# -*- coding: utf-8 -*-
# 用法: py -3 _grid.py <tag>  → 把 核查_1216 下 <tag>_{原版,dark,pixel,青岩}.png 拼成 2x2 缩略图 _grid_<tag>.png
import sys, os
from PIL import Image
D = r"E:\安卓工程\预览\核查_1216"
tag = sys.argv[1]
names = ["原版", "dark", "pixel", "青岩"]
W = 700
ims = []
for n in names:
    im = Image.open(os.path.join(D, "%s_%s.png" % (tag, n))).convert("RGB")
    h = round(im.height * W / im.width)
    ims.append(im.resize((W, h), Image.LANCZOS))
H = ims[0].height
out = Image.new("RGB", (W * 2 + 6, H * 2 + 6), (255, 0, 255))
out.paste(ims[0], (0, 0)); out.paste(ims[1], (W + 6, 0))
out.paste(ims[2], (0, H + 6)); out.paste(ims[3], (W + 6, H + 6))
p = os.path.join(D, "_grid_%s.png" % tag)
out.save(p); print(p, out.size)