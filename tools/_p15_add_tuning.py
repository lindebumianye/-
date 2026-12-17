# -*- coding: utf-8 -*-
"""第 15 批：往 runtime/调参.json 的「战斗」组补命中/闪避口径四个键。幂等。"""
import io, json, os, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(WB, 'runtime', '调参.json')

with io.open(P, encoding='utf-8') as f:
    d = json.load(f)

b = d['战斗']
want = [
    ('命中基础', 0.95),
    ('速度命中步长', 3),
    ('速度命中增量', 0.01),
    ('命中下限', 0.1),
]
for k, v in want:
    if k in b and b[k] != v:
        raise SystemExit('[调参] 键 %s 已存在且值不同：%r != %r' % (k, b[k], v))
    b[k] = v

with io.open(P, 'w', encoding='utf-8', newline='\n') as f:
    f.write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
print('[调参] 战斗组键：', list(b.keys()))