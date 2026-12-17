# -*- coding: utf-8 -*-
"""分析大地图水系切割：陆地连通域 / 地点归属 / 核心区内江格"""
import json, os, sys
from collections import deque, defaultdict

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
g = m['grid']
R, C = len(g), len(g[0])

def is_water(n):
    return ('江' in n) and n not in ('渡口',)

def walkable(n):
    return n in ('渡口', '浅滩') or not is_water(n)

# 4 邻接陆地连通域
comp = [[-1] * C for _ in range(R)]
sizes = []
for r in range(R):
    for c in range(C):
        if comp[r][c] != -1 or is_water(g[r][c]):
            continue
        idx = len(sizes)
        q = deque([(r, c)]); comp[r][c] = idx; n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                ny, nx = y+dy, x+dx
                if 0 <= ny < R and 0 <= nx < C and comp[ny][nx] == -1 and not is_water(g[ny][nx]):
                    comp[ny][nx] = idx; q.append((ny, nx))
        sizes.append(n)

print('陆地连通域数 =', len(sizes))
order = sorted(range(len(sizes)), key=lambda i: -sizes[i])
print('前 10 大连通域格数:', [sizes[i] for i in order[:10]])
print()

areas = m['meta']['地点区域统计']
regions = m['REGIONS']

# 三寨所属域
print('=== 三寨所属连通域 ===')
own = {}
for name, gg in regions.items():
    c0 = gg['c0'] + 6; r0 = gg['r0'] + 7   # 寨内中心附近
    idx = comp[r0][c0]
    own[name] = idx
    print('  %-6s 中心(%d,%d) 连通域 #%d 大小 %d' % (name, r0, c0, idx, sizes[idx] if idx>=0 else -1))
print()

home = own['熊家寨']
print('=== 各地点所属连通域（★=与三寨同域，✗=被江隔开）===')
buckets = defaultdict(list)
for a in areas:
    r0, c0 = a['中心']['r'], a['中心']['c']
    idx = comp[r0][c0]
    buckets[idx].append((a['名称'], r0, c0, a['半径']['rx']))
for idx in sorted(buckets, key=lambda i: -sizes[i]):
    lst = buckets[idx]
    mark = '★ 与三寨同域' if idx == home else '✗ 隔江'
    print('--- 连通域 #%d  陆地 %d 格  含 %d 个地点  [%s]' % (idx, sizes[idx], len(lst), mark))
    for nm, r0, c0, rx in sorted(lst, key=lambda x: (x[1], x[2])):
        kind = '核心' if rx > 10 else ('大区' if rx > 5 else '子地点')
        flag = ''
        if kind == '子地点' and idx != home:
            flag = '  <<< 青茅山子地点却在隔江区'
        print('    %-22s %-4s (%3d,%3d) rx=%-5.2f%s' % (nm, kind, r0, c0, rx, flag))
    print()

# 核心区椭圆内江格
qr = m['meta']['青茅山核心区']
cr, cc = qr['中心']['r'], qr['中心']['c']
rx, ry = qr['半径']['rx'], qr['半径']['ry']
in_ell = []; water_in = []
for r in range(R):
    for c in range(C):
        if ((r - cr) / ry) ** 2 + ((c - cc) / rx) ** 2 <= 1.0:
            in_ell.append((r, c))
            if is_water(g[r][c]):
                water_in.append((r, c))
print('核心区椭圆内格数 =', len(in_ell), ' 其中江格 =', len(water_in))
by_r = defaultdict(list)
for r, c in water_in:
    by_r[r].append(c)
print('核心区内江格按行分布（仅列出行号与 c 范围）:')
for r in sorted(by_r):
    print('  r%-4d c %d..%d  (%d 格)' % (r, min(by_r[r]), max(by_r[r]), len(by_r[r])))