# -*- coding: utf-8 -*-
import io, os, sys, zipfile, hashlib
p = r'E:\压测\_live\v0.5.58.zip'
os.makedirs(os.path.dirname(p), exist_ok=True)
if not os.path.exists(p):
    import urllib.request
    urllib.request.urlretrieve('http://8.138.91.66:8787/hotfix/v0.5.58.zip', p)
b = open(p, 'rb').read()
print('size', len(b), 'sha256', hashlib.sha256(b).hexdigest())
z = zipfile.ZipFile(p)
tot = 0
for i in z.infolist():
    print(' %-18s method=%d %9d -> %8d' % (i.filename, i.compress_type, i.file_size, i.compress_size))
    tot += i.compress_size
print('压缩后合计', tot)