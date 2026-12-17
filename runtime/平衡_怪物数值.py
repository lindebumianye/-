# -*- coding: utf-8 -*-
"""平衡：按玩家成长曲线重算 19 个历练点的野怪/首领数值（HP / 攻击）。

口径（与 engine.js CFG 同源）：
  hpMax(z,中阶) = ceil(300 * 1.2^(3(z-1)+1) * 1.6^(z-1))
  power(z,中阶) = ceil(50  * 1.1^(3(z-1)+1) * 1.5^(z-1))
  单转蛊单体伤害与冷却取 GU_TIERS(z)

目标：
  普通怪 HP = DPS * 3.6   → 约 3~4 次行动击杀
  首领   HP = DPS * 7.5   → 约 7~8 回合
  普通怪 攻 = 中阶血量 * 6.2%  → 一次普通战承伤约 25%
  首领   攻 = 中阶血量 * 10.0% → 一次首领战承伤约 75%（需要回血/控制）
  DPS = power(z,中阶) + 单体伤害(z) / 冷却(z)

用法：py -3 -X utf8 平衡_怪物数值.py [--dry]
幂等：重复执行结果一致（抖动按怪物名取哈希，不看旧值）。
"""
import io
import json
import math
import sys
import zlib

DRY = '--dry' in sys.argv
FILES = ['历练点怪物表.json', 'runtime/历练点怪物表.json']

CN = ['', '1转档', '2转档', '3转档', '4转档', '5转档']
# 单转蛊「单体」基准与冷却（与 engine.js GU_BATTLE.tiers 同源）
GU_SINGLE = {1: 50, 2: 210, 3: 950, 4: 2850, 5: 9500}
GU_CD = {1: 1, 2: 2, 3: 3, 4: 4, 5: 5}


def jitter(name, key, lo, hi):
    h = zlib.crc32((name + '|' + key).encode('utf-8')) & 0xffffffff
    return lo + (hi - lo) * (h % 1000) / 999.0


def player(z, xiao=1):
    big = z - 1
    small = big * 3 + xiao
    hp = math.ceil(300 * 1.2 ** small * 1.6 ** big)
    pw = math.ceil(50 * 1.1 ** small * 1.5 ** big)
    return hp, pw


def dps(z):
    hp, pw = player(z)
    return pw + GU_SINGLE[z] / GU_CD[z]


def tier_of(p):
    t = str(p.get('推荐档位') or '')
    for z in range(1, 6):
        if str(z) + '转' in t:
            return z
    return 1


def main():
    for f in FILES:
        doc = json.load(io.open(f, encoding='utf-8'))
        changed = 0
        for p in doc.get('历练点', []):
            z = tier_of(p)
            midHP, _ = player(z)
            D = dps(z)
            for m in (p.get('普通怪') or []):
                nhp = int(round(D * 3.6 * jitter(m['名称'], 'hp', 0.92, 1.08)))
                natk = max(1, int(round(midHP * 0.062 * jitter(m['名称'], 'atk', 0.94, 1.06))))
                if m.get('HP') != nhp or m.get('攻') != natk:
                    m['HP'], m['攻'] = nhp, natk
                    changed += 1
            b = p.get('首领')
            if isinstance(b, dict):
                bhp = int(round(D * 7.5 * jitter(b['名称'], 'bhp', 0.96, 1.04)))
                batk = max(1, int(round(midHP * 0.10 * jitter(b['名称'], 'batk', 0.96, 1.04))))
                if b.get('HP') != bhp or b.get('攻') != batk:
                    b['HP'], b['攻'] = bhp, batk
                    changed += 1
        # meta 同步（只改数值档位与说明，不动其它字段）
        meta = doc.setdefault('meta', {})
        lv = meta.setdefault('怪物数值档位', {})
        for z in range(1, 6):
            if z >= 5:
                continue
            key = CN[z]
            midHP, _ = player(z)
            D = dps(z)
            lv[key] = {
                '普通HP': '%d~%d' % (round(D * 3.6 * 0.92), round(D * 3.6 * 1.08)),
                '普通攻': '%d~%d' % (round(midHP * 0.062 * 0.94), round(midHP * 0.062 * 1.06)),
                '首领HP': '%d~%d' % (round(D * 7.5 * 0.96), round(D * 7.5 * 1.04)),
                '首领攻': '%d~%d' % (round(midHP * 0.10 * 0.96), round(midHP * 0.10 * 1.04)),
                '减伤': lv.get(key, {}).get('减伤', '0~10%'),
                '速度': lv.get(key, {}).get('速度', '4~16'),
                '对标': ['', '一转初～中', '二转初～中', '三转初～中', '四转初～中'][z]
            }
        lv['5转档'] = {
            '普通HP': '%d~%d' % (round(dps(5) * 3.6 * 0.92), round(dps(5) * 3.6 * 1.08)),
            '普通攻': '%d~%d' % (round(player(5)[0] * 0.062 * 0.94), round(player(5)[0] * 0.062 * 1.06)),
            '首领HP': '%d~%d' % (round(dps(5) * 7.5 * 0.96), round(dps(5) * 7.5 * 1.04)),
            '首领攻': '%d~%d' % (round(player(5)[0] * 0.10 * 0.96), round(player(5)[0] * 0.10 * 1.04)),
            '减伤': '5~15%', '速度': '8~14', '对标': '五转初～中（按四转点 ×2.4 动态缩放）'
        }
        meta['平衡口径'] = ('v0.4：普通怪 ≈ 3~4 次行动击杀、承伤 25%%；首领 ≈ 7~8 回合、承伤 75%%；'
                            '数值随玩家每小阶 ×1.2 血 / ×1.1 力 成长对齐。')
        print('%s：变更 %d 条' % (f, changed))
        if not DRY:
            io.open(f, 'w', encoding='utf-8').write(
                json.dumps(doc, ensure_ascii=False, indent=1) + chr(10))
    # 摘要
    print('档位 | 玩家血/力 | DPS | 普通HP | 普通攻 | 首领HP | 首领攻')
    for z in range(1, 6):
        hp, pw = player(z)
        D = dps(z)
        print('%d转 | %d / %d | %d | %d | %d | %d | %d' % (
            z, hp, pw, round(D), round(D * 3.6), round(hp * 0.062),
            round(D * 7.5), round(hp * 0.10)))


main()