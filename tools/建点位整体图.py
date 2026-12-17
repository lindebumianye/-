# -*- coding: utf-8 -*-
"""第 15/16/17 批：点位整体贴图生成器（B1 水系 11 名）
   输入：美术源/点位整体图/源/<点位名>.png（整幅底画）
         styles/place_art/manifest.json（blob 包围盒 + mask 行串，tools/建点位图清单.js 产物）
   输出：styles/place_art/place_art_<skin>_<slug>.png（扁平文件名，静态白名单只放行一级文件）
     · qingyan  CELL=40px/格  原画淡彩
     · dark     CELL=40px/格  压暗去饱和 + 冷调统一
     · pixel_a  CELL=32px/格  降采样 + 8 色量化
   分层口径（第 16 批）：岸格 B 保留源画岸景，内圈 # 出水。
   融合口径（第 17 批）：内圈水面不再用原生石板水贴图，改用源画强模糊的淡彩柔化层，
     与岸格同一套源画色调；岸格邻接内圈的交界格做 1 格羽化（源画 55% + 柔化层 45%），
     消除内水/外滩的硬切画框感。
   跑法：py -3 tools/建点位整体图.py [点位名...]
"""
import json, os, sys
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'styles', 'place_art')
SRC = os.path.join(ROOT, '美术源', '点位整体图', '源')
man = json.load(open(os.path.join(ART, 'manifest.json'), encoding='utf-8'))
CELL = man['格像素']

# 整图保留（瀑布柱+潭面，本身即水景为主）；其余点位走“内水外滩”分层
SOURCE_KEEP = {'毒水瀑布'}

NEI = ((1, 0), (-1, 0), (0, 1), (0, -1))


def bank_cells(mask):
    h, w = len(mask), len(mask[0])
    S = {(r, c) for r, row in enumerate(mask) for c, ch in enumerate(row) if ch in '#B'}
    bank = {(r, c) for r, row in enumerate(mask) for c, ch in enumerate(row) if ch == 'B'}
    return S, bank


def compose(src, b, cell, skin):
    """内水外滩 + 交界羽化：内圈贴源画柔化层，岸格留源画，交界格两色混合。
       mode=land（山地/林地/花海/势力）：整块源画直铺，硬切边界，不模糊、不羽化。"""
    w, h, slug = b['w'], b['h'], b['slug']
    res = src.resize((w * cell, h * cell), Image.LANCZOS)
    if b.get('mode') == 'land':
        return res
    if b['_name'] in SOURCE_KEEP:
        return res
    S, bank = bank_cells(b['mask'])
    interior = S - bank
    # 源画强模糊 → 淡彩柔化层（去掉岸石草木硬形状，保留源画水色调子）
    blur = res.filter(ImageFilter.GaussianBlur(cell * 0.85))
    # 交界岸格：邻接内圈的岸格，做羽化过渡
    boundary = set()
    for r, c in bank:
        for dr, dc in NEI:
            if (r + dr, c + dc) in interior:
                boundary.add((r, c))
                break
    bp = blur.load()
    rp = res.load()
    for r in range(h):
        for c in range(w):
            if (r, c) not in S:
                continue
            for y in range(r * cell, (r + 1) * cell):
                for x in range(c * cell, (c + 1) * cell):
                    if (r, c) in interior:
                        rp[x, y] = bp[x, y]
                    elif (r, c) in boundary:
                        br, bg, bb = bp[x, y]
                        rr, rg, rb = rp[x, y]
                        rp[x, y] = (int(rr * 0.55 + br * 0.45),
                                    int(rg * 0.55 + bg * 0.45),
                                    int(rb * 0.55 + bb * 0.45))
    return res


def vignette(im, strength=0.42):
    """四周压暗的软晕影（L 蒙版 256 径向渐变缩放，纯 Pillow）。"""
    w, h = im.size
    g = Image.radial_gradient('L')
    g = g.resize((w, h), Image.BILINEAR)
    dark = Image.new('RGB', (w, h), (8, 16, 15))
    mask = g.point(lambda v: int(v * strength))
    return Image.composite(dark, im, mask)


def make_dark(base):
    im = ImageEnhance.Color(base).enhance(0.62)
    im = ImageEnhance.Brightness(im).enhance(0.60)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    tint = Image.new('RGB', im.size, (10, 22, 22))
    im = Image.blend(im, tint, 0.14)
    im = vignette(im, 0.38)
    return im


def make_pixel(base, w, h, cell):
    im = base.resize((w * cell, h * cell), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.10)
    im = ImageEnhance.Color(im).enhance(1.18)
    q = im.quantize(colors=8, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    return q.convert('RGB')


def main(only=None):
    for name, b in man['点位'].items():
        if only and name not in only:
            continue
        b['_name'] = name
        sp = os.path.join(SRC, name + '.png')
        src = Image.open(sp).convert('RGB')
        w, h = b['w'], b['h']
        base40 = compose(src, b, CELL['qingyan'], 'qingyan')
        dark40 = compose(src, b, CELL['dark'], 'dark')
        pixel32 = compose(src, b, CELL['pixel_a'], 'pixel_a')
        outs = {
            'qingyan': base40,
            'dark': make_dark(dark40),
            'pixel_a': make_pixel(pixel32, w, h, CELL['pixel_a']),
        }
        for skin, im in outs.items():
            p = os.path.join(ART, 'place_art_%s_%s.png' % (skin, b['slug']))
            im.save(p, optimize=True)
            cols = len(im.convert('RGB').getcolors(maxcolors=1 << 20) or [])
            print('%-4s %-6s %-8s %s  %dx%d  colors=%d  %dKB' % (b['slug'], name, skin, im.size, im.size[0], im.size[1], cols, os.path.getsize(p) // 1024))


if __name__ == '__main__':
    main(set(sys.argv[1:]) or None)
