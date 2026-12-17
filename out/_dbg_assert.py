# -*- coding: utf-8 -*-
import re
s = open(r'E:\安卓工程\server\client.html', encoding='utf-8').read()
b = open(r'E:\安卓工程\styles\base\client.html', encoding='utf-8').read()
s = re.sub(r'\n\n<script id="qm-new-sys">[\s\S]*?</script>', '', s)
i = b.find('月兰花海（月兰坡）')
print('base idx', i)
print('base:', repr(b[i-80:i+90]))
j = s.find('月兰花海 · 月兰蝶')
print('srv idx', j)
print('srv :', repr(s[j-80:j+90]))
target = '月兰花海 · 月兰蝶 掉落'
print('target count in srv', s.count(target))
print('replaced equal?', s.replace(target, '月兰花海（月兰坡） · 月兰蝶 掉落') == b)
# 定位仍有差异的位置
s2 = s.replace(target, '月兰花海（月兰坡） · 月兰蝶 掉落')
if s2 != b:
    for k, (x, y) in enumerate(zip(s2, b)):
        if x != y:
            print('first remain diff at', k)
            print(repr(s2[k-80:k+120]))
            print(repr(b[k-80:k+120]))
            break