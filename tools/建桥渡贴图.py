# -*- coding: utf-8 -*-
"""第 10 批：桥 / 渡口 改名适配 —— 像素雪碧图扩容 185 → 188。
================================================================================
口径（更新说明 v0.5.56 草案 v4 + 用户 2026-12-16 指示）：
  · 「桥」= 原「渡口」的过江木桥贴图：横桥 / 竖桥两槽，桥底是水。
  · 「渡口」= 新机制（成对乘船过江）的木栈码头：栈桥 + 系船柱 + 小船，不再画贯通木桥。
槽位：185=桥|横  186=桥|竖  187=渡口。
色板：**每格 ≤8 色**（契约硬约束「每格贴图 ≤8 色」）。
  水：#06131f / #0c2740 / #14405f / #1d5a7d / #2a6f92（与既有水波格 25 同族）
  木：#4a3719 / #6b5027 / #8a6a3a（与既有路格 29 的木色同值）
  → 水 5 + 木 3 = 8 色封顶，轮廓用 #06131f 兼任深影。
跑法：py -3 tools/建桥渡贴图.py   （幂等：185 格则扩容，188 格则原地重画 185..187）
"""
import os, json, hashlib, shutil, math
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, 'styles', 'pixel_a', 'qm_tiles_pixel.png')
IDX = os.path.join(HERE, 'styles', 'pixel_a', 'sprite_index.json')

C0, C1, C2, C3, C4 = '#06131f', '#0c2740', '#14405f', '#1d5a7d', '#2a6f92'
W0, W1, W2 = '#4a3719', '#6b5027', '#8a6a3a'
PALETTE = {C0, C1, C2, C3, C4, W0, W1, W2}


def water_bg(d):
    d.rectangle([0, 0, 63, 63], fill=C1)
    d.rectangle([0, 0, 63, 9], fill=C2)
    d.rectangle([0, 55, 63, 63], fill=C2)
    for x in range(3, 64, 8):                      # 顶部/底部碎光点
        d.point((x, 3), fill=C3)
        d.point((x + 4, 59), fill=C3)
    for base, amp, col in [(14, 3, C2), (32, 4, C3), (50, 3, C2)]:
        pts = [(x, int(base + amp * math.sin(2 * math.pi * x / 64))) for x in range(64)]
        d.line(pts, fill=col, width=2)
    for x, y in [(6, 12), (22, 30), (41, 48), (57, 18)]:
        d.rectangle([x, y, x + 2, y], fill=C4)


def border(d):
    d.rectangle([0, 0, 63, 63], outline=C0)


