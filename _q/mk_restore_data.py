# -*- coding: utf-8 -*-
"""从旧版 300×400 关键快照抽出大城矩阵，生成自包含的回植数据（供恢复旧城布局.py 使用）"""
import json
from pathlib import Path

ROOT = Path('E:/安卓工程')
old = json.loads((ROOT / '契约' / '快照' / '大城贴图前_关键文件' / '大地图.json').read_text(encoding='utf-8'))
g = old['grid']
m32 = [g[171 + i][74:106] for i in range(32)]
m15 = [g[106 + i][145:160] for i in range(15)]
assert len({x for r in m32 for x in r}) == 419
assert len({x for r in m15 for x in r}) == 88
data = {
    '说明': 'v6 360×480 地图回植用的旧版大城矩阵（取自 契约/快照/大城贴图前_关键文件/大地图.json，旧 300×400 第8批最终态）',
    '来源': '契约/快照/大城贴图前_关键文件/大地图.json grid[171..202][74..105] / grid[106..120][145..159]',
    '商家城32': {'rows': 32, 'cols': 32, 'grid': m32},
    '铁家城15': {'rows': 15, 'cols': 15, 'grid': m15},
    '十二大寨': ['乔家', '巴家', '武家·武仪山', '罗家·天蓝山', '影宗', '翼家',
                '蟾鸣山·贾家', '池家', '柴家·人烟山', '夏家', '羊家·鬼手山', '侯家'],
    '十二大寨旧名': ['乔家', '巴家', '武家·武仪山', '罗家·天蓝山', '影宗', '翼家',
                     '蟾鸣山·贾家', '池家', '柴家·人烟山', '夏家', '羊家', '侯家'],
    '石墙外层口径': '4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08 第8批规则，2026-12-16 在 v6 地图沿用）',
}
out = ROOT / 'runtime' / '旧城布局_回植数据.json'
out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
print('wrote', out, out.stat().st_size, 'bytes; m32', len({x for r in m32 for x in r}), 'm15', len({x for r in m15 for x in r}))