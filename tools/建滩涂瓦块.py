# -*- coding: utf-8 -*-
"""第 35 批：三大江口湾滩涂瓦块（仅测试服）。

口径：滩涂 blob 边缘格 = 岸边瓦块（草→湿沙卵石→沫线→浅水，按到邻陆距离取样，
斜角自动成圆弧岸）；内部格 = 对应江色的浅水瓦块。三种浅水：黄/江/碧。
烘焙进 place_art_qingyan_<slug>.png，运行时 placeAt 无需改动。
"""
import json, os, shutil, urllib.request, zlib
import numpy as np
from PIL import Image
from 精确距离场 import edt

ROOT = r'E:\安卓工程'
TEST = r'E:\压测\服_新系统'
MASK = r'E:\压测\out\_tantu_mask.json'
OUT = os.path.join(ROOT, '美术源', '滩涂')
PRE = os.path.join(ROOT, '预览', '核查_1216', 'A1打样')
CELL = 40
os.makedirs(OUT, exist_ok=True)

SHALLOW = {
    'huang': ('黄', 'https://aka.doubaocdn.com/s/rNH63cPUwx'),
    'jiang': ('江', 'https://aka.doubaocdn.com/s/RRQyZn6fM0'),
    'bi': ('碧', 'https://aka.doubaocdn.com/s/YL36220dAM'),
}
FAMILY = {'w02': 'bi', 'w04': 'bi', 'w05': 'jiang', 'w07': 'huang', 'w08': 'huang', 'w10': 'jiang'}


def fetch(url, path):
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r, open(path, 'wb') as f:
            shutil.copyfileobj(r, f)
    im = Image.open(path).convert('RGB')
    w, h = im.size
    return im.crop((int(w * .06), int(h * .06), int(w * .94), int(h * .94)))


def mirror(arr, m=10):
    a = arr.copy()
    S = a.shape[0]
    a[:, :m] = a[:, S - m:][:, ::-1]
    a[S - m:, :] = a[:m, :][::-1, :]
    return a


def build_strip(fam, shallow_img):
    """256×512 岸剖面：v0 草 → v512 浅水；草保持运行时 256 原生尺度。"""
    grass = Image.open(os.path.join(ROOT, '美术源', '地表', '成品', 'grass_seam.png')).convert('RGB')
    prof = Image.open(os.path.join(ROOT, '美术源', '地表', '成品', 'shore_profile_watercolor.png')).convert('RGB')
    pw, ph = prof.size
    sand = prof.crop((0, int(ph * .40), pw, int(ph * .56))).resize((256, 110), Image.LANCZOS)
    foam = prof.crop((0, int(ph * .35), pw, int(ph * .40))).resize((256, 30), Image.LANCZOS)
    sh = shallow_img.resize((256, 256), Image.LANCZOS).crop((0, 0, 256, 182))
    strip = Image.new('RGB', (256, 512))
    strip.paste(grass.crop((0, 0, 256, 190)), (0, 0))
    strip.paste(sand, (0, 190))
    strip.paste(foam, (0, 300))
    strip.paste(sh, (0, 330))
    return strip


def mirror_field(s256, size=512):
    """2×2 镜像拼成连续大场，供内部格按绝对坐标裁，格间纹理连续。"""
    top = np.concatenate([s256, s256[:, ::-1]], axis=1)
    bot = top[::-1, :]
    return np.concatenate([top, bot], axis=0)[:size, :size]


def sample(img_arr, u, v):
    H, W = img_arr.shape[:2]
    x0 = np.floor(u).astype(np.int32) % W
    x1 = (x0 + 1) % W
    y0 = np.clip(np.floor(v).astype(np.int32), 0, H - 1)
    y1 = np.clip(y0 + 1, 0, H - 1)
    fx = (u - np.floor(u))[..., None]
    fy = (v - np.floor(v))[..., None]
    a = img_arr.astype(np.float32)
    top = a[y0, x0] * (1 - fx) + a[y0, x1] * fx
    bot = a[y1, x0] * (1 - fx) + a[y1, x1] * fx
    return (top * (1 - fy) + bot * fy).astype(np.uint8)


def bake(slug, entry, strip, field):
    m = np.asarray(entry['mask'], dtype=np.uint8)
    h, w = m.shape
    pad = np.pad(m, 1, constant_values=0)
    surf = np.asarray(entry['surf'], dtype=np.int32)
    land = (pad == 0) & (surf != 1)
    # 全 blob 一次性距离场：岸带沿整体轮廓走，格间不重启弧线
    P = CELL
    seed = np.kron(land, np.ones((P, P), dtype=bool))
    D = edt(seed)
    out = np.zeros((h * CELL, w * CELL, 3), dtype=np.uint8)
    sa = np.asarray(strip)
    off = zlib.crc32(slug.encode()) % 256
    for r in range(h):
        for c in range(w):
            if not m[r, c]:
                continue
            d = D[(r + 1) * P:(r + 2) * P, (c + 1) * P:(c + 2) * P]
            v = d * (512.0 / CELL)
            yy, xx = np.mgrid[0:CELL, 0:CELL]
            u = ((c * CELL + xx) + (r * CELL + yy)) * 0.5 + off
            pix = sample(sa, u % 256, np.clip(v, 0, 511))
            inner = field[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL]
            pix = np.where((v >= 511)[..., None], inner, pix)
            out[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = pix
    return Image.fromarray(out)


def main():
    masks = json.load(open(MASK, encoding='utf-8'))
    strips, shallows = {}, {}
    for fam, (cn, url) in SHALLOW.items():
        img = fetch(url, os.path.join(OUT, f'浅水_{cn}.png'))
        s256 = mirror(np.asarray(img.resize((256, 256), Image.LANCZOS)))
        shallows[fam] = mirror_field(s256)
        strips[fam] = build_strip(fam, img)
        strips[fam].save(os.path.join(OUT, f'岸剖面_{cn}.png'))
    previews = []
    grass = Image.open(os.path.join(ROOT, '美术源', '地表', '成品', 'grass_seam.png')).convert('RGB')
    for slug, entry in masks.items():
        fam = FAMILY[slug]
        im = bake(slug, entry, strips[fam], shallows[fam])
        im.save(os.path.join(OUT, f'滩涂_{slug}.png'))
        dst = os.path.join(TEST, f'place_art_qingyan_{slug}.png')
        im.save(dst)
        # 预览：草底 + blob
        W, H = im.size
        bg = Image.new('RGB', (W + 80, H + 80))
        for y in range(0, bg.height, 256):
            for x in range(0, bg.width, 256):
                bg.paste(grass, (x, y))
        bg.paste(im, (40, 40))
        p = os.path.join(OUT, f'预览_{slug}.png')
        bg.save(p)
        previews.append((slug, entry['name'], p))
        print('baked', slug, entry['name'], im.size)
    # 联系表 3×2
    tw = 440
    sheet = Image.new('RGB', (tw * 3, tw * 2), (235, 238, 232))
    from PIL import ImageDraw, ImageFont
    d = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 20)
    for k, (slug, name, p) in enumerate(previews):
        im = Image.open(p).resize((tw, tw), Image.LANCZOS)
        x, y = (k % 3) * tw, (k // 3) * tw
        sheet.paste(im, (x, y))
        d.text((x + 8, y + 6), f'{name} {slug}', font=font, fill=(20, 30, 25))
    out = os.path.join(PRE, '滩涂六处联系表.png')
    sheet.save(out)
    print('contact', out)


if __name__ == '__main__':
    main()
