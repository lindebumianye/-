# -*- coding: utf-8 -*-
"""点位外圈 3 格过渡整层（全局距离场 + 低频团块，硬 alpha）。

旧的逐格随机瓦片会形成棋盘碎块；本脚本按每个点位真实 blob 生成一张外扩
3 格的透明 overlay，拼缝在像素级连续。运行时只在外圈草地格 drawImage 切片。
"""
import json, os, shutil, zlib
import numpy as np
from PIL import Image
from 精确距离场 import edt

ROOT = r'E:\安卓工程'
MAN = os.path.join(ROOT, 'styles', 'place_art', 'manifest.json')
OUT = os.path.join(ROOT, '美术源', '过渡瓦片', '外圈整层')
TEST = r'E:\压测\服_新系统'
CELL = 40
PAD_CELLS = 3
MAX_D = CELL * PAD_CELLS
FAMILY = {
    'w73': 'rock', 'w74': 'rock', 'w75': 'rock',
    'w76': 'dark', 'w77': 'dark',
    # w78 水系改由 建河岸距离环.py 生成，禁止岩土层覆盖
}
ACTUAL_MASK = r'E:\压测\out\_batch7_mask.json'
TEX = {
    'rock': os.path.join(ROOT, '美术源', '地表', '成品', 'rock_seam.png'),
    'dark': os.path.join(ROOT, '美术源', '地表', '成品', 'darksoil_seam.png'),
    'shore': os.path.join(ROOT, '美术源', '地表', '成品', 'soil_seam.png'),
}
os.makedirs(OUT, exist_ok=True)


def chamfer_outside(inner):
    """inner=True 是点位；返回每点到最近 inner 的距离，inner 上为 0。"""
    h, w = inner.shape
    inf = 1e5
    d = np.where(inner, 0.0, inf)
    diag = 1.41421356
    for y in range(1, h):
        d[y] = np.minimum(d[y], d[y - 1] + 1)
        d[y, 1:] = np.minimum(d[y, 1:], d[y, :-1] + 1)
        d[y, 1:] = np.minimum(d[y, 1:], d[y - 1, :-1] + diag)
        d[y, :-1] = np.minimum(d[y, :-1], d[y - 1, 1:] + diag)
    for y in range(h - 2, -1, -1):
        d[y] = np.minimum(d[y], d[y + 1] + 1)
        d[y, :-1] = np.minimum(d[y, :-1], d[y, 1:] + 1)
        d[y, :-1] = np.minimum(d[y, :-1], d[y + 1, 1:] + diag)
        d[y, 1:] = np.minimum(d[y, 1:], d[y + 1, :-1] + diag)
    return d


