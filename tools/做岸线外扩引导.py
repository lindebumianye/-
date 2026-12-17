# -*- coding: utf-8 -*-
"""为 AI 岸线外扩生成引导图：
中央只显示真实 blob 内原俯视源画，blob 外扩 PAD 格全部填品红，交给改图补岸线。
"""
import json, os
import numpy as np
from PIL import Image

ROOT = r'E:\安卓工程'
SLUG = 'w78'
NAME = '江心大漩涡·尸皇芋顶天'
PAD_CELLS = 3
CELL = 40
SCALE = 2  # 给 AI 的图放大 2 倍，回贴时缩回逻辑像素

man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
e = man['点位'][NAME]
w, h = e['w'], e['h']
rows = e['mask']
mask = np.zeros((h, w), dtype=np.uint8)
for r, row in enumerate(rows):
    for c, ch in enumerate(row):
        if ch != '.':
            mask[r, c] = 1
mask_big = np.kron(mask, np.ones((CELL, CELL), dtype=np.uint8))

src_path = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点', NAME + '.png')
src = Image.open(src_path).convert('RGB').resize((w * CELL, h * CELL), Image.LANCZOS)

pad = PAD_CELLS * CELL
W, H = (w + PAD_CELLS * 2) * CELL, (h + PAD_CELLS * 2) * CELL
guide = Image.new('RGB', (W, H), (255, 0, 255))
guide.paste(src, (pad, pad), Image.fromarray((mask_big * 255).astype(np.uint8)))

out_dir = os.path.join(ROOT, '美术源', '过渡瓦片', '岸线AI')
os.makedirs(out_dir, exist_ok=True)
out = os.path.join(out_dir, SLUG + '_岸线引导.png')
guide.resize((W * SCALE, H * SCALE), Image.NEAREST).save(out)
print(out, guide.size, '->', (W * SCALE, H * SCALE))
