# -*- coding: utf-8 -*-
import io
P = r'E:\安卓工程\app\src\main\assets\client.html'
t = io.open(P, encoding='utf-8').read()
i = t.find('__qmUpd')
j = t.find('})();', i)
print(t[j - 2600:j + 900])