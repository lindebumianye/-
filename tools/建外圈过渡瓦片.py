# -*- coding: utf-8 -*-
"""点位外圈 2-3 格过渡散点瓦片（硬边、透明底、可平铺变体）。

输出：
  美术源/过渡瓦片/qm_edge_<family>_r<1-3>_v<0-3>.png
并复制到压测服根目录。
口径：越远越稀；alpha 只有 0/255，不羽化；运行时按 ring + 哈希选变体。
"""
import os, shutil
import numpy as np
from PIL import Image

ROOT = r'E:\安卓工程'
OUT_SRC = os.path.join(ROOT, '美术源', '过渡瓦片')
TEST = r'E:\压测\服_新系统'
MAT = {
    'rock': os.path.join(ROOT, '美术源', '地表', '成品', 'rock_seam.png'),
    'dark': os.path.join(ROOT, '美术源', '地表', '成品', 'darksoil_seam.png'),
    'shore': os.path.join(ROOT, '美术源', '地表', '成品', 'soil_seam.png'),
}
CELL = 40
VARIANTS = 4
# 低频阈值：越大越稀；r1 紧贴点位，r3 只剩少量飞地
THRESH = {1: 0.43, 2: 0.58, 3: 0.72}
STEP = {1: 13, 2: 11, 3: 9}
os.makedirs(OUT_SRC, exist_ok=True)

def hash01(w, h, seed):
    yy, xx = np.mgrid[0:h, 0:w]
    x = (xx * 73856093) ^ (yy * 19349663) ^ (seed * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 65535).astype(np.float32) / 65535.0

for fam, path in MAT.items():
    tex = Image.open(path).convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    arr = np.asarray(tex)
    for ring in (1, 2, 3):
        for v in range(VARIANTS):
            seed = (ord(fam[0]) * 1009 + ring * 9176 + v * 131) & 0xffffffff
            rng = np.random.default_rng(seed)
            step = STEP[ring]
            gh = gw = CELL // step + 3
            low = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
            n = np.asarray(low.resize((CELL, CELL), Image.BILINEAR)).astype(np.float32) / 255.0
            hf = hash01(CELL, CELL, seed ^ 0x51A7)
            # 团块为主，高频只打碎边缘；全部二值
            field = n + (hf - 0.5) * (0.16 if ring < 3 else 0.22)
            mask = field > THRESH[ring]
            # 外圈远环减少连续面积，保留碎石/草缝感
            if ring == 3:
                mask &= (hf > 0.18)
            rgba = np.zeros((CELL, CELL, 4), dtype=np.uint8)
            rgba[:, :, :3] = arr
            rgba[:, :, 3] = (mask * 255).astype(np.uint8)
            im = Image.fromarray(rgba, 'RGBA')
            name = f'qm_edge_{fam}_r{ring}_v{v}.png'
            im.save(os.path.join(OUT_SRC, name), optimize=True)
            shutil.copy2(os.path.join(OUT_SRC, name), os.path.join(TEST, name))
            print(name, int(mask.mean() * 100), '%')

# 联系表
PAD, LABEL, SCALE = 12, 22, 3
TS = CELL * SCALE
step_x = TS + PAD
step_y = TS + LABEL + PAD
sheet = Image.new('RGBA', (4 * step_x + PAD, len(MAT) * 3 * step_y + PAD), (232, 238, 234, 255))
from PIL import ImageDraw, ImageFont
d = ImageDraw.Draw(sheet)
font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 16)
for fi, fam in enumerate(MAT):
    for ring in (1, 2, 3):
        for v in range(VARIANTS):
            im = Image.open(os.path.join(OUT_SRC, f'qm_edge_{fam}_r{ring}_v{v}.png')).resize((TS, TS), Image.NEAREST)
            x = PAD + v * step_x
            y = PAD + (fi * 3 + ring - 1) * step_y
            bg = Image.new('RGBA', im.size, (190, 214, 184, 255))
            bg.alpha_composite(im)
            sheet.alpha_composite(bg, (x, y + LABEL))
            d.text((x, y), f'{fam} r{ring} v{v}', font=font, fill=(30, 40, 36, 255))
out = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', '外圈过渡瓦片.png')
sheet.convert('RGB').save(out)
print('contact', out)
