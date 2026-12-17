# -*- coding: utf-8 -*-
"""导出可复用的怪档案（特点/掉落/首领特性），及黄龙江三滩的生态"""
import io, json

d = json.load(io.open(r'E:\安卓工程\历练点怪物表.json', encoding='utf-8'))
want = ['水蟒', '河鳄', '鼍龙', '鱼龙', '蛟龙幼体', '蛟龙', '老鼍龙', '蛟龙幼体 · 巨', '鼍龙幼崽']
seen = {}
for r in d['历练点']:
    if r.get('类型') != '江滩':
        continue
    for m in r.get('普通怪', []):
        if m['名称'] in want and m['名称'] not in seen:
            seen[m['名称']] = ('普通', r['推荐档位'], m)
    b = r.get('首领')
    if b and b['名称'] in want and b['名称'] not in seen:
        seen[b['名称']] = ('首领', r['推荐档位'], b)
for k, (kind, tier, m) in seen.items():
    print('###', k, kind, tier)
    print(json.dumps(m, ensure_ascii=False, indent=1))
print('\nmeta', json.dumps(d['meta'], ensure_ascii=False)[:500])