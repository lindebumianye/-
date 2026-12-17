# -*- coding: utf-8 -*-
"""看历练点怪物表里 9 处江滩的行（结构：meta / 历练点 / 地点映射）"""
import io, json

d = json.load(io.open(r'E:\安卓工程\历练点怪物表.json', encoding='utf-8'))
rows = d['历练点']
mp = d['地点映射']
beach = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤']
by = {}
for r in rows:
    by[r.get('名称')] = r
print('历练点数', len(rows), '地点映射数', len(mp))
for k in beach:
    r = by.get(k)
    m = [x for x in mp if x.get('地图地点') == k or x.get('怪表点位') == k]
    if not r:
        print('  × 历练点缺', k, '| 映射', json.dumps(m, ensure_ascii=False)[:160])
        continue
    normal = r.get('普通怪') or []
    boss = r.get('首领')
    print('  %-4s 转数档=%s 普通怪=%s 首领=%s' % (
        k, r.get('转数档'), [x.get('名称') for x in normal][:4],
        (boss or {}).get('名称') if isinstance(boss, dict) else boss))
print('\n江口整行：')
print(json.dumps(by.get('江口'), ensure_ascii=False, indent=1)[:1200])
print('\n江口相关映射：', json.dumps([x for x in mp if x.get('地图地点') == '江口'], ensure_ascii=False))
print('\n未挂怪表的地点：', json.dumps(d.get('地图未挂怪表的地点'), ensure_ascii=False)[:400])