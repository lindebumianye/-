# -*- coding: utf-8 -*-
"""L3 点位边缘过渡（硬裁切，不羽化）。

思路：点位源画仍按整块生成，但在 blob 外圈 0.3~0.5 格内用低频团块噪声做
“外侧地表侵入”，把规则格边咬成沿植被/岩缝的自然轮廓；高频哈希只保留少量
碎石/岩块飞地。所有 alpha 都是 0/255，不做高斯模糊或半透明渐变。

逻辑网格不变；这里只改每格切片的像素内容。
"""
import numpy as np
from PIL import Image

# 各族侵入深度（占一格边长比例）与飞地密度
FAMILY_CFG = {
    'mountain': {'depth': 0.42, 'island': 0.994, 'step': 0.30},
    'dark':     {'depth': 0.50, 'island': 0.992, 'step': 0.27},
    'soil':     {'depth': 0.36, 'island': 0.995, 'step': 0.32},
    'forest':   {'depth': 0.38, 'island': 0.993, 'step': 0.34},
    'flower':   {'depth': 0.34, 'island': 0.996, 'step': 0.34},
    'water':    {'depth': 0.30, 'island': 1.000, 'step': 0.42},
    'default':  {'depth': 0.40, 'island': 0.994, 'step': 0.31},
}


def blob_mask(mask_rows, cell):
    h, w = len(mask_rows), len(mask_rows[0])
    m = np.zeros((h, w), dtype=np.uint8)
    for r, row in enumerate(mask_rows):
        for c, ch in enumerate(row):
            if ch != '.':
                m[r, c] = 1
    return np.kron(m, np.ones((cell, cell), dtype=np.uint8)).astype(bool)


def inside_distance(keep):
    """到 blob 外部的近似欧氏距离（chamfer 两遍扫描）。"""
    h, w = keep.shape
    inf = 1e4
    d = np.where(keep, inf, 0.0)
    diag = 1.41421356
    for y in range(1, h):
        d[y, :] = np.minimum(d[y, :], d[y - 1, :] + 1.0)
        d[y, 1:] = np.minimum(d[y, 1:], d[y, :-1] + 1.0)
        d[y, 1:] = np.minimum(d[y, 1:], d[y - 1, :-1] + diag)
        d[y, :-1] = np.minimum(d[y, :-1], d[y - 1, 1:] + diag)
    for y in range(h - 2, -1, -1):
        d[y, :] = np.minimum(d[y, :], d[y + 1, :] + 1.0)
        d[y, :-1] = np.minimum(d[y, :-1], d[y, 1:] + 1.0)
        d[y, :-1] = np.minimum(d[y, :-1], d[y + 1, 1:] + diag)
        d[y, 1:] = np.minimum(d[y, 1:], d[y + 1, :-1] + diag)
    return d


def _hash01(w, h, seed):
    yy, xx = np.mgrid[0:h, 0:w]
    x = (xx * 73856093) ^ (yy * 19349663) ^ (int(seed) * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    x = x ^ (x >> 16)
    return (x & 65535).astype(np.float32) / 65535.0


def edge_keep_mask(mask_rows, cell, seed, family='default'):
    cfg = FAMILY_CFG.get(family, FAMILY_CFG['default'])
    S0 = blob_mask(mask_rows, cell)
    pad = cell
    S = np.pad(S0, pad, mode='constant', constant_values=False)
    h, w = S.shape
    din_pad = inside_distance(S)
    din = din_pad[pad:-pad, pad:-pad]
    S = S0
    h, w = S.shape

    step = max(5, int(round(cell * cfg['step'])))
    gh, gw = h // step + 3, w // step + 3
    rng = np.random.default_rng(int(seed) & 0xffffffff)
    low_img = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
    nlow = np.asarray(low_img.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255.0
    hf = _hash01(w, h, seed ^ 0x51A7)

    max_depth = cell * cfg['depth']
    depth = max_depth * (0.42 + 0.58 * nlow) + cell * 0.05 * (hf - 0.5)
    eroded = S & (din < depth)

    keep = S & ~eroded
    if cfg['island'] < 1.0:
        # 侵蚀带内少量同源岩块/灌丛飞地，打破连续草线
        islands = eroded & (hf > cfg['island']) & (nlow > 0.52)
        keep |= islands
    return S, keep


def tiled_fill(size_wh, cell, tile_path):
    w, h = size_wh
    tile = Image.open(tile_path).convert('RGB').resize((cell, cell), Image.LANCZOS)
    arr = np.asarray(tile)
    out = np.empty((h, w, 3), dtype=np.uint8)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            hh = min(cell, h - y)
            ww = min(cell, w - x)
            out[y:y + hh, x:x + ww] = arr[:hh, :ww]
    return Image.fromarray(out)


def apply_hard_edge(im, mask_rows, cell, seed, family, fill_tile_path):
    """返回 RGB：侵蚀带填外侧地表瓦片，主体按硬 mask 贴回；无 alpha 渐变。"""
    w, h = im.size
    S, keep = edge_keep_mask(mask_rows, cell, seed, family)
    fill = tiled_fill((w, h), cell, fill_tile_path)
    out = fill.copy()
    out.paste(im, (0, 0), Image.fromarray((keep * 255).astype(np.uint8)))
    return out
