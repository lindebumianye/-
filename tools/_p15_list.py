# -*- coding: utf-8 -*-
"""第 15 批：列出速度类/侦察类蛊全量明细（供定值）。"""
import io, json, os

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(io.open(os.path.join(WB, '蛊虫战斗表.json'), encoding='utf-8'))
gu = d['蛊虫']


def kind_of(g):
    effs = g.get('effects') or []
    types = [e.get('type') for e in effs]
    k = []
    if 'swap' in types:
        k.append('swap')
    if any('速度' in str(e.get('stat') or '') for e in effs):
        k.append('spd')
    if 'detect' in types:
        k.append('det')
    return k


def mode_of(g):
    effs = g.get('effects') or []
    for e in effs:
        if e.get('type') == 'passive' or (e.get('type') == 'buff' and e.get('passive')):
            return '被动'
    return '主动'


rows = []
for n, g in gu.items():
    k = kind_of(g)
    if not k:
        continue
    effs = g.get('effects') or []
    spd = [e.get('delta') for e in effs if '速度' in str(e.get('stat') or '')]
    dmg = [e.get('value') for e in effs if e.get('type') == 'damage']
    rows.append((g.get('转数') or 0, n, '/'.join(k), mode_of(g), spd, dmg,
                 g.get('真元'), g.get('冷却'), g.get('持续')))

rows.sort()
print('总计 %d' % len(rows))
for r in rows:
    print('|%d|%s|%s|%s|%s|%s|zy=%s|cd=%s|dur=%s' % (
        r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]))