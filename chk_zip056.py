# -*- coding: utf-8 -*-
import zipfile, re
z = zipfile.ZipFile(r'E:\安卓工程\runtime\_release\hotfix\v0.5.56.zip')
t = z.read('client.html').decode('utf-8')
print('zip 内 client 戳', re.findall(r"QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'([^']+)'", t)[:4])
b = z.read('BUILD_ID.json').decode('utf-8')
print('zip 内 BUILD_ID', [l for l in b.splitlines() if 'build_id' in l or 'patch' in l or 'hotfix_version' in l])
print('文件列表', z.namelist())