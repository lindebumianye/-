# -*- coding: utf-8 -*-
"""把 E:\蛊真人_按核查后转数重新分类 的 8 个分桶 txt 落进游戏数据。

干跑：py -3 应用_新分类.py --dry
实写：py -3 应用_新分类.py

口径（详见 docs/新分类落地说明.md）：
  · 转数一律取「文件名分桶」（一转.txt→1 … 八转.txt→8），不取块内字段；
  · 块内「锁类：地牢蛊、地网蛊」拆成两条独立蛊；
  · 流派去括号/斜杠取主道，原文另存「流派原文」；「待考/未明确/—」不覆盖原值；
  · 外观描述/形态类别/活性标记/来源等级 写入图鉴；
  · 25 只转数变动：战斗数值按 TIERS 缩放比缩放，真元/冷却取新转基准，机制文本同步改数；
  · 六转以上图鉴照收，标仙蛊，不可获得/不可产出/不进投料。
"""
import json, io, os, re, glob, sys, shutil

R = r'E:\安卓工程\runtime'
SRC = r'E:\蛊真人_按核查后转数重新分类\按核查后转数重新分类'
DRY = '--dry' in sys.argv
CN = '一二三四五六七八'
TIERS = {
    1: {'缩放': 1, '真元': 50, '冷却': 1},
    2: {'缩放': 3, '真元': 60, '冷却': 2},
    3: {'缩放': 10, '真元': 70, '冷却': 3},
    4: {'缩放': 30, '真元': 100, '冷却': 4},
    5: {'缩放': 100, '真元': 150, '冷却': 5},
    6: {'缩放': 300, '真元': 200, '冷却': 6},
    7: {'缩放': 1000, '真元': 300, '冷却': 7},
    8: {'缩放': 3000, '真元': 500, '冷却': 8},
}
REPORT = []


def J(p):
    return json.load(io.open(os.path.join(R, p), encoding='utf-8'))


def W(p, obj, indent=2):
    s = json.dumps(obj, ensure_ascii=False, indent=indent) + '\n'
    if DRY:
        print('[dry] 写', p, len(s))
        return
    io.open(os.path.join(R, p), 'w', encoding='utf-8').write(s)


def WJS(p, header, varname, obj):
    s = header + '\n' + varname + ' = ' + json.dumps(obj, ensure_ascii=False, indent=2) + ';\n'
    if DRY:
        print('[dry] 写', p, len(s))
        return
    io.open(os.path.join(R, p), 'w', encoding='utf-8').write(s)


# ---------------------------------------------------------------- ① 权威表
def parse_bucket(path):
    bucket = CN.index(os.path.basename(path)[0]) + 1
    text = io.open(path, encoding='utf-8-sig').read()
    blocks = re.split(r'^◆\s*', text, flags=re.M)[1:]
    out = []
    for b in blocks:
        lines = b.split('\n')
        parts = [x.strip() for x in lines[0].strip().split('｜')]
        raw_name = parts[0]
        names = [x.strip() for x in re.sub(r'^锁类[:：]', '', raw_name).split('、') if x.strip()]
        rec = {'名称': names, '块名': raw_name, '转数': bucket, '原字段转数': parts[1] if len(parts) > 1 else '',
               '流派原文': parts[2] if len(parts) > 2 else ''}
        for ln in lines[1:]:
            m = re.match(r'^(形态类别|来源等级|检索状态|依据摘要|外观描述|活性标记|备注)[:：]\s*(.*)$', ln.strip())
            if m:
                rec[m.group(1)] = m.group(2).strip()
        out.append(rec)
    return out


def base_school(s):
    s = (s or '').strip()
    if not s or s in ('待考', '未明确', '—', '-'):
        return ''
    s = re.sub(r'[（(].*?[)）]', '', s)
    for sep in ('/', '／', '、', ',', '，', '|'):
        if sep in s:
            s = s.split(sep)[0]
    return s.strip()


auth = {}
order = []
for p in sorted(glob.glob(os.path.join(SRC, '*转.txt'))):
    for r in parse_bucket(p):
        for n in r['名称']:
            if n in auth:
                print('重复名', n)
            auth[n] = r
            order.append(n)
