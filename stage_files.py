# -*- coding: utf-8 -*-
"""从热更 zip 提取根目录要覆盖的三个文件到 E:\\压测\\stage"""
import zipfile, hashlib
from pathlib import Path

HD = Path(r'E:\安卓工程\runtime\hotfix')
OUT = Path(r'E:\压测\stage')
OUT.mkdir(parents=True, exist_ok=True)

with zipfile.ZipFile(HD / 'v0.5.51.zip') as z:
    for fn in ('client.html', 'engine.js', 'BUILD_ID.json'):
        b = z.read(fn)
        (OUT / fn).write_bytes(b)
        print(f'{fn:<18} {len(b):>9}  {hashlib.sha256(b).hexdigest()[:16]}')