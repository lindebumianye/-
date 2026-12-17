# -*- coding: utf-8 -*-
"""以文件名分桶为权威转数，重新比对；输出完整变更清单。"""
import json, re, io, glob, os, collections

SRC_DIR = r'E:\蛊真人_按核查后转数重新分类\按核查后转数重新分类'
GAME = r'E:\安卓工程\runtime\修订图鉴数据.json'
OUT = r'C:\Users\Administrator\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\sessions_out'
os.makedirs(OUT, exist_ok=True)
CN = '一二三四五六七八'


def parse_file(path):
    bucket = CN.index(os.path.basename(path)[0]) + 1
    text = io.open(path, encoding='utf-8-sig').read()
    blocks = re.split(r'^◆\s*', text, flags=re.M)[1:]
    recs = []
    for b in blocks:
        lines = b.split('\n')
        parts = [p.strip() for p in lines[0].strip().split('｜')]
        rec = {'名称': parts[0], '分桶转数': bucket,
               '原字段转数': parts[1] if len(parts) > 1 else '',
               '流派': parts[2] if len(parts) > 2 else ''}
        for ln in lines[1:]:
            m = re.match(r'^(形态类别|来源等级|检索状态|依据摘要|外观描述|活性标记|备注)[:：]\s*(.*)$', ln.strip())
            if m:
                rec[m.group(1)] = m.group(2).strip()
        recs.append(rec)
    return recs


allrec = []
for p in sorted(glob.glob(os.path.join(SRC_DIR, '*转.txt'))):
    allrec += parse_file(p)

game = json.load(io.open(GAME, encoding='utf-8'))['蛊虫']
gmap = {g['名称']: g for g in game}


def base_school(s):
    s = (s or '').strip()
    if not s or s in ('待考', '未明确'):
        return ''
    s2 = re.sub(r'[（(].*?[)）]', '', s).strip()
    s2 = s2.split('/')[0].strip()
    return s2 or s


turn_chg, school_chg = [], []
for r in allrec:
    g = gmap.get(r['名称'])
    if not g:
        continue
    old = int(g.get('转数') or 0)
    if old != r['分桶转数']:
        turn_chg.append({'名称': r['名称'], '旧': old, '新': r['分桶转数'],
                         '原字段': r['原字段转数'], '流派': r['流派']})
    ob, nb = g.get('流派') or '', base_school(r['流派'])
    if nb and ob != nb:
        school_chg.append({'名称': r['名称'], '旧': ob, '新': nb, '原文': r['流派']})

print('总条数', len(allrec))
print('转数变化', len(turn_chg))
for x in turn_chg:
    print('  ', x['名称'], x['旧'], '→', x['新'], '(', x['原字段'], ',', x['流派'], ')')
print('流派变化', len(school_chg))
for x in school_chg[:80]:
    print('  ', x['名称'], x['旧'], '→', x['新'], '<-', x['原文'])

print('分桶分布', sorted(collections.Counter(r['分桶转数'] for r in allrec).items()))
print('描述长度', 'min', min(len(r.get('外观描述', '')) for r in allrec),
      'max', max(len(r.get('外观描述', '')) for r in allrec))
print('缺外观描述', sum(1 for r in allrec if not r.get('外观描述')))

json.dump(allrec, io.open(os.path.join(OUT, '新分类634_分桶.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({'转数变化': turn_chg, '流派变化': school_chg},
          io.open(os.path.join(OUT, 'diff_分桶.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)