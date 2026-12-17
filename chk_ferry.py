# -*- coding: utf-8 -*-
import io, json
s = io.open(r'E:\安卓工程\runtime\engine.js', encoding='utf-8', newline='').read()
i = s.find('FERRY_PAIRS: [')
print('found at', i)
if i >= 0:
    j = i + len('FERRY_PAIRS: ')
    depth = 0
    for k in range(j, len(s)):
        if s[k] == '[':
            depth += 1
        elif s[k] == ']':
            depth -= 1
            if depth == 0:
                end = k + 1
                break
    arr = json.loads(s[j:end])
    print('对数', len(arr))
    for p in arr:
        print(p['id'], p['river'], p['a'], p['b'])