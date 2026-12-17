# -*- coding: utf-8 -*-
"""碧龙江南推 + 六处江滩刷怪节点"""
from pathlib import Path

p = Path(r'E:\安卓工程\runtime\建南疆地图.py')
s = p.read_text(encoding='utf-8')

# 1) 碧龙江南推到椭圆下缘之外
OLD_B = "'碧龙江': 'M520,520 C700,480 880,460 1060,470 C1200,480 1320,520 1420,580',"
NEW_B = "'碧龙江': 'M540,600 C700,570 880,560 1060,570 C1200,580 1320,620 1420,680',"
assert OLD_B in s, '找不到碧龙江路径'
s = s.replace(OLD_B, NEW_B)

# 2) EXTEND 起点跟着南移，否则补边线会斜穿椭圆左下角
OLD_E = " '碧龙江': ((0, 560), (2000, 650)),"
NEW_E = " '碧龙江': ((0, 620), (2000, 650)),"
assert OLD_E in s, '找不到碧龙江 EXTEND'
s = s.replace(OLD_E, NEW_E)

# 3) 江滩刷怪节点：插在子地点之后、竹林之前
ANCHOR = "    # 5) 少量竹林 / 山岩（只撒草地，不盖江与区域）"
NODE_BLOCK = '''    # 4b) 江滩刷怪节点：赤龙江 / 碧龙江 各 3 处，依附江边
    NODE_SPEC = [
        ('赤龙江', '江口', 0.90, '赤龙江入海口一带的沙洲滩，水阔礁多'),
        ('赤龙江', '江湾', 0.52, '赤龙江中段大回水湾，淤泥与芦苇丛生'),
        ('赤龙江', '深水', 0.18, '赤龙江上游深槽，水浑不见底'),
        ('碧龙江', '碧口', 0.88, '碧龙江汇流口的碧色浅滩'),
        ('碧龙江', '碧湾', 0.48, '碧龙江中段静水湾，水草丰茂'),
        ('碧龙江', '深潭', 0.12, '碧龙江上游碧色深潭，寒气逼人'),
    ]
    for rname, nname, frac, ndesc in NODE_SPEC:
        pts = lines.get(rname) or []
        if not pts:
            print('!! 江滩没有江线:', nname); continue
        br, bc = pts[min(len(pts)-1, int(len(pts)*frac))]
        best = None
        for rad in range(4, 18):
            for ang in range(0, 360, 20):
                a2 = math.radians(ang)
                rr = int(br + math.sin(a2)*rad)
                cc2 = int(bc + math.cos(a2)*rad)
                if not (5 <= rr < ROWS-5 and 5 <= cc2 < COLS-5): continue
                ok = True
                for x in range(rr-4, rr+5):
                    for y in range(cc2-4, cc2+5):
                        if g[x][y] != '草地': ok = False; break
                    if not ok: break
                if ok:
                    best = (rr, cc2); break
            if best: break
        if not best:
            print('!! 江滩找不到空地:', nname); continue
        rr, cc2 = best
        n_edge = 0
        for x in range(rr-4, rr+5):
            for y in range(cc2-4, cc2+5):
                if math.hypot(x-rr, y-cc2) > 4.2: continue
                if g[x][y] != '草地': continue
                g[x][y] = nname
                occupied[x, y] = True
                n_edge += 1
        areas[nname] = {
            '名称': nname, '类别': '江滩',
            '边缘': nname, '深处': '', 'r': rr, 'c': cc2,
            'rx': 4.0, 'ry': 4.0,
            '边缘格数': n_edge, '深处格数': 0,
            '总格数': n_edge, '边缘厚度': 4.0, '深处比例': 0.0,
            '流域': rname + '·江滩', '来源': '江滩节点', '可进入': True,
            '所属江': rname, '说明': ndesc,
        }
        report.append((nname, rr, cc2, 4.0, 4.0, n_edge, 0, n_edge))

'''
assert ANCHOR in s
s = s.replace(ANCHOR, NODE_BLOCK + ANCHOR, 1)

# 4) PLACES 里补上这六个节点
OLD_TAIL = "        places[name] = v\n\n    tile_map = {}"
NEW_TAIL = '''        places[name] = v

    # 江滩节点并入 PLACES
    NODE_ECO = {
        '江口': {'生物': ['鱼龙', '鼍龙', '赤鳞鲛'], '材料': ['鱼龙鳞', '鼍龙皮', '赤鳞', '江口蚌珠']},
        '江湾': {'生物': ['水蟒', '鼍龙幼崽', '河鳄'], '材料': ['蟒皮', '蟒胆', '鳄甲', '鼍龙筋']},
        '深水': {'生物': ['鼍龙', '蛟龙幼体'], '材料': ['鼍龙皮', '鼍龙骨', '蛟珠', '蛟筋']},
        '碧口': {'生物': ['鱼龙', '碧鳞鱼', '水猿'], '材料': ['鱼龙鳞', '碧鳞', '水猿皮', '鱼龙血']},
        '碧湾': {'生物': ['河鳄', '水蟒', '碧甲龟'], '材料': ['鳄甲', '蟒皮', '龟甲', '碧甲片']},
        '深潭': {'生物': ['蛟龙', '鼍龙', '龙鱼'], '材料': ['蛟珠', '蛟筋', '鼍龙胆', '龙鱼须']},
    }
    for nname, a in list(areas.items()):
        if a.get('类别') != '江滩':
            continue
        eco = NODE_ECO.get(nname, {'生物': [], '材料': []})
        places[nname] = {
            '名称': nname, '类别': '江滩', 'r': a['r'], 'c': a['c'],
            '说明': a.get('说明', ''), '危险': True,
            '状态': '江滩节点：可进入，遇怪按水系档位（数值待配）',
            '流域': a['流域'], '来源': '江滩节点', '可进入': True,
            '遇怪': {'概率': '待配', '怪物': '、'.join(eco['生物']), '状态': '点位已建，数值待配'},
            '生态': {'生物': eco['生物'], '掉落材料': eco['材料'], '所属江': a.get('所属江')},
            '区域': {'类型': '江滩', '边缘地形': nname, '深处地形': '',
                     '中心': {'r': a['r'], 'c': a['c']}, '半径': {'rx': a['rx'], 'ry': a['ry']},
                     '边缘格数': a['边缘格数'], '深处格数': 0,
                     '总格数': a['总格数'], '边缘厚度': a['边缘厚度']},
        }

    tile_map = {}'''
assert OLD_TAIL in s
s = s.replace(OLD_TAIL, NEW_TAIL, 1)

p.write_text(s, encoding='utf-8')
print('patched: 碧龙江南推 + 6 江滩节点')