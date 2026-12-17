# -*- coding: utf-8 -*-
"""复核：大区位移、子地点东岸、江滩节点"""
import json, math
from pathlib import Path

old = json.loads(Path(r'E:\安卓工程\大地图_备份_20261215.json').read_text(encoding='utf-8'))
new = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))

def center(v):
    if '中心' in v: return (v['中心']['r'], v['中心']['c'])
    if 'r0' in v: return (v['r0'] + v.get('h', 1)//2, v['c0'] + v.get('w', 1)//2)
    if 'r' in v: return (v['r'], v['c'])
    return None

print('=== 38 大区 / 三寨位移 ===')
moved = []
for k in old['REGIONS']:
    if k not in new['REGIONS']: continue
    a, b = center(old['REGIONS'][k]), center(new['REGIONS'][k])
    if not a or not b: continue
    d = math.hypot(b[0]-a[0], b[1]-a[1])
    if d > 2: moved.append((d, k, a, b))
moved.sort(reverse=True)
print(f"  位移>2格: {len(moved)} 片")
for d, k, a, b in moved[:10]:
    print(f"    {k:<18} {a} -> {b}  移 {d:.0f} 格")

print('\n=== 24 子地点 vs 黄龙江 ===')
g = new['grid']; rows = len(g); cols = len(g[0])
west = {}
for r in range(rows):
    for cc in range(cols):
        if g[r][cc] == '黄龙江':
            west[r] = cc; break
subs = [(n, p['r'], p['c']) for n, p in new['PLACES'].items()
        if p.get('区域', {}).get('类型') == '青茅山子地点']
bad = [(n, r, c) for n, r, c in subs if west.get(r) is not None and c <= west[r] + 3]
print(f"  子地点 {len(subs)} 个，落在江西岸 {len(bad)} 个")
for n, r, c in bad:
    print('   ', n, r, c)

print('\n=== 6 处江滩节点 ===')
for n in ('江口', '江湾', '深水', '碧口', '碧湾', '深潭'):
    p = new['PLACES'].get(n)
    if not p:
        print('   缺:', n); continue
    a = new['PLACE_AREAS'][n]
    eco = p.get('生态', {})
    print(f"  {n:<4} ({a['r']:>3},{a['c']:>3}) {a['总格数']:>3}格 {a['所属江']} 生物={eco.get('生物')}")

print('\n=== 地形统计对比 ===')
from collections import Counter
co, cn = Counter(), Counter()
for row in old['grid']: co.update(row)
for row in new['grid']: cn.update(row)
for k in ('黄龙江', '赤龙江', '碧龙江', '草地'):
    print(f"  {k}: {co[k]} -> {cn[k]}")
print('  地点总数:', len(old['PLACES']), '->', len(new['PLACES']))