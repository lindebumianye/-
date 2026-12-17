# -*- coding: utf-8 -*-
"""青茅山快照：白骨原 -> 盟约坡（原著此地为三族会盟的城镇广场，白骨原系误加）。"""
import json
from pathlib import Path

p = Path(r'E:\安卓工程\runtime\青茅山原数据.json')
s = json.loads(p.read_text(encoding='utf-8'))
pl = s['PLACES']
if '白骨原' in pl:
    v = pl.pop('白骨原')
    v['类别'] = '资源'
    pl['盟约坡'] = v
    print('已改名 白骨原 -> 盟约坡')
else:
    print('未找到 白骨原，当前地名：', list(pl)[:6])
p.write_text(json.dumps(s, ensure_ascii=False, indent=1), encoding='utf-8')
print('PLACES', len(pl))