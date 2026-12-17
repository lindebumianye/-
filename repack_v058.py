# -*- coding: utf-8 -*-
"""同版本重出 v0.5.58 热更包：文件字节不变，只把 zip 换成 deflate 压缩 + 重签清单。"""
import io, os, json, base64, hashlib, zipfile, datetime

ROOT = r'E:\安卓工程'
MAN = os.path.join(ROOT, 'hotfix', 'manifest.json')
ASSETS = os.path.join(ROOT, 'app', 'src', 'main', 'assets')
PRIV = os.path.join(ROOT, 'tools', 'hotfix_keys', 'private.pem')
PUBS = [os.path.join(ROOT, 'tools', 'hotfix_keys', 'public.pem'),
        os.path.join(ROOT, 'runtime', 'tools', 'hotfix_keys', 'public.pem')]

from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes

def sha(b):
    return hashlib.sha256(b).hexdigest()

man = json.loads(io.open(MAN, encoding='utf-8').read())
obj = json.loads(man['payload'])
print('清单版本', obj['version'], '| 旧 zip', obj['zip'], obj['zip_size'], '字节')

blobs = {}
for f in obj['files']:
    p = os.path.join(ASSETS, f['path'])
    b = open(p, 'rb').read()
    h = sha(b)
    assert h == f['sha256'], '文件 sha 与清单不一致：%s %s' % (f['path'], h)
    assert len(b) == f['size'], '文件大小与清单不一致：%s' % f['path']
    blobs[f['path']] = b
    print('  OK %-16s %9d  %s…' % (f['path'], len(b), h[:12]))

zpath = os.path.join(ROOT, 'hotfix', obj['zip'])
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for fn, b in blobs.items():
        z.writestr(fn, b)
zb = open(zpath, 'rb').read()
print('新 zip %s  %d 字节（旧 %d）  sha256 %s' % (obj['zip'], len(zb), obj['zip_size'], sha(zb)))

obj['zip_sha256'] = sha(zb)
obj['zip_size'] = len(zb)
obj['built_at'] = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
obj['note'] = '同版本重出（v0.5.58 内容一字未改）：zip 改 deflate 压缩，5.76MB→%.2fMB，玩家下载更快' % (len(zb) / 1048576.0)

payload = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
key = serialization.load_pem_private_key(open(PRIV, 'rb').read(), password=None)
sig = base64.b64encode(key.sign(payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())).decode('ascii')
io.open(MAN, 'w', encoding='utf-8', newline='\n').write(
    json.dumps({'payload': payload, 'sig': sig}, ensure_ascii=False, indent=2) + '\n')

# 用公钥自验：解出来的 payload 必须逐字节一致
for pub in PUBS:
    if os.path.exists(pub):
        pk = serialization.load_pem_public_key(open(pub, 'rb').read())
        pk.verify(base64.b64decode(sig), payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())
        print('签名自验通过（%s）' % os.path.basename(os.path.dirname(pub)) + '/' + os.path.basename(pub))
        break
else:
    print('没找到公钥，跳过自验')

# 再验一次包：解出来的三个文件 sha 必须与清单一致
with zipfile.ZipFile(zpath) as z:
    for f in obj['files']:
        b = z.read(f['path'])
        assert sha(b) == f['sha256'], '解包 sha 不符：' + f['path']
print('解包逐文件 sha 校验通过；清单新大小 %d 字节' % os.path.getsize(MAN))