# -*- coding: utf-8 -*-
"""v6 360×480 地图回植：旧版大城独有布局 + 12 大寨最外层石墙。

2026-12-16 按用户反馈「大改地图后商家城和其他地图布局丢失、城市独有布局变成古早椭圆、
各个势力最外围的石墙也丢失」恢复。只改格名/区域元数据，不动 v6 的三江、桥、渡口、
浅滩、FERRY_PAIRS、RIVER_TILES、BRIDGE_TILES、WADE_TILES 与其它片区坐标。

回植内容（矩阵来源于 runtime/旧城布局_回植数据.json，取自旧 300×400 最终态快照）：
  1) 商家城 32×32（1024 格 / 419 唯一格名 / 61 建筑 / 15 基础格）
     回植矩形 r229..260 × c356..387（以 v6 原椭圆商家中点 (245,372) 为中心的 32×32；
     回植前该矩形内只有 草地810 / 山岩6 / 原椭圆商家城208，无江、无桥渡、无其它片区）
  2) 铁家城 15×15 山城（225 格 / 88 唯一格名 / 15 建筑 / 73 建筑格）
     回植矩形 r49..63 × c384..398（以 v6 原椭圆铁家中点 (56,391) 为中心；
     回植前该矩形内只有 铁家城197 / 草地27 / 山岩1，无江）
     矩形外残留的原椭圆铁家格（14 格）恢复草地
  3) 12 大寨（旧第8批名单，羊家按 v6 新名 羊家·鬼手山）4 邻接最外层 → 石墙
     每区 44 格 × 12 = 528 格；城池（商家城/铁家城）不在内
  4) PLACES / PLACE_AREAS / meta 同步：矩形口径、建筑数、旧椭圆口径_历史、
     商家城32 / 铁家城15 / 第8批地图调整 / 地形计数[石墙]=528
"""
import copy
import json
from pathlib import Path

_HERE = Path(__file__).resolve().parent
_DATA_PATH = _HERE / '旧城布局_回植数据.json'

_CITY_SPECS = [
    {
        'name': '商家·商家城',
        'edge': '商家·商家城',
        'deep': '商家·商家城·深处',
        'matrix_key': '商家城32',
        'key': '商家城32',
        'r0': 229, 'c0': 356, 'rows': 32, 'cols': 32,
        'r': 245, 'c': 372,
        'shape': '32×32 矩形',
        'shape_long': '32×32 矩形',
        'buildings': 61,
        'arch_cells': 404,
        'base_kinds': 15,
        'unique': 419,
        'source': '用户 商家城32 资料（2026-12-08）· v6 360×480 原位回植（2026-12-16）',
        'region_type': '商家城 32×32 不规则六带',
    },
    {
        'name': '铁家·万程山',
        'edge': '铁家·万程山',
        'deep': '铁家·万程山·深处',
        'matrix_key': '铁家城15',
        'key': '铁家城15',
        'r0': 49, 'c0': 384, 'rows': 15, 'cols': 15,
        'r': 56, 'c': 391,
        'shape': '15×15 矩形（山城）',
        'shape_long': '15×15 矩形（山城）',
        'buildings': 15,
        'arch_cells': 73,
        'base_kinds': 15,
        'unique': 88,
        'source': '用户 铁家城15 资料（2026-12-08）· v6 360×480 原位回植（2026-12-16）',
        'region_type': '铁家城 15×15 山城（从南门上山，纵向结构）',
    },
]
_DAZHAI_NOTE = '4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08 第8批规则，2026-12-16 在 v6 地图沿用）'


def _counter(g, keys=None):
    c = {}
    for row in g:
        for t in row:
            c[t] = c.get(t, 0) + 1
    if keys is not None:
        return {k: c.get(k, 0) for k in keys}
    return c


def _boundary_cells(g, edge, deep):
    R, C = len(g), len(g[0])
    in_a = lambda r, c: 0 <= r < R and 0 <= c < C and g[r][c] in (edge, deep)
    out = []
    for r in range(R):
        for c in range(C):
            if not in_a(r, c):
                continue
            if not in_a(r - 1, c) or not in_a(r + 1, c) or not in_a(r, c - 1) or not in_a(r, c + 1):
                out.append((r, c))
    return out


