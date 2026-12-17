# -*- coding: utf-8 -*-
import io, json, base64, hashlib, os
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes
MAN = r'E:\安卓工程\hotfix\manifest.json'
Z = r'E:\安卓工程\hotfix\v0.5.58.zip'
m = json.loads(io.open(MAN, encoding='utf-8').read())
o = json.loads(m['payload'])
print('version      ', o['version'])
print('min_native   ', o['min_native'])
print('zip          ', o['zip'])
print('zip_size     ', o['zip_size'], '实际', os.path.getsize(Z))
print('zip_sha256   ', o['zip_sha256'])
print('实际 sha256  ', hashlib.sha256(open(Z, 'rb').read()).hexdigest())
print('files        ', [(f['path'], f['size']) for f in o['files']])
print('disabled     ', o['disabled'])
print('built_at     ', o['built_at'])
pk = serialization.load_pem_public_key(open(r'E:\安卓工程\tools\hotfix_keys\public.pem', 'rb').read())
pk.verify(base64.b64decode(m['sig']), m['payload'].encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())
print('签名校验     OK')