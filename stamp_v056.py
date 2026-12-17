# -*- coding: utf-8 -*-
"""v0.5.56 版本戳同源同步：把两份本地 client.html 的 QM_BUILD_ID / QM_HOTFIX_VERSION 改成新版本"""
import io, re, os, shutil

NEW = 'v0.5.56'
CANDS = [r'E:\安卓工程\app\src\main\assets\client.html',
         r'E:\安卓工程\runtime\android\app\src\main\assets\client.html']
for p in CANDS:
    if not os.path.exists(p):
        print('跳过（不存在）', p)
        continue
    shutil.copyfile(p, p + '.bak.v055')
    t = io.open(p, encoding='utf-8', newline='').read()
    before = re.findall(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'([^']*)'", t)
    t2 = re.sub(r"(window\.QM_BUILD_ID\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW + m.group(2), t, count=1)
    t2 = re.sub(r"(window\.QM_HOTFIX_VERSION\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW + m.group(2), t2, count=1)
    io.open(p, 'w', encoding='utf-8', newline='').write(t2)
    after = re.findall(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'([^']*)'", t2)
    print(os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(p)))), before, '->', after)