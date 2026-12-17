# -*- coding: utf-8 -*-
"""v4 第 2 步：补桥 + 真渡口（成对）+ FERRY_PAIRS 导出"""
import io
from pathlib import Path

GEN = Path(r'E:\安卓工程\runtime\建南疆地图.py')
s = io.open(GEN, encoding='utf-8', newline='').read()

FUNCS = '''

def resample(pts, step):
    """按弧长每 step 格重采样折线"""
    if not pts:
        return []
    out = [pts[0]]
    carry = 0.0
    for i in range(1, len(pts)):
        p, q = pts[i-1], pts[i]
        seg = math.hypot(q[0]-p[0], q[1]-p[1])
        if seg <= 1e-9:
            continue
        while carry + seg >= step:
            t = (step - carry) / seg
            cur = (p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t)
            out.append(cur)
            p = cur
            seg = math.hypot(q[0]-p[0], q[1]-p[1])
            carry = 0.0
        carry += seg
    return out


def banks_of(mask, r0, c0):
    """返回四条正交方向的 (过江格, 两端陆地格) 候选"""
    res = []
    for dr, dc in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        cells, ends = [], []
        ok = True
        for sgn in (1, -1):
            r, c = r0, c0
            hit = None
            for _ in range(9):
                r, c = r + dr*sgn, c + dc*sgn
                if not (0 <= r < ROWS and 0 <= c < COLS):
                    ok = False
                    break
                if mask[r, c] == 0:
                    hit = (r, c)
                    break
                cells.append((r, c))
            if not ok or hit is None:
                ok = False
                break
            ends.append(hit)
        if ok and cells and 2 <= len(cells) <= 8 and len(ends) == 2:
            res.append((cells, ends))
    return res


def extra_bridges(g, mask, lines, base_cells, step=52, min_gap=26):
    """沿江等距补桥，目标让每条江每 ~52 格就有一处过江点"""
    placed = [(r, c) for r, c in base_cells]
    out = []
    for name, pts in lines.items():
        for frac in (0.18, 0.40, 0.62, 0.84):
            idx = min(len(pts)-1, max(1, int(len(pts)*frac)))
            sr, sc = pts[idx]
            r0, c0 = int(round(sr)), int(round(sc))
            if not (0 <= r0 < ROWS and 0 <= c0 < COLS) or not mask[r0, c0]:
                continue
            if any(math.hypot(r0-a, c0-b) < min_gap for a, b in placed):
                continue
            pick = None
            for cells, ends in banks_of(mask, r0, c0):
                if all(g[r][c] in ('草地', '竹林', '竹林深处', '青茅山', '路') for r, c in ends):
                    pick = (cells, ends)
                    break
            if not pick:
                continue
            for r, c in pick[0]:
                g[r][c] = BRIDGE
                out.append((r, c))
                placed.append((r, c))
    return out


def place_ferries(g, mask, lines, bridges, per_river=2, min_gap=42, min_bridge_gap=26):
    """每江 per_river 对渡口：两岸各一格，落在岸边草地"""
    pairs = []
    spots = []
    for name, pts in lines.items():
        for frac in ([0.30, 0.72] if per_river == 2 else [0.5]):
            idx = min(len(pts)-1, max(1, int(len(pts)*frac)))
            got = None
            for off in range(0, 14):
                for sgn in (1, -1):
                    j = idx + off*sgn
                    if not (0 <= j < len(pts)):
                        continue
                    sr, sc = pts[j]
                    r0, c0 = int(round(sr)), int(round(sc))
                    if not (0 <= r0 < ROWS and 0 <= c0 < COLS) or not mask[r0, c0]:
                        continue
                    if any(math.hypot(r0-a, c0-b) < min_gap for a, b, _ in spots):
                        continue
                    if any(math.hypot(r0-a, c0-b) < min_bridge_gap for a, b in bridges):
                        continue
                    for cells, ends in banks_of(mask, r0, c0):
                        if len(cells) > 6:
                            continue
                        a, b = ends
                        if not (g[a[0]][a[1]] == '草地' and g[b[0]][b[1]] == '草地'):
                            continue
                        # 岸边留 1 格缓冲，渡口放在陆地一侧
                        got = (name, a, b, (r0, c0))
                        break
                    if got:
                        break
                if got:
                    break
            if not got:
                print('!! 渡口找不到位置:', name, frac)
                continue
            nm, a, b, mid = got
            g[a[0]][a[1]] = '渡口'
            g[b[0]][b[1]] = '渡口'
            pairs.append({'id': '%s%d' % (nm[0], len(pairs)+1), 'river': nm,
                          'name': nm + '渡口', 'a': [a[0], a[1]], 'b': [b[0], b[1]]})
            spots.append((mid[0], mid[1], nm))
    return pairs
'''

anchor = "def build():\n"
assert anchor in s
s = s.replace(anchor, FUNCS.strip('\n') + "\n\n\n" + anchor, 1)

old = """    bridge_cells = bridges_for(mask, blocked)
    for r, c in bridge_cells: g[r][c] = BRIDGE"""
new = """    bridge_cells = bridges_for(mask, blocked)
    for r, c in bridge_cells: g[r][c] = BRIDGE
    bridge_cells = bridge_cells + extra_bridges(g, mask, lines, bridge_cells)
    ferry_pairs = place_ferries(g, mask, lines, bridge_cells)"""
assert old in s
s = s.replace(old, new, 1)

old = "        if t == BRIDGE or t == '路' or t == '寨门': return True"
new = "        if t == BRIDGE or t == '渡口' or t == '路' or t == '寨门': return True"
assert old in s
s = s.replace(old, new, 1)

old = "        'bridge_tiles': [list(x) for x in bridge_cells],"
new = ("        'bridge_tiles': [list(x) for x in bridge_cells],\n"
       "        'ferry_pairs': ferry_pairs,")
assert old in s
s = s.replace(old, new, 1)

old = "    BRIDGE_TILES: {js_obj(extra['bridge_tiles'])},"
new = ("    BRIDGE_TILES: {js_obj(extra['bridge_tiles'])},\n"
       "    FERRY_PAIRS: {js_obj(extra['ferry_pairs'])},\n"
       "    FERRY_FEE: 0, FERRY_CD: 1200,")
assert old in s
s = s.replace(old, new, 1)

old = "      '渡口格数': len(bridge_cells), '浅滩格数': len(wade_cells),"
new = "      '桥格数': len(bridge_cells), '渡口对数': len(ferry_pairs), '浅滩格数': len(wade_cells),"
assert old in s
s = s.replace(old, new, 1)

old = "              ('草地','路','寨墙','山岩','竹林','竹林深处','寨门','渡口','浅滩') +"
new = "              ('草地','路','寨墙','山岩','竹林','竹林深处','寨门','桥','渡口','浅滩') +"
assert old in s
s = s.replace(old, new, 1)

io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
print('ok')