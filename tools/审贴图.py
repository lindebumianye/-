# -*- coding: utf-8 -*-
"""贴图客观体检（纯标准库 + PIL，无 numpy）：
   ① 平均亮度 ② 对比度(std) ③ 大尺度重复度 ④ 边缘能量(格内硬框) ⑤ 饱和度
读法（第 13 批修正）：
   · 重复度 = 位移128的平均差 / 位移32的平均差。diff 越小越"像自己"，
     所以比值**越低**越说明 128px 处真有周期（平色/规则纹理），**越高**越好。
     上一轮的"高即重复"是反的，本版判定方向已修正为低值告警。
   · 边缘能量 >1.6 说明格子自带硬框。
用法：py -3 -X utf8 tools\审贴图.py
"""
import csv
import os
import sys

from PIL import Image

ROOT = r'E:\安卓工程'
MAT_SIZE = 256
MAT_COLS, MAT_ROWS = 4, 4

SURF = ['草', '水', '竹', '岩', '山体', '夯土', '石地', '暗土',
        '墙', '竹深', '花', '林', '花深', '林深', '青茅山', '木地']


def cell_lum(img, k):
    cx = (k % MAT_COLS) * MAT_SIZE
    cy = (k // MAT_COLS) * MAT_SIZE
    return img.crop((cx, cy, cx + MAT_SIZE, cy + MAT_SIZE)).convert('L')


def cell_rgb(img, k):
    cx = (k % MAT_COLS) * MAT_SIZE
    cy = (k // MAT_COLS) * MAT_SIZE
    return img.crop((cx, cy, cx + MAT_SIZE, cy + MAT_SIZE)).convert('RGB')


def stats(g):
    px = list(g.getdata())
    n = len(px)
    mean = sum(px) / n
    var = sum((v - mean) ** 2 for v in px) / n
    return mean, var ** 0.5


def shift_diff(g, s):
    """水平+垂直位移 s 像素后的平均绝对差（越小越像→重复感越强）。"""
    w, h = g.size
    px = g.load()
    tot = 0
    cnt = 0
    step = 2
    for y in range(0, h, step):
        for x in range(0, w - s, step):
            tot += abs(px[x, y] - px[x + s, y])
            cnt += 1
    for y in range(0, h - s, step):
        for x in range(0, w, step):
            tot += abs(px[x, y] - px[x, y + s])
            cnt += 1
    return tot / max(cnt, 1)


def edge_energy(g):
    """四边 3px 带的平均梯度 / 内部平均梯度：>1.6 说明格子自带硬框。"""
    w, h = g.size
    px = g.load()

    def grad_region(x0, x1, y0, y1):
        tot = 0
        cnt = 0
        for y in range(y0, y1 - 1):
            for x in range(x0, x1 - 1):
                tot += abs(px[x + 1, y] - px[x, y]) + abs(px[x, y + 1] - px[x, y])
                cnt += 1
        return tot / max(cnt, 1)

    border = grad_region(0, w, 0, 3) + grad_region(0, w, h - 3, h) + \
        grad_region(0, 3, 0, h) + grad_region(w - 3, w, 0, h)
    inner = grad_region(8, w - 8, 8, h - 8)
    return (border / 4.0) / (inner + 1e-6)


def sat(a):
    w, h = a.size
    px = a.load()
    tot = 0
    cnt = 0
    for y in range(0, h, 4):
        for x in range(0, w, 4):
            r, g, b = px[x, y]
            tot += max(r, g, b) - min(r, g, b)
            cnt += 1
    return tot / max(cnt, 1)


def main():
    path = os.path.join(ROOT, 'pat_terrain.png')
    if not os.path.exists(path):
        sys.exit('缺 pat_terrain.png')
    img = Image.open(path).convert('RGB')
    rows = []
    for k, name in enumerate(SURF):
        g = cell_lum(img, k)
        a = cell_rgb(img, k)
        mean, std = stats(g)
        d32 = shift_diff(g, 32)
        d128 = shift_diff(g, 128)
        rows.append({
            '档': k, '材质': name,
            '亮度': round(mean, 2),
            '对比度': round(std, 2),
            '重复度128/32': round(d128 / (d32 + 1e-6), 3),
            '边缘能量': round(edge_energy(g), 3),
            '饱和度': round(sat(a), 2),
        })

    def z_flag(key, hi=True, sig=1.5):
        vals = [r[key] for r in rows]
        s = sorted(vals)
        med = s[len(s) // 2]
        dev = sorted(abs(v - med) for v in vals)
        mad = dev[len(dev) // 2] + 1e-9
        out = set()
        for i, v in enumerate(vals):
            z = (v - med) / (1.4826 * mad)
            if (hi and z > sig) or ((not hi) and z < -sig):
                out.add(i)
        return out

    hi_lum, lo_lum = z_flag('亮度', True), z_flag('亮度', False)
    lo_rep = z_flag('重复度128/32', False, 1.2)   # 低值 = 128 位移后更像自己 = 真有周期
    hi_edge = z_flag('边缘能量', True, 1.2)

    print('%-3s %-6s %6s %6s %10s %8s %6s  %s' % ('档', '材质', '亮度', '对比度', '重复128/32', '边缘', '饱和', '提示'))
    for i, r in enumerate(rows):
        tags = []
        if i in hi_lum:
            tags.append('亮度偏高')
        if i in lo_lum:
            tags.append('亮度偏低')
        if i in lo_rep:
            tags.append('128周期')
        if i in hi_edge:
            tags.append('格内有框')
        print('%-3d %-6s %6.2f %6.2f %10.3f %8.3f %6.2f  %s' % (
            r['档'], r['材质'], r['亮度'], r['对比度'], r['重复度128/32'],
            r['边缘能量'], r['饱和度'], ' / '.join(tags)))

    out = os.path.join(ROOT, '_审贴图.csv')
    with open(out, 'w', newline='', encoding='utf-8-sig') as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        wr.writeheader()
        wr.writerows(rows)
    print('\nCSV →', out)


if __name__ == '__main__':
    main()