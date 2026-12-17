# -*- coding: utf-8 -*-
import io
P = r'E:\安卓工程\app\src\main\assets\client.html'
t = io.open(P, encoding='utf-8').read()
i = t.find('__qmUpd')
print('pos', i, 'len', len(t))
print(t[max(0, i - 4500):i + 2500])