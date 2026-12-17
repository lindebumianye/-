# -*- coding: utf-8 -*-
"""复制本地测试服到独立目录并用 sqlite backup 复制 qingmao.db，改 skinview01 坐标作实拍"""
import shutil, sqlite3, json, sys, os
from pathlib import Path
SRC = Path('E:/压测/服_新系统')
DST = Path('E:/压测/_q/服_截图')
if not DST.exists():
    shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns('data'))
data = DST / 'server' / 'data'
data.mkdir(parents=True, exist_ok=True)
for n in ['anchors', 'netlog']:
    s = SRC / 'server' / 'data' / n
    if s.exists() and not (data / n).exists():
        shutil.copytree(s, data / n)
# sqlite backup source
scon = sqlite3.connect(SRC / 'server' / 'data' / 'qingmao.db')
dcon = sqlite3.connect(data / 'qingmao.db')
with dcon:
    scon.backup(dcon)
# set position
r, c = int(sys.argv[1]), int(sys.argv[2])
row = dcon.execute("select snapshot from players where account_id='skinview01'").fetchone()
d = json.loads(row[0])
d['mapR'] = r; d['mapC'] = c; d['phase'] = 'world'
dcon.execute("update players set snapshot=? where account_id='skinview01'", (json.dumps(d, ensure_ascii=False),))
dcon.commit(); dcon.close(); scon.close()
print('prepared', DST, 'pos', r, c)
# print process info
print('server files present:', (DST / 'server' / 'index.js').exists(), (DST / 'engine.js').exists(), (DST / '大地图.json').exists())