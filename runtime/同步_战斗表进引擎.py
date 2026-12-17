# -*- coding: utf-8 -*-
"""把 蛊虫战斗表.json 的 gu 段写回 engine.js 的 GU_BATTLE 块（5 份副本）"""
import json, io, os, glob, hashlib

R = r'E:\安卓工程'
PATHS = [os.path.join(R, 'engine.js'),
         os.path.join(R, 'runtime', 'engine.js'),
         os.path.join(R, 'app', 'src', 'main', 'assets', 'engine.js'),
         os.path.join(R, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'engine.js')]

gu = json.load(io.open(os.path.join(R, 'runtime', '蛊虫战斗表.json'), encoding='utf-8'))['蛊虫']
KEYS = ['转数', '流派', '真元', '冷却', '持续', '消耗自身', '词条', '带月相词条',
        'effects', '收录册', '未解析片段', '机制陈述']
proj = {k: {kk: v.get(kk) for kk in KEYS if kk in v} for k, v in gu.items()}
new_gu = json.dumps(proj, ensure_ascii=False, separators=(',', ':'))
print('战斗表条目', len(gu), '投影后', len(proj), '序列化长度', len(new_gu))


def find_obj(s, start):
    """从 start（指向 '{'）起做括号匹配，返回 (i, j) 闭区间。"""
    depth, i, ins, esc = 0, start, False, False
    while i < len(s):
        ch = s[i]
        if ins:
            if esc:
                esc = False
            elif ch == '\\':
                esc = True
            elif ch == '"':
                ins = False
        else:
            if ch == '"':
                ins = True
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    return start, i
        i += 1
    raise ValueError('括号未闭合')


def sha(p):
    return hashlib.sha256(io.open(p, 'rb').read()).hexdigest()[:12]


for p in PATHS:
    s = io.open(p, encoding='utf-8').read()
    a = s.index('/* === GU_BATTLE_BEGIN')
    b = s.index('/* === GU_BATTLE_END')
    seg = s[a:b]
    gi = seg.index('gu:')
    brace = seg.index('{', gi)
    i, j = find_obj(seg, brace)
    old = seg[i:j + 1]
    print(os.path.relpath(p, R), '旧 gu 段', len(old), 'sha', sha(p))
    new_seg = seg[:i] + new_gu + seg[j + 1:]
    io.open(p, 'w', encoding='utf-8').write(s[:a] + new_seg + s[b:])
print('写回完成')