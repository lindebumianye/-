# -*- coding: utf-8 -*-
"""阶段一诊断：流派空位 + 效果空壳 + 多转系列。只读不写。"""
import json, os, glob, re
from collections import Counter

R = lambda p: json.load(open(p, encoding='utf-8'))

rev = R(r'E:\安卓工程\修订图鉴数据.json')['蛊虫']
gui = R(r'E:\安卓工程\蛊虫图鉴.json')['蛊虫']
bat = R(r'E:\安卓工程\蛊虫战斗表.json')['蛊虫']
bst = R(r'E:\安卓工程\蛊虫加强表.json')['蛊虫']
g45 = R(r'E:\安卓工程\四至五转蛊虫表.json')['蛊虫']

# ---- 1. 空流派全集 ----
empty = {}
for x in rev:
    if not x.get('流派'):
        empty[x['名称']] = {'rev': x}
for x in gui:
    if not x.get('流派'):
        empty.setdefault(x['名称'], {})['gui'] = x
print('空流派条目合计', len(empty))
for n, v in empty.items():
    x = v.get('rev') or v.get('gui')
    print(' %-8s 转%-2s %s' % (n, x.get('转数'), (x.get('简介') or x.get('机制陈述') or '')[:70]))

# ---- 2. 效果空壳（蛊虫图鉴）----
print('\n蛊虫图鉴 空壳统计')
print(' 机制摘要空:', sum(1 for x in gui if not x.get('机制摘要')))
print(' 描述原文空:', sum(1 for x in gui if not x.get('描述原文')))
print(' 机制陈述空:', sum(1 for x in gui if not x.get('机制陈述')))
batn = set(bat.keys())
print(' 战斗表里有同名可回填的:', sum(1 for x in gui if not x.get('机制摘要') and x['名称'] in batn))

# ---- 3. 战斗表 effects 结构 ----
k0 = list(bat.keys())[0]
print('\n战斗表样例', k0, '->', json.dumps(bat[k0], ensure_ascii=False)[:400])

# ---- 4. 多转系列候选（同名+数字规律）----
print('\n多转系列候选（名尾同、转数不同）')
alln = [(x['名称'], x.get('转数')) for x in rev]
grp = {}
for n, z in alln:
    m = re.match(r'^(.+?)([一二三四五六七八九十])转?$', n)
    if m:
        grp.setdefault(m.group(1), []).append(z)
for k, v in grp.items():
    if len(set(v)) > 1:
        print(' ', k, sorted(set(v)))