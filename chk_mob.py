# -*- coding: utf-8 -*-
"""看野怪分级.json 里点位是否挂了 9 处江滩，以及点位与地图地点如何对上"""
import io, json

d = json.load(io.open(r'E:\安卓工程\野怪分级.json', encoding='utf-8'))
print('顶层键', list(d.keys()))
pts = d.get('点位', {})
print('点位数', len(pts))
beach = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤']
for k in beach:
    v = pts.get(k)
    print('  %-4s %s' % (k, json.dumps(v, ensure_ascii=False)[:200] if v else '× 未挂'))
print('\n所有点位名：', list(pts.keys()))
mg = d.get('怪物', {})
print('\n怪物数', len(mg), '示例', list(mg.items())[:2])