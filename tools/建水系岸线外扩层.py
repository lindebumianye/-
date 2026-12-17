# -*- coding: utf-8 -*-
"""w78 水系岸线外扩层：
1) 下载 AI 按真实外扩框补出的河岸图；
2) 只取 blob 外 3 格，用距离场+噪声做硬边/簇状裁切；
3) 同步一张未经旧岩土过渡处理的 qingyan 内圈直铺图到测试服。
仅本地测试服，不覆盖正式产物。
"""
import json, os, shutil, urllib.request, zlib
import numpy as np
from PIL import Image

ROOT = r'E:\安卓工程'
TEST = r'E:\压测\服_新系统'
NAME = '江心大漩涡·尸皇芋顶天'
SLUG = 'w78'
URL = 'https://aka.doubaocdn.com/s/m38jzIRFfx'
PAD_CELLS = 3
CELL = 40
MAX_D = PAD_CELLS * CELL

OUT_DIR = os.path.join(ROOT, '美术源', '过渡瓦片', '岸线AI')
os.makedirs(OUT_DIR, exist_ok=True)
AI_PATH = os.path.join(OUT_DIR, SLUG + '_岸线生成.png')
OVERLAY_PATH = os.path.join(OUT_DIR, 'qm_outer_qingyan_' + SLUG + '.png')
PREVIEW_PATH = os.path.join(ROOT, '预览', '核查_1216', 'A1打样', 'w78_岸线外扩合成.png')
SRC_PATH = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点', NAME + '.png')


def download():
    if not os.path.exists(AI_PATH):
        req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r, open(AI_PATH, 'wb') as f:
            shutil.copyfileobj(r, f)
    im = Image.open(AI_PATH).convert('RGB')
    print('ai', im.size)
    return im


def mask_rows(rows):
    h, w = len(rows), len(rows[0])
    m = np.zeros((h, w), dtype=np.uint8)
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch not in '. ':
                m[r, c] = 1
    return np.kron(m, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)


def outside_distance(inner):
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


def noise(w, h, step, seed):
    rng = np.random.default_rng(seed)
    gw, gh = w // step + 3, h // step + 3
    small = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(small.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255.0


def build_overlay(entry, ai):
    w, h = entry['w'], entry['h']
    pad = PAD_CELLS * CELL
    W, H = (w + PAD_CELLS * 2) * CELL, (h + PAD_CELLS * 2) * CELL
    ai = ai.resize((W, H), Image.LANCZOS)
    inner0 = mask_rows(entry['mask'])
    inner = np.pad(inner0, pad, mode='constant', constant_values=False)
    dist = outside_distance(inner)
    seed = zlib.crc32(SLUG.encode()) & 0xffffffff
    big = noise(W, H, 42, seed)
    mid = noise(W, H, 17, seed ^ 0x9e3779b9)
    small = noise(W, H, 7, seed ^ 0x12345)

    # 连续岸线只保留约 1.2-2.1 格；外缘随水势/草坡团块进退。
    bank_limit = CELL * (1.15 + 0.72 * big) + CELL * 0.18 * (mid - 0.5)
    alpha = (~inner) & (dist < bank_limit) & (small > 0.24)

    # 第二、三圈只留芦苇/卵石/草簇，不铺完整草皮，避免矩形外框。
    ring = dist / CELL
    island_thr = np.where(ring < 2.0, 0.66, 0.78)
    islands = ((~inner) & (dist < MAX_D) & (ring > 1.35) &
               (big * 0.65 + mid * 0.35 > island_thr) & (small > 0.30))
    alpha |= islands
    alpha[inner] = False
    alpha &= dist <= MAX_D

    rgba = np.dstack([np.asarray(ai), (alpha * 255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA')
    out.save(OVERLAY_PATH, optimize=True)
    shutil.copy2(OVERLAY_PATH, os.path.join(TEST, os.path.basename(OVERLAY_PATH)))
    print('overlay', OVERLAY_PATH, f'{alpha.mean()*100:.1f}%')

    # 合成预览：草底 + 外岸 + 内圈直铺
    grass_path = os.path.join(ROOT, '美术源', '地表', '成品', 'grass_seam.png')
    grass_tile = Image.open(grass_path).convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    bg = Image.new('RGB', (W, H))
    for y in range(0, H, CELL):
        for x in range(0, W, CELL):
            bg.paste(grass_tile, (x, y))
    comp = bg.convert('RGBA')
    comp.alpha_composite(out)
    src = Image.open(SRC_PATH).convert('RGB').resize((w * CELL, h * CELL), Image.LANCZOS)
    comp.paste(src, (pad, pad), Image.fromarray((inner0 * 255).astype(np.uint8)))
    comp.convert('RGB').save(PREVIEW_PATH)
    print('preview', PREVIEW_PATH)

    # 测试服内圈：直接用水彩源画，不再叠旧的内缘草侵蚀。
    inner_test = os.path.join(TEST, f'place_art_qingyan_{SLUG}.png')
    src.save(inner_test)
    print('inner test', inner_test)


def main():
    man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
    entry = man['点位'][NAME]
    ai = download()
    build_overlay(entry, ai)

if __name__ == '__main__':
    main()
