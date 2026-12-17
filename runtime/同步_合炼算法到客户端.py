# -*- coding: utf-8 -*-
"""把 自创蛊_算法.js 全文写回 client.html 的 <script id="qm3jAlgo"> 块（双端同源）"""
import io, os, sys
RT = os.path.dirname(os.path.abspath(__file__))
JS = os.path.join(RT, '自创蛊_算法.js')
TARGETS = [
    os.path.join(RT, '..', 'styles', 'base', 'client.html'),
]
js = io.open(JS, encoding='utf-8').read()
start_tag = '<script id="qm3jAlgo">'
for t in TARGETS:
    t = os.path.abspath(t)
    html = io.open(t, encoding='utf-8').read()
    i = html.find(start_tag)
    if i < 0:
        print('跳过（无算法块）', t); continue
    j = html.find('</script>', i)
    body = html[i + len(start_tag):j]
    if body.strip() == js.strip():
        print('已是同源', os.path.basename(t)); continue
    new = html[:i + len(start_tag)] + '\n' + js + html[j:]
    io.open(t, 'w', encoding='utf-8', newline='\n').write(new)
    print('已同步算法块 →', t)