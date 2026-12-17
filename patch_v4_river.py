# -*- coding: utf-8 -*-
"""v4 第 1 步：重画黄龙江为几字形 + 改名桥 + 黄龙江江滩 + 节点坐标调整"""
import io, json, re
from pathlib import Path

ROOT = Path(r'E:\安卓工程')
GEN = ROOT / 'runtime' / '建南疆地图.py'
NODES = ROOT / 'runtime' / 'docs' / '资料' / '南疆节点.json'

# ---- 1) 黄龙江折线：网格坐标 → SVG，Catmull-Rom 转三次贝塞尔 ----
GRID = [
    (34, 42),    # 源 黄果山
    (72, 28),    # 玄冥山凹底
    (66, 55),
    (52, 120),
    (38, 190),   # 北拱 龟背山
    (44, 250),
    (50, 292),   # 东拐
    (95, 268),
    (135, 215),
    (165, 175),
    (172, 140),  # 青茅山南麓
    (180, 155),  # 白骨山脚
    (200, 185),
    (230, 225),
    (270, 273),  # 与赤龙江交点
    (288, 320),
    (300, 370),
    (312, 415),
    (318, 452),  # 雷磁山
    (332, 465),
    (345, 472),  # 入海口
]
P = [(c * 2000 / 480.0, r * 1400 / 360.0) for r, c in GRID]

def catmull(pts):
    out = ['M%.1f,%.1f' % pts[0]]
    ext = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i-1], ext[i], ext[i+1], ext[i+2]
        c1 = (p1[0] + (p2[0]-p0[0])/6.0, p1[1] + (p2[1]-p0[1])/6.0)
        c2 = (p2[0] - (p3[0]-p1[0])/6.0, p2[1] - (p3[1]-p1[1])/6.0)
        out.append('C%.1f,%.1f %.1f,%.1f %.1f,%.1f' % (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]))
    return ' '.join(out)

PATH_HDJ = catmull(P)
print('黄龙江 path 长度', len(PATH_HDJ))
print(PATH_HDJ)

# ---- 2) 改生成器 ----
s = io.open(GEN, encoding='utf-8', newline='').read()
orig = s

# 2a 黄龙江 path + EXTEND
m = re.search(r" '黄龙江': 'M0,194.*?',\n", s, re.S)
assert m, '找不到黄龙江 path'
s = s[:m.start()] + " '黄龙江': '%s',\n" % PATH_HDJ + s[m.end():]

m = re.search(r" '黄龙江': \(\(0, 180\), \(1800, 1400\)\),\n", s)
assert m, '找不到黄龙江 EXTEND'
s = s[:m.start()] + " '黄龙江': ((%.1f, %.1f), (%.1f, %.1f)),\n" % (P[0][0], P[0][1], P[-1][0], P[-1][1]) + s[m.end():]

# 2b 渡口 → 桥
assert "BRIDGE = '渡口'" in s
s = s.replace("BRIDGE = '渡口'", "BRIDGE = '桥'", 1)

# 2c 黄龙江三处江滩
old_spec = """        ('碧龙江', '深潭', 0.12, '碧龙江上游碧色深潭，寒气逼人'),
    ]"""
new_spec = """        ('碧龙江', '深潭', 0.12, '碧龙江上游碧色深潭，寒气逼人'),
        ('黄龙江', '黄口', 0.93, '黄龙江入海口一带的浑黄沙洲，水阔礁多'),
        ('黄龙江', '黄湾', 0.33, '黄龙江东北大拐弯的回水湾，泥沙淤积成滩'),
        ('黄龙江', '深淤', 0.62, '黄龙江下折段的深淤直槽，水浑不见底'),
    ]"""
assert old_spec in s
s = s.replace(old_spec, new_spec, 1)

# 2d 生态表
old_eco = """        '深潭': {'生物': ['蛟龙', '鼍龙', '龙鱼'], '材料': ['蛟珠', '蛟筋', '鼍龙胆', '龙鱼须']},
    }"""
new_eco = """        '深潭': {'生物': ['蛟龙', '鼍龙', '龙鱼'], '材料': ['蛟珠', '蛟筋', '鼍龙胆', '龙鱼须']},
        '黄口': {'生物': ['鼍龙', '鱼龙', '黄甲蟹'], '材料': ['鼍龙皮', '鱼龙鳞', '黄甲壳', '江底砂金']},
        '黄湾': {'生物': ['水蟒', '河鳄', '鼍龙幼崽'], '材料': ['蟒皮', '蟒胆', '鳄甲', '鼍龙筋']},
        '深淤': {'生物': ['蛟龙幼体', '鼍龙', '泥鳅蛊母'], '材料': ['蛟珠', '蛟筋', '鼍龙骨', '淤心泥']},
    }"""
assert old_eco in s
s = s.replace(old_eco, new_eco, 1)

assert s != orig
io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
print('生成器已改')

# ---- 3) 节点坐标 ----
nodes = json.loads(NODES.read_text(encoding='utf-8'))
NEW_XY = {
    '黄果山': (150, 92),
    '玄冥山': (75, 272),
    '龟背山': (830, 210),
    '白骨山': (617, 622),
    '铁家·万程山': (1525, 770),
    '巴家': (1417, 684),
    '侯家': (1658, 863),
}
changed = []
for n in nodes:
    if n['name'] in NEW_XY:
        n['xy'] = list(NEW_XY[n['name']])
        changed.append(n['name'])
        # 铁家流域改口径
        if n['name'] == '铁家·万程山':
            n['basin'] = '赤龙江·中游'
            n['note'] = '赤龙江流域四家之一，碧龙江南岸、赤龙江畔的万程山，城内有镇魔塔'
NODES.write_text(json.dumps(nodes, ensure_ascii=False, indent=1), encoding='utf-8')
print('节点已更新:', changed)