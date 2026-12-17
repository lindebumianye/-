# -*- coding: utf-8 -*-
"""盘点合炼相关数据（只读）
1) 原型 T 与 修订图鉴 转数 不一致清单
2) 配方份数分布（输入蛊数量 + 材料串拆分后份数）
3) 各转数档材料六维中位向量
"""
import io, json, re, os, statistics as st

RT = os.path.dirname(os.path.abspath(__file__))
CRAFT = json.load(io.open(os.path.join(RT, 'server', '自创蛊_运行时.json'), encoding='utf-8'))
TUTU = json.load(io.open(os.path.join(RT, '修订图鉴数据.json'), encoding='utf-8'))
TUTU_MAP = {g['名称']: g for g in TUTU['蛊虫']}
PROTOS = CRAFT['原型']
MATS = CRAFT['材料']
RECIPES = CRAFT.get('配方') or {}

print('==== 1) 原型 T vs 图鉴 转数 ====')
mism = []
for n, p in PROTOS.items():
    g = TUTU_MAP.get(n)
    if not g:
        continue
    gt = int(g.get('转数') or 0)
    pt = int(p.get('T') or 0)
    if gt and gt != pt:
        mism.append((n, pt, gt, p.get('转数原文'), g.get('转数原文'), p.get('流派'), g.get('流派')))
print('原型总数', len(PROTOS), ' 在图鉴中', sum(1 for n in PROTOS if n in TUTU_MAP), ' 不一致', len(mism))
for r in sorted(mism, key=lambda x: (x[2], x[0])):
    print('  %-16s 原型T=%s → 图鉴T=%s  (%s → %s) 流派 %s → %s' % r)

print()
print('==== 2) 配方份数分布 ====')
SPLIT = re.compile(r'[＋+、]')
rows = []
for rid, r in RECIPES.items():
    if not r.get('可合炼', r.get('可', 1)):
        continue
    gu_n = sum(int(x.get('q') or 1) for x in (r.get('输入蛊虫解析') or []) if not x.get('泛称'))
    mat_tokens = []
    for m in (r.get('输入材料') or []):
        for t in SPLIT.split(str(m)):
            t = t.strip()
            if t:
                mat_tokens.append(t)
    rows.append((rid, r.get('输出蛊虫'), gu_n, len(mat_tokens), gu_n + len(mat_tokens), mat_tokens,
                 [x.get('n') for x in (r.get('输入蛊虫解析') or []) if not x.get('泛称')]))
from collections import Counter
print('可合炼配方', len(rows), ' 份数分布', sorted(Counter(x[4] for x in rows).items()))
low = [x for x in rows if x[4] < 3]
print('份数 <3 的配方', len(low))
for x in low[:20]:
    print('  ', x[0], x[1], '蛊', x[6], '材料', x[5], '共', x[4], '份')
hit = sum(1 for x in rows if all(t in MATS for t in x[5]))
print('材料串可逐项对上 材料表 的配方', hit, '/', len(rows))

print()
print('==== 3) 各档材料六维中位 ====')
by_t = {}
for n, m in MATS.items():
    t = int(m.get('T') or 0)
    if t <= 0:
        continue
    by_t.setdefault(t, []).append(m)
for t in sorted(by_t):
    arr = by_t[t]
    def med(k):
        return st.median([float(m.get(k) or 0) for m in arr])
    print('  T=%d  n=%-3d  主元素值中位=%.1f F=%.1f M=%.1f T=%.1f R=%.1f S=%.1f'
          % (t, len(arr), med('主元素值'), med('F'), med('M'), med('T'), med('R'), med('S')))
    # 原型同档对照
    pa = [p for p in PROTOS.values() if int(p.get('T') or 0) == t]
    if pa:
        def pmed(k):
            return st.median([float(p.get(k) or 0) for p in pa])
        print('      原型 n=%-3d 主元素值中位=%.1f F=%.1f M=%.1f T=%.1f R=%.1f S=%.1f'
              % (len(pa), pmed('主元素值'), pmed('F'), pmed('M'), pmed('T'), pmed('R'), pmed('S')))