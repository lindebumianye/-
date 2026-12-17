# -*- coding: utf-8 -*-
"""把横向河岸剖面贴图按 blob 外距离场绕成岸环（硬边、无羽化）。

剖面纵向约定：水沫 -> 湿沙/卵石 -> 草坡/芦苇。
U 用极角绕 blob 一周；V 用“到 blob 的外部距离 + 团块扰动”。
仅生成测试服 overlay，不改逻辑网格。
"""
import json, os, shutil, urllib.request, zlib
import numpy as np
from PIL import Image
from 精确距离场 import edt

ROOT = r'E:\安卓工程'
TEST = r'E:\压测\服_新系统'
MAN = os.path.join(ROOT, 'styles', 'place_art', 'manifest.json')
ACTUAL_MASK = r'E:\压测\out\_batch7_mask.json'
PROFILE_URL = 'https://aka.doubaocdn.com/s/7kLb25BmJW'
PROFILE = os.path.join(ROOT, '美术源', '地表', '成品', 'shore_profile_watercolor.png')
OUT_DIR = os.path.join(ROOT, '美术源', '过渡瓦片', '岸线AI')
PREVIEW_DIR = os.path.join(ROOT, '预览', '核查_1216', 'A1打样')
CELL = 40
PAD = 3
MAX_D = PAD * CELL

# d=0 从剖面的浪沫/湿沙交界开始；120px 到草坡芦苇。
V0 = 268
V_SCALE = 4.05


def download_profile():
    if not os.path.exists(PROFILE):
        req = urllib.request.Request(PROFILE_URL, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r, open(PROFILE, 'wb') as f:
            shutil.copyfileobj(r, f)
    im = Image.open(PROFILE).convert('RGB')
    print('profile', im.size)
    return im


def mask0(rows):
    h, w = len(rows), len(rows[0])
    m = np.zeros((h, w), dtype=np.uint8)
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch not in '. ':
                m[r, c] = 1
    return np.kron(m, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)


def dist_out(inner):
    h, w = inner.shape
    d = np.where(inner, 0.0, 1e5)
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
    a = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(a.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255.0


def sample_profile(prof, u, v):
    """u/v 为像素坐标数组，边界 clamp / 横向周期。"""
    pw, ph = prof.size
    a = np.asarray(prof).astype(np.float32)
    x0 = np.floor(u).astype(np.int32)
    y0 = np.floor(v).astype(np.int32)
    fx = (u - x0)[..., None]
    fy = (v - y0)[..., None]
    x0m = x0 % pw
    x1m = (x0 + 1) % pw
    y0c = np.clip(y0, 0, ph - 1)
    y1c = np.clip(y0 + 1, 0, ph - 1)
    p00 = a[y0c, x0m]
    p01 = a[y0c, x1m]
    p10 = a[y1c, x0m]
    p11 = a[y1c, x1m]
    top = p00 * (1 - fx) + p01 * fx
    bot = p10 * (1 - fx) + p11 * fx
    return top * (1 - fy) + bot * fy


def build(name, slug):
    man = json.load(open(MAN, encoding='utf-8'))
    e = man['点位'][name]
    w, h = e['w'], e['h']
    # manifest 的 w78 mask 被写成满矩形；以引擎 W.grid 导出的真实 blob 为准。
    if os.path.exists(ACTUAL_MASK):
        actual_all = json.load(open(ACTUAL_MASK, encoding='utf-8'))
        if slug in actual_all:
            am = actual_all[slug]
            w, h = am['w'], am['h']
            cell_mask = np.asarray(am['mask'], dtype=np.uint8)
            inner0 = np.kron(cell_mask, np.ones((CELL, CELL), dtype=np.uint8)).astype(bool)
        else:
            inner0 = mask0(e['mask'])
    else:
        inner0 = mask0(e['mask'])
    pad = PAD * CELL
    W, H = (w + PAD * 2) * CELL, (h + PAD * 2) * CELL
    inner = np.pad(inner0, pad, mode='constant', constant_values=False)
    d = edt(inner)
    seed = zlib.crc32(slug.encode()) & 0xffffffff
    big = noise(W, H, 46, seed)
    mid = noise(W, H, 19, seed ^ 0x9e3779b9)
    small = noise(W, H, 7, seed ^ 0xabcdef)

    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, H / 2
    theta = np.arctan2(yy - cy, xx - cx)
    # 横向绕一周；不同边加固定相位，避免接缝总在同一侧。
    u = ((theta + np.pi) / (2 * np.pi) * prof_w_global + (seed % 997) * 0.37) % prof_w_global

    v_eff = d + (big - 0.5) * 34 + (mid - 0.5) * 12
    v = V0 + np.clip(v_eff, 0, MAX_D + 20) * V_SCALE
    rgb = sample_profile(PROF, u, v)

    # 连续沙/草岸约 2 格；第三圈只剩草坡芦苇簇，避免矩形硬框。
    bank_limit = CELL * (1.75 + 0.42 * big)
    alpha = (~inner) & (d < bank_limit) & (small > 0.18)
    ring = d / CELL
    outer_clumps = ((~inner) & (d < MAX_D) & (ring > 1.55) &
                    (big * 0.65 + mid * 0.35 > 0.62) & (small > 0.28))
    alpha |= outer_clumps
    alpha[inner] = False
    alpha &= d <= MAX_D

    rgba = np.dstack([rgb.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA')
    out_path = os.path.join(OUT_DIR, f'qm_outer_qingyan_{slug}.png')
    out.save(out_path, optimize=True)
    shutil.copy2(out_path, os.path.join(TEST, os.path.basename(out_path)))

    # 内圈直铺源画
    src_path = os.path.join(ROOT, '美术源', '点位整体图', '源_俯视试点', name + '.png')
    src = Image.open(src_path).convert('RGB').resize((w * CELL, h * CELL), Image.LANCZOS)
    src.save(os.path.join(TEST, f'place_art_qingyan_{slug}.png'))

    # 合成预览
    grass = Image.open(os.path.join(ROOT, '美术源', '地表', '成品', 'grass_seam.png')).convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    bg = Image.new('RGB', (W, H))
    for y in range(0, H, CELL):
        for x in range(0, W, CELL):
            bg.paste(grass, (x, y))
    comp = bg.convert('RGBA')
    comp.alpha_composite(out)
    comp.paste(src, (pad, pad), Image.fromarray((inner0 * 255).astype(np.uint8)))
    prev = os.path.join(PREVIEW_DIR, f'{slug}_河岸距离环_v2.png')
    comp.convert('RGB').save(prev)
    print(out_path)
    print(prev, f'cover={alpha.mean()*100:.1f}%')


if __name__ == '__main__':
    PROF = download_profile()
    prof_w_global = PROF.size[0]
    build('江心大漩涡·尸皇芋顶天', 'w78')
