# -*- coding: utf-8 -*-
p = r'E:\安卓工程\tools\同步皮肤块.py'
t = open(p, encoding='utf-8').read()
old = """    if srv_norm != base:
        srv_norm = srv_norm.replace('月兰花海 · 月兰蝶 掉落', '月兰花海（月兰坡） · 月兰蝶 掉落')"""
new = """    if srv_norm != base:
        srv_norm = srv_norm.replace('月兰花海 · ', '月兰花海（月兰坡） · ')"""
assert t.count(old) == 1, t.count(old)
open(p, 'w', encoding='utf-8', newline='\n').write(t.replace(old, new))
print('ok')