def apply_layout_restore(g, places, areas, meta, verbose=True):
    """原地修改 g / places / areas / meta；返回统计信息 dict。可重复调用（幂等）。"""
    data = json.loads(_DATA_PATH.read_text(encoding='utf-8'))
    R, C = len(g), len(g[0])
    assert R >= 261 and C >= 388, '回植矩形坐标按 v6 360×480 选定，当前地图尺寸不符: %dx%d' % (R, C)
    info = {'cities': {}, 'walls': {}, 'overwritten': {}}

    for spec in _CITY_SPECS:
        name = spec['name']
        edge, deep = spec['edge'], spec['deep']
        mat = data[spec['matrix_key']]['grid']
        h, w = spec['rows'], spec['cols']
        assert len(mat) == h and all(len(r) == w for r in mat), spec['matrix_key'] + ' 矩阵尺寸错误'
        uniq_mat = len({x for row in mat for x in row})
        assert uniq_mat == spec['unique'], '%s 矩阵唯一格名 %d != %d' % (name, uniq_mat, spec['unique'])
        assert all(isinstance(x, str) and x for row in mat for x in row), '矩阵有空值'
        r0, c0 = spec['r0'], spec['c0']
        # 幂等：若该矩形已经是回植矩阵，跳过覆盖（但仍需刷新元数据）
        already = all(g[r0 + i][c0 + j] == mat[i][j] for i in range(h) for j in range(w))
        area_old = copy.deepcopy(areas[name])
        place_old = copy.deepcopy(places[name])
        region_old = copy.deepcopy(place_old.get('区域', {}))
        # 回植前区域范围 / 旧椭圆口径
        old_cells = [(r, c) for r in range(R) for c in range(C) if g[r][c] in (edge, deep)]
        old_bbox = None
        if old_cells:
            old_bbox = [min(r for r, _ in old_cells), max(r for r, _ in old_cells),
                        min(c for _, c in old_cells), max(c for _, c in old_cells)]

        if not already:
            allowed = {'草地', '山岩', edge, deep}
            bad = [(r0 + i, c0 + j, g[r0 + i][c0 + j])
                   for i in range(h) for j in range(w)
                   if g[r0 + i][c0 + j] not in allowed]
            assert not bad, '%s 回植矩形内有非法格（非草地/山岩/原椭圆本城）: %s' % (name, bad[:12])
            overwritten = {}
            for i in range(h):
                for j in range(w):
                    t = g[r0 + i][c0 + j]
                    overwritten[t] = overwritten.get(t, 0) + 1
            info['overwritten'][name] = overwritten
            for i in range(h):
                g[r0 + i][c0:c0 + w] = mat[i][:]
        else:
            info['overwritten'][name] = {'(已回植，跳过重复覆盖)': h * w}

        # 清掉矩形外残留的原椭圆本城格名（铁家 14 格；商家应为 0）
        leftover = []
        for r in range(R):
            for c in range(C):
                if r0 <= r < r0 + h and c0 <= c < c0 + w:
                    continue
                if g[r][c] in (edge, deep):
                    leftover.append([r, c])
                    g[r][c] = '草地'

        # 统计新矩形
        rect = [g[r0 + i][c0 + j] for i in range(h) for j in range(w)]
        assert len(set(rect)) == spec['unique'], '%s 回植后唯一格名 %d != %d' % (name, len(set(rect)), spec['unique'])
        leftover_old = [r for r in range(R) for c in range(C) if g[r][c] in (edge, deep)]
        assert not leftover_old, '%s 回植后仍有旧椭圆格名残留' % name

        # 旧椭圆口径留档
        hist = {
            'rx': area_old.get('rx'), 'ry': area_old.get('ry'),
            '边缘格数': region_old.get('边缘格数', area_old.get('边缘格数')),
            '深处格数': region_old.get('深处格数', area_old.get('深处格数')),
            '总格数': region_old.get('总格数', area_old.get('总格数')),
            '边缘厚度': region_old.get('边缘厚度', area_old.get('边缘厚度')),
            '中心': [area_old.get('r', spec['r']), area_old.get('c', spec['c'])],
            '说明': 'v6 重写地图时的通用椭圆口径，2026-12-16 回植大城布局后留档',
        }
        if old_bbox:
            hist['回植前bbox'] = old_bbox

        # PLACE_AREAS
        a = areas[name]
        a.clear()
        a.update({
            '名称': name,
            '类别': area_old.get('类别', '势力'),
            '形状': spec['shape'],
            'r0': r0, 'c0': c0, 'r1': r0 + h - 1, 'c1': c0 + w - 1,
            'r': spec['r'], 'c': spec['c'],
            '行': h, '列': w,
            '总格数': h * w,
            '建筑数': spec['buildings'],
            '唯一格名数': spec['unique'],
            '可进入': area_old.get('可进入', True),
            '流域': area_old.get('流域'),
            '来源': spec['source'],
            '旧椭圆口径_历史': hist,
        })
        if spec['key'] == '铁家城15':
            a['建筑格数'] = spec['arch_cells']

        # PLACES
        p = places[name]
        p['r'] = spec['r']
        p['c'] = spec['c']
        p['状态'] = '2026-12-16：v6 地图回植旧版 %s 布局（%d 格 / %d 唯一格名）；原椭圆口径已删除并留档' % (
            spec['shape'], h * w, spec['unique'])
        p['来源'] = 'SVG（v6 片区坐标）+ 用户 %s 资料（大城矩阵回植）' % (
            '商家城32' if spec['key'] == '商家城32' else '铁家城15')
        p['区域'] = {
            '类型': spec['region_type'],
            '中心': {'r': spec['r'], 'c': spec['c']},
            '矩形': {'r0': r0, 'c0': c0, 'r1': r0 + h - 1, 'c1': c0 + w - 1},
            '总格数': h * w,
            '建筑数': spec['buildings'],
            '唯一格名数': spec['unique'],
            '说明': 'v6 地图回植旧版 %s 布局，原椭圆 %s 格全部删除' % (
                spec['shape'], region_old.get('总格数', '?')),
        }
        if spec['key'] == '铁家城15':
            p['区域']['结构'] = 'r1 北墙 / r2-6 山顶核心 / r7 内城墙(门洞c9-11) / r8-13 山腰外城 / r14 南墙(主城门c7-9) / r15 城外山道'
        info['cities'][name] = {
            'rect': [r0, c0, r0 + h - 1, c0 + w - 1], 'unique': spec['unique'],
            'leftover_cleared': leftover, 'overwritten': info['overwritten'].get(name),
        }

    # ── 12 大寨最外层 → 石墙 ────────────────────────────────────────────────
    dazhai = data['十二大寨']
    wall_total = 0
    orig_dist = {}
    for b in dazhai:
        a = areas.get(b)
        assert a, '找不到大寨区域: ' + b
        edge, deep = a['边缘'], a['深处']
        # 重复调用（已回植过）：直接按已落盘的 44 格口径计，不再重算边界（边界已是石墙，邻接判定会变少）
        if a.get('石墙外层格数') == 44 and a.get('石墙外层口径') == _DAZHAI_NOTE:
            info['walls'][b] = 44
            orig_dist[b] = 44
            wall_total += 44
            continue
        bd = _boundary_cells(g, edge, deep)
        assert len(bd) == 44, '%s 外层格数 %d != 44（区域形状或尺寸变了）' % (b, len(bd))
        dist = {}
        for r, c in bd:
            dist[g[r][c]] = dist.get(g[r][c], 0) + 1
        orig_dist[b] = {edge: 44} if dist == {edge: 44} else dist
        for r, c in bd:
            g[r][c] = '石墙'
        a['石墙外层格数'] = 44
        a['石墙外层口径'] = _DAZHAI_NOTE
        info['walls'][b] = 44
        wall_total += 44
    flat = [t for row in g for t in row]
    nwall = flat.count('石墙')
    assert nwall == 528, '石墙全图 %d != 528' % nwall
    assert wall_total == 528

    # ── meta ────────────────────────────────────────────────────────────
    meta['商家城32'] = {
        '替换日期': '2026-12-08',
        '回植日期': '2026-12-16',
        '来源': '用户 5 份资料 /data/inputs/商家城32_*；旧版 32×32 矩阵回植自契约快照',
        '矩阵数据': 'runtime/旧城布局_回植数据.json#商家城32',
        '左上全局坐标': [229, 356],
        '右下全局坐标': [260, 387],
        '形状': '32×32 矩形',
        '中心': [245, 372],
        '总格数': 1024,
        '唯一格名数': 419,
        '建筑数': 61,
        '建筑格数': 404,
        '基础格种类': 15,
        '原椭圆商家城': {
            '边缘': 153, '深处': 55, '合计': 208, '中心': [245, 372],
            'rx': 7.67, 'ry': 8.76,
            '处理': '208 格全部删除（被 32×32 矩阵覆盖；回植前矩形内另有草地 810 / 山岩 6）',
        },
        '赤龙江改道': {
            '城内删除江格': 0, '城外新增江格': 0,
            '说明': 'v6 地图回植矩形 r229..260 c356..387 内无江格，无需改道；赤龙江/碧龙江/黄龙江与 RIVER_TILES 一格未动',
        },
        '成建制区域未挪动': {
            '说明': 'v6 地图回植；回植矩形内原只有原椭圆商家城与散点山岩、草地，无江/无桥渡/无其它片区；全图片区坐标未挪动',
        },
        '并行矩阵': 'runtime/商家城32_资料/ 下 代号版 / 像素索引版 / 中文版 / 格位映射_1024 / 功能点_61_结构化',
        '平移记录': {
            '说明': 'v6 地图回植位置（不是旧 300×400 的第8批下移 k=5）',
            '新矩形': [229, 356, 260, 387],
            '旧版300×400矩形': [171, 74, 202, 105],
        },
        '回植前矩形覆盖': info['overwritten'].get('商家·商家城'),
        'v6底图核对': '回植前矩形 r229..260 c356..387：草地810 / 原椭圆商家城208（153+55） / 山岩6；无江、无桥、无渡口、无浅滩、无其它地点',
    }
    meta['铁家城15'] = {
        '替换日期': '2026-12-08',
        '回植日期': '2026-12-16',
        '来源': '用户 5 份资料 /data/inputs/铁家城15_*；旧版 15×15 矩阵回植自契约快照',
        '矩阵数据': 'runtime/旧城布局_回植数据.json#铁家城15',
        '左上全局坐标': [49, 384],
        '右下全局坐标': [63, 398],
        '形状': '15×15 矩形',
        '中心': [56, 391],
        '总格数': 225,
        '唯一格名数': 88,
        '建筑数': 15,
        '建筑格数': 73,
        '基础格种类': 15,
        '原椭圆铁家万程山': {
            '边缘': 156, '深处': 55, '合计': 211, '中心': [56, 391],
            '范围': 'v6 原椭圆 bbox 见回植日志；回植矩形 r49..63 c384..398',
            'rx': 7.67, 'ry': 8.76,
            '处理': '211 格全部删除：197 格由 15×15 覆盖，矩形外 14 格恢复草地',
        },
        '矩形外残留清理': {
            '格数': len(info['cities']['铁家·万程山']['leftover_cleared']),
            '坐标': info['cities']['铁家·万程山']['leftover_cleared'],
            '说明': '矩形外残留的原椭圆铁家·万程山格恢复草地',
        },
        '碧龙江': {
            '城内江格': 0,
            '说明': 'v6 地图回植矩形 r49..63 c384..398 内无江格（三条江均未穿城）；未改道，江格数未动',
        },
        '缓冲带': {
            '范围': '矩形外扩 2 圈',
            '说明': '回植前矩形内为 原椭圆铁家197 / 草地27 / 山岩1；矩形外 14 格残留已清草地',
        },
        '并行矩阵': 'runtime/铁家城15_资料/ 下 代号版 / 像素索引版 / 中文版 / 格位映射_225 / 功能点_15_结构化',
        '历史死项保留': 'PLACE_TILE_MAP / DEEP_TILES 里 铁家·万程山 两条映射留档，全图已无格子叫这些名字，按名查找不会炸',
        '回植前矩形覆盖': info['overwritten'].get('铁家·万程山'),
        'v6底图核对': '回植前矩形 r49..63 c384..398：原椭圆铁家城197（142+55） / 草地27 / 山岩1；无江、无桥、无渡口、无浅滩、无其它地点',
    }
    meta['第8批地图调整'] = {
        '日期': '2026-12-16',
        '适用范围': 'v6 360×480 地图回植（沿用旧 300×400 第8批的「12 大寨最外层改石墙」规则）',
        '用户原话': '所有的大寨最外面一层改为石墙（灰色打底 + 石砖纹理）',
        '大寨石墙外层': {
            '范围': '12 个大寨区域（不含城池商家城/铁家城）',
            '名单': dazhai,
            '旧名单': data['十二大寨旧名'],
            '定义': '4 邻接边界：区域内且上下左右至少一邻不在区域内',
            '每区格数': 44,
            '合计': 528,
            '新格名': '石墙',
            '原格名分布': orig_dist,
            '说明': 'v6 地图每个大寨区域面积与旧版椭圆的边界格数一致（各 44 格）；石墙贴在原边缘格上，内部仍为原边缘名/深处名',
        },
        '羊家左移': {
            '说明': 'v6 地图沿用新版地理：羊家·鬼手山中心 (324,106)，不套用旧 300×400 左移记录（旧中心 210,60）；石墙外层按当前 v6 区域计算',
        },
        '商家城下移': {
            '说明': 'v6 地图商家城回植矩形 r229..260 c356..387（不是旧 300×400 下移 k=5 的 r171..202 c74..105）',
        },
    }

    # 地形计数（保留原有统计键，补 石墙，全部按当前 grid 重算）
    old_counts = meta.get('地形计数', {})
    keys = list(old_counts.keys())
    if '石墙' not in keys:
        keys.append('石墙')
    meta['地形计数'] = _counter(g, keys)
    meta['地形计数']['石墙'] = nwall

    desc = meta.get('说明')
    if isinstance(desc, str) and '2026-12-16 回植' not in desc:
        meta['说明'] = desc + '；2026-12-16 回植旧版商家城32×32（419 格名）/ 铁家城15×15（88 格名）与 12 大寨外层 528 格石墙；v6 360×480 三江/桥/渡口不变'

    info['石墙'] = nwall
    if verbose:
        print('[回植] 商家城 32×32 @ [229,356..260,387]: 1024 格 / 419 唯一格名；铁家城 15×15 @ [49,384..63,398]: 225 格 / 88 唯一格名；矩形外清草地 %d 格；12 大寨石墙 %d 格' % (
            len(info['cities']['铁家·万程山']['leftover_cleared']), nwall))
    return info