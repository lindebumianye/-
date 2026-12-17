# -*- coding: utf-8 -*-
"""按转数档重建蛊的六维基数（合炼难度基线）· 2026-12-11

口径：
  · 每只蛊的六维基数 = 它所在转数档的「档位基准」，主元素沿用原值、主元素值 5；
  · 档位基准取「同档材料的六维可达区间」——材料 F 最高 4、M 最高 3、R 4转档到 5、
    S 常见 1，所以基准不得超过这些上限，否则会变成炼不出来；
  · 被核查改判到三/四转的蛊随档位一起抬（1转档 → 3转档 R 1.5→3、S 0.5→1 等）；
  · 原型与投料视图两处同步（投料视图是「蛊当材料」用的向量，必须同源）。

用法：
  py -3 -X utf8 重整_合炼基数.py --dry     # 只看会改什么
  py -3 -X utf8 重整_合炼基数.py           # 落盘（自动备份）
"""
import io, json, os, shutil, sys, datetime

RT = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(RT, 'server', '自创蛊_运行时.json')
DRY = '--dry' in sys.argv

# 档位基准：F 形态 / M 作用方式 / R 稀有 / S 副作用
TIER = {
    1: {'F': 3.5, 'M': 3, 'R': 1.5, 'S': 0.5},
    2: {'F': 4.0, 'M': 3, 'R': 2.0, 'S': 1.0},
    3: {'F': 4.0, 'M': 3, 'R': 3.0, 'S': 1.0},
    4: {'F': 4.0, 'M': 3, 'R': 4.0, 'S': 2.0},
    5: {'F': 4.5, 'M': 3, 'R': 5.0, 'S': 2.0},
}

# 核查改判的蛊（旧图鉴 → 新图鉴），单独列出便于核对
RECHECK = {
    '一钧之力蛊': (1, 3), '三星在天蛊': (1, 3), '光栅蛊': (1, 3), '骨肉团圆蛊': (1, 3),
    '古铜皮蛊': (3, 4), '天青狼皮蛊': (3, 4), '木魅蛊': (3, 4),
    '忆念蛊': (1, 5), '大侠蛊': (3, 5), '火光烛天蛊': (3, 5),
    '二星辉映蛊': (1, 2), '十斤之力蛊': (1, 2), '伞莲蛊': (1, 2), '黑鬃蛊': (1, 2),
    '净水蛊': (2, 1), '小光蛊': (2, 1), '石皮蛊': (2, 1), '粉豕蛊': (2, 1),
    '花豕蛊': (2, 1), '豕蛊': (2, 1), '骨枪蛊': (2, 1), '黑白豕蛊': (2, 1),
    '背甲蛊': (3, 1), '鬼火蛊': (3, 2),
}

data = json.load(io.open(P, encoding='utf-8'))
protos = data.get('原型') or {}
feed = data.get('投料视图') or {}

def apply(rec):
    """六维基数不低于所在转数档：F/R/S 只抬不降（保留稀有度与副作用个性），M 固定档位值。"""
    t = int(rec.get('T') or 0)
    if t not in TIER:
        return None
    base = TIER[t]
    old = {k: rec.get(k) for k in ('F', 'M', 'R', 'S')}
    rec['F'] = max(float(rec.get('F') or 0), base['F'])
    rec['M'] = base['M']
    rec['R'] = max(float(rec.get('R') or 0), base['R'])
    rec['S'] = max(float(rec.get('S') or 0), base['S'])
    if '主元素值' in rec:
        rec['主元素值'] = 5
    return old

changed, rows = 0, []
for n, p in protos.items():
    old = apply(p)
    if old and any(old[k] != p[k] for k in ('F', 'M', 'R', 'S')):
        changed += 1
        rows.append((n, old, {k: p[k] for k in ('F', 'M', 'R', 'S')}, p.get('T')))
for n, q in feed.items():
    apply(q)

print('原型改动', changed, '/', len(protos), '  投料视图同步', len(feed))
print()
print('— 核查改判过的蛊（含抬档）—')
for n in sorted(RECHECK, key=lambda x: (RECHECK[x][1], x)):
    p = protos.get(n)
    if not p:
        print('  %-10s 无原型' % n); continue
    print('  %-10s %d转→%d转  现六维 F%s M%s T%s R%s S%s' %
          (n, RECHECK[n][0], RECHECK[n][1], p.get('F'), p.get('M'), p.get('T'), p.get('R'), p.get('S')))
print()
print('— 变动最大的 12 条（按 |ΔR|+|ΔS| 排序）—')
for n, old, new, t in sorted(rows, key=lambda r: -abs(r[1]['R'] - r[2]['R']) - abs(r[1]['S'] - r[2]['S']))[:12]:
    print('  %-12s T=%s  F%s→%s M%s→%s R%s→%s S%s→%s' %
          (n, t, old['F'], new['F'], old['M'], new['M'], old['R'], new['R'], old['S'], new['S']))

if DRY:
    print('\n[dry] 未写盘')
    sys.exit(0)

bak = os.path.join(RT, '..', '.backup_合炼_' + datetime.datetime.now().strftime('%Y%m%d_%H%M%S'))
os.makedirs(bak, exist_ok=True)
shutil.copy2(P, os.path.join(bak, '自创蛊_运行时.json'))
with io.open(P, 'w', encoding='utf-8', newline='\n') as f:
    f.write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
print('\n已写盘；备份', os.path.abspath(bak))