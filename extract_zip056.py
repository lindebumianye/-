# -*- coding: utf-8 -*-
"""从 v0.5.56.zip 抽出 client.html / BUILD_ID.json 供直接部署"""
import zipfile, io
z = zipfile.ZipFile(r'E:\安卓工程\runtime\_release\hotfix\v0.5.56.zip')
for fn, out in (('client.html', r'E:\安卓工程\runtime\_release\client_v056.html'),
                ('BUILD_ID.json', r'E:\安卓工程\runtime\_release\BUILD_ID_v056.json')):
    b = z.read(fn)
    io.open(out, 'wb').write(b)
    print(fn, len(b))