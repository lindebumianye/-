# -*- coding: utf-8 -*-
"""南疆地图与原著比对：江走向 / 势力方位 / 地名核对"""
import json, math
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
R, C = 300, 400

print('=== 一、三条江的走向 ===')
for nm in ('黄龙江', '赤龙江', '碧龙江'):
    pts = [(r, c) for r in range(R) for c in range(C) if g[r][c] == nm]
    rs = [p[0] for p in pts]; cs = [p[1] for p in pts]
    # 每 40 列取一个代表行
    prof = []
    for c0 in range(0, C, 50):
        seg = [r for r, c in pts if c0 <= c < c0+50]
        if seg: prof.append((c0, min(seg), max(seg)))
    print(f'\n{nm}: 行 {min(rs)}~{max(rs)}  列 {min(cs)}~{max(cs)}  格数 {len(pts)}')
    print('   列段->行范围:', ' '.join(f'{a}-{a+49}:{b}~{e}' for a, b, e in prof))

print('\n\n=== 二、38 片大区坐标 ===')
regs = d['REGIONS']
rows = []
for k, v in regs.items():
    if k in ('熊家寨', '古月寨', '白家寨'):
        continue
    rows.append((v.get('r0', v.get('r')), v.get('c0', v.get('c')), k))
rows.sort()
for r, c, k in rows:
    q = ('西北' if r < R/2 and c < C/2 else '东北' if r < R/2 else '西南' if c < C/2 else '东南')
    print(f'  {k:<22} r={r:>3} c={c:>3}  {q}')

print('\n\n=== 三、关键对位检查 ===')
def find(kw):
    out = []
    for k, v in regs.items():
        if kw in k:
            out.append((k, v.get('r0', v.get('r')), v.get('c0', v.get('c'))))
    for k, v in d['PLACES'].items():
        if kw in k and not any(x[0] == k for x in out):
            out.append((k, v.get('r'), v.get('c')))
    return out

for kw in ('武家', '商家', '池家', '羊家', '杨家', '云竹', '漩涡', '白骨', '铁家', '柴家',
           '人烟', '影宗', '百炼', '夏家', '翼家', '罗家', '侯家', '巴家', '贾家', '黄龙江入海'):
    hit = find(kw)
    if hit:
        for k, r, c in hit:
            print(f'  {kw:<8} -> {k:<22} ({r}, {c})')
    else:
        print(f'  {kw:<8} -> 地图上没有')

print('\n\n=== 四、赤龙江与黄龙江最近距离（找交汇）===')
h = [(r, c) for r in range(R) for c in range(C) if g[r][c] == '黄龙江']
e = [(r, c) for r in range(R) for c in range(C) if g[r][c] == '赤龙江']
best = None
es = set(e)
for r, c in h:
    for dr in range(-3, 4):
        for dc in range(-3, 4):
            if (r+dr, c+dc) in es:
                dd = abs(dr) + abs(dc)
                if best is None or dd < best[0]:
                    best = (dd, r, c, r+dr, c+dc)
print('最近点：', best)
print('是否相接（距离0）：', best[0] == 0 if best else '?')

print('\n\n=== 五、青茅山三寨相对山与江 ===')
core = d['meta']['青茅山核心区']
cr0, cc0 = core['中心']['r'], core['中心']['c']
for v in ('熊家寨', '古月寨', '白家寨'):
    vv = regs[v]
    print(f'  {v}: r0={vv["r0"]} c0={vv["c0"]}  birth={vv["birth"]}  相对山心 d=({vv["r0"]-cr0:+d},{vv["c0"]-cc0:+d})')