def bridge_h():
    """横桥：桥面东西向（走左右），竖向桥板 + 上下栏干 + 水中桥墩。"""
    im = Image.new('RGB', (64, 64)); d = ImageDraw.Draw(im)
    water_bg(d)
    d.rectangle([0, 20, 63, 21], fill=W2)          # 上栏干
    d.rectangle([0, 22, 63, 22], fill=C0)          # 栏干阴影
    for x in range(0, 64, 5):                      # 竖向桥板（深/中交替，板缝 #06131f）
        d.rectangle([x, 23, x + 3, 40], fill=W1 if (x // 5) % 2 else W0)
        d.rectangle([x + 4, 23, x + 4, 40], fill=C0)
        d.rectangle([x, 23, x + 3, 23], fill=W2)
    d.rectangle([0, 41, 63, 41], fill=W2)          # 下栏干
    d.rectangle([0, 42, 63, 43], fill=C0)
    for x in (8, 32, 56):                          # 水中桥墩
        d.rectangle([x, 44, x + 1, 48], fill=C0)
        d.rectangle([x, 44, x + 1, 44], fill=W0)
    border(d); return im


def bridge_v():
    """竖桥：桥面南北向（走上下），横向桥板 + 左右栏干 + 水中桥墩。"""
    im = Image.new('RGB', (64, 64)); d = ImageDraw.Draw(im)
    water_bg(d)
    d.rectangle([20, 0, 21, 63], fill=W2)          # 左栏干
    d.rectangle([22, 0, 22, 63], fill=C0)
    for y in range(0, 64, 5):                      # 横向桥板
        d.rectangle([23, y, 40, y + 3], fill=W1 if (y // 5) % 2 else W0)
        d.rectangle([23, y + 4, 40, y + 4], fill=C0)
        d.rectangle([23, y, 23, y + 3], fill=W2)
    d.rectangle([41, 0, 41, 63], fill=W2)          # 右栏干
    d.rectangle([42, 0, 43, 63], fill=C0)
    for y in (8, 32, 56):
        d.rectangle([44, y, 48, y + 1], fill=C0)
        d.rectangle([44, y, 44, y + 1], fill=W0)
    border(d); return im


def dock():
    """渡口：木栈码头（自左岸伸入水面）+ 系船柱 + 缆绳 + 小船。"""
    im = Image.new('RGB', (64, 64)); d = ImageDraw.Draw(im)
    water_bg(d)
    d.rectangle([0, 26, 38, 42], fill=W1)          # 木栈台
    for y in range(26, 43, 3):
        d.rectangle([0, y, 38, y], fill=W0 if (y // 3) % 2 else W1)
        d.rectangle([0, y + 2, 38, y + 2], fill=C0)
    d.rectangle([0, 26, 38, 26], fill=W2)          # 栈台亮边
    d.rectangle([38, 26, 39, 42], fill=C0)         # 栈台端头
    for y in (24, 43):                             # 系船柱
        d.rectangle([36, y, 37, y + 2], fill=C0)
        d.rectangle([36, y, 37, y], fill=W2)
    d.line([(39, 32), (45, 33)], fill=W2, width=1)  # 缆绳
    d.polygon([(45, 30), (58, 30), (61, 34), (58, 38), (45, 38), (43, 34)], fill=W1)
    d.polygon([(46, 32), (57, 32), (59, 34), (57, 36), (46, 36), (45, 34)], fill=C0)
    d.rectangle([45, 30, 58, 30], fill=W2)
    border(d); return im


def main():
    im = Image.open(SRC).convert('RGB')
    assert im.size in ((11840, 64), (12032, 64)), '雪碧图不是 185/188 格：%s' % (im.size,)
    idx = json.load(open(IDX, encoding='utf-8'))
    tiles = [('桥|横', bridge_h()), ('桥|竖', bridge_v()), ('渡口', dock())]
    for name, t in tiles:
        cols = {p for _, p in t.getcolors(100)}
        assert len(cols) <= 8, '%s 超 8 色：%d' % (name, len(cols))
    base = im.crop((0, 0, 11840, 64)) if im.size == (12032, 64) else im
    out = Image.new('RGB', (12032, 64))
    out.paste(base, (0, 0))
    for i, (name, t) in enumerate(tiles):
        out.paste(t, ((185 + i) * 64, 0))
        idx[name] = 185 + i
    out.save(SRC)
    json.dump(idx, open(IDX, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    dsts = [os.path.join(HERE, 'server', 'qm_tiles_pixel.png'),
            os.path.join(HERE, 'runtime', 'server', 'qm_tiles_pixel.png'),
            os.path.join(HERE, 'runtime', 'qm_tiles_pixel.png'),
            os.path.join(HERE, 'app', 'src', 'main', 'assets', 'qm_tiles_pixel.png'),
            os.path.join(HERE, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'qm_tiles_pixel.png')]
    for p in dsts:
        if os.path.exists(os.path.dirname(p)):
            shutil.copyfile(SRC, p)
    for i, (name, t) in enumerate(tiles):
        t.resize((128, 128), Image.NEAREST).save(
            os.path.join(HERE, '预览', '_b10_%d.png' % (185 + i)))
        print(name, 'colors', len({p for _, p in t.getcolors(100)}))
    print('雪碧图 188 格 12032×64  sha256', hashlib.sha256(open(SRC, 'rb').read()).hexdigest()[:16])
    print('同步:', [os.path.relpath(p, HERE) for p in dsts if os.path.exists(p)])


if __name__ == '__main__':
    main()