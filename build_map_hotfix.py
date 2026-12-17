# -*- coding: utf-8 -*-
"""只推地图：以线上 v0.5.50 为基底，仅替换 engine.js 的 WORLD_GRID 块（字节级，保留原换行）"""
import io, re, json, base64, hashlib, zipfile, datetime
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes

LIVE = Path(r'E:\压测\live')
ASSETS = Path(r'E:\安卓工程\runtime\android\app\src\main\assets')
HD = Path(r'E:\安卓工程\runtime\hotfix')
KEY = Path(r'E:\安卓工程\tools\hotfix_keys\private.pem')

NEW_VER = 'v0.5.51'
NOTE = ('地图：青茅山重排——黄龙江绕西麓走、碧龙江南推让出山尾，核心区内江格归零；'
        '赤龙江（江口/江湾/深水）与碧龙江（碧口/碧湾/深潭）六处江滩刷怪节点落地，'
        '生物与掉落材料已挂表，生态数值待配。本次不含图鉴/材料/蛊虫改动。')

BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'
PAT_V = re.compile(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'[^']*'")

def sha(b): return hashlib.sha256(b).hexdigest()

def read_raw(p):
    """不做换行转换地读文本"""
    return io.open(p, 'r', encoding='utf-8', newline='').read()

def slice_block(buf):
    i = buf.find(BEG)
    assert i >= 0, 'BEG 未找到'
    j = buf.find(END, i)
    assert j >= 0, 'END 未找到'
    j += len(END)
    # 向前吃掉行首缩进/空白
    k = i
    while k > 0 and buf[k-1] in b' \t':
        k -= 1
    return k, j

# --- client.html：线上字节 + 只换版本戳 ---
ch_raw = read_raw(LIVE / 'client_live.html')
ch2 = re.sub(r"(window\.QM_BUILD_ID\s*=\s*')[^']*(')", lambda m: m.group(1)+NEW_VER+m.group(2), ch_raw, count=1)
ch2 = re.sub(r"(window\.QM_HOTFIX_VERSION\s*=\s*')[^']*(')", lambda m: m.group(1)+NEW_VER+m.group(2), ch2, count=1)
assert PAT_V.sub('', ch2) == PAT_V.sub('', ch_raw), 'client.html 除版本戳外有改动'
b_ch = ch2.encode('utf-8')
b_ch_live = (LIVE / 'client_live.html').read_bytes()
print(f'client.html  线上 {len(b_ch_live)} -> 新 {len(b_ch)}（差 {len(b_ch)-len(b_ch_live)}，版本戳等长应为 1）')

# --- engine.js：线上字节 + 本地地图块（字节级拼接）---
b_le = (LIVE / 'engine_live.js').read_bytes()
b_lo = (ASSETS / 'engine.js').read_bytes()
li, lj = slice_block(b_le)
oi, oj = slice_block(b_lo)
b_e = b_le[:li] + b_lo[oi:oj] + b_le[lj:]
assert b_e[:li] == b_le[:li] and b_e[li + (oj-oi):] == b_le[lj:], '块外字节不一致'
print(f'engine.js    线上 {len(b_le)} -> 新 {len(b_e)}（块 {lj-li} -> {oj-oi}）  块外字节完全一致 OK')

blobs = {
    'client.html': b_ch,
    'engine.js': b_e,
    '自创蛊_算法.js': (LIVE / 'zg_live.js').read_bytes(),
}

# --- BUILD_ID.json ---
bd = json.loads(read_raw(LIVE / 'build_live.json'))
bd['build_id'] = NEW_VER
bd['patch'] = int(NEW_VER.rsplit('.', 1)[1])
bd['hotfix_version'] = NEW_VER
bd['说明'] = NOTE
bd['版本提升记录'] = {'日期': '2026-12-15', '从': 'v0.5.50', '到': NEW_VER,
                      '依据': '地图重排：青茅山江道 + 六处江滩节点（不含图鉴/材料/蛊虫）'}
blobs['BUILD_ID.json'] = json.dumps(bd, ensure_ascii=False, indent=2).encode('utf-8')

# --- 打包 ---
HD.mkdir(parents=True, exist_ok=True)
zip_name = NEW_VER + '.zip'
zp = HD / zip_name
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for fn, b in blobs.items():
        z.writestr(fn, b)
zb = zp.read_bytes()

obj = {
    'version': NEW_VER,
    'base': 'v0.5',
    'min_native': 25,
    'note': NOTE,
    'zip': zip_name,
    'zip_sha256': sha(zb),
    'zip_size': len(zb),
    'files': [{'path': fn, 'sha256': sha(b), 'size': len(b)} for fn, b in blobs.items()],
    'disabled': False,
    'built_at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
}
payload = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'))

key = serialization.load_pem_private_key(open(KEY, 'rb').read(), password=None)
sig = base64.b64encode(key.sign(payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())).decode('ascii')

out = HD / 'manifest.json'
io.open(out, 'w', encoding='utf-8', newline='\n').write(
    json.dumps({'payload': payload, 'sig': sig}, ensure_ascii=False, indent=2) + '\n')

print()
print('包：', zp, len(zb), '字节')
for fn, b in blobs.items():
    print(f'  {fn:<18} {len(b):>9}  {sha(b)[:16]}')
print('清单：', out)
print('版本：v0.5.50 ->', NEW_VER)