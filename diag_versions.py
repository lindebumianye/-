# -*- coding: utf-8 -*-
"""诊断：v0.5.50 / 我推的 e481733a / 本地当前 b6739a27 三者关系"""
import hashlib
from pathlib import Path

BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'
NAMES = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭']

def load(p):
    b = Path(p).read_bytes()
    i = b.find(BEG)
    j = b.find(END, i) + len(END)
    return b, b[i:j], b[:i] + b[j:]

for nm, p in [
    ('v0.5.50 原始', r'E:\压测\live\engine_live.js'),
    ('我推的 v0.5.51', r'E:\压测\stage\engine.js'),
    ('本地当前 now', r'E:\安卓工程\engine.js'),
    ('本地备份 1232', r'E:\安卓工程\engine_备份_20261215_1232.js'),
    ('runtime 备份 1411', r'E:\安卓工程\runtime\engine_备份_20261215_1411.js'),
]:
    try:
        full, blk, out = load(p)
    except FileNotFoundError:
        print(f'{nm:<20} 文件不存在'); continue
    s = blk.decode('utf-8')
    hits = [x for x in NAMES if x in s]
    print(f'{nm:<20} 全{len(full):>9}  块{len(blk):>8} sha{hashlib.sha256(blk).hexdigest()[:8]}'
          f'  块外{len(out):>8} sha{hashlib.sha256(out).hexdigest()[:8]}  节点{len(hits)}/6 江滩{s.count("江滩")}')