# -*- coding: utf-8 -*-
import io, re, json
s = io.open(r'E:\安卓工程\engine.js', encoding='utf-8').read()
for m in re.finditer('赤龙江流域', s):
    print('...', s[max(0, m.start()-160):m.start()+80].replace('\n', ' '), '...')
    print('---')
print('count', s.count('赤龙江流域'))
d = json.load(io.open(r'E:\安卓工程\runtime\大地图.json', encoding='utf-8'))
print('REGIONS type', type(d['REGIONS']), list(d['REGIONS'])[:5] if isinstance(d['REGIONS'], dict) else len(d['REGIONS']))
m = d['meta']
print('片区' in m, [k for k in m if '片区' in k or '大区' in k])
print(m.get('片区'))