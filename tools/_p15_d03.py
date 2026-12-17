# -*- coding: utf-8 -*-
"""检查 D03_2V 覆盖键与候选蛊的交集。"""
import io, json, os, re

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = io.open(os.path.join(WB, 'engine.js'), encoding='utf-8').read()
i = s.index('const D03_2V = ')
j = s.index('\n', i)
blob = s[i + len('const D03_2V = '):s.index(';\n', i)]
d = json.loads(blob)
print('D03_2V 键数', len(d))
print(list(d.keys()))

gu = json.load(io.open(os.path.join(WB, '蛊虫战斗表.json'), encoding='utf-8'))['蛊虫']
cand = []
for n, g in gu.items():
    effs = g.get('effects') or []
    if any(e.get('type') in ('swap', 'detect') for e in effs) or any('速度' in str(e.get('stat') or '') for e in effs):
        cand.append(n)
print('候选', len(cand))
print('交集', [n for n in cand if n in d])