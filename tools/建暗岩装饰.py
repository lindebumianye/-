# -*- coding: utf-8 -*-
"""第 20 批追加：暗土(7) 危险山地装饰 —— 槽位 7 木栅重绘为暗山岩堆。
   图集 512×64，8 槽 ×64；槽 7 原木栅不再使用，改画三块角岩 + 两粒碎石，底部锚定，
   像素块风格对齐槽 4 石堆；不做羽化、透明底。
   跑法：py -3 -X utf8 tools/建暗岩装饰.py [--copy]
"""
import os
import shutil
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ATLAS = os.path.join(ROOT, 'deco_atlas.png')
CELL = 64
SLOT = 7

# 岩堆配色（暗山青灰，比槽 4 石堆更深一档）
OUTLINE = (40, 43, 40, 255)
BODY = (62, 67, 62, 255)
FACET = (88, 94, 85, 255)
LIGHT = (112, 118, 106, 255)

# 每块岩：(外轮廓多边形, 主体多边形, 亮面多边形)，坐标相对槽位 64×64，底部锚定
ROCKS = [
    ([(9, 61), (7, 51), (13, 43), (23, 42), (29, 49), (27, 61)],
     [(11, 60), (10, 52), (15, 45), (22, 45), (26, 50), (25, 60)],
     [(13, 47), (17, 46), (20, 50), (15, 51)]),
    ([(26, 61), (25, 48), (32, 39), (43, 40), (49, 49), (47, 61)],
     [(28, 60), (28, 50), (33, 42), (41, 43), (45, 50), (44, 60)],
     [(31, 44), (36, 43), (39, 47), (33, 48)]),
    ([(19, 48), (18, 38), (26, 30), (36, 32), (39, 41), (35, 48)],
     [(21, 47), (21, 39), (27, 33), (34, 34), (36, 41), (33, 47)],
     [(23, 35), (28, 34), (31, 38), (25, 39)]),
]
PEBBLES = [(33, 56, 41, 61), (10, 56, 17, 60)]


def draw_slot():
    im = Image.open(ATLAS).convert('RGBA')
    x0 = SLOT * CELL
    # 清空槽位
    blank = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    im.paste(blank, (x0, 0))
    d = ImageDraw.Draw(im)

    def poly(pts, color):
        d.polygon([(x0 + x, y) for x, y in pts], fill=color)

    def ellipse(b, color):
        d.ellipse([x0 + b[0], b[1], x0 + b[2], b[3]], fill=color)

    # 先画深色外轮廓，再叠主体，再叠亮面
    for outer, body, facet in ROCKS:
        poly(outer, OUTLINE)
    for outer, body, facet in ROCKS:
        poly(body, BODY)
    for outer, body, facet in ROCKS:
        poly(facet, FACET)
    # 高光小面
    for _, _, facet in ROCKS:
        fx, fy = facet[0]
        hi = [(fx, fy), (fx + 5, fy), (fx + 4, fy + 4), (fx, fy + 3)]
        poly(hi, LIGHT)
    for pb in PEBBLES:
        ellipse(pb, OUTLINE)
        ellipse((pb[0] + 1, pb[1] + 1, pb[2] - 1, pb[3] - 1), BODY)
    return im


def main():
    im = draw_slot()
    im.save(ATLAS, optimize=True)
    print('atlas slot', SLOT, '->', ATLAS)

    if '--copy' in os.sys.argv:
        roots = ['server', 'runtime\\server', 'app\\src\\main\\assets',
                 'runtime\\android\\app\\src\\main\\assets', 'runtime']
        for r in roots:
            shutil.copy2(ATLAS, os.path.join(ROOT, r, 'deco_atlas.png'))
        shutil.copy2(ATLAS, r'E:\压测\服_新系统\deco_atlas.png')
        print('copied to 6 副本 + 测试服')

    # 预览放大
    prev = im.crop((SLOT * CELL, 0, (SLOT + 1) * CELL, CELL)).resize((256, 256), Image.NEAREST)
    prev.save(os.path.join(ROOT, '预览', '核查_1216', 'A1打样', 'deco_slot7_新岩堆.png'))


if __name__ == '__main__':
    main()
