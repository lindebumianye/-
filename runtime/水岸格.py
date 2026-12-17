# -*- coding: utf-8 -*-
"""r14 水岸格（2026-12-17）
把三大江与全部水域岸边的自然草地（上下左右 4 邻接任一水域格）改为「水岸」格。
口径：
  · 水域 = 三大江 + 黄龙江支流 + 桥/渡口/浅滩 + 全部水景/江滩点位（含·深处）+ 城内荷塘，
    与客户端皮肤 WATER 集合一致，另加 桥/渡口/含「荷塘」的格名。
  · 只转化「草地」；道路、建筑、寨墙、竹林、山岩、青茅山、地点格及其他专有格一律保留。
  · 水岸不是水面：不入 RIVER_NAMES/WADE；引擎 surfaceOf('水岸')=0（草底），可通行、不遇怪；
    DOM 层用 .tile.shore 单独着色，小地图/大地图共用 MM_FIXED 水岸沙色。
  · 在 apply_layout_restore 之后调用，避免旧城回植改写计数；本模块重算 meta['地形计数']。
"""

SHORE_TILE = '水岸'

# 与客户端皮肤 WATER 集合一致（30 个水景/江滩格名），另加 桥/渡口/荷塘
WATER_TILE_NAMES = frozenset([
    '赤龙江', '黄龙江', '碧龙江', '黄龙江入海口',
    '江心大漩涡·尸皇芋顶天', '江心大漩涡·尸皇芋顶天·深处',
    '黄龙江入海口·深处', '大瀑布', '山溪瀑布', '地下溶洞·灵泉',
    '深潭·苦贝', '寒潭', '溪流分支',
    '大瀑布·深处', '山溪瀑布·深处', '地下溶洞·灵泉·深处',
    '深潭·苦贝·深处', '寒潭·深处', '溪流分支·深处',
    '浅滩', '毒水瀑布', '毒水瀑布·深处',
    '碧口', '深水', '碧湾', '江湾', '深潭', '黄口', '黄湾', '深淤', '江口',
    '黄龙江支流',
    '桥', '渡口',
])


def is_water_tile(t, river_names=()):
    if not t or t == SHORE_TILE:
        return False
    if t in WATER_TILE_NAMES or t in river_names:
        return True
    return '荷塘' in t


def apply_water_shore(g, river_names=(), meta=None, verbose=False):
    """就地修改 g：把 4 邻接水域的「草地」→「水岸」。返回统计信息（含坐标列表）。"""
    rows = len(g)
    cols = len(g[0]) if rows else 0
    rset = set(river_names or ())
    # 先算候选（只看调用前的格面；只改草地，不会产生链式扩散）
    cells = []
    by_water = {}
    for r in range(rows):
        row = g[r]
        for c in range(cols):
            if row[c] != '草地':
                continue
            hit = None
            if r > 0 and is_water_tile(g[r - 1][c], rset):
                hit = g[r - 1][c]
            elif r + 1 < rows and is_water_tile(g[r + 1][c], rset):
                hit = g[r + 1][c]
            elif c > 0 and is_water_tile(row[c - 1], rset):
                hit = row[c - 1]
            elif c + 1 < cols and is_water_tile(row[c + 1], rset):
                hit = row[c + 1]
            if hit is not None:
                cells.append((r, c))
                by_water[hit] = by_water.get(hit, 0) + 1
    for r, c in cells:
        g[r][c] = SHORE_TILE

    info = {
        '格数': len(cells),
        '规则': '4 邻接（上下左右）任一水域格的「草地」→「水岸」；其他地形与地点格保留',
        '水域口径': '三大江+黄龙江支流+桥/渡口/浅滩+全部水景/江滩点位（含·深处）+城内荷塘（与客户端 WATER 集合一致）',
        '邻水来源分布': dict(sorted(by_water.items(), key=lambda kv: -kv[1])),
        '坐标': [[r, c] for r, c in cells],
    }
    if meta is not None:
        # 全量重算地形计数（保留旧键，新增 水岸），避免只减草地导致不同步
        old_counts = meta.get('地形计数') or {}
        flat = [t for row in g for t in row]
        counts = {}
        for k in old_counts:
            counts[k] = flat.count(k)
        counts[SHORE_TILE] = len(cells)
        if '草地' not in counts:
            counts['草地'] = flat.count('草地')
        meta['地形计数'] = counts
        meta['水岸格'] = {k: v for k, v in info.items() if k != '坐标'}
        note = '；2026-12-17 水岸格：三大江与水域岸边 草地→水岸（%d 格，只改草地，不含道路/建筑/竹林/山岩/青茅山/地点格）' % len(cells)
        base_note = meta.get('说明', '')
        if '水岸格：三大江与水域岸边' not in base_note:
            meta['说明'] = base_note + note
    if verbose:
        print('  水岸格 %d 格（来源：%s）' % (len(cells), info['邻水来源分布']))
    return info