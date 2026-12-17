# -*- coding: utf-8 -*-
"""第 15 批：给速度类 / 侦察类蛊补「命中 / 闪避」加成（幂等）。

口径（用户给定）：
  · 被动生效 2%~10%，主动释放 10%~40%；转数越高数值越高
  · 速度类 → 命中为主（快则准），附带闪避；减速类只给命中（敌慢则我更准）
  · 侦察类 → 命中为主（看破），附带闪避
  · 星索蛊 / 流镖蛊 明确不动

落点四处：
  1) 蛊虫战斗表.json（根）
  2) runtime/蛊虫战斗表.json
  3) engine.js 内联 GU_BATTLE.gu（4 份 engine 同步）
  4) D03_2V 覆盖表（浪迹江湖蛊 / 萍踪浪迹蛊 在覆盖名单里）
"""
import io, json, os, re, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAG = '第15批'
FROZEN = {'星索蛊', '流镖蛊'}

# 转数 → (命中%, 闪避%)
ACTIVE_SPD = {1: (10, 0), 2: (12, 10), 3: (16, 10), 4: (20, 12),
              5: (24, 14), 6: (30, 16), 7: (34, 18), 8: (40, 20)}
ACTIVE_DET = {1: (10, 0), 2: (12, 10), 3: (16, 10), 4: (20, 12),
              5: (24, 14), 6: (30, 16), 7: (34, 18), 8: (40, 20)}
ACTIVE_SLOW = {1: (10, 0), 2: (12, 0), 3: (16, 0), 4: (20, 0),
               5: (24, 0), 6: (30, 0), 7: (34, 0), 8: (40, 0)}
PASSIVE = {1: (2, 2), 2: (3, 3), 3: (4, 4), 4: (6, 5), 5: (8, 6),
           6: (9, 7), 7: (10, 8), 8: (10, 9)}


def is_passive(g):
    for e in (g.get('effects') or []):
        if e.get('type') == 'passive' or (e.get('type') == 'buff' and e.get('passive')):
            return True
    return False


def plan(g):
    """返回 (hit, dodge, kind)；kind ∈ {spd, slow, swap, det}"""
    effs = g.get('effects') or []
    types = [e.get('type') for e in effs]
    rank = int(g.get('转数') or 1)
    rank = max(1, min(8, rank))
    spd = [Number_(e.get('delta')) for e in effs if '速度' in str(e.get('stat') or '')]
    maxspd = max(spd) if spd else 0
    has_dmg = 'damage' in types
    passive = is_passive(g)

    if 'swap' in types:
        kind = 'swap'
    elif 'detect' in types:
        kind = 'det'
    elif spd and maxspd < 0:
        kind = 'slow'
    else:
        kind = 'spd'

    if passive:
        hit, dodge = PASSIVE[rank]
    elif kind == 'slow':
        hit, dodge = ACTIVE_SLOW[rank]
    elif kind == 'det':
        hit, dodge = ACTIVE_DET[rank]
    else:
        hit, dodge = ACTIVE_SPD[rank]

    # 「其他属性」微调：速度爆发够猛 +2 命中；同时还带伤害 -2 命中（兼顾输出）
    if not passive:
        if maxspd >= 20:
            hit += 2
        if has_dmg:
            hit -= 2
        hit = max(10, min(40, hit))
    else:
        hit = max(2, min(10, hit))
    if dodge:
        if not passive and maxspd >= 20:
            dodge += 2
        dodge = max(2 if passive else 5, min(10 if passive else 20, dodge))
    return hit, dodge, kind


def Number_(v):
    try:
        return float(v)
    except Exception:
        return 0.0


