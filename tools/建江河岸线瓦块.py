# -*- coding: utf-8 -*-
"""第 36 批：江河岸线瓦块（测试服）。

合成 river_shore.png（512×512）：自上而下 = 湿沙卵石带 → 沫线带 → 浅水→水流水面。
运行时 riverAt 只对贴陆的岸格取样，开放水面仍走 SURFPAT[1] 水流瓦。
逻辑网格/碰撞/渡口不变；本脚本只产素材，不改 engine。
"""
import os, urllib.request, shutil
import numpy as np
from PIL import Image

ROOT = r'E:\安卓工程'
TEST = r'E:\压测\服_新系统'
OUT = os.path.join(ROOT, '美术源', '地表', '成品')
PRE = os.path.join(ROOT, '预览', '核查_1216', 'A1打样')
os.makedirs(PRE, exist_ok=True)

H = 512
SAND_H = 40
FOAM_H = 34
WATER_H = H - SAND_H - FOAM_H


def mirror(arr, m=10):
    a = arr.copy()
    S = a.shape[0]
    a[:, :m] = a[:, S - m:][:, ::-1]
    a[S - m:, :] = a[:m, :][::-1, :]
    return a


def main():
    prof = Image.open(os.path.join(OUT, 'shore_profile_watercolor.png')).convert('RGB')
    pw, ph = prof.size
    # 剖面自上而下：深水→沫线→湿沙卵石→草坡。按比例取沙带与沫线带。
    from PIL import ImageEnhance
    sand = prof.crop((0, int(ph * 0.47), pw, int(ph * 0.66))).resize((512, SAND_H), Image.LANCZOS)
    sand = ImageEnhance.Brightness(sand).enhance(1.08)
    foam = prof.crop((0, int(ph * 0.36), pw, int(ph * 0.45))).resize((512, FOAM_H), Image.LANCZOS)
    # 沫线提白：白浪更明显，不做羽化
    fa = np.asarray(foam).astype(float)
    fa = fa * 0.72 + 255 * 0.28
    foam = Image.fromarray(np.clip(fa, 0, 255).astype(np.uint8))
    # 水流水面：water_seam 镜像铺到 512×WATER_H
    w = Image.open(os.path.join(OUT, 'water_seam.png')).convert('RGB').resize((256, 256), Image.LANCZOS)
    w256 = mirror(np.asarray(w))
    wbig = np.concatenate([w256, w256[:, ::-1]], axis=1)
    water = Image.fromarray(wbig[:256, :]).resize((512, WATER_H), Image.LANCZOS)

    strip = Image.new('RGB', (512, H))
    strip.paste(sand, (0, 0))
    strip.paste(foam, (0, SAND_H))
    strip.paste(water, (0, SAND_H + FOAM_H))
    strip.save(os.path.join(OUT, 'river_shore.png'), optimize=True)
    strip.save(os.path.join(TEST, 'river_shore.png'), optimize=True)
    print('shore ->', os.path.join(TEST, 'river_shore.png'))

    # 预览：草地底 + 一排岸格瓦（上陆下水）
    grass = Image.open(os.path.join(OUT, 'grass_seam.png')).convert('RGB')
    bg = Image.new('RGB', (512, 512))
    for y in range(0, 512, 256):
        for x in range(0, 512, 256):
            bg.paste(grass, (x, y))
    bg.paste(strip, (0, 256))
    bg.save(os.path.join(PRE, '江河岸线瓦块预览.png'), optimize=True)
    print('preview ->', os.path.join(PRE, '江河岸线瓦块预览.png'))


if __name__ == '__main__':
    main()
