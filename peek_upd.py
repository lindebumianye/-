# -*- coding: utf-8 -*-
"""把网页端「更新提示」那段完整拉出来看"""
import io

P = r'E:\安卓工程\app\src\main\assets\client.html'
t = io.open(P, encoding='utf-8').read()
key = "window.__qmUpd"
i = t.index(key)
seg = t[i - 1200:i + 4200]
print(seg)
print('\n\n===== 是否调用原生 checkHotfix =====')
for kw in ('QMApp.checkHotfix', 'setInterval', 'getHotfixVersion', 'BUILD_ID.json'):
    idx = [m for m in range(len(t)) if t.startswith(kw, m)]
    print(kw, len(idx), idx[:4])