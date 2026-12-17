# -*- coding: utf-8 -*-
import io, re, json
s = io.open(r'E:\安卓工程\engine.js', encoding='utf-8').read()
i = s.find('FERRY_PAIRS')
seg = s[i:i+6000]
pairs = []
for m in re.finditer(r'"id":\s*"([^"]+)",\s*"river":\s*"([^"]+)",\s*"name":\s*"([^"]+)",\s*"a":\s*\[\s*(\d+),\s*(\d+)\s*\],\s*"b":\s*\[\s*(\d+),\s*(\d+)\s*\]', seg):
    pairs.append((m.group(1), m.group(2), m.group(4), m.group(5), m.group(6), m.group(7)))
for p in pairs:
    print(p[0], p[1], '[%s,%s]-[%s,%s]' % (p[2], p[3], p[4], p[5]))
print('count', len(pairs))
io.open(r'E:\压测\_ferry_v6.txt', 'w', encoding='utf-8').write(
    '\n'.join('%s %s [%s,%s]-[%s,%s]' % p for p in pairs))