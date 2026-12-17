# -*- coding: utf-8 -*-
import json, os

REV = r'E:\安卓工程\修订图鉴数据.json'
GUI = r'E:\安卓工程\蛊虫图鉴.json'

d = json.load(open(REV, encoding='utf-8'))
arr = d['蛊虫']
print('修订图鉴 版本:', d.get('版本'), '数量:', d.get('数量'), '实际:', len(arr))

# 1) 三气仙蛊 及相关
print('\n=== 三气 / 天气 / 地气 / 人气 ===')
for x in arr:
    if any(k in x['名称'] for k in ('三气', '天气', '地气', '人气')):
        print(json.dumps({k: x.get(k) for k in ('名称', '转数', '流派', '简介', '描述', '机制陈述', '来源', '收录册')}, ensure_ascii=False))

# 2) 爱生离
print('\n=== 爱生离 / 爱别离 ===')
for x in arr:
    if '爱生离' in x['名称'] or '爱别离' in x['名称']:
        print(json.dumps({k: x.get(k) for k in ('名称', '转数', '流派', '简介', '描述', '机制陈述', '来源', '收录册')}, ensure_ascii=False))

# 3) 舍利蛊系
print('\n=== 舍利蛊系 ===')
for x in arr:
    if '舍利' in x['名称']:
        print(json.dumps({k: x.get(k) for k in ('名称', '转数', '流派', '简介', '描述', '机制陈述', '机制原文', '类别', '来源')}, ensure_ascii=False))

# 4) 驭兽/驭狼 等多转系列
print('\n=== 驭 系列 ===')
for x in arr:
    if '驭' in x['名称']:
        print(x['名称'], '｜', x.get('转数'), '｜', x.get('流派'), '｜', (x.get('简介') or '')[:50])