# -*- coding: utf-8 -*-
import re, difflib
base = open(r'E:\安卓工程\styles\base\client.html', encoding='utf-8').read()
srv = open(r'E:\安卓工程\server\client.html', encoding='utf-8').read()
s = re.sub(r'\n\n<script id="qm-new-sys">[\s\S]*?</script>', '', srv)
print('len base', len(base), 'srv_norm', len(s), 'raw srv', len(srv))
n = min(len(base), len(s))
i = 0
while i < n and base[i] == s[i]:
    i += 1
print('first diff at', i)
print('base:', repr(base[i-120:i+200]))
print('srv :', repr(s[i-120:i+200]))
# 找 qm-new-sys 出现
for m in re.finditer(r'<script id="qm-new-sys">', srv):
    print('qm-new-sys at', m.start(), 'preceded by', repr(srv[m.start()-6:m.start()]))
    e = srv.find('</script>', m.start())
    print(' block end', e+9, 'after:', repr(srv[e+9:e+40]))
# 其他 script id 差异
print('base scripts', re.findall(r'<script[^>]*id="([^"]+)"', base)[-6:])
print('srv  scripts', re.findall(r'<script[^>]*id="([^"]+)"', srv)[-8:])