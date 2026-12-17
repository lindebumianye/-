# -*- coding: utf-8 -*-
import hashlib
from pathlib import Path

R = Path(r'E:\安卓工程')
files = [R / 'engine.js', R / 'runtime' / 'engine.js',
         R / 'app' / 'src' / 'main' / 'assets' / 'engine.js',
         R / 'runtime' / 'android' / 'app' / 'src' / 'main' / 'assets' / 'engine.js',
         Path(r'E:\压测\live\engine_live.js')]

for p in files:
    b = p.read_bytes()
    print(f'{str(p):<62} {len(b):>9}  {hashlib.sha256(b).hexdigest()[:16]}  {p.stat().st_mtime}')