# -*- coding: utf-8 -*-
import json
from pathlib import Path
d = json.loads(Path(r'E:\安卓工程\runtime\大地图.json').read_text(encoding='utf-8'))
g = d['grid']
print('meta 江格数', d['meta']['大江'])
for (r, c) in [(48, 246), (34, 100), (38, 180), (146, 218), (118, 226), (176, 232), (238, 296),
               (12, 44), (348, 474), (300, 400)]:
    row = g[r] if 0 <= r < len(g) else []
    print((r, c), row[c] if c < len(row) else 'OOB')
# 黄龙江格数与包围盒
cells = [(r, c) for r in range(len(g)) for c in range(len(g[0])) if g[r][c] == '黄龙江']
print('黄 格数', len(cells), 'row', min(x[0] for x in cells), max(x[0] for x in cells),
      'col', min(x[1] for x in cells), max(x[1] for x in cells))
for nm in ('赤龙江', '碧龙江', '黄龙江支流'):
    cc = [(r, c) for r in range(len(g)) for c in range(len(g[0])) if g[r][c] == nm]
    print(nm, len(cc), ('row %d-%d col %d-%d' % (min(x[0] for x in cc), max(x[0] for x in cc),
                                                min(x[1] for x in cc), max(x[1] for x in cc))) if cc else '无')