# -*- coding: utf-8 -*-
import re
from pathlib import Path

a = Path(r'E:\安卓工程\runtime\android\app\src\main\assets\client.html').read_text(encoding='utf-8')
b = Path(r'E:\压测\live\client_live.html').read_text(encoding='utf-8')

PAT_V = re.compile(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'[^']*'")

def strip(t):
    return PAT_V.sub('', t)

x, y = strip(a), strip(b)
print('去戳后 本地', len(x), '线上', len(y))
n = min(len(x), len(y))
for i in range(n):
    if x[i] != y[i]:
        print('首个差异 @', i)
        print('本地:', repr(x[max(0,i-100):i+100]))
        print('线上:', repr(y[max(0,i-100):i+100]))
        break
else:
    print('前段全同，仅长度差', len(x) - len(y))

print('本地版本串:', PAT_V.findall(a)[:6])
print('线上版本串:', PAT_V.findall(b)[:6])