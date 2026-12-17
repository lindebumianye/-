# -*- coding: utf-8 -*-
import io
p = r'E:\安卓工程\server\index.js'
s = io.open(p, encoding='utf-8', newline='').read()
a = "const WORLD_REV = '2m';"
b = "const WORLD_REV = '3b';"
assert a in s
s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('rev ok')