# -*- coding: utf-8 -*-
"""第 15 批校验：命中/闪避数据是否四落点一致。"""
import io, json, os, re, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FROZEN = {'星索蛊', '流镖蛊'}
TAG = '第15批'

root = json.load(io.open(os.path.join(WB, '蛊虫战斗表.json'), encoding='utf-8'))
rt = json.load(io.open(os.path.join(WB, 'runtime', '蛊虫战斗表.json'), encoding='utf-8'))
assert json.dumps(root, ensure_ascii=False, sort_keys=True) == json.dumps(rt, ensure_ascii=False, sort_keys=True), '两份 json 不一致'
gu = root['蛊虫']

hit = 0
for n, g in gu.items():
    effs = g.get('effects') or []
    mine = [e for e in effs if TAG in str(e.get('raw') or '')]
    if mine:
        hit += 1
    if n in FROZEN and mine:
        raise SystemExit('冻结蛊被改：' + n)
print('json 带第15批加成 %d 只（应为 80）' % hit)
assert hit == 80

# 值域检查
bad = []
for n, g in gu.items():
    passive = any(e.get('type') == 'passive' for e in (g.get('effects') or []))
    for e in (g.get('effects') or []):
        if TAG not in str(e.get('raw') or ''):
            continue
        v = e.get('value')
        v = (v * 100) if (v is not None and abs(v) <= 1) else e.get('delta')
        if passive:
            if not (2 <= v <= 10):
                bad.append((n, '被动', v))
        else:
            kl = '闪避'
            lim = (5, 20) if str(e.get('stat')) == '闪避' else (10, 40)
            if not (lim[0] <= v <= lim[1]):
                bad.append((n, '主动', v))
print('越界', bad)

# engine 内联与 D03_2V
engines = ['engine.js', 'runtime/engine.js', 'runtime/android/app/src/main/assets/engine.js',
           'app/src/main/assets/engine.js']
for rel in engines:
    p = os.path.join(WB, rel.replace('/', os.sep))
    src = io.open(p, encoding='utf-8').read()
    m = re.search(r'(?m)^    gu: (\{.*\}),$', src)
    inline = json.loads(m.group(1))
    same = json.dumps(inline, ensure_ascii=False, sort_keys=True) == json.dumps(gu, ensure_ascii=False, sort_keys=True)
    d3 = re.search(r'const D03_2V = (.*?);\n', src, re.S)
    d03 = json.loads(d3.group(1))
    d3ok = all(any(TAG in str(e.get('raw') or '') for e in (d03[k].get('effects') or []))
               for k in ('浪迹江湖蛊', '萍踪浪迹蛊'))
    fn = 'function hitRateOf' in src and 'function markMiss' in src
    print('%-46s 内联一致=%s D03_2V加成=%s 新函数=%s' % (rel, same, d3ok, fn))
    if not (same and d3ok and fn):
        sys.exit('FAIL ' + rel)
print('PASS')