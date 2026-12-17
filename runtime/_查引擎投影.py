# -*- coding: utf-8 -*-
import io, json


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


s = io.open(r'E:\安卓工程\runtime\engine.js', encoding='utf-8').read()
a = s.index('/* === GU_BATTLE_BEGIN')
b = s.index('/* === GU_BATTLE_END')
seg = s[a:b]
gi = seg.index('gu:')
st = seg.index('{', gi)
i, j = find_obj(seg, st)
g = json.loads(seg[i:j + 1])
print('条数', len(g))
k = list(g)[0]
print(k)
print(list(g[k].keys()))
print(json.dumps(g[k], ensure_ascii=False)[:400])
print('dumped len', len(seg[i:j + 1]))