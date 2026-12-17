# -*- coding: utf-8 -*-
"""校验新图：青茅山是否整块、子地点是否全在山内"""
import json
from pathlib import Path
from collections import deque, defaultdict

P = Path(r'E:\安卓工程\大地图.json')
m = json.loads(P.read_text(encoding='utf-8'))
g = m['grid']
R, C = len(g), len(g[0])
core = m['meta']['青茅山核心区']
cr0, cc0, RX, RY = core['中心']['r'], core['中心']['c'], core['半径']['rx'], core['半径']['ry']
print('核心区中心 (%d,%d) 半径 r%d c%d 格数 %d' % (cr0, cc0, RX, RY, core['格数']))

def is_water(n):
    return '江' in n and n != '渡口'

# 1) 核心区椭圆内江格
wat = [(r, c) for r in range(R) for c in range(C)
       if ((r-cr0)/RX)**2 + ((c-cc0)/RY)**2 <= 1.0 and is_water(g[r][c])]
print('核心区内江格 =', len(wat), ' 位置样例', wat[:6])

# 2) 把江/渡口/浅滩都当障碍，看三寨与 24 子地点是否同域
def blocked(n):
    return ('江' in n) or n in ('渡口', '浅滩')
comp = [[-1]*C for _ in range(R)]; sizes = []
for r in range(R):
    for c in range(C):
        if comp[r][c] != -1 or blocked(g[r][c]): continue
        k = len(sizes); comp[r][c] = k; q = deque([(r, c)]); n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                ny, nx = y+dy, x+dx
                if 0 <= ny < R and 0 <= nx < C and comp[ny][nx] < 0 and not blocked(g[ny][nx]):
                    comp[ny][nx] = k; q.append((ny, nx))
        sizes.append(n)

reg = m['REGIONS']
home = {}
for k, v in reg.items():
    home[k] = comp[v['birth']['r']+1][v['birth']['c']]
print('三寨出生点所在陆块:', home, ' 块大小', {k: sizes[v] for k, v in home.items()})

areas = m['meta']['地点区域统计']
subs = [a for a in areas if a['半径']['rx'] < 5]
same = [a for a in subs if comp[a['中心']['r']][a['中心']['c']] == home['熊家寨']]
diff = [a for a in subs if comp[a['中心']['r']][a['中心']['c']] != home['熊家寨']]
print('子地点 %d 个，同域 %d，隔江 %d' % (len(subs), len(same), len(diff)))
for a in diff:
    print('   隔江:', a['名称'], (a['中心']['r'], a['中心']['c']), '域#', comp[a['中心']['r']][a['中心']['c']])

# 3) 子地点到核心区中心距离
import math
far = sorted(subs, key=lambda a: -math.hypot((a['中心']['r']-cr0)/RX, (a['中心']['c']-cc0)/RY))
print('\n最外圈的 5 个子地点（归一化距离 >1 即在椭圆外）:')
for a in far[:5]:
    d = math.hypot((a['中心']['r']-cr0)/RX, (a['中心']['c']-cc0)/RY)
    print('   %-14s (%3d,%3d) 归一化距离 %.2f' % (a['名称'], a['中心']['r'], a['中心']['c'], d))

# 4) 地形计数
print('\n地形计数:', {k: v for k, v in m['meta']['地形计数'].items() if v > 30})