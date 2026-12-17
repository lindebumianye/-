# -*- coding: utf-8 -*-
import io, json

R = r'E:\安卓工程\runtime'
NAMES = ['三星在天蛊', '二星辉映蛊', '光栅蛊', '血月蛊', '小光蛊', '净水蛊', '粉豕蛊',
         '花豕蛊', '豕蛊', '黑白豕蛊', '黑鬃蛊', '火光烛天蛊', '宝光蛊', '山盟蛊',
         '神游蛊', '铁壁蛊', '古铜皮蛊', '天青狼皮蛊', '霸力蛊']


def find_obj(s, start):
    d, i, ins, esc = 0, start, False, False
    while i < len(s):
        c = s[i]
        if ins:
            if esc:
                esc = False
            elif c == '\\':
                esc = True
            elif c == '"':
                ins = False
        else:
            if c == '"':
                ins = True
            elif c == '{':
                d += 1
            elif c == '}':
                d -= 1
                if d == 0:
                    return start, i
        i += 1
    raise ValueError


s = io.open(R + r'\engine.js', encoding='utf-8').read()
a = s.index('/* === GU_BATTLE_BEGIN')
b = s.index('/* === GU_BATTLE_END')
seg = s[a:b]
gi = seg.index('gu:')
st = seg.index('{', gi)
i, j = find_obj(seg, st)
g = json.loads(seg[i:j + 1])
for n in NAMES:
    if n in g:
        print(n, g[n]['转数'], g[n].get('收录册'), g[n].get('真元'), g[n].get('冷却'))
    else:
        print(n, '不在引擎表')

# 手写 GU_SKILLS 显式块里有哪些
pre = s[:a]
for n in NAMES:
    k = pre.find("'" + n + "'")
    k2 = pre.find('"' + n + '"')
    print('显式', n, k, k2)