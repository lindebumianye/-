# -*- coding: utf-8 -*-
"""映射全集 + 6 处江滩档位/数值 + 材料表校验"""
import io, json, os, glob

d = json.load(io.open(r'E:\安卓工程\历练点怪物表.json', encoding='utf-8'))
print('地点映射:', [x['地图地点'] for x in d['地点映射']])
print('历练点  :', [x['名称'] for x in d['历练点']])
print()
for r in d['历练点']:
    if r.get('类型') == '江滩':
        print('%-4s 档=%-6s 普通=%s 首领=%s' % (
            r['名称'], r.get('推荐档位'),
            [(x['名称'], x['HP'], x['攻']) for x in r.get('普通怪', [])],
            (r['首领']['名称'], r['首领']['HP'], r['首领']['攻']) if r.get('首领') else None))

# 材料表
cands = glob.glob(r'E:\安卓工程\**\*材料*.json', recursive=True)
print('\n材料候选文件', cands[:6])
for p in cands[:3]:
    try:
        m = json.load(io.open(p, encoding='utf-8'))
    except Exception as e:
        print(p, 'ERR', e); continue
    names = set()
    if isinstance(m, dict):
        for k, v in m.items():
            names.add(k)
            if isinstance(v, dict) and v.get('名称'):
                names.add(v['名称'])
    tgt = ['蛟珠', '蛟筋', '鼍龙骨', '淤心泥', '鱼龙鳞', '赤鳞', '江口蚌珠', '鳄甲', '蟒皮', '龟甲', '碧甲片', '鼍龙皮']
    print(os.path.basename(p), '条数', len(names), '| 命中', {t: (t in names) for t in tgt})