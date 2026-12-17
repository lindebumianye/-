# -*- coding: utf-8 -*-
import re
base = open(r'E:\安卓工程\styles\base\client.html', encoding='utf-8').read()
srv = open(r'E:\安卓工程\server\client.html', encoding='utf-8').read()
s = re.sub(r'\n\n<script id="qm-new-sys">[\s\S]*?</script>', '', srv)
bl = base.split('\n'); sl = s.split('\n')
print('lines', len(bl), len(sl))
diffs = []
for i, (a, b) in enumerate(zip(bl, sl)):
    if a != b:
        diffs.append((i, a, b))
print('diff lines', len(diffs))
for i, a, b in diffs[:30]:
    # find char diff within line
    k = 0
    while k < min(len(a), len(b)) and a[k] == b[k]: k += 1
    print('line', i, 'lenA', len(a), 'lenB', len(b), 'at', k)
    print('  A:', a[max(0,k-60):k+120])
    print('  B:', b[max(0,k-60):k+120])