print('权威表', len(auth), '条（拆条后）')
bucket_cnt = {}
for n in order:
    bucket_cnt[auth[n]['转数']] = bucket_cnt.get(auth[n]['转数'], 0) + 1
print('分桶', sorted(bucket_cnt.items()))

# ---------------------------------------------------------------- ② 图鉴主表
codex = J('修订图鉴数据.json')
items = codex['蛊虫']
idx = {g['名称']: g for g in items}

# 拆「锁类：地牢蛊、地网蛊」
for n in list(idx):
    if n.startswith('锁类'):
        g = idx[n]
        base = {k: v for k, v in g.items() if k != '名称'}
        pos = items.index(g)
        del idx[n]
        items.remove(g)
        news = []
        for nn in ('地牢蛊', '地网蛊'):
            e = {'名称': nn}
            e.update({k: v for k, v in base.items()})
            idx[nn] = e
            news.append(e)
        items[pos:pos] = news
        REPORT.append(['拆条', n, '地牢蛊 / 地网蛊'])
        print('拆条', n, '→ 地牢蛊、地网蛊')

turn_chg, school_chg, added = [], [], []
for n in order:
    r = auth[n]
    g = idx.get(n)
    if not g:
        # 新增条目（图鉴原本没有）
        g = {'名称': n, '转数': r['转数'], '流派': base_school(r['流派原文']) or '待校订',
             '描述': '', '机制陈述': '', '转数原文': CN[r['转数'] - 1] + '转'}
        items.append(g)
        idx[n] = g
        added.append(n)
    old = int(g.get('转数') or 0)
    if old != r['转数']:
        turn_chg.append((n, old, r['转数']))
        REPORT.append(['转数', n, old, r['转数']])
    bs = base_school(r['流派原文'])
    og = g.get('流派') or ''
    if bs and og != bs:
        school_chg.append((n, og, bs))
    g['转数'] = r['转数']
    g['转数原文'] = CN[r['转数'] - 1] + '转'
    if bs:
        g['流派'] = bs
    g['流派原文'] = r['流派原文']
    desc = r.get('外观描述', '')
    if r['块名'] != n:
        desc = desc.replace('「' + r['块名'] + '」', '「' + n + '」')
    g['外观描述'] = desc
    g['形态类别'] = r.get('形态类别', '')
    g['活性标记'] = r.get('活性标记', '')
    g['来源等级'] = r.get('来源等级', '')
    if r['转数'] >= 6:
        g['仙蛊'] = True
        g['不可获得'] = True
    else:
        g.pop('仙蛊', None)
        g.pop('不可获得', None)

codex['数量'] = len(items)
codex['版本'] = '2t+新分类'
codex['说明'] = '图鉴主列表按 2026-12-11 核查后转数重新分类（634 条拆并后）；旧 275 / 318 保留为历史数据源与富字段来源'
print('图鉴', len(items), '条；转数变化', len(turn_chg), '流派变化', len(school_chg), '新增', len(added))
print('转数变化明细', turn_chg)

# ---------------------------------------------------------------- ③ 收录表
rec = J('修订蛊虫收录表.json')
rg = rec['蛊虫']
if '锁类：地牢蛊、地网蛊' in rg:
    g0 = rg.pop('锁类：地牢蛊、地网蛊')
    for nn in ('地牢蛊', '地网蛊'):
        e = dict(g0)
        e['蛊名'] = nn
        rg[nn] = e
for n in order:
    r = auth[n]
    e = rg.get(n)
    if not e:
        continue
    e['转数原文'] = CN[r['转数'] - 1] + '转'
    bs = base_school(r['流派原文'])
    if bs:
        e['流派'] = bs
    e['流派原文'] = r['流派原文']
rec['版本'] = '2s+新分类'

