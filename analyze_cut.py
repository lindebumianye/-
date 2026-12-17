# -*- coding: utf-8 -*-
"""把渡口/浅滩也当障碍，看核心区周边的真实隔断；并列出渡口位置"""
import json, os
from collections import deque

ROOT = r'E:\安卓工程'
m = json.load(open(os.path.join(ROOT, '大地图.json'), encoding='utf-8'))
g = m['grid']
R, C = len(g), len(g[0])

def blocked(n):
    return ('江' in n) or n in ('渡口', '浅滩')

comp = [[-1] * C for _ in range(R)]
sizes = []
for r in range(R):
    for c in range(C):
        if comp[r][c] != -1 or blocked(g[r][c]):
            continue
        idx = len(sizes); q = deque([(r, c)]); comp[r][c] = idx; n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                ny, nx = y+dy, x+dx
                if 0 <= ny < R and 0 <= nx < C and comp[ny][nx] == -1 and not blocked(g[ny][nx]):
                    comp[ny][nx] = idx; q.append((ny, nx))
        sizes.append(n)
print('把渡口也当障碍后的陆地连通域数 =', len(sizes), ' 前6大:', sorted(sizes, reverse=True)[:6])
home = comp[72][100]
print('熊家寨所在域 #%d 大小 %d' % (home, sizes[home]))
areas = m['meta']['地点区域统计']
other = [(a['名称'], a['中心']['r'], a['中心']['c']) for a in areas if comp[a['中心']['r']][a['中心']['c']] != home]
print('不在三寨同域的“点中心”共 %d 个:' % len(other))
for nm, r, c in other:
    print('   %-24s (%3d,%3d)  域#%d' % (nm, r, c, comp[r][c]))
print()
duk = [(r, c) for r in range(R) for c in range(C) if g[r][c] in ('渡口', '浅滩')]
print('渡口/浅滩 %d 处:' % len(duk))
for r, c in duk:
    print('   %-3s (%3d,%3d)' % (g[r][c], r, c))
print()
# 核心区椭圆内地形构成
qr = m['meta']['青茅山核心区']
cr, cc = qr['中心']['r'], qr['中心']['c']
rx, ry = qr['半径']['rx'], qr['半径']['ry']
from collections import Counter
cnt = Counter()
for r in range(R):
    for c in range(C):
        if ((r-cr)/ry)**2 + ((c-cc)/rx)**2 <= 1.0:
            cnt[g[r][c]] += 1
print('核心区椭圆内地形构成:')
for k, v in cnt.most_common(20):
    print('   %-10s %d' % (k, v))