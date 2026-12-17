# -*- coding: utf-8 -*-
"""把「图鉴有 / 战斗表无」的条目按落地渠道分类"""
import io, json
ROOT = 'E:/安卓工程'

def load(p):
    return json.load(io.open(p, encoding='utf-8-sig'))

def names_of(doc):
    g = doc['蛊虫'] if isinstance(doc, dict) else doc
    if isinstance(g, dict): return set(g.keys())
    return {x.get('名称') for x in g if x.get('名称')}

cx = load(f'{ROOT}/修订图鉴数据.json')
arr = cx['蛊虫'] if isinstance(cx, dict) else cx
cx_names = [x['名称'] for x in arr]
cxset = set(cx_names)

bt = names_of(load(f'{ROOT}/蛊虫战斗表.json'))
nb = names_of(load(f'{ROOT}/非战斗向蛊虫表.json'))
kq = names_of(load(f'{ROOT}/蛊虫空窍效果表.json'))
jq = names_of(load(f'{ROOT}/蛊虫加强表.json'))
s45 = names_of(load(f'{ROOT}/四至五转蛊虫表.json'))
TAME = {'驭兽蛊（一转）','驭兽蛊（二转）','驭兽蛊（三转）','驭兽蛊','驭兽蛊（五转）',
        '奴隶蛊（一转）','奴隶蛊（二转）','奴隶蛊（三转）','奴隶蛊（四转）','奴隶蛊'}
eng = bt | TAME

miss = [n for n in cx_names if n not in eng]
print('图鉴 %d 条；引擎无 %d 条' % (len(cx_names), len(miss)))

cats = {'非战斗向': [], '空窍效果': [], '加强表': [], '四至五转稿': [], '都没有': []}
for n in miss:
    hit = []
    if n in nb: hit.append('非战斗向')
    if n in kq: hit.append('空窍效果')
    if n in jq: hit.append('加强表')
    if n in s45: hit.append('四至五转稿')
    if not hit: cats['都没有'].append(n)
    else:
        for h in hit: cats[h].append(n)

for k, v in cats.items():
    print('\n== %s : %d ==' % (k, len(v)))
    if k in ('都没有',):
        for n in v: print('   ', n)
    else:
        print('   ', '、'.join(v[:40]) + ('…' if len(v) > 40 else ''))

# 图鉴里条数超过 665 的重复检查
from collections import Counter
c = Counter(cx_names)
dup = {k: v for k, v in c.items() if v > 1}
print('\n== 图鉴重名 %d 个 ==' % len(dup))
for k, v in dup.items(): print('   ', k, v)