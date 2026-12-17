# -*- coding: utf-8 -*-
"""诊断：图鉴 vs 引擎实际战斗表 的条目差 / 效果差"""
import io, json, re

ROOT = 'E:/安卓工程'

def load(p):
    return json.load(io.open(p, encoding='utf-8-sig'))

cx = load(f'{ROOT}/修订图鉴数据.json')
cx_arr = cx['蛊虫'] if isinstance(cx, dict) else cx
cx_map = {x['名称']: x for x in cx_arr}

bt = load(f'{ROOT}/蛊虫战斗表.json')['蛊虫']

# 引擎运行时额外注入的奴役蛊（GU_PATCH_V0412）
TAME = ['驭兽蛊（一转）','驭兽蛊（二转）','驭兽蛊（三转）','驭兽蛊','驭兽蛊（五转）',
        '奴隶蛊（一转）','奴隶蛊（二转）','奴隶蛊（三转）','奴隶蛊（四转）','奴隶蛊']

eng_keys = set(bt.keys()) | set(TAME)
print('战斗表', len(bt), '| 引擎含注入', len(eng_keys))
print('图鉴', len(cx_arr))

miss_in_cx = sorted(k for k in eng_keys if k not in cx_map)
miss_in_eng = sorted(k for k in cx_map if k not in eng_keys)
print('\n== 引擎有 / 图鉴无  (%d) ==' % len(miss_in_cx))
for k in miss_in_cx:
    print('  ', k, '| 转', bt.get(k, {}).get('转数'))

print('\n== 图鉴有 / 引擎无  (%d) ==' % len(miss_in_eng))
for k in miss_in_eng:
    print('  ', k, '| 转', cx_map[k].get('转数'), '| 流派', cx_map[k].get('流派'))

# 效果文字差异：图鉴机制陈述 vs 战斗表机制陈述
print('\n== 机制陈述不一致 ==')
diff = []
for k in sorted(eng_keys & set(cx_map)):
    a = re.sub(r'\s+', '', str(cx_map[k].get('机制陈述') or ''))
    b = re.sub(r'\s+', '', str(bt.get(k, {}).get('机制陈述') or ''))
    if a and b and a != b:
        diff.append((k, str(cx_map[k].get('机制陈述'))[:40], b[:40]))
print('共', len(diff), '条')
for k, a, b in diff[:25]:
    print('  ', k, '\n     图鉴:', a, '\n     引擎:', b)