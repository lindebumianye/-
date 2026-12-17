import json
from collections import Counter
m = json.load(open(r'E:\安卓工程\大地图.json', encoding='utf-8'))
g = m['grid']

def dump(r0, c0, h, w, title):
    print('====', title, 'r%d c%d' % (r0, c0))
    for r in range(r0, r0 + h):
        print('%3d | ' % r + ' | '.join('%-6s' % g[r][c] for c in range(c0, c0 + w)))

dump(65, 94, 14, 13, '熊家寨')
dump(65, 113, 14, 13, '古月寨')
dump(85, 103, 14, 13, '白家寨')

# 全图找赌石/商铺/行商相关格名
keys = ['赌石', '解石', '行商', '商铺', '蛊铺', '摊']
hits = {}
for r in range(300):
    for c in range(400):
        n = g[r][c]
        if any(k in n for k in keys):
            hits.setdefault(n, []).append((r, c))
print('==== 相关格名 ====')
for n, ps in sorted(hits.items(), key=lambda x: -len(x[1])):
    print('%-14s %3d 处  前5: %s' % (n, len(ps), ps[:5]))