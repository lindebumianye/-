# -*- coding: utf-8 -*-
"""方案乙：赤龙江改 SW->NE 的几何预演，不写盘。"""
import re, math, json, io
import numpy as np
from PIL import Image, ImageDraw
from pathlib import Path

ROWS, COLS = 300, 400
VIEW_W, VIEW_H = 2000, 1400

PATHS = {
 '黄龙江': 'M320,260 C316.67,276.67 313.33,293.33 310,310 C306.67,325 303.33,340 300,355 C296.67,368.33 293.33,381.67 290,395 C287.33,410 284.67,425 282,440 C283,455 284,470 285,485 C289.33,498.33 293.67,511.67 298,525 C305.33,538.33 312.67,551.67 320,565 C330,576.67 340,588.33 350,600 C365,611.67 380,623.33 395,635 C415,646 435,657 455,668 C481.67,678.67 508.33,689.33 535,700 C570,710 605,720 640,730 C683.33,740 726.67,750 770,760 C813.33,771.67 856.67,783.33 900,795 C946.67,790 993.33,785 1040,780 C1140,765 1220,760 1300,820 C1360,860 1420,940 1500,1040 C1560,1100 1620,1160 1700,1200',
 '赤龙江': 'M50,1400 C183,1333 317,1267 450,1200 C650,1040 850,880 1050,720 C1367,580 1683,440 2000,300',
 '碧龙江': 'M540,600 C700,570 880,560 1060,570 C1200,580 1320,620 1420,680',
}
EXTEND = {
 '黄龙江': ((0, 200), (1850, 1400)),
 '赤龙江': ((0, 1400), (2000, 300)),
 '碧龙江': ((0, 620), (2000, 650)),
}
RIVER_W = {'黄龙江': 4, '赤龙江': 4, '碧龙江': 4}


def s2g(x, y):
    return (y / VIEW_H * ROWS, x / VIEW_W * COLS)


