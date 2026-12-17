# -*- coding: utf-8 -*-
"""下载第 34 批水彩地表源画，回填 美术源/地表/源（旧风格已备份）。"""
import os, shutil, urllib.request
from PIL import Image

SRC = r'E:\安卓工程\美术源\地表\源'
MAP = {
    '草地.png': 'https://aka.doubaocdn.com/s/kfQLKbq0nx',
    '水面.png': 'https://aka.doubaocdn.com/s/eJ3UMh0k5Z',
    '山体.png': 'https://aka.doubaocdn.com/s/gBUVlcnUCU',
    '暗土.png': 'https://aka.doubaocdn.com/s/GfYUWbNKgc',
    '岩石.png': 'https://aka.doubaocdn.com/s/cctXdiDmRc',
    '夯土.png': 'https://aka.doubaocdn.com/s/lKVWgHsVKg',
    '竹林.png': 'https://aka.doubaocdn.com/s/k1V2YANV0s',
    '树林.png': 'https://aka.doubaocdn.com/s/VFva8uUwfu',
    '花海.png': 'https://aka.doubaocdn.com/s/m37cTV7cfn',
    '青山.png': 'https://aka.doubaocdn.com/s/zucoU18LHV',
}
for name, url in MAP.items():
    dst = os.path.join(SRC, name)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r, open(dst, 'wb') as f:
        shutil.copyfileobj(r, f)
    # 裁掉纸面留白边，保证平铺密度均匀（风格笔触保留）
    im = Image.open(dst).convert('RGB')
    w, h = im.size
    im.crop((int(w * 0.06), int(h * 0.06), int(w * 0.94), int(h * 0.94))).save(dst)
    print('ok', name, os.path.getsize(dst))