def value_noise(w, h, step, seed):
    rng = np.random.default_rng(seed)
    gw, gh = w // step + 3, h // step + 3
    small = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(small.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255.0


def hash01(w, h, seed):
    yy, xx = np.mgrid[0:h, 0:w]
    x = (xx * 73856093) ^ (yy * 19349663) ^ (seed * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 65535).astype(np.float32) / 65535.0


def mask_from_rows(rows, cell, pad):
    h, w = len(rows), len(rows[0])
    m = np.zeros((h, w), dtype=np.uint8)
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch != '.':
                m[r, c] = 1
    m = np.kron(m, np.ones((cell, cell), dtype=np.uint8)).astype(bool)
    return np.pad(m, pad * cell, mode='constant', constant_values=False)


def repeat_tex(w, h, path):
    t = Image.open(path).convert('RGB')
    tw, th = t.size
    # 成品本身多为 512 无缝；缩到单格后按像素周期平铺，保证与运行时材质尺度一致
    t = t.resize((CELL, CELL), Image.LANCZOS)
    a = np.asarray(t)
    out = np.empty((h, w, 3), dtype=np.uint8)
    for y in range(0, h, CELL):
        for x in range(0, w, CELL):
            hh, ww = min(CELL, h - y), min(CELL, w - x)
            out[y:y+hh, x:x+ww] = a[:hh, :ww]
    return out


def build(entry):
    slug = entry['slug']
    fam = FAMILY.get(slug)
    if not fam:
        return None
    rows = entry['mask']
    pad = PAD_CELLS * CELL
    inner = None
    if os.path.exists(ACTUAL_MASK):
        aa = json.load(open(ACTUAL_MASK, encoding='utf-8'))
        if slug in aa:
            cm = np.asarray(aa[slug]['mask'], dtype=np.uint8)
            m0 = np.kron(cm, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)
            inner = np.pad(m0, pad, mode='constant', constant_values=False)
    if inner is None:
        inner = mask_from_rows(rows, CELL, PAD_CELLS)
    h, w = inner.shape
    dist = edt(inner)
    seed = zlib.crc32(slug.encode('utf-8')) & 0xffffffff
    n_big = value_noise(w, h, 34, seed)
    n_mid = value_noise(w, h, 13, seed ^ 0x9e3779b9)
    n_small = value_noise(w, h, 5, seed ^ 0x1234abcd)
    hf = hash01(w, h, seed ^ 0x51a7)
    n = n_big * 0.62 + n_mid * 0.28 + n_small * 0.10

    # 1) 贴边碎石/岩土舌：只在中高频团块允许的位置出现，刻意断开成弧段，
    #    不绕 blob 形成完整外圈边框。
    edge_w = CELL * (0.10 + 0.52 * n_mid)
    near = (~inner) & (dist < edge_w) & (n_big > 0.30) & (n_small > 0.30)

    # 2) 向草地伸出的不规则岩舌：低频高值区才延伸到 1.5~2 格。
    lobe_w = CELL * (0.25 + 1.55 * n_big)
    lobes = ((~inner) & (dist < lobe_w) & (n_big > 0.58) &
             (n_mid > 0.43) & (n_small > 0.27))

    # 3) 外圈碎石/岩土飞地：按距离环降低密度，整块噪声成簇，不做逐格骰子。
    ring = dist / CELL
    patch_thr = np.where(ring < 1.0, 0.62,
                np.where(ring < 2.0, 0.73, 0.85))
    patches = ((~inner) & (dist < MAX_D) & (ring >= 0.45) &
               (n > patch_thr) & (n_mid > 0.45) & (n_small > 0.25))
    # 最远环再打碎一点，避免形成完整环带。
    patches &= ~((ring >= 2.0) & (hf < 0.22))
    alpha = near | lobes | patches

    # 4) 只保留与主体距离不超过 3 格的像素；二值硬边。
    alpha &= dist <= MAX_D
    alpha[inner] = False

    rgb = repeat_tex(w, h, TEX[fam])
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = rgb
    rgba[:, :, 3] = (alpha * 255).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    name = f'qm_outer_qingyan_{slug}.png'
    im.save(os.path.join(OUT, name), optimize=True)
    shutil.copy2(os.path.join(OUT, name), os.path.join(TEST, name))

    # 预览：铺草地底
    grass = repeat_tex(w, h, os.path.join(ROOT, '美术源', '地表', '成品', 'grass_seam.png'))
    bg = Image.fromarray(grass, 'RGB').convert('RGBA')
    bg.alpha_composite(im)
    prev = os.path.join(OUT, f'预览_{slug}.png')
    bg.convert('RGB').save(prev)
    print(slug, fam, f'{w}x{h}', f'cover={alpha.mean()*100:.1f}%', prev)
    return prev


def main():
    data = json.load(open(MAN, encoding='utf-8'))
    items = data.get('点位') or data.get('places') or []
    if isinstance(items, dict):
        items = list(items.values())
    prevs = []
    for e in items:
        p = build(e)
        if p:
            prevs.append(p)
    # 联系表
    if prevs:
        ims = [Image.open(p).convert('RGB') for p in prevs]
        tw = 360
        thumbs = []
        for im in ims:
            th = int(im.height * tw / im.width)
            thumbs.append(im.resize((tw, th), Image.LANCZOS))
        cols = 3
        rows = (len(thumbs) + cols - 1) // cols
        rh = max(i.height for i in thumbs)
        sheet = Image.new('RGB', (cols * tw, rows * rh), (226, 234, 224))
        for k, im in enumerate(thumbs):
            sheet.paste(im, ((k % cols) * tw, (k // cols) * rh))
        out = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', '外圈三格过渡整层.png')
        sheet.save(out)
        print('contact', out)

if __name__ == '__main__':
    main()
