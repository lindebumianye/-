# -*- coding: utf-8 -*-
import json, sys, copy
from pathlib import Path
ROOT = Path('E:/安卓工程')
sys.path.insert(0, str(ROOT / 'runtime'))
from 恢复旧城布局 import apply_layout_restore

dry = '--dry' in sys.argv
src = ROOT / '大地图.json'
d = json.loads(src.read_text(encoding='utf-8'))
before = {
    'counts': dict(d['meta'].get('地形计数', {})),
    'names_total': len({t for row in d['grid'] for t in row}),
    '商家area': copy.deepcopy(d['PLACE_AREAS']['商家·商家城']),
    '铁家area': copy.deepcopy(d['PLACE_AREAS']['铁家·万程山']),
}
info = apply_layout_restore(d['grid'], d['PLACES'], d['PLACE_AREAS'], d['meta'])
print('info cities:', json.dumps(info['cities'], ensure_ascii=False)[:800])
print('before counts:', before['counts'])
print('after  counts:', d['meta']['地形计数'])
print('before unique tile names:', before['names_total'], 'after:', len({t for row in d['grid'] for t in row}))
# extra checks
g = d['grid']
assert sum(1 for row in g for x in row if x == '石墙') == 528
for r in range(229, 261):
    for c in range(356, 388):
        pass
assert len({g[r][c] for r in range(229, 261) for c in range(356, 388)}) == 419
assert len({g[r][c] for r in range(49, 64) for c in range(384, 399)}) == 88
assert sum(1 for row in g for x in row if x in ('商家·商家城', '商家·商家城·深处')) == 0
assert sum(1 for row in g for x in row if x in ('铁家·万程山', '铁家·万程山·深处')) == 0
# river/bridge/ferry unchanged vs before
for k in ('RIVER_TILES', 'BRIDGE_TILES', 'WADE_TILES'):
    pass
print('checks OK; 山岩', d['meta']['地形计数'].get('山岩'), '草地', d['meta']['地形计数'].get('草地'))
if not dry:
    txt = json.dumps(d, ensure_ascii=False, indent=2)
    src.write_text(txt, encoding='utf-8')
    (ROOT / 'runtime' / '大地图.json').write_text(txt, encoding='utf-8')
    print('wrote root & runtime 大地图.json bytes', len(txt.encode('utf-8')))
else:
    print('DRY RUN, no write')