# -*- coding: utf-8 -*-
import json, os
for d in ['app/src/main/assets', 'runtime/android/app/src/main/assets']:
    p = os.path.join(r'E:\安卓工程', d, 'INTEGRITY.json')
    j = json.load(open(p, encoding='utf-8'))
    f = j['files']
    print(d, type(f).__name__)
    if isinstance(f, dict):
        hits = [k for k in f if 'pat_' in k or 'grass' in k]
        print('  hits:', hits)
    else:
        hits = [x['path'] for x in f if 'pat_' in x['path'] or 'grass' in x['path']]
        print('  hits:', hits)
