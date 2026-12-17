# -*- coding: utf-8 -*-
"""大区位移核对 + 只换 WORLD_GRID 块同步四份 engine.js"""
import json, re, hashlib
from pathlib import Path

RT = Path(r'E:\安卓工程\runtime')
ROOT = Path(r'E:\安卓工程')
BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'

# --- 1) 大区位移 ---
new = json.loads((RT / '大地图.json').read_text(encoding='utf-8'))
old = json.loads((ROOT / '大地图_备份_江宽寨距前_20261215_1856.json').read_text(encoding='utf-8'))
moved = []
for k, v in new['REGIONS'].items():
    o = old['REGIONS'].get(k)
    if not o: continue
    if (v.get('r0'), v.get('c0')) != (o.get('r0'), o.get('c0')):
        moved.append((k, (o.get('r0'), o.get('c0')), (v.get('r0'), v.get('c0'))))
print(f'大区/寨 位移数：{len(moved)}')
for m in moved:
    print('   ', m)

# --- 2) 块同步 ---
def slice_block(b):
    i = b.find(BEG); j = b.find(END, i) + len(END)
    k = i
    while k > 0 and b[k-1] in b' \t': k -= 1
    return k, j, b[k:j]

src = (RT / 'engine.js').read_bytes()
_, _, newblk = slice_block(src)
print(f'\n新地图块 {len(newblk)} 字节  sha {hashlib.sha256(newblk).hexdigest()[:12]}')

for p in [ROOT / 'engine.js', ROOT / 'app/src/main/assets/engine.js',
          RT / 'android/app/src/main/assets/engine.js']:
    b = p.read_bytes()
    i, j, oldblk = slice_block(b)
    if oldblk == newblk:
        print(f'{p.name:<12} 已是同块，跳过  ({str(p)})')
        continue
    out = b[:i] + newblk + b[j:]
    p.write_bytes(out)
    print(f'已换块 {str(p):<52} {len(b)} -> {len(out)}  (块 {len(oldblk)} -> {len(newblk)})')

# 校验四份一致
print()
for p in [ROOT / 'engine.js', RT / 'engine.js', ROOT / 'app/src/main/assets/engine.js',
          RT / 'android/app/src/main/assets/engine.js']:
    b = p.read_bytes()
    _, _, blk = slice_block(b)
    print(f'{str(p):<56} {len(b):>9}  块{hashlib.sha256(blk).hexdigest()[:12]}')