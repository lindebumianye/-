# -*- coding: utf-8 -*-
"""判断 b6739a27 的地图是哪一版：查六节点名 + 青茅山椭圆内江格"""
import json, re, hashlib
from pathlib import Path

BEG = '/* === WORLD_GRID_BEGIN'
END = '/* === WORLD_GRID_END === */'

def grid(p):
    t = Path(p).read_bytes().decode('utf-8')
    i = t.find(BEG); j = t.find(END, i)
    s = t[i:j]
    m = re.search(r'(\{.*\})', s, re.S)
    return json.loads(m.group(1)), s

for name, p in [('线上(我推的)', r'E:\压测\live\engine_live.js'),
                ('本地当前(18:38写)', r'E:\安卓工程\engine.js')]:
    g, raw = grid(p)
    names = []
    for k in ('places', 'PLACES', 'points', 'POINTS'):
        if k in g:
            names = [x.get('名称') or x.get('name') for x in g[k]]
            break
    print(f'--- {name} ---')
    print('  顶层键:', list(g.keys())[:10])
    hits = [n for n in ('江口', '江湾', '深水', '碧口', '碧湾', '深潭') if n in (names or [])]
    print('  六江滩节点命中:', hits, f'({len(hits)}/6)')
    print('  地点数:', len(names) if names else '?')
    print('  块字节:', len(raw.encode('utf-8')))