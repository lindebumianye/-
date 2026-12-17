# -*- coding: utf-8 -*-
"""看图鉴条目完整字段结构 + 四至五转表里驭兽蛊/奴隶蛊 的字段"""
import io, json
ROOT = 'E:/安卓工程'

cx = json.load(io.open(f'{ROOT}/修订图鉴数据.json', encoding='utf-8-sig'))
arr = cx['蛊虫'] if isinstance(cx, dict) else cx
for x in arr:
    if x['名称'] in ('驭兽蛊', '奴隶蛊'):
        print('==== 图鉴', x['名称'], '====')
        print(json.dumps(x, ensure_ascii=False, indent=1)[:1500])

t45 = json.load(io.open(f'{ROOT}/四至五转蛊虫表.json', encoding='utf-8-sig'))
a45 = t45['蛊虫'] if isinstance(t45, dict) else t45
for x in a45:
    if x.get('名称') in ('驭兽蛊', '奴隶蛊'):
        print('==== 四至五转', x['名称'], '====')
        print(json.dumps(x, ensure_ascii=False, indent=1)[:1500])