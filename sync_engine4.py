# -*- coding: utf-8 -*-
"""把 runtime/engine.js 同步到其余三份（整份覆盖，保持字节一致）"""
import io, os, shutil, subprocess

src = r'E:\安卓工程\runtime\engine.js'
dsts = [
    r'E:\安卓工程\engine.js',
    r'E:\安卓工程\app\src\main\assets\engine.js',
    r'E:\安卓工程\runtime\android\app\src\main\assets\engine.js',
]
s = io.open(src, encoding='utf-8', newline='').read()
print('src len', len(s))
for d in dsts:
    if not os.path.exists(os.path.dirname(d)):
        print('跳过（目录不存在）', d)
        continue
    old = io.open(d, encoding='utf-8', newline='').read() if os.path.exists(d) else ''
    io.open(d, 'w', encoding='utf-8', newline='').write(s)
    r = subprocess.run(['node', '--check', d], capture_output=True, text=True, encoding='utf-8')
    print(('OK  ' if r.returncode == 0 else 'FAIL') , d, len(old), '->', len(s), r.stderr.strip()[:200])