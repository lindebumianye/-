# -*- coding: utf-8 -*-
"""悬赏（第一辑）按真实转数归档：以怪表点位的「推荐档位」为准，重写 转数档 / 难度档 / 适合 / 奖励元石。

口径：
  1) 有「怪表点位」的，转数档 = 该点位推荐档位（点位怪就是这场委托的对手，越级必死）
  2) 没点位的，转数档 = 「适合」文案里出现的最高转数（一转/二转/三转/四转）
  3) 难度档：boss → D3；「初阶即可」→ D1；其余 D2
  4) 奖励元石：与第二辑同一套阶梯（悬赏任务池·第二辑.json 的 元石阶梯）

用法：py -3 -X utf8 整理_悬赏分档.py [--dry]
"""
import io
import json
import re
import sys

DRY = '--dry' in sys.argv
CN = ['', '一', '二', '三', '四', '五']
EN2CN = {1: '一', 2: '二', 3: '三', 4: '四', 5: '五'}

mob = json.load(io.open('runtim　e/历练点怪物表.json'.replace('　', '') if False else
                       'runtime/历练点怪物表.json', encoding='utf-8'))
POINT_TIER = {}
for p in mob.get('历练点', []):
    t = str(p.get('推荐档位') or '')
    m = re.search(r'([1-5])转', t)
    POINT_TIER[p['名称']] = int(m.group(1)) if m else 1


def norm(s):
    return re.sub(r'[\s·・,，、（）()]', '', str(s or ''))


# 地点文案 → 怪表点位：先按「地点映射」别名，再按点位名字串包含（取最长匹配）
ALIAS = {}
for r in (mob.get('地点映射') or []):
    if r.get('怪表点位') and r.get('地图地点'):
        ALIAS[norm(r['地图地点'])] = r['怪表点位']
POINT_NORM = sorted(((norm(k), k) for k in POINT_TIER), key=lambda x: -len(x[0]))


def point_of(x):
    loc = norm(x.get('地点'))
    if not loc:
        return None
    if loc in ALIAS:
        return ALIAS[loc]
    for nk, k in POINT_NORM:
        if nk and nk in loc:
            return k
    # 地点映射里的地图名出现在文案里也算（例：月兰花海→月兰花海（月兰坡））
    for ak, pk in ALIAS.items():
        if ak and ak in loc:
            return pk
    return None

pool2 = json.load(io.open('runtime/悬赏任务池·第二辑.json', encoding='utf-8'))
LADDER = {int(k): v for k, v in (pool2.get('元石阶梯') or {}).items()}

TARGETS = ['runtime/任务池.json', '任务池.json']


def tier_from_text(s):
    best = 0
    for z in range(1, 6):
        if (EN2CN[z] + '转') in str(s):
            best = max(best, z)
    return best


for f in TARGETS:
    doc = json.load(io.open(f, encoding='utf-8'))
    rows = []
    for x in doc.get('接入', []):
        old_tier = tier_from_text(x.get('适合', '')) or 1
        pk = point_of(x)
        pt = POINT_TIER.get(pk) if pk else None
        z = pt if pt else old_tier
        if pk:
            x['怪表点位'] = pk
        boss = (x.get('战斗档') == 'boss')
        diff = 'D3' if boss else ('D1' if '初阶即可' in str(x.get('适合')) else 'D2')
        x['转数档'] = z
        x['难度档'] = diff
        x['奖励元石'] = (LADDER.get(z) or {}).get(diff)
        if z != old_tier or not re.match(r'^' + EN2CN[z] + '转', str(x.get('适合') or '')):
            # 保留「，」后的补充条件（几人结伴 / 带解毒蛊 等）
            tail = ''
            s = str(x.get('适合') or '')
            if '，' in s:
                tail = '，' + s.split('，', 1)[1]
            x['适合'] = EN2CN[z] + '转中阶以上' + tail
        rows.append((x['id'], old_tier, z, diff, x['奖励元石'], x['适合']))
    doc['分档说明'] = ('转数档以怪表点位推荐档位为准（无点位时按文案最高转数）；'
                       '难度档 boss→D3、初阶即可→D1、其余 D2；奖励元石同第二辑阶梯。')
    print('==', f, '共', len(rows), '条')
    for r in rows:
        flag = ' *' if r[1] != r[2] else ''
        print('  %-16s %d→%d %s %5s  %s%s' % (r[0], r[1], r[2], r[3], r[4], r[5], flag))
    if not DRY:
        io.open(f, 'w', encoding='utf-8').write(
            json.dumps(doc, ensure_ascii=False, indent=1) + chr(10))