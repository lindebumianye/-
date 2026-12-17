# -*- coding: utf-8 -*-
"""对比线上 engine.js 与本地 engine.js 的 WORLD_GRID/GATE 块边界"""
import io, re, hashlib

ON = r'E:\安卓工程\runtime\_release\online\engine.js'
LO = r'E:\安卓工程\engine.js'
CL_ON = r'E:\安卓工程\runtime\_release\online\client.html'
CL_LO = r'E:\安卓工程\app\src\main\assets\client.html'


def h(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]


print('sha online engine', h(ON), len(io.open(ON, encoding='utf-8').read()))
print('sha local  engine', h(LO), len(io.open(LO, encoding='utf-8').read()))
print('sha online client', h(CL_ON))
print('sha local  client', h(CL_LO))

for tag, p in (('ONLINE', ON), ('LOCAL', LO)):
    t = io.open(p, encoding='utf-8').read()
    print('\n===', tag, 'len', len(t))
    for kw in ('WORLD_GRID', 'GATE_BEGIN', 'GATE_END', 'WORLD_GEO', 'regionFactionAt'):
        idxs = [m.start() for m in re.finditer(kw, t)]
        print('  %-16s x%d  first=%s' % (kw, len(idxs), idxs[:3]))
        for i in idxs[:2]:
            print('     ...', repr(t[max(0, i - 60):i + 80]))