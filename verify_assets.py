# -*- coding: utf-8 -*-
"""校验本地 assets 三文件与线上一致（client.html 忽略版本戳）"""
import hashlib, re
from pathlib import Path

ASSETS = Path(r'E:\安卓工程\runtime\android\app\src\main\assets')
LIVE = Path(r'E:\压测\live')

def sha(b): return hashlib.sha256(b).hexdigest()

def strip_ver(t):
    t = re.sub(r"window\.QM_BUILD_ID\s*=\s*'[^']*'", "window.QM_BUILD_ID='X'", t)
    t = re.sub(r"window\.QM_HOTFIX_VERSION\s*=\s*'[^']*'", "window.QM_HOTFIX_VERSION='X'", t)
    return t

pairs = [
    ('client.html', 'client_live.html', True),
    ('自创蛊_算法.js', 'zg_live.js', False),
]
for local, live, ignore_ver in pairs:
    a = (ASSETS / local)
    b = (LIVE / live)
    if not a.exists():
        print(f'{local}: 本地缺失'); continue
    ba, bb = a.read_bytes(), b.read_bytes()
    if ignore_ver:
        ta, tb = strip_ver(ba.decode('utf-8')), strip_ver(bb.decode('utf-8'))
        same = ta == tb
        note = f'（去版本戳后 {len(ta)} vs {len(tb)} 字符）'
    else:
        same = ba == bb
        note = ''
    print(f'{local:<16} 本地{len(ba):>8} 线上{len(bb):>8}  {"一致 OK" if same else "不一致 !!"} {note}')

# BUILD_ID：只比字段，不比版本
import json
la = json.loads((ASSETS / 'BUILD_ID.json').read_text(encoding='utf-8'))
lb = json.loads((LIVE / 'build_live.json').read_text(encoding='utf-8'))
diff = {k: (la.get(k), lb.get(k)) for k in set(la) | set(lb) if la.get(k) != lb.get(k)}
print('\nBUILD_ID.json 差异字段：')
for k, (x, y) in diff.items():
    print(f'  {k}: 本地={str(x)[:60]} | 线上={str(y)[:60]}')
if not diff:
    print('  无差异')