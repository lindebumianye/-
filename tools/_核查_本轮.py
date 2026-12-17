# -*- coding: utf-8 -*-
"""本轮改动总核查：多转标注 / 舍利蛊 / 奴役线 / 效果空洞 / 重名"""
import io, json, re
from collections import Counter
ROOT = 'E:/安卓工程'
load = lambda p: json.load(io.open(p, encoding='utf-8-sig'))

cx = load(f'{ROOT}/修订图鉴数据.json')['蛊虫']
names = [x['名称'] for x in cx]
print('图鉴条数', len(cx), '| 重名', len([k for k, v in Counter(names).items() if v > 1]))
print('流派空位', sum(1 for x in cx if not x.get('流派')))
print('机制陈述含"待校订"', sum(1 for x in cx if '待校订' in str(x.get('机制陈述', ''))))

print('\n-- 多转系列标注 --')
for x in cx:
    if x.get('系列'):
        print('  %-14s %d转  范围%-5s 系列%s' % (x['名称'], x['转数'], x['转数范围'], x['系列']))

print('\n-- 舍利蛊 --')
for x in cx:
    if '舍利蛊' in x['名称']:
        t = x.get('机制陈述', '')
        print('  %-8s %d转 | 连续使用:%s | 不能人为炼制:%s | 天然蛊虫:%s'
              % (x['名称'], x['转数'], '有' in ('有' if '连续使用' in t else ''), '不能人为炼制' in t, '天然蛊虫' in t))

print('\n-- 奴役线 --')
for x in cx:
    if x['名称'].startswith('驭兽') or x['名称'].startswith('奴隶'):
        print('  %-14s %d转 | 奴役:%s | engine:%s' % (x['名称'], x['转数'],
              '对敌方野兽' in str(x.get('机制陈述', '')), x.get('机制来源', '')[:20]))

print('\n-- 图鉴有 / 任何引擎表都无 --')
eng = set(load(f'{ROOT}/蛊虫战斗表.json')['蛊虫'])
other = set()
for f in ['非战斗向蛊虫表.json', '蛊虫空窍效果表.json', '蛊虫加强表.json', '四至五转蛊虫表.json']:
    d = load(f'{ROOT}/{f}')
    g = d['蛊虫'] if isinstance(d, dict) else d
    other |= set(g.keys()) if isinstance(g, dict) else {x.get('名称') for x in g}
orphan = [n for n in names if n not in eng and n not in other]
print('  共', len(orphan), '条')
print('  ', '、'.join(orphan))