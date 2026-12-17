# -*- coding: utf-8 -*-
from pathlib import Path

BEG = '/* === WORLD_GRID_BEGIN'
END = '/* === WORLD_GRID_END === */'
NAMES = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭']

for nm, p in [('线上(我推的)', r'E:\压测\live\engine_live.js'),
              ('本地now(18:38)', r'E:\安卓工程\engine.js')]:
    t = Path(p).read_bytes().decode('utf-8')
    i = t.find(BEG)
    j = t.find(END, i)
    s = t[i:j]
    hits = [x for x in NAMES if x in s]
    print(f'{nm}: 块长 {len(s)}')
    print(f'   命中节点 {hits}  ({len(hits)}/6)')
    print(f'   江滩={s.count("江滩")}  生态={s.count("生态")}  所属江={s.count("所属江")}')