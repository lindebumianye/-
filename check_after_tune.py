# -*- coding: utf-8 -*-
"""生成后体检：三寨椭圆归属 / 核心区江格 / 六节点 / 江宽"""
import json
from pathlib import Path

d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
meta = d.get('meta', {})
core = meta.get('青茅山核心区', {})
cr0, cc0 = core['中心']['r'], core['中心']['c']
CRX, CRY = core['半径']['rx'], core['半径']['ry']
FRAME_H, FRAME_W = 14, 13

print(f'椭圆中心 ({cr0},{cc0})  行半径 {CRX} 列半径 {CRY}')
print(f'寨间距 {core["寨间距"]}  寨群偏移 {core["寨群偏移"]}')
print()
allok = True
for name in ('熊家寨', '古月寨', '白家寨'):
    v = d['REGIONS'][name]
    R0, C0 = v['r0'], v['c0']
    worst = max(((r-cr0)/CRX)**2 + ((c-cc0)/CRY)**2
                for r in (R0, R0+FRAME_H) for c in (C0, C0+FRAME_W))
    ok = worst <= 1.0
    allok &= ok
    print(f'{name}: r0={R0} c0={C0} 行{R0}~{R0+FRAME_H} 列{C0}~{C0+FRAME_W}'
          f'  四角最大 {worst:.3f}  {"OK 在山内" if ok else "★出界★"}')
print('三寨全在青茅山椭圆内：', allok)

bad = sum(1 for r in range(max(0, cr0-CRX), min(300, cr0+CRX+1))
          for c in range(max(0, cc0-CRY), min(400, cc0+CRY+1))
          if ((r-cr0)/CRX)**2 + ((c-cc0)/CRY)**2 <= 1.0
          and g[r][c] in ('黄龙江', '赤龙江', '碧龙江'))
print('核心区椭圆内江格：', bad)

print()
from collections import Counter
cnt = Counter()
for row in g:
    for v in row:
        if v in ('黄龙江', '赤龙江', '碧龙江'):
            cnt[v] += 1
print('各江格数：', dict(cnt))

print()
for nm in ('江口', '江湾', '深水', '碧口', '碧湾', '深潭'):
    pl = d['PLACES'].get(nm)
    print(f'{nm}: {pl.get("r")},{pl.get("c")}  {pl.get("类别")}  {pl.get("所属江")}' if pl else f'{nm}: 缺失')