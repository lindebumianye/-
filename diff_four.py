# -*- coding: utf-8 -*-
"""比对四份 engine.js 的地图块与块外内容"""
import hashlib, re
from pathlib import Path

BEG = '/* === WORLD_GRID_BEGIN'
END = '/* === WORLD_GRID_END === */'
PAT = re.compile(r'[ \t]*/\* === WORLD_GRID_BEGIN ===.*?/\* === WORLD_GRID_END === \*/', re.S)

R = Path(r'E:\安卓工程')
files = [R / 'engine.js', R / r'runtime\engine.js', R / r'app\src\main\assets\engine.js', R / r'runtime\android\app\src\main\assets\engine.js']
LIVE = R = Path(r'E:\压测\live\engine_live.js')

def parts(p):
    t = Path(p).read_bytes().decode('utf-8')
    m = PAT.search(t)
    blk = m.group(0)
    out = t[:m.start()] + t[m.end():]
    return blk, out

print(f"{'文件':<44} {'块sha':<14} {'块长':>8}  {'块外sha':<14} {'块外长':>8}")
rows = {}
for p in files + [LIVE]:
    blk, out = parts(p)
    k = hashlib.sha256(blk.encode()).hexdigest()[:12]
    o = hashlib.sha256(out.encode()).hexdigest()[:12]
    rows[p] = (k, len(blk), o, len(out))
    print(f'{p.name:<26} {k:<14} {len(blk):>8}  {o:<14} {len(out):>8}')

print()
base = rows[LIVE]
for p in files:
    k, kl, o, ol = rows[p]
    tag = []
    tag.append('地图块=新' if k != base[0] else '地图块=旧')
    tag.append('块外=线上' if o == base[2] else '块外与线上不同')
    print(f'{p:<44} {" / ".join(tag)}')