# -*- coding: utf-8 -*-
# 复制本地测试服到独立目录，造一个全图已探索、close 到资源点的测试账号（不动源测试服数据）
import shutil, sqlite3, json, os, sys
from pathlib import Path

SRC = Path(r'E:\压测\服_新系统')
DST = Path(r'E:\压测\_q\服_标点测试')
if DST.exists():
    shutil.rmtree(DST)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns('data'))
data = DST / 'server' / 'data'
data.mkdir(parents=True, exist_ok=True)
for n in ['anchors', 'netlog']:
    s = SRC / 'server' / 'data' / n
    if s.exists():
        shutil.copytree(s, data / n)

scon = sqlite3.connect(SRC / 'server' / 'data' / 'qingmao.db')
dcon = sqlite3.connect(data / 'qingmao.db')
with dcon:
    scon.backup(dcon)
row = dcon.execute("select snapshot from players where account_id='skinview01'").fetchone()
if not row:
    raise SystemExit('no skinview01')
d = json.loads(row[0])
d['mapR'] = 307
d['mapC'] = 209
d['phase'] = 'world'
d['dead'] = False
d['marks'] = []
n = len(d.get('explored', []))
d['explored'] = [0xffffffff] * n
dcon.execute("update players set snapshot=? where account_id='skinview01'", (json.dumps(d, ensure_ascii=False),))
dcon.commit()
dcon.close(); scon.close()
print('PREPARED', DST, 'explored_words', n)