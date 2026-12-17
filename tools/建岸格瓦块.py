# -*- coding: utf-8 -*-
"""第 38 批：显式「水岸」岸格瓦块（测试服）。

背景：旧 riverAt 在水面格上探陆向、压岸带；左缘窄巷/竖岸容易漏带。
用户已把三大江与水域岸边格在 engine.js 里显式标成「水岸」，岸带改由
岸格（陆地侧）自己承担：shore_cell.png 为半透明岸格源瓦，
自上而下 = 沫线(foam 34) → 湿沙卵石(sand 40) → 透明(留给草瓦底)。
运行时 shoreAt 按临水侧 N/S/E/W 旋转/翻转取样；逻辑网格、碰撞、渡口不变。
"""
import os
import numpy as np
from PIL import Image, ImageEnhance

ROOT = r'E:\安卓工程'
TEST = r'E:\压测\服_新系统'
OUT = os.path.join(ROOT, '美术源', '地表', '成品')
PRE = os.path.join(ROOT, '预览', '核查_1216', 'A1打样')
os.makedirs(PRE, exist_ok=True)

W = 512
FOAM_H = 34
SAND_H = 40
SB = FOAM_H + SAND_H


def main():
    prof = Image.open(os.path.join(OUT, 'shore_profile_watercolor.png')).convert('RGB')
    pw, ph = prof.size

    # 沫线：剖面 0.33~0.45 行（上界避开深水色带）；提白同旧河岸线公式（不做羽化）
    foam = prof.crop((0, int(ph * 0.33), pw, int(ph * 0.45))).resize(
        (W, FOAM_H), Image.LANCZOS)
    fa = np.asarray(foam).astype(float)
    fa = fa * 0.72 + 255 * 0.28
    foam = Image.fromarray(np.clip(fa, 0, 255).astype(np.uint8))

    # 湿沙卵石：剖面 0.47~0.66 行；略提亮
    sand = prof.crop((0, int(ph * 0.47), pw, int(ph * 0.66))).resize(
        (W, SAND_H), Image.LANCZOS)
    sand = ImageEnhance.Brightness(sand).enhance(1.08)

    cell = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    cell.paste(foam, (0, 0))
    cell.paste(sand, (0, FOAM_H))

    cell.save(os.path.join(OUT, 'shore_cell.png'), optimize=True)
    cell.save(os.path.join(TEST, 'shore_cell.png'), optimize=True)
    print('shore_cell ->', os.path.join(TEST, 'shore_cell.png'))

    # 预览：草底 + 四个朝向 + 东北角组合
    grass = Image.open(os.path.join(OUT, 'grass_seam.png')).convert('RGB')
    bg = Image.new('RGB', (W, W))
    for y in range(0, W, 256):
        for x in range(0, W, 256):
            bg.paste(grass, (x, y))

    def panel():
        return bg.copy()

    # N：沫线贴顶
    p = panel()
    p.paste(cell, (0, 0), cell)
    p.save(os.path.join(PRE, '岸格瓦_N.png'), optimize=True)

    # S：竖翻
    p = panel()
    fv = cell.transpose(Image.FLIP_TOP_BOTTOM)
    p.paste(fv, (0, 0), fv)
    p.save(os.path.join(PRE, '岸格瓦_S.png'), optimize=True)

    # E：顺时针 90°
    p = panel()
    ev = cell.transpose(Image.ROTATE_270)
    p.paste(ev, (0, 0), ev)
    p.save(os.path.join(PRE, '岸格瓦_E.png'), optimize=True)

    # W：逆时针 90°
    p = panel()
    wv = cell.transpose(Image.ROTATE_90)
    p.paste(wv, (0, 0), wv)
    p.save(os.path.join(PRE, '岸格瓦_W.png'), optimize=True)

    # 联系表：2×2 四向
    sheet = Image.new('RGB', (W * 2, W * 2), (255, 255, 255))
    sheet.paste(Image.open(os.path.join(PRE, '岸格瓦_N.png')), (0, 0))
    sheet.paste(Image.open(os.path.join(PRE, '岸格瓦_E.png')), (W, 0))
    sheet.paste(Image.open(os.path.join(PRE, '岸格瓦_S.png')), (0, W))
    sheet.paste(Image.open(os.path.join(PRE, '岸格瓦_W.png')), (W, W))
    sheet.save(os.path.join(PRE, '岸格瓦_四向联系表.png'), optimize=True)
    print('preview ->', os.path.join(PRE, '岸格瓦_四向联系表.png'))


if __name__ == '__main__':
    main()
