# -*- coding: utf-8 -*-
"""对比基线与方案2：核心区、三寨、子地点、大区位移"""
import json, math
from pathlib import Path

old = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))
new = json.loads(Path(r'E:\压测\地图预览\runtime\大地图.json').read_text(encoding='utf-8'))

def center(v):
    if '中心' in v:
        return (v['中心']['r'], v['中心']['c'])
    if 'r0' in v:
        return (v['r0'] + v.get('h', 1)//2, v['c0'] + v.get('w', 1)//2)
    if 'r' in v:
        return (v['r'], v['c'])
    return None

def core(m): return m['meta']['青茅山核心区']

print('=== 核心区 ===')
for tag, m in (('旧', old), ('新', new)):
    c = core(m)
    print(f"  {tag}: 中心({c['中心']['r']},{c['中心']['c']}) 半径({c['半径']['rx']},{c['半径']['ry']}) 格数{c['格数']} 山跨江={c.get('山跨江')}")

print('\n=== 三寨 ===')
for tag, m in (('旧', old), ('新', new)):
    out = []
    for k in ('熊家寨', '古月寨', '白家寨'):
        v = m['REGIONS'][k]
        out.append(f"{k}({v['r0']},{v['c0']})出生({v['birth']['r']},{v['birth']['c']})")
    print(f"  {tag}: " + ' | '.join(out))

print('\n=== 核心区内江格 ===')
for tag, m in (('旧', old), ('新', new)):
    c = core(m); cr0, cc0 = c['中心']['r'], c['中心']['c']; rx, ry = c['半径']['rx'], c['半径']['ry']
    n = 0
    for r in range(len(m['grid'])):
        row = m['grid'][r]
        for col in range(len(row)):
            if ((r-cr0)/rx)**2 + ((col-cc0)/ry)**2 <= 1 and row[col] in ('黄龙江', '赤龙江', '碧龙江'):
                n += 1
    print(f"  {tag}: {n}")

print('\n=== 24 子地点（新图）与江的相对位置 ===')
g = new['grid']; rows = len(g); cols = len(g[0])
west = {}
for r in range(rows):
    for cc in range(cols):
        if g[r][cc] == '黄龙江':
            west[r] = cc; break
subs = []
for name, a in new['PLACE_AREAS'].items():
    if a.get('流域') in ('青茅山·子地点', '黄龙江·上游') or a.get('类别') in ('青茅山子地点',) or name in ('龟背山',):
        r, c = a['r'], a['c']
        w = west.get(r)
        ok = (w is None or c > w + 3)
        subs.append((name, r, c, w, ok))
if not subs:
    for name, a in new['PLACE_AREAS'].items():
        r, c = a['r'], a['c']
        w = west.get(r)
        ok = (w is None or c > w + 3)
        subs.append((name, r, c, w, ok))
subs.sort(key=lambda t: (not t[4], t[1]))
for name, r, c, w, ok in subs:
    print(f"  {name:<12} ({r:>3},{c:>3}) 该行江最西={w}  {'东岸 OK' if ok else '西岸 ✗'}")
print(f"  合计 {len(subs)} 个，西岸 {sum(1 for t in subs if not t[4])} 个")

print('\n=== 38 大区位移 ===')
moved = []
for k in old['REGIONS']:
    if k in ('熊家寨', '古月寨', '白家寨') or k not in new['REGIONS']:
        continue
    a, b = center(old['REGIONS'][k]), center(new['REGIONS'][k])
    if not a or not b: continue
    d = math.hypot(b[0]-a[0], b[1]-a[1])
    if d > 2:
        moved.append((d, k, a, b))
moved.sort(reverse=True)
print(f"  位移>2格: {len(moved)} 片")
for d, k, a, b in moved[:15]:
    print(f"    {k:<18} {a} -> {b}   移 {d:.0f} 格")