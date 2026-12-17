# -*- coding: utf-8 -*-
"""看看网页端的热更检测逻辑"""
import io, re

P = r'E:\安卓工程\app\src\main\assets\client.html'
t = io.open(P, encoding='utf-8').read()
print('文件字符数', len(t), '行数', t.count('\n'))

for kw in ('QM_HOTFIX_VERSION', 'hotfix_query', 'hotfix', 'updateReady', 'location.reload'):
    idx = [m.start() for m in re.finditer(re.escape(kw), t)]
    print('\n=== %s  x%d' % (kw, len(idx)))
    for i in idx[:6]:
        print('   ...', t[max(0, i - 260):i + 260].replace('\n', ' ⏎ '))
        print('   ---')