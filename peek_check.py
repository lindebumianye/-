# -*- coding: utf-8 -*-
import io
P = r'E:\安卓工程\app\src\main\assets\client.html'
t = io.open(P, encoding='utf-8').read()
i = 788530
print(t[i - 1800:i + 900])