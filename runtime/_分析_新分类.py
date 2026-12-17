# -*- coding: utf-8 -*-
"""解析 E:\蛊真人_按核查后转数重新分类 下的 8 个分桶 txt，与游戏图鉴数据比对。"""
import json, re, io, glob, os, collections

SRC_DIR = r'E:\蛊真人_按核查后转数重新分类\按核查后转数重新分类'
GAME = r'E:\安卓工程\runtime\修订图鉴数据.json'
OUT = r'C:\Users\Administrator\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\sessions_out'
os.makedirs(OUT, exist_ok=True)

CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}


def parse_turn(s):
    s = (s or '').strip()
    if s and s[0] in CN:
        return CN[s[0]]
    m = re.search(r'(\d+)', s)
    return int(m.group(1)) if m else 0


def parse_file(path):
    text = io.open(path, encoding='utf-8-sig').read()
    blocks = re.split(r'^◆\s*', text, flags=re.M)[1:]
    recs = []
    for b in blocks:
        lines = b.split('\n')
        head = lines[0].strip()
        parts = [p.strip() for p in head.split('｜')]
        name = parts[0] if parts else ''
        turn = parse_turn(parts[1]) if len(parts) > 1 else 0
        school = parts[2] if len(parts) > 2 else ''
        rec = {'名称': name, '转数': turn, '流派': school, '文件': os.path.basename(path)}
        for ln in lines[1:]:
            m = re.match(r'^(形态类别|来源等级|检索状态|依据摘要|外观描述|活性标记|备注)[:：]\s*(.*)$', ln.strip())
            if m:
                rec[m.group(1)] = m.group(2).strip()
        recs.append(rec)
    return recs


allrec = []
for p in sorted(glob.glob(os.path.join(SRC_DIR, '*转.txt'))):
    if os.path.basename(p).startswith('分类'):
        continue
    rs = parse_file(p)
    print(os.path.basename(p), len(rs))
    allrec += rs

print('合计', len(allrec))
names = [r['名称'] for r in allrec]
dup = [n for n, c in collections.Counter(names).items() if c > 1]
print('重名', len(dup), dup[:10])

game = json.load(io.open(GAME, encoding='utf-8'))['蛊虫']
gmap = {g['名称']: g for g in game}
print('游戏图鉴', len(game), '唯一名', len(gmap))

new_only = [r for r in allrec if r['名称'] not in gmap]
print('新表有、游戏无', len(new_only), [r['名称'] for r in new_only][:20])
game_only = [g for g in game if g['名称'] not in {r['名称'] for r in allrec}]
print('游戏有、新表无', len(game_only), [g['名称'] for g in game_only][:20])

turn_chg, school_chg, same = [], [], 0
for r in allrec:
    g = gmap.get(r['名称'])
    if not g:
        continue
    if int(g.get('转数') or 0) != r['转数']:
        turn_chg.append((r['名称'], int(g.get('转数') or 0), r['转数'], r['流派'], g.get('流派')))
    if (g.get('流派') or '') != r['流派'] and r['流派']:
        school_chg.append((r['名称'], g.get('流派'), r['流派'], r['转数']))
    if int(g.get('转数') or 0) == r['转数'] and (g.get('流派') or '') == r['流派']:
        same += 1
print('转数变化', len(turn_chg))
print('流派变化', len(school_chg))
print('完全一致', same)

dist = collections.Counter(r['转数'] for r in allrec)
print('新表转数分布', sorted(dist.items()))
gdist = collections.Counter(int(g.get('转数') or 0) for g in game)
print('游戏转数分布', sorted(gdist.items()))

json.dump(allrec, io.open(os.path.join(OUT, '新分类634.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({'转数变化': turn_chg, '流派变化': school_chg,
           '新表独有': [r['名称'] for r in new_only],
           '游戏独有': [g['名称'] for g in game_only]},
          io.open(os.path.join(OUT, 'diff.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('转数变化样例', turn_chg[:15])
print('流派变化样例', school_chg[:10])