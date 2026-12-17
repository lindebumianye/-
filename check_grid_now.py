# -*- coding: utf-8 -*-
"""字节级比对：根目录 engine.js 的地图块是否仍是新地图"""
import hashlib
from pathlib import Path

BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'

def blk(p):
    b = Path(p).read_bytes()
    i = b.find(BEG); j = b.find(END, i) + len(END)
    return b[i:j], b[:i] + b[j:]

new = Path(r'E:\压测\live\engine_live.js')          # 线上=新地图版
cur = Path(r'E:\安卓工程\engine.js')                 # 另一个窗口刚写的
old = Path(r'E:\压测\live\engine_v050_backup.js')    # 若有

b_new, o_new = blk(new)
b_cur, o_cur = blk(cur)
print(f'线上(新地图)  块 {len(b_new):>8}  sha {hashlib.sha256(b_new).hexdigest()[:16]}')
print(f'本地当前      块 {len(b_cur):>8}  sha {hashlib.sha256(b_cur).hexdigest()[:16]}')
print('地图块相同' if b_new == b_cur else '!!! 地图块不同 !!!')
print()
print(f'块外 线上 {len(o_new):>8} sha {hashlib.sha256(o_new).hexdigest()[:16]}')
print(f'块外 本地 {len(o_cur):>8} sha {hashlib.sha256(o_cur).hexdigest()[:16]}')
print('块外相同' if o_new == o_cur else f'块外不同，本地多 {len(o_cur)-len(o_new)} 字符')