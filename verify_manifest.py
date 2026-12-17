# -*- coding: utf-8 -*-
"""本地验签：用公钥验证 manifest.json"""
import io, json, base64, hashlib, zipfile
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes

HD = Path(r'E:\安卓工程\runtime\hotfix')
PUB = Path(r'E:\安卓工程\runtime\tools\hotfix_keys\public.pem')

m = json.loads(io.open(HD / 'manifest.json', 'r', encoding='utf-8').read())
payload, sig = m['payload'], m['sig']
pub = serialization.load_pem_public_key(PUB.read_bytes())
pub.verify(base64.b64decode(sig), payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())
print('签名验证  OK')

obj = json.loads(payload)
zp = HD / obj['zip']
zb = zp.read_bytes()
assert hashlib.sha256(zb).hexdigest() == obj['zip_sha256'], 'zip sha 不符'
print(f"zip sha256 OK  {obj['zip']}  {len(zb)} 字节")

with zipfile.ZipFile(zp) as z:
    names = z.namelist()
    print('包内：', names)
    for f in obj['files']:
        b = z.read(f['path'])
        ok = hashlib.sha256(b).hexdigest() == f['sha256'] and len(b) == f['size']
        print(f"  {f['path']:<18} {f['size']:>9}  {'OK' if ok else '不符 !!'}")

print('\nversion      ', obj['version'])
print('base         ', obj['base'])
print('min_native   ', obj['min_native'])
print('disabled     ', obj['disabled'])
print('built_at     ', obj['built_at'])