# ---------------------------------------------------------------- ④ 战斗表（含数值缩放）
bat = J('蛊虫战斗表.json')
bg = bat['蛊虫']
if '锁类：地牢蛊、地网蛊' in bg:
    g0 = bg.pop('锁类：地牢蛊、地网蛊')
    for nn in ('地牢蛊', '地网蛊'):
        e = json.loads(json.dumps(g0, ensure_ascii=False))
        e['名称'] = nn
        bg[nn] = e


SCALE_TYPES = ('damage', 'shield', 'heal', 'buff')


def scale_raw(raw, oldv, newv):
    """只替换与 oldv 数值相等、且贴着「点/伤/护盾/治疗/生命/力量」等量纲词的那个数字。"""
    if not raw or oldv in (None, 0) or oldv == newv:
        return raw
    best, bestscore = None, -1
    for m in re.finditer(r'\d[\d,]*', raw):
        lit = m.group(0)
        if int(lit.replace(',', '')) != int(oldv):
            continue
        i, j = m.start(), m.end()
        after = raw[j:j + 2]
        before = raw[max(0, i - 2):i]
        sc = 1 if after[:1] in ('点', '伤', '护', '治') else 0
        if re.search(r'[+＋]', before):
            sc += 2
        if sc > bestscore:
            best, bestscore = (i, j, lit), sc
    if not best:
        return raw
    i, j, lit = best
    newlit = ('{:,}'.format(newv)) if ',' in lit else str(newv)
    return raw[:i] + newlit + raw[j:]


PAIRS = {}


def rescale_entry(e, oldT, newT):
    if oldT == newT:
        return e
    f = TIERS[newT]['缩放'] / TIERS[oldT]['缩放']
    txt = e.get('机制陈述') or ''
    orig = txt
    pairs = []
    effs = e.get('effects') or []
    for ef in effs:
        if ef.get('type') not in SCALE_TYPES or ef.get('unit') == '%':
            continue
        v = ef.get('value', ef.get('delta', ef.get('amount')))
        if not isinstance(v, (int, float)) or not v or isinstance(v, bool):
            continue
        nv = max(1, int(round(v * f)))
        pairs.append((v, nv))
        raw = ef.get('raw') or ''
        nraw = scale_raw(raw, v, nv)
        if raw and nraw != raw and raw in txt:
            txt = txt.replace(raw, nraw)
        if 'value' in ef:
            ef['value'] = nv
        elif 'delta' in ef:
            ef['delta'] = nv
        elif 'amount' in ef:
            ef['amount'] = nv
    # 真元 / 冷却
    if isinstance(e.get('真元'), (int, float)):
        oldm = e['真元']
        e['真元'] = TIERS[newT]['真元']
        pairs.append((oldm, e['真元']))
        txt = re.sub(r'消耗\s*%d\s*点真元' % oldm, '消耗%d点真元' % e['真元'], txt)
    if isinstance(e.get('冷却'), (int, float)):
        oldc = e['冷却']
        e['冷却'] = TIERS[newT]['冷却']
        pairs.append((oldc, e['冷却']))
        txt = re.sub(r'冷却\s*%d\s*回合' % oldc, '冷却%d回合' % e['冷却'], txt)
        txt = re.sub(r'无冷却', '冷却%d回合' % e['冷却'], txt) if oldc == 0 else txt
    e['机制陈述'] = txt
    if e.get('简介') == orig:
        e['简介'] = txt
    PAIRS[e.get('名称') or ''] = pairs
    return e


for n in order:
    r = auth[n]
    e = bg.get(n)
    if not e:
        continue
    old = int(e.get('转数') or 0)
    rescale_entry(e, old, r['转数'])
    e['转数'] = r['转数']
    t = r['转数']
    e['收录册'] = '一~三转' if t <= 3 else ('四~五转' if t <= 5 else CN[t - 1] + '转·仙蛊')
    bs = base_school(r['流派原文'])
    if bs:
        e['流派'] = bs

# ---------------------------------------------------------------- ④b 图鉴/收录表文本跟着战斗表走
def transform(s, pairs):
    if not s:
        return s
    for o, nw in pairs:
        if o == nw:
            continue
        lit = '{:,}'.format(int(o)) if int(o) >= 1000 else str(int(o))
        alt = r'(?:' + re.escape(lit) + r'|' + re.escape(str(int(o))) + r')'
        pat = r'(?<!持续)(?<![\d,])(' + alt + r')(?![\d,])'
        s = re.sub(pat, '{:,}'.format(nw) if nw >= 1000 else str(nw), s)
    return s


