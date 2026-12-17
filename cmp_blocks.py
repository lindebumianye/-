# -*- coding: utf-8 -*-
"""切出线上 engine.js 的四个块，看结构与体积"""
import io, re

P = r'E:\安卓工程\runtime\_release\online\engine.js'
t = io.open(P, encoding='utf-8').read()


def block(name):
    a = t.index('/* === %s_BEGIN' % name)
    b = t.index('/* === %s_END === */' % name) + len('/* === %s_END === */' % name)
    return a, b, t[a:b]


for nm in ('WORLD_GRID', 'WORLD_GROUND', 'WORLD_SURFACE', 'GATE'):
    try:
        a, b, s = block(nm)
    except ValueError as e:
        print(nm, 'NOT FOUND', e)
        continue
    print('=' * 20, nm, 'chars', len(s), 'pos', a, '-', b)
    print(s[:600].replace('\n', ' | '))
    print('  ...tail:', s[-300:].replace('\n', ' | '))
    print('  中文占比', sum(1 for ch in s if '\u4e00' <= ch <= '\u9fff') / len(s))
    print()