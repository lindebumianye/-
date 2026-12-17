# -*- coding: utf-8 -*-
"""客户端 HTML 自检：脚本块语法 + 桥/渡口关键改动是否齐全"""
import io, re, subprocess, os

p = r'E:\安卓工程\server\client.html'
s = io.open(p, encoding='utf-8', newline='').read()
print('长度', len(s))

blocks = re.findall(r'<script[^>]*>(.*?)</script>', s, re.S)
print('script 块', len(blocks), [len(b) for b in blocks][:8])
bad = 0
for i, b in enumerate(blocks):
    if len(b.strip()) < 40:
        continue
    t = os.path.join(r'E:\压测', '_blk%d.js' % i)
    io.open(t, 'w', encoding='utf-8').write(b)
    r = subprocess.run(['node', '--check', t], capture_output=True, text=True, encoding='utf-8')
    if r.returncode != 0:
        bad += 1
        print('脚本块 %d 语法错误：' % i, r.stderr.strip().splitlines()[:3])
print('语法错误块数', bad)

marks = [
    ('.tile.dock', '.tile.dock'),
    ('主渲染 桥', "t==='桥'"),
    ('主渲染 渡口', "t==='渡口'"),
    ('第二渲染 桥', "'桥'"),
    ('小地图 桥色', "#c8a45a"),
    ('小地图 渡口色', "#e08a4a"),
    ('乘船过江按钮', '乘船过江'),
    ('ferry_cross 协议', "ferry_cross"),
    ('手绘 roadAt 桥', "nm==='桥'"),
    ('桥文案', '木桥过江'),
]
for name, m in marks:
    print(('有 ' if m in s else '缺 '), name, s.count(m))