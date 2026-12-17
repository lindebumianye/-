# -*- coding: utf-8 -*-
"""v4 全图 + 青茅山核心放大 + 北半张（几字北拱/碧龙江接点）"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SRC = Path(r'E:\安卓工程\runtime\大地图.json')
OUT = Path(r'E:\压测\预览')
OUT.mkdir(parents=True, exist_ok=True)

d = json.loads(SRC.read_text(encoding='utf-8'))
g = d['grid']
ROWS, COLS = len(g), len(g[0])
AREAS = d['PLACE_AREAS']
REGIONS = d['REGIONS']
META = d.get('meta', {})

SUBS = {'白骨原', '黄金山', '月兰花海', '地下溶洞·灵泉', '月兰花田', '大瀑布', '深潭·苦贝', '溪流分支',
        '野松林', '狗熊岭', '月下竹林', '山鹿草甸', '山溪瀑布', '猴群石林', '毒虫崖', '狮子岭',
        '黑棘林', '寒潭', '铁鳞坡', '刺棘林', '豺狼领地', '赤炎坡', '轰雷山·禁地'}
BEACH = {'江口', '江湾', '深水', '碧口', '碧湾', '深潭',
         '黄口', '黄湾', '深淤'}

FIX = {
    '草地': (104, 138, 80),
    '青茅山': (54, 82, 54),
    '竹林': (76, 106, 64),
    '山岩': (88, 86, 90),
    '黄龙江': (62, 114, 168),
    '赤龙江': (146, 78, 66),
    '碧龙江': (52, 142, 142),
    '浅滩': (146, 206, 206),
    '江滩': (146, 206, 206),
    '桥': (214, 176, 104),
    '渡口': (236, 138, 66),
    '寨墙': (92, 82, 70),
    '路': (158, 148, 124),
    '寨门': (214, 194, 146),
}
CAT = {
    '核心': (72, 106, 68),
    '资源': (190, 166, 96),
    '危险': (178, 98, 90),
    '势力': (152, 126, 182),
    '群山': (130, 134, 124),
    '禁地': (96, 88, 112),
    '江滩': (150, 202, 202),
}


def mix(a, b, t):
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def darker(c, t=0.72):
    return tuple(int(v * t) for v in c)


GRASS = FIX['草地']
TILE = dict(FIX)
for name, a in AREAS.items():
    cat = a.get('类别', '资源')
    base = CAT.get(cat, (140, 150, 120))
    TILE[name] = mix(GRASS, base, 0.62)
    TILE[name + '·深处'] = mix(GRASS, darker(base, 0.62), 0.85)

FONT = r'C:\Windows\Fonts\msyh.ttc'


def draw_map(S, crop=None, labels='big', label_px=18, small_px=13, marks=None):
    r0, r1, c0, c1 = crop if crop else (0, ROWS, 0, COLS)
    W, H = int((c1 - c0) * S), int((r1 - r0) * S)
    img = Image.new('RGB', (W, H), (24, 26, 28))
    px = img.load()
    for r in range(r0, r1):
        row = g[r]
        for c in range(c0, c1):
            col = TILE.get(row[c]) or mix(GRASS, (255, 255, 255), 0.08)
            x0, y0 = int((c - c0) * S), int((r - r0) * S)
            x1, y1 = int((c - c0 + 1) * S) + 1, int((r - r0 + 1) * S) + 1
            for y in range(y0, min(y1, H)):
                for x in range(x0, min(x1, W)):
                    px[x, y] = col

    dr = ImageDraw.Draw(img, 'RGBA')
    f_lbl = ImageFont.truetype(FONT, label_px)
    f_small = ImageFont.truetype(FONT, small_px)
    placed = []

    def put(x, y, text, font, fill=(240, 238, 230), bg=(18, 18, 20, 196), pad=4):
        tw = dr.textlength(text, font=font)
        th = font.size + 3
        for dy in [0, -th - 3, th + 3, -2 * (th + 3), 2 * (th + 3),
                   -3 * (th + 3), 3 * (th + 3), -4 * (th + 3), 4 * (th + 3)]:
            bx0, by0 = x - tw / 2 - pad, y - th / 2 + dy
            box = (bx0, by0, bx0 + tw + 2 * pad, by0 + th)
            if box[0] < 3 or box[2] > W - 3 or box[1] < 3 or box[3] > H - 3:
                continue
            if any(not (box[2] < p[0] or box[0] > p[2] or box[3] < p[1] or box[1] > p[3]) for p in placed):
                continue
            dr.rectangle(box, fill=bg)
            dr.text((bx0 + pad, by0 + 2), text, font=font, fill=fill)
            placed.append(box)
            return True
        return False

    for name, a in AREAS.items():
        if name in SUBS or name in BEACH:
            continue
        cat = a.get('类别', '资源')
        col = CAT.get(cat, (140, 150, 120))
        x, y = (a['c'] - c0) * S, (a['r'] - r0) * S
        dr.ellipse([x - a['ry'] * S, y - a['rx'] * S, x + a['ry'] * S, y + a['rx'] * S],
                   outline=darker(col, 0.45) + (200,), width=2)

    for name, a in AREAS.items():
        if name in SUBS or name in BEACH:
            continue
        r, c = a['r'], a['c']
        if not (r0 <= r <= r1 and c0 <= c <= c1):
            continue
        x, y = (c - c0) * S, (r - r0) * S
        dr.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 255, 255, 210))
        put(x, y - 16, name, f_lbl)

    if labels == 'all':
        for name in SUBS:
            a = AREAS.get(name)
            if not a:
                continue
            x, y = (a['c'] - c0) * S, (a['r'] - r0) * S
            dr.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(240, 230, 184, 235))
            put(x, y - 14, name, f_small, fill=(240, 234, 202))

    for name in BEACH:
        a = AREAS.get(name)
        if not a:
            continue
        r, c = a['r'], a['c']
        if not (r0 <= r <= r1 and c0 <= c <= c1):
            continue
        x, y = (c - c0) * S, (r - r0) * S
        dr.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(170, 245, 245, 240), width=2)
        put(x, y + 18, name, f_small, fill=(196, 244, 244))

    for name, v in REGIONS.items():
        r, c = v['gate']['r'], v['gate']['c']
        if not (r0 - 30 <= r <= r1 + 30 and c0 - 30 <= c <= c1 + 30):
            continue
        x, y = (c - c0) * S, (r - r0) * S
        dr.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(255, 226, 110, 255),
                   outline=(90, 70, 10, 255), width=2)
        put(x, y - 22, name, f_lbl, fill=(255, 242, 176), bg=(46, 38, 10, 220))

    core = AREAS['青茅山']
    x, y = (core['c'] - c0) * S, (core['r'] - r0) * S
    dr.ellipse([x - core['ry'] * S, y - core['rx'] * S, x + core['ry'] * S, y + core['rx'] * S],
               outline=(255, 255, 255, 235), width=3)

    for nm, (r, c) in [('黄龙江', (56, 14)), ('赤龙江', (346, 92)), ('碧龙江', (177, 322))]:
        if r0 <= r <= r1 and c0 <= c <= c1:
            dr.text(((c - c0) * S, (r - r0) * S), nm,
                    font=ImageFont.truetype(FONT, int(S * 4)), fill=(198, 228, 255))
    return img, placed


def compose(map_img, title, sub, legend=None, bar_h=78, legend_h=0):
    W, H = map_img.size
    total_h = bar_h + H + legend_h
    canvas = Image.new('RGB', (W, total_h), (14, 14, 16))
    canvas.paste(map_img, (0, bar_h))
    dr = ImageDraw.Draw(canvas, 'RGBA')
    f_t = ImageFont.truetype(FONT, 34)
    f_s = ImageFont.truetype(FONT, 17)
    dr.rectangle([0, 0, W, bar_h], fill=(14, 14, 16, 255))
    dr.text((20, 8), title, font=f_t, fill=(242, 238, 222))
    dr.text((22, 48), sub, font=f_s, fill=(168, 166, 158))
    if legend:
        y0 = bar_h + H
        dr.rectangle([0, y0, W, total_h], fill=(16, 16, 18, 255))
        bw = 210
        per_row = max(1, W // bw)
        for i, (nm, col) in enumerate(legend):
            cx = 20 + (i % per_row) * bw
            cy = y0 + 16 + (i // per_row) * 32
            dr.rectangle([cx, cy, cx + 18, cy + 18], fill=col + (255,), outline=(0, 0, 0, 255))
            dr.text((cx + 26, cy - 1), nm, font=f_s, fill=(228, 226, 216))
    return canvas


def count(v):
    for r in range(ROWS):
        for c in range(COLS):
            if g[r][c] == v:
                yield (r, c)


nb = sum(1 for _ in count('桥')); nf = sum(1 for _ in count('渡口'))

# ---------- 全图 ----------
S = 6
m, placed = draw_map(S, label_px=23, small_px=16)
legend = [('青茅山核心区', CAT['核心']), ('资源点', CAT['资源']), ('危险区', CAT['危险']),
          ('势力', CAT['势力']), ('群山', CAT['群山']), ('禁地', CAT['禁地']),
          ('黄龙江（几字）', FIX['黄龙江']), ('赤龙江', FIX['赤龙江']), ('碧龙江', FIX['碧龙江']),
          ('桥 %d 格' % nb, FIX['桥']), ('渡口 %d 格（6 对）' % nf, FIX['渡口']),
          ('江滩刷怪节点 ×9', (150, 202, 202)), ('村寨寨门', (255, 226, 110))]
full = compose(m, '南疆大地图 · v4 本地待发（黄龙江已改几字形）',
               '360 × 480 格　　50 片大区　　%d 个地点　　黄龙江 %s 格：源出西北→北拱→西南下折→V 形折肘→东南入海；桥 %d 格、渡口 %d 对'
               % (META.get('地点总数', 90), META.get('江格数', {}).get('黄龙江', 3362) if isinstance(META.get('江格数'), dict) else 3362, nb, nf // 2),
               legend, legend_h=140)
p1 = OUT / '南疆全图_v4.png'
full.save(p1)
print('saved', p1, full.size, 'labels', len(placed))

# ---------- 青茅山核心放大 ----------
core = AREAS['青茅山']
M = 22
crop = (max(0, core['r'] - core['rx'] - M), min(ROWS, core['r'] + core['rx'] + M),
        max(0, core['c'] - core['ry'] - M), min(COLS, core['c'] + core['ry'] + M))
m2, placed2 = draw_map(13, crop=crop, labels='all', label_px=38, small_px=26)
full2 = compose(m2, '青茅山核心区 · 放大（v4）',
                '40 × 44 格椭圆（5,517 格）　　23 个子地点　　三寨：白家寨（西北）/ 古月寨（东北）/ 熊家寨（南）　　黄龙江干流从核心北缘外 13 格绕过，转东南')
p2 = OUT / '青茅山_核心放大_v4.png'
full2.save(p2)
print('saved', p2, full2.size, 'labels', len(placed2))

# ---------- 北半张（北拱 + 碧龙江接点 + 铁家） ----------
crop3 = (150, 300, 120, 460)
m3, placed3 = draw_map(9, crop=crop3, labels='all', label_px=30, small_px=20)
full3 = compose(m3, '南半张 · 两江夹带（v4）',
                '碧龙江 row≈166–181、赤龙江 row≈240–255　　铁家·万程山 (214,382) 落在两江之间　　渡口两岸成对，登船直达对岸')
p3 = OUT / '南半张_铁家与渡口_v4.png'
full3.save(p3)
print('saved', p3, full3.size, 'labels', len(placed3))