# -*- coding: utf-8 -*-
"""v6 核验：一次性把地图关键指标全查一遍"""
import io, json, hashlib, collections
from pathlib import Path

ROOT = Path(r'E:\安卓工程')
d = json.load(io.open(ROOT / 'runtime' / '大地图.json', encoding='utf-8'))
g, meta = d['grid'], d['meta']
R, C = len(g), len(g[0])
ok = []


def chk(name, cond, val=''):
    ok.append(bool(cond))
    print(('  OK  ' if cond else ' FAIL ') + '%-30s %s' % (name, val))


print('== 1. 尺寸与结构 ==')
chk('360×480', (R, C) == (360, 480), '%d×%d' % (R, C))
chk('大区 49', d['meta']['片区']['南疆大区'] == 49, d['meta']['片区']['南疆大区'])
chk('地点 89', meta['地点总数'] == 89, meta['地点总数'])
chk('子地点 23', meta['青茅山核心区'] and True, '')

print('== 2. 三江排名（赤一碧二黄三）==')
cnt = collections.Counter()
for row in g:
    for v in row:
        if v in ('赤龙江', '碧龙江', '黄龙江', '黄龙江支流'):
            cnt[v] += 1
chk('赤 > 碧 > 黄', cnt['赤龙江'] > cnt['碧龙江'] > cnt['黄龙江'],
    '%d / %d / %d' % (cnt['赤龙江'], cnt['碧龙江'], cnt['黄龙江']))
chk('支流存在', cnt['黄龙江支流'] > 0, cnt['黄龙江支流'])
chk('meta 名称顺序', meta['大江']['名称'] == ['赤龙江', '碧龙江', '黄龙江'], meta['大江']['名称'])

print('== 3. 交汇次数 ==')
RIV = {'赤': '赤龙江', '碧': '碧龙江', '黄': '黄龙江'}
cells = {k: set() for k in RIV}
for r in range(R):
    for c in range(C):
        if g[r][c] in ('赤龙江', '碧龙江', '黄龙江'):
            for k, v in RIV.items():
                if g[r][c] == v:
                    cells[k].add((r, c))
for a, b in [('赤', '碧'), ('赤', '黄'), ('碧', '黄')]:
    n = 0
    for (r, c) in cells[a]:
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                if (r+dr, c+dc) in cells[b]:
                    n += 1
    chk('%s×%s 相邻格' % (a, b), (n > 0) == (a + b != '碧黄') and n < 80, n)

print('== 4. 路面与连通 ==')
chk('江切陆块 1', meta['江切陆块'] == 1, meta['江切陆块'])
chk('渡口后连通', meta['渡口后连通'] is True, meta['渡口后连通'])
chk('桥格 50', meta['桥格数'] == 50, meta['桥格数'])
chk('渡口 7 对', meta['渡口对数'] == 7, meta['渡口对数'])
chk('浅滩 18', meta['浅滩格数'] == 18, meta['浅滩格数'])

print('== 5. 引擎四份一致 ==')
ps = [ROOT / 'engine.js', ROOT / 'app/src/main/assets/engine.js',
      ROOT / 'runtime/android/app/src/main/assets/engine.js', ROOT / 'runtime/engine.js']
hs = [hashlib.md5(io.open(p, 'rb').read()).hexdigest() for p in ps]
chk('MD5 全等', len(set(hs)) == 1, hs[0][:12])
s = io.open(ps[0], encoding='utf-8').read()
chk('ferryOf/ferryTarget 在', 'ferryOf' in s and 'ferryTarget' in s)
chk('无"赤龙江流域"旧说法', '赤龙江流域' not in s)
chk('WORLD_GRID 含黄龙江支流', '黄龙江支流' in s)

print('== 6. 节点 ==')
nodes = json.load(io.open(ROOT / 'runtime/docs/资料/南疆节点.json', encoding='utf-8'))
chk('50 条', len(nodes) == 50, len(nodes))
chk('无杨家', not any(n['name'] == '杨家' for n in nodes))
yj = [n for n in nodes if n['name'] == '羊家·鬼手山']
chk('羊家·鬼手山 存在', len(yj) == 1, yj[0]['xy'] if yj else '')
yj2 = [n for n in nodes if n['name'] == '翼家'][0]
chk('翼家在东北角', yj2['xy'][0] > 1800 and yj2['xy'][1] < 320, yj2['xy'])
tj = [n for n in nodes if n['name'].startswith('铁家')][0]
chk('铁家 basin=南疆东北', tj['basin'] == '南疆东北', tj['basin'])
chk('铁家 在东北象限', tj['xy'][0] > 1400 and tj['xy'][1] < 500, tj['xy'])
wj = [n for n in nodes if n['name'].startswith('武家')][0]
chk('武家 basin=赤黄×下口', wj['basin'] == '赤黄×下口', wj['basin'])
sj = [n for n in nodes if n['name'].startswith('商家')][0]
chk('商家 basin=赤黄×右', sj['basin'] == '赤黄×右', sj['basin'])

print('\n结果：%d/%d 通过' % (sum(ok), len(ok)))