# -*- coding: utf-8 -*-
import json
from pathlib import Path

p = Path(r'E:\安卓工程\runtime\docs\资料\南疆节点.json')
d = json.loads(p.read_text(encoding='utf-8'))
print('type', type(d).__name__, 'len', len(d))
if isinstance(d, dict):
    print('keys', list(d.keys())[:20])
    for k in d:
        if isinstance(d[k], list):
            d = d[k]
            print('use key', k)
            break
if isinstance(d, list):
    print('first item:')
    print(json.dumps(d[0], ensure_ascii=False, indent=1))
    print('\n--- name / xy / cat / basin / src ---')
    for n in d:
        print('%-24s xy=%-16s cat=%-6s basin=%-14s src=%s' % (
            str(n.get('name')), str(n.get('xy')), str(n.get('cat')), str(n.get('basin')), str(n.get('src'))))