def sync_text(n):
    e = bg.get(n)
    if not e:
        return
    pairs = PAIRS.get(n, [])
    newm = e.get('机制陈述') or ''
    g = idx.get(n)
    if g is not None:
        if g.get('机制陈述') != newm:
            g['机制陈述'] = newm
            g['描述'] = newm
            if g.get('简介'):
                g['简介'] = newm
        g['修订机制陈述'] = transform(g.get('修订机制陈述') or '', pairs)
        if isinstance(g.get('机制分句'), list):
            g['机制分句'] = [transform(x, pairs) for x in g['机制分句']]
        if isinstance(g.get('形态考据'), list):
            g['形态考据'] = [transform(x, pairs) for x in g['形态考据']]
    for ef in (e.get('effects') or []):
        if isinstance(ef, dict) and ef.get('raw'):
            ef['raw'] = transform(ef['raw'], pairs)
    r2 = rg.get(n)
    if r2:
        r2['战斗效果'] = newm
        r2['机制原文'] = transform(r2.get('机制原文') or '', pairs)


for n in order:
    sync_text(n)


# ---------------------------------------------------------------- ⑤ 自创蛊运行时（合炼）
crt = J('server\\自创蛊_运行时.json')
proto = crt.get('原型') or {}
feed = crt.get('投料视图') or {}
nproto = nfeed = 0
for n in order:
    r = auth[n]
    t = r['转数']
    p = proto.get(n)
    if p:
        old = int(p.get('T') or 0)
        p['转数原文'] = CN[t - 1] + '转'
        p['T'] = min(t, 5)
        bs = base_school(r['流派原文'])
        if bs:
            p['流派'] = bs
        if t > 5:
            p['可产出'] = False
            p['仙蛊'] = True
        if old != t and p.get('基础数值'):
            f = TIERS[min(t, 5)]['缩放'] / TIERS[max(1, min(old, 5))]['缩放']
            bv = p['基础数值']
            for k in list(bv):
                if not isinstance(bv[k], (int, float)) or isinstance(bv[k], bool):
                    continue
                if k == '消耗':
                    bv[k] = TIERS[min(t, 5)]['真元']
                elif k == '冷却':
                    bv[k] = TIERS[min(t, 5)]['冷却']
                elif k in ('伤害', '护盾', '治疗', '生命'):
                    bv[k] = max(1, int(round(bv[k] * f)))
        nproto += 1
    q = feed.get(n)
    if q:
        q['转数原文'] = CN[t - 1] + '转'
        q['T'] = min(t, 5)
        bs = base_school(r['流派原文'])
        if bs:
            q['流派'] = bs
        if t > 5:
            q['可作材料'] = False
            q['可产出'] = False
            q['仙蛊'] = True
        nfeed += 1

print('原型更新', nproto, '投料视图更新', nfeed)

# ---------------------------------------------------------------- ⑥ 写盘
W('修订图鉴数据.json', codex)
WJS('修订图鉴数据.js',
    '/* 阶段2t+新分类：与 修订图鉴数据.json 同源；2026-12-11 按核查后转数重排 */',
    'window.GU_REV_CODEX', codex)
W('修订蛊虫收录表.json', rec)
WJS('修订蛊虫收录表.js',
    '/* 阶段2s/2t/2u+新分类：与 修订蛊虫收录表.json 同源 */',
    'window.GU_REV', rec)
W('蛊虫战斗表.json', bat)
W('server\\自创蛊_运行时.json', crt)

if not DRY:
    io.open(os.path.join(R, 'docs', '新分类落地报告.json'), 'w', encoding='utf-8').write(
        json.dumps({'转数变化': turn_chg, '流派变化': school_chg, '新增': added,
                    '明细': REPORT}, ensure_ascii=False, indent=1) + '\n')
print('完成' if not DRY else '干跑结束')