# -*- coding: utf-8 -*-
"""第 15 批：筛「速度类 / 侦察类」蛊候选，输出 CSV 供人工定命中闪避数值。"""
import csv, io, json, os, re

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(io.open(os.path.join(WB, '蛊虫战斗表.json'), encoding='utf-8'))
gu = d['蛊虫']

SPD = re.compile(r'速度|身法|迅捷|疾|快|先手|出手')
SCOUT = re.compile(r'侦|察|瞳|眼|耳|感知|洞察|探|搜寻|搜索|察觉|察觉|视野|神识')
KEYWORD_OK = re.compile(r'速|侦|察|瞳|眼|耳|探|寻')

rows = []
for name, g in gu.items():
    txt = ' '.join(str(g.get(k) or '') for k in ('名称', '机制陈述', '机制原文', '简介', '分类词条'))
    effs = g.get('effects') or []
    types = [e.get('type') for e in effs]
    stats = [str(e.get('stat') or '') for e in effs if e.get('stat')]
    kind = []
    if 'swap' in types: kind.append('互换速度')
    if any('速度' in s or '身法' in s for s in stats): kind.append('速度buff')
    if 'detect' in types: kind.append('探测')
    if SPD.search(txt) and not kind: kind.append('速度相关')
    if SCOUT.search(txt): kind.append('侦察相关')
    if not kind: continue
    # 主动/被动判定：有 passive 或 buff.passive → 被动；否则主动
    passive = any(t == 'passive' or (t == 'buff' and e.get('passive')) for t, e in zip(types, effs))
    rows.append({
        '名称': name, '转数': g.get('转数'), '流派': g.get('流派'),
        '归类': '/'.join(kind), '主被动': '被动' if passive else '主动',
        '真元': g.get('真元'), '冷却': g.get('冷却'), '持续': g.get('持续'),
        'effects': ';'.join('%s(%s)' % (e.get('type'), e.get('stat') or e.get('name') or '') for e in effs),
        '机制陈述': (g.get('机制陈述') or '')[:110],
    })

rows.sort(key=lambda r: (r['转数'] or 0, r['主被动'], r['名称']))
out = os.path.join(WB, '_命中闪避候选.csv')
with io.open(out, 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)
print('候选 %d 只' % len(rows))
for r in rows[:15]:
    print(r['名称'], r['转数'], r['归类'], r['主被动'], r['effects'][:40])