def bezier(d, per=90):
    nums = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', d)]
    cur = (nums[0], nums[1]); pts = [cur]; i = 2
    while i + 6 <= len(nums):
        p1, p2, p3 = (nums[i], nums[i+1]), (nums[i+2], nums[i+3]), (nums[i+4], nums[i+5])
        for k in range(1, per+1):
            t = k/per; u = 1-t
            pts.append((u**3*cur[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],
                        u**3*cur[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
        cur = p3; i += 6
    return pts


def build():
    masks = {}
    lines = {}
    for name, d in PATHS.items():
        pts = bezier(d)
        pts = [EXTEND[name][0]] + pts + [EXTEND[name][1]]
        gp = [s2g(x, y) for x, y in pts]
        lines[name] = gp
        img = Image.new('L', (COLS, ROWS), 0)
        ImageDraw.Draw(img).line([(c, r) for r, c in gp], fill=255, width=RIVER_W[name], joint='curve')
        masks[name] = (np.array(img) > 0)
    return masks, lines


def profile(lines, name):
    gp = lines[name]
    by = {}
    for r, c in gp:
        ci = int(round(c)); ri = int(round(r))
        if 0 <= ci < COLS:
            by.setdefault(ci // 20 * 20, []).append(ri)
    out = []
    for c0 in sorted(by):
        rs = by[c0]
        out.append((c0, min(rs), max(rs)))
    return out


def main():
    masks, lines = build()
    CR0, CC0 = 94, 94
    CORE_RX, CORE_RY = 30, 34

    print('=== 赤龙江 profile（每 20 列的行范围） ===')
    for c0, rmin, rmax in profile(lines, '赤龙江'):
        print(f'  列 {c0:3d}-{c0+19:3d}: 行 {rmin:3d}~{rmax:3d}')

    # 交叉点
    h = masks['黄龙江'] & masks['赤龙江']
    hs = np.argwhere(h)
    if len(hs):
        print(f'\n黄×赤 交叉格数 {len(hs)}，中心 ({hs[:,0].mean():.0f},{hs[:,1].mean():.0f})，'
              f'行 {hs[:,0].min()}~{hs[:,0].max()} 列 {hs[:,1].min()}~{hs[:,1].max()}')
    else:
        d = None
        for r in range(ROWS):
            a = np.where(masks['黄龙江'][r])[0]
            b = np.where(masks['赤龙江'][r])[0]
            if len(a) and len(b):
                dd = int(np.abs(a[:, None] - b[None, :]).min())
                if d is None or dd < d[0]:
                    d = (dd, r, int(a.mean()), int(b.mean()))
        print(f'\n!! 黄×赤 未交叉，最近 {d}')

    h2 = masks['碧龙江'] & masks['赤龙江']
    hs2 = np.argwhere(h2)
    print(f'碧×赤 交叉格数 {len(hs2)}' + (f'，中心 ({hs2[:,0].mean():.0f},{hs2[:,1].mean():.0f})' if len(hs2) else ''))
    h3 = masks['碧龙江'] & masks['黄龙江']
    hs3 = np.argwhere(h3)
    print(f'碧×黄 交叉格数 {len(hs3)}' + (f'，中心 ({hs3[:,0].mean():.0f},{hs3[:,1].mean():.0f})' if len(hs3) else ''))

    # 江格统计
    print('\n=== 江格统计 ===')
    for k, m in masks.items():
        print(f'  {k}: {int(m.sum())} 格')

    # 青茅山椭圆内的江
    rr, cc = np.mgrid[0:ROWS, 0:COLS]
    core = ((rr-CR0)/CORE_RX)**2 + ((cc-CC0)/CORE_RY)**2 <= 1.0
    print(f'  核心区椭圆 {int(core.sum())} 格，区内江格：', {k: int((m & core).sum()) for k, m in masks.items()})

    # 地点距离检查
    nodes = json.loads(io.open(r'E:\安卓工程\runtime\docs\资料\南疆节点.json', encoding='utf-8').read())
    TEXT_XY = {
        '黄果山': (270,200), '玄冥山': (390,330), '龟背山': (470,440),
        '悬磁山·雷磁山': (1480,1000), '黄龙江入海口': (1740,1240),
        '花果山': (220,770), '雷流山': (410,745), '百兽山': (590,715),
        '紫竹山': (770,690), '凤凰山': (950,675), '人烟山脉': (440,340),
        '弑魂大凹地': (1050,1160), '顽石滩': (290,1160), '剑断山谷': (1240,290),
        '蜈蚣峡谷': (940,1120), '悲风山脉': (1660,290),
    }
    print('\n=== 现有地点离新赤龙江的最近距离（<8 格偏高危） ===')
    risk = []
    for n in nodes:
        xy = n.get('xy') or TEXT_XY.get(n['name'])
        if not xy:
            continue
        r, c = s2g(*xy)
        ri, ci = int(round(r)), int(round(c))
        if not (0 <= ri < ROWS and 0 <= ci < COLS):
            print(f'  {n["name"]:<20} 出界 {(ri,ci)}')
            continue
        best = 999
        for k, m in masks.items():
            ys, xs = np.where(m)
            if len(ys) == 0: continue
            dd = np.hypot(ys-ri, xs-ci).min()
            if dd < best: best = dd
        tag = ' <== 高危' if best < 8 else (' <== 偏近' if best < 14 else '')
        if best < 14:
            risk.append((n['name'], ri, ci, round(float(best),1)))
        print(f'  {n["name"]:<20} ({ri:3d},{ci:3d}) 最近江 {best:5.1f}{tag}')

    print('\n高危清单:', [x[0] for x in risk if x[3] < 8])
    print('偏近清单:', [x[0] for x in risk if 8 <= x[3] < 14])

    # X 四象限示意：用交点划分
    if len(hs):
        ir = int(hs[:,0].mean()); ic = int(hs[:,1].mean())
        print(f'\n交点 ({ir},{ic})；X 下半（赤龙江以南，含西南）示例格 (250,110) 是否在南侧：',
              bool(masks['赤龙江'][280:300, 100:120].any()) if False else '见分区图')


if __name__ == '__main__':
    main()