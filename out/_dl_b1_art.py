# -*- coding: utf-8 -*-
import os, urllib.request
DST = r'E:\安卓工程\美术源\点位整体图\源'
os.makedirs(DST, exist_ok=True)
MAP = {
 '毒水瀑布': 'https://aka.doubaocdn.com/s/LyQmFEllKm',
 '碧口': 'https://aka.doubaocdn.com/s/kVGxoHXHLE',
 '深水': 'https://aka.doubaocdn.com/s/U7hEdKXlJ4',
 '碧湾': 'https://aka.doubaocdn.com/s/kLOlGDzTHV',
 '江湾': 'https://aka.doubaocdn.com/s/rdQwMRjkiS',
 '深潭': 'https://aka.doubaocdn.com/s/8pMd30TKOQ',
 '黄口': 'https://aka.doubaocdn.com/s/RyopxzmVXP',
 '黄湾': 'https://aka.doubaocdn.com/s/KUgt7n5OvU',
 '深淤': 'https://aka.doubaocdn.com/s/Jqy6bPUnDx',
 '江口': 'https://aka.doubaocdn.com/s/BooMP8t9sX',
 '黄龙江支流': 'https://aka.doubaocdn.com/s/7WHPWXdrv0',
}
for n, u in MAP.items():
    p = os.path.join(DST, n + '.png')
    if os.path.exists(p) and os.path.getsize(p) > 10000:
        print('skip', n); continue
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    data = urllib.request.urlopen(req, timeout=60).read()
    open(p, 'wb').write(data)
    print(n, len(data))
from PIL import Image
for n in MAP:
    im = Image.open(os.path.join(DST, n + '.png'))
    print(n, im.size, im.mode)