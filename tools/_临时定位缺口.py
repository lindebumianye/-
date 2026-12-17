# -*- coding: utf-8 -*-
import sys, os
sys.argv = ['x']
exec(open('tools/_清理内联多余材料.py', encoding='utf-8').read().split("src = rd(")[0])
src = rd('server/client.html')
out, total = src, 0
for n in names:
    out, c = del_records(out, n)
a = strip_blocks(out).replace(
    "window.QM_BUILD_ID='v0.5.39';window.QM_HOTFIX_VERSION='v0.5.39';",
    "window.QM_BUILD_ID='v0.1.5';window.QM_HOTFIX_VERSION='v0.1.5';", 1)
b = rd('baseline.client.html')
p = 0
m = min(len(a), len(b))
while p < m and a[p] == b[p]: p += 1
s = 0
while s < m - p and a[len(a)-1-s] == b[len(b)-1-s]: s += 1
print('prefix', p, 'suffix', s, 'A', len(a), 'B', len(b))
print('B mid len', len(b) - s - p)
print('B mid head:', repr(b[p:p+400]))
print('B mid tail:', repr(b[len(b)-s-200:len(b)-s]))
