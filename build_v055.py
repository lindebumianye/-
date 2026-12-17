# -*- coding: utf-8 -*-
"""v0.5.55：以线上 v0.5.54 为字节基底，只换 engine.js 的 WORLD_GRID 块 + 版本戳"""
import io, re, json, base64, hashlib, zipfile, datetime
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes

LIVE = Path(r'E:\压测\live3')
LOCAL_ENGINE = Path(r'E:\安卓工程\engine.js')
OUT = Path(r'E:\压测\out')
KEY = Path(r'E:\安卓工程\tools\hotfix_keys\private.pem')

NEW_VER = 'v0.5.55'
OLD_VER = 'v0.5.54'
NOTE = ('南疆大地图乙方案 v3（布局收紧）：①两江严格 X 形交汇于 (270,273)，武家武仪山落在交点西南 95 格、'
        '为全图最南超级势力，商家在交点东侧、铁家在东北万程山、乔家在西北大鹏山；'
        '②龟背山由青茅山子地点升为独立大区，青茅山子地点 24→23，南疆大区 49→50，地点总数 87；'
        '③青茅山核心椭圆 34×38→40×44（5517 格），大区最小中心距 32→34、子地点 7.4→8.0，'
        '点位两两边缘净距全部 ≥18.8 格，锚点漂移全部 <12 格；'
        '④白骨原回到熊家寨以西、与山外白骨山分列两处。'
        '本次不含图鉴/材料/蛊虫改动。老档坐标一次性重置（WORLD_REV 3a）。')

BEG = b'/* === WORLD_GRID_BEGIN'
END = b'/* === WORLD_GRID_END === */'


def sha(b):
    return hashlib.sha256(b).hexdigest()


def read_raw(p):
    return io.open(p, 'r', encoding='utf-8', newline='').read()


def slice_block(buf):
    i = buf.find(BEG)
    assert i >= 0, 'BEG 未找到'
    j = buf.find(END, i)
    assert j >= 0, 'END 未找到'
    j += len(END)
    k = i
    while k > 0 and buf[k - 1] in b' \t':
        k -= 1
    return k, j


# ---------- client.html：线上字节 + 只换版本戳 ----------
ch_raw = read_raw(LIVE / 'client_live.html')
ch2 = re.sub(r"(window\.QM_BUILD_ID\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW_VER + m.group(2), ch_raw, count=1)
ch2 = re.sub(r"(window\.QM_HOTFIX_VERSION\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW_VER + m.group(2), ch2, count=1)
pat = re.compile(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'[^']*'")
assert pat.sub('', ch2) == pat.sub('', ch_raw), 'client.html 除版本戳外有改动'
b_ch = ch2.encode('utf-8')
b_ch_live = (LIVE / 'client_live.html').read_bytes()
print(f'client.html  线上 {len(b_ch_live)} -> 新 {len(b_ch)}  （差 {len(b_ch)-len(b_ch_live)} 字节，仅版本戳）')

# ---------- engine.js：线上字节 + 本地地图块 ----------
b_le = (LIVE / 'engine_live.js').read_bytes()
b_lo = LOCAL_ENGINE.read_bytes()
li, lj = slice_block(b_le)
oi, oj = slice_block(b_lo)
b_e = b_le[:li] + b_lo[oi:oj] + b_le[lj:]
assert b_e[:li] == b_le[:li] and b_e[li + (oj - oi):] == b_le[lj:], '块外字节不一致'
print(f'engine.js    线上 {len(b_le)} -> 新 {len(b_e)}  （块 {lj-li} -> {oj-oi} 字节）  块外字节完全一致 OK')
print(f'             新块 sha {sha(b_e[li:li+(oj-oi)])[:16]}')

# ---------- BUILD_ID.json ----------
bd = json.loads(read_raw(LIVE / 'build_live.json'))
bd['build_id'] = NEW_VER
bd['patch'] = int(NEW_VER.rsplit('.', 1)[1])
bd['hotfix_version'] = NEW_VER
bd['说明'] = NOTE
bd['版本提升记录'] = {'日期': '2026-12-15', '从': OLD_VER, '到': NEW_VER,
                      '依据': '南疆大地图乙方案 v3：布局收紧与原著对齐（不含图鉴/材料/蛊虫）'}
b_bd = json.dumps(bd, ensure_ascii=False, indent=2).encode('utf-8')

blobs = {
    'client.html': b_ch,
    'engine.js': b_e,
    'BUILD_ID.json': b_bd,
}

OUT.mkdir(parents=True, exist_ok=True)
zip_name = NEW_VER + '.zip'
zp = OUT / zip_name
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
mf = OUT / 'manifest.json'
io.open(mf, 'w', encoding='utf-8', newline='\n').write(
    json.dumps({'payload': payload, 'sig': sig}, ensure_ascii=False, indent=2) + '\n')

print()
print('包：', zp, len(zb), '字节')
for fn, b in blobs.items():
    print(f'  {fn:<16} {len(b):>9}  {sha(b)[:16]}')
print('清单：', mf)
print('版本：', OLD_VER, '->', NEW_VER)