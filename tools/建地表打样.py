# -*- coding: utf-8 -*-
"""A1 自然地表打样（第 18 批）：源图 → Image Quilting 无缝块 → 4×4 双网格笔刷 → 重复预览联系表。
   口径：不做边缘羽化；接缝沿 DP 色差最小路径硬切，不混色。
   重叠带 O=28（128 块的 22%）；变体（深处/雪山/浅滩/配色）后续由算法派生，本批不接运行时。
   跑法：py -3 -X utf8 tools/建地表打样.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '美术源', '地表', '源')
OUT = os.path.join(ROOT, '美术源', '地表', '成品')
PRE = os.path.join(ROOT, '预览', '核查_1216', 'A1打样')
os.makedirs(OUT, exist_ok=True)
os.makedirs(PRE, exist_ok=True)

# 青岩图集槽位（下标 == engine surface 码）：新绗缝瓦片回填；6 石地 / 8 墙 / 15 木地保留旧图。
SLOT = {0: 'grass', 1: 'water', 2: 'bamboo', 3: 'rock', 4: 'mountain', 5: 'soil',
        7: 'darksoil', 9: 'bamboo', 10: 'flower', 11: 'forest', 12: 'flower',
        13: 'forest', 14: 'qingshan'}
DEEP = {9, 12, 13}          # 深处档：同套暗化加密派生，不另生图

MATS = [('grass', '草地', '草地'), ('water', '水面', '水面'), ('mountain', '山体', '山体'),
        ('darksoil', '暗土', '暗土'), ('rock', '岩石', '岩石碎石'), ('soil', '夯土', '夯土'),
        ('bamboo', '竹林', '竹林'), ('forest', '树林', '树林'), ('flower', '花海', '花海'),
        ('qingshan', '青山', '青山')]
SIZE = 256          # 无缝块尺寸
BLOCK = 32          # 绗缝小块
OVERLAP = 7         # 重叠带 ≈ 22%
COLS = SIZE // BLOCK
CELL = 64           # 笔刷单格
CELL_ATLAS = 256    # 图集槽位单元
FONT = r'C:\Windows\Fonts\msyh.ttc'


def dp_seam_vertical(left, right):
    """左右两块在重叠带内求最小色差竖缝；返回每一行的分界 x（相对 right 块宽）。"""
    o = left.shape[1]
    cost = np.abs(left.astype(int) - right.astype(int)).sum(axis=2)
    dp = cost.copy()
    H = cost.shape[0]
    for y in range(1, H):
        for x in range(o):
            lo = dp[y - 1, max(0, x - 1)]
            mid = dp[y - 1, x]
            hi = dp[y - 1, min(o - 1, x + 1)]
            dp[y, x] += min(lo, mid, hi)
    seam = np.zeros(H, dtype=int)
    seam[H - 1] = int(np.argmin(dp[H - 1]))
    for y in range(H - 2, -1, -1):
        x = seam[y + 1]
        seam[y] = int(np.argmin(dp[y, max(0, x - 1):min(o, x + 2)])) + max(0, x - 1)
    return seam


def dp_seam_horizontal(top, bottom):
    """上下两块在重叠带内求最小色差横缝；返回每一列的分界 y（相对 bottom 块高）。"""
    o = top.shape[0]
    cost = np.abs(top.astype(int) - bottom.astype(int)).sum(axis=2)
    dp = cost.copy()
    W = cost.shape[1]
    for x in range(1, W):
        for y in range(o):
            lo = dp[max(0, y - 1), x - 1]
            mid = dp[y, x - 1]
            hi = dp[min(o - 1, y + 1), x - 1]
            dp[y, x] += min(lo, mid, hi)
    seam = np.zeros(W, dtype=int)
    seam[W - 1] = int(np.argmin(dp[:, W - 1]))
    for x in range(W - 2, -1, -1):
        y = seam[x + 1]
        seam[x] = int(np.argmin(dp[max(0, y - 1):min(o, y + 2), x])) + max(0, y - 1)
    return seam


def quilt(src_arr, seed):
    """8×8 小块绗缝拼成 256 块；重叠带 DP 绕开石块找缝，硬切。
    新块铺在已铺邻居之上，重叠带按缝分界：邻居一侧留邻居，新块一侧留新块。
    每块先把均值/方差锚到全局（防一块亮一块暗的棋盘斑），纹理颗粒保留。"""
    rng = np.random.default_rng(seed)
    out = np.zeros((SIZE, SIZE, 3), dtype=np.uint8)
    b, o = BLOCK, OVERLAP
    gmean = src_arr.mean(axis=(0, 1))
    gstd = src_arr.std(axis=(0, 1)) + 1e-6
    for by in range(COLS):
        for bx in range(COLS):
            px, py = bx * b, by * b
            ox = int(rng.integers(0, SIZE))
            oy = int(rng.integers(0, SIZE))
            crop = np.zeros((b, b, 3), dtype=np.uint8)
            for y in range(b):
                for x in range(b):
                    crop[y, x] = src_arr[(oy + y) % SIZE, (ox + x) % SIZE]
            # 块级明暗锚定：亮度对齐全局，对比度夹在 [0.7,1.3]，不抹掉纹理起伏
            cm = crop.mean(axis=(0, 1))
            cs = crop.std(axis=(0, 1)) + 1e-6
            ratio = np.clip(gstd / cs, 0.7, 1.3)
            crop = np.clip((crop.astype(float) - cm) * ratio + gmean, 0, 255).astype(np.uint8)
            region = crop.copy()
            if bx > 0:
                neigh = out[py:py + b, px - o:px]
                seam = dp_seam_vertical(neigh, region[:, 0:o])
                for y in range(b):
                    sx = seam[y]
                    region[y, 0:sx] = neigh[y, 0:sx]
            if by > 0:
                neigh = out[py - o:py, px:px + b]
                seam = dp_seam_horizontal(neigh, region[0:o, :])
                for x in range(b):
                    sy = seam[x]
                    region[0:sy, x] = neigh[0:sy, x]
            out[py:py + b, px:px + b] = region
    return out


def normalize_tonal(arr, radius=40):
    """去掉源图大尺度明暗渐变（光照/远近梯度）：除以局部模糊底再乘全局均值，
    保留颗粒纹理，避免绗缝小块一块亮一块暗。"""
    pil = Image.fromarray(arr).filter(ImageFilter.GaussianBlur(radius))
    bl = np.asarray(pil).astype(float) + 1.0
    src = arr.astype(float) + 1.0
    ratio = src / bl
    mean = src.mean(axis=(0, 1))
    return np.clip(ratio * mean, 0, 255).astype(np.uint8)


def mirror_edges(arr, m=12):
    """外缘窄带回镜像：只在 tile 左右/上下各 12px 回折，保证重复闭合；
    内部仍是绗缝非对称纹理，不做整幅镜像，不做羽化。"""
    arr = arr.copy()
    arr[:, :m] = arr[:, SIZE - m:][:, ::-1]
    arr[SIZE - m:, :] = arr[:m, :][::-1, :]
    return arr


def edge_score(arr):
    h = np.abs(arr[:, 0].astype(int) - arr[:, -1].astype(int)).mean()
    v = np.abs(arr[0, :].astype(int) - arr[-1, :].astype(int)).mean()
    return float(h), float(v)


def brush16(arr):
    out = Image.new('RGB', (SIZE, SIZE))
    a = Image.fromarray(arr)
    for r in range(4):
        for c in range(4):
            out.paste(a.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)),
                      (c * CELL, r * CELL))
    d = ImageDraw.Draw(out)
    for i in range(5):
        d.line([(i * CELL, 0), (i * CELL, SIZE)], fill=(30, 30, 30), width=1)
        d.line([(0, i * CELL), (SIZE, i * CELL)], fill=(30, 30, 30), width=1)
    return out


def repeat_preview(arr, rep=2, size=256):
    big = np.tile(arr, (rep, rep, 1))
    return Image.fromarray(big).resize((size, size), Image.LANCZOS)


def darken(arr, bright=0.72, color=0.92):
    """深处档：同套暗化 + 降饱和派生，不另生图。"""
    im = Image.fromarray(arr)
    im = ImageEnhance.Brightness(im).enhance(bright)
    im = ImageEnhance.Color(im).enhance(color)
    return np.asarray(im)


def build_atlas(seams):
    """回填青岩 pat_terrain.png：新绗缝瓦片进 SLOT 槽位，6/8/15 保留旧图。
    旧图集只备份一次到成品目录；grass_tile.png 铺底同步成新草地。"""
    old_path = os.path.join(ROOT, 'pat_terrain.png')
    bak = os.path.join(OUT, 'pat_terrain_旧.png')
    if not os.path.exists(bak):
        Image.open(old_path).convert('RGB').save(bak)
    atlas = Image.open(bak).convert('RGB')
    for slot, slug in SLOT.items():
        arr = darken(seams[slug]) if slot in DEEP else seams[slug]
        x = (slot % 4) * CELL_ATLAS
        y = (slot // 4) * CELL_ATLAS
        atlas.paste(Image.fromarray(arr), (x, y))
    atlas.save(old_path, optimize=True)
    Image.fromarray(seams['grass']).save(os.path.join(ROOT, 'grass_tile.png'), optimize=True)
    print('atlas ->', old_path, '| grass_tile ->', os.path.join(ROOT, 'grass_tile.png'))


def main():
    font = ImageFont.truetype(FONT, 20)
    label_w, cell = 130, 256
    sheet = Image.new('RGB', (label_w + cell * 3, cell * len(MATS) + 40), (238, 236, 228))
    sd = ImageDraw.Draw(sheet)
    for j, h in enumerate(['源图', '绗缝无缝平铺', '16 格笔刷']):
        sd.text((label_w + j * cell + 12, 10), h, fill=(40, 40, 40), font=font)

    seams = {}
    for i, (slug, file, label) in enumerate(MATS):
        im = Image.open(os.path.join(SRC, file + '.png')).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)
        src_arr = normalize_tonal(np.asarray(im))
        arr = quilt(src_arr, seed=0x5A17 + i * 977)
        arr = mirror_edges(arr)
        seams[slug] = arr
        h, v = edge_score(arr)
        tile = Image.fromarray(arr)
        tile.save(os.path.join(OUT, slug + '_seam.png'), optimize=True)
        brush16(arr).save(os.path.join(OUT, slug + '_brush16.png'), optimize=True)

        y = 40 + i * cell
        sd.text((12, y + cell // 2 - 10), label, fill=(30, 30, 30), font=font)
        sheet.paste(im, (label_w, y))
        sheet.paste(repeat_preview(arr), (label_w + cell, y))
        sheet.paste(brush16(arr), (label_w + cell * 2, y))
        print('%-9s 边缝差 横=%.1f 竖=%.1f' % (slug, h, v))

    build_atlas(seams)
    out = os.path.join(PRE, 'A1_自然地表联系表.png')
    sheet.save(out, optimize=True)
    print('ok ->', out)


if __name__ == '__main__':
    main()