def add_effects(g, p=None, passive=None):
    """往一只蛊的 effects 追加命中/闪避条目；已加过则跳过。
    p 缺省时按 g 自身（含转数）计算；D03_2V 条目没有转数，需由调用方传入 gu 的 plan。"""
    if p is None:
        p = plan(g)
    hit, dodge, kind = p
    effs = g.setdefault('effects', [])
    if any(TAG in str(e.get('raw') or '') for e in effs):
        return False
    if passive is None:
        passive = is_passive(g)
    if passive:
        effs.append({'type': 'passive', 'stat': '命中', 'value': round(hit / 100.0, 4),
                     'raw': '命中+%d%%（%s 被动生效）' % (hit, TAG)})
        if dodge:
            effs.append({'type': 'passive', 'stat': '闪避', 'value': round(dodge / 100.0, 4),
                         'raw': '闪避+%d%%（%s 被动生效）' % (dodge, TAG)})
    else:
        effs.append({'type': 'buff', 'stat': '命中', 'delta': hit, 'unit': '%',
                     'target': 'self', 'raw': '命中+%d%%（%s 主动）' % (hit, TAG)})
        if dodge:
            effs.append({'type': 'buff', 'stat': '闪避', 'delta': dodge, 'unit': '%',
                         'target': 'self', 'raw': '闪避+%d%%（%s 主动）' % (dodge, TAG)})
    return True


def main():
    root_json = os.path.join(WB, '蛊虫战斗表.json')
    rt_json = os.path.join(WB, 'runtime', '蛊虫战斗表.json')
    data = json.load(io.open(root_json, encoding='utf-8'))
    gu = data['蛊虫']

    touched = {}
    plan_map = {}
    passive_map = {}
    for n, g in gu.items():
        if n in FROZEN:
            continue
        effs = g.get('effects') or []
        types = [e.get('type') for e in effs]
        has_spd = any('速度' in str(e.get('stat') or '') for e in effs)
        if not (has_spd or 'swap' in types or 'detect' in types):
            continue
        plan_map[n] = plan(g)
        passive_map[n] = is_passive(g)
        if add_effects(g):
            touched[n] = plan_map[n]

    print('改动蛊 %d 只' % len(touched))
    for n, (h, d, k) in sorted(touched.items(), key=lambda x: x[1][2]):
        print('  %-12s %s 命中+%s 闪避+%s' % (n, k, h, d))

    # 1) 两份 json
    blob = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    for p in (root_json, rt_json):
        io.open(p, 'w', encoding='utf-8', newline='\n').write(blob)
        print('写 json:', os.path.relpath(p, WB))

    # 2) 四份 engine 的内联 gu 段
    gu_compact = json.dumps(gu, ensure_ascii=False, separators=(',', ':'))
    line = '    gu: ' + gu_compact + ','
    engines = ['engine.js', 'runtime/engine.js', 'runtime/android/app/src/main/assets/engine.js',
               'app/src/main/assets/engine.js']
    for rel in engines:
        p = os.path.join(WB, rel.replace('/', os.sep))
        src = io.open(p, encoding='utf-8').read()
        new, cnt = re.subn(r'(?m)^    gu: \{.*\},$', lambda m: line, src)
        if cnt != 1:
            raise SystemExit('内联 gu 段替换命中 %d 次（应为 1）：%s' % (cnt, rel))
        io.open(p, 'w', encoding='utf-8', newline='\n').write(new)
        print('写 engine 内联:', rel)

    # 3) D03_2V 覆盖表里同样补
    for rel in engines:
        p = os.path.join(WB, rel.replace('/', os.sep))
        src = io.open(p, encoding='utf-8').read()
        m = re.search(r'const D03_2V = (.*?);\n', src, re.S)
        if not m:
            raise SystemExit('找不到 D03_2V：%s' % rel)
        d03 = json.loads(m.group(1))
        hitn = 0
        for n in list(d03.keys()):
            if n not in plan_map:
                continue
            if add_effects(d03[n], plan_map[n], passive_map[n]):
                hitn += 1
        if hitn:
            blob2 = json.dumps(d03, ensure_ascii=False, separators=(',', ':'))
            src = src[:m.start(1)] + blob2 + src[m.end(1):]
            io.open(p, 'w', encoding='utf-8', newline='\n').write(src)
        print('D03_2V 补 %d 只：%s' % (hitn, rel))


if __name__ == '__main__':
    main()