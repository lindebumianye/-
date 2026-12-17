# -*- coding: utf-8 -*-
"""定位本地当前地图块与线上块的差异"""
import hashlib
from pathlib import Path

BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'

def blk(p):
    b = Path(p).read_bytes()
    i = b.find(BEG); j = b.find(END, i) + len(END)
    return b[i:j]

a = blk(Path(r'E:\压测\live\engine_live.js'))
b = blk(Path(r'E:\安卓工程\engine.js'))
print('线上块', len(a), hashlib.sha256(a).hexdigest()[:16])
print('本地块', len(b), hashlib.sha256(b).hexdigest()[:16])

# 统一换行后比较
def norm(x): return x.replace(b'\r\n', b'\n')
na, nb = norm(a), norm(b)
print('去CRLF后', len(na), len(nb), '相同' if na == nb else '仍不同')

n = min(len(na), len(nb))
cnt = 0
for i in range(n):
    if na[i] != nb[i]:
        print('首个差异 @', i)
        print('线上:', na[max(0,i-120):i+160].decode('utf-8', 'replace'))
        print('本地:', nb[max(0,i-120):i+160].decode('utf-8', 'replace'))
        break
else:
    print('前缀全同，长度差', len(na)-len(nb))