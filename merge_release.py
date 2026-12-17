# -*- coding: utf-8 -*-
"""合成发版 engine.js：线上为基底，只换 WORLD_GRID / GATE 两块"""
import io, re, os, json, hashlib

ON = r'E:\安卓工程\runtime\_release\online\engine.js'
LO = r'E:\安卓工程\engine.js'
OUT = r'E:\安卓工程\runtime\_release\engine_merged.js'

on = io.open(ON, encoding='utf-8').read()
lo = io.open(LO, encoding='utf-8').read()


def cut(t, name):
    a = t.index('/* === %s_BEGIN' % name)
    b = t.index('/* === %s_END === */' % name) + len('/* === %s_END === */' % name)
    return a, b


def names(s):
    return set(re.findall(r'function\s+([A-Za-z_$][\w$]*)\s*\(', s))


for nm in ('WORLD_GRID', 'GATE'):
    a1, b1 = cut(on, nm)
    a2, b2 = cut(lo, nm)
    s1, s2 = on[a1:b1], lo[a2:b2]
    print('[%s] online %d chars / local %d chars' % (nm, len(s1), len(s2)))
    miss = names(s1) - names(s2)
    add = names(s2) - names(s1)
    print('   线上有本地无的函数:', sorted(miss) or '无')
    print('   本地新增的函数  :', sorted(add) or '无')
    # 线上块里出现的顶层常量
    c1 = set(re.findall(r'^\s*const\s+([A-Za-z_$][\w$]*)\s*=', s1, re.M))
    c2 = set(re.findall(r'^\s*const\s+([A-Za-z_$][\w$]*)\s*=', s2, re.M))
    print('   线上 const 缺:', sorted(c1 - c2) or '无')

# 拼装：先换 GRID，再换 GATE（用线上坐标重算，避免偏移）
ga, gb = cut(on, 'WORLD_GRID')
la, lb = cut(lo, 'WORLD_GRID')
merged = on[:ga] + lo[la:lb] + on[gb:]
ga2, gb2 = cut(merged, 'GATE')
la2, lb2 = cut(lo, 'GATE')
merged = merged[:ga2] + lo[la2:lb2] + merged[gb2:]

io.open(OUT, 'w', encoding='utf-8', newline='\n').write(merged)
print('\nmerged chars', len(merged))
print('merged bytes', len(merged.encode('utf-8')))
print('sha256', hashlib.sha256(merged.encode('utf-8')).hexdigest()[:16])
for kw in ('羊家·鬼手山', '杨家', '翼家', '鬼手山', '江口', '深淤', '黄湾'):
    print('  %-6s x%d' % (kw, merged.count(kw)))
print('  转义形态 \\u8349\\u5730 x%d' % merged.count('\\u8349\\u5730'))
print('  明文 草地 x%d' % merged.count('草地'))