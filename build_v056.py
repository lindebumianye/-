# -*- coding: utf-8 -*-
"""v0.5.56 只推地图：以线上 v0.5.55 字节为基底，仅替换 engine.js 的 WORLD_GRID + GATE 两块"""
import io, re, json, base64, hashlib, zipfile, datetime
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import serialization, hashes

LIVE = Path(r'E:\安卓工程\runtime\_release\online')
LOCAL_ENGINE = Path(r'E:\安卓工程\runtime\engine.js')
OUT = Path(r'E:\安卓工程\runtime\_release')
HD = OUT / 'hotfix'
KEY = Path(r'E:\安卓工程\tools\hotfix_keys\private.pem')
PUB = Path(r'E:\安卓工程\runtime\tools\hotfix_keys\public.pem')

NEW_VER = 'v0.5.56'
OLD_VER = 'v0.5.55'
NOTE = ('南疆大地图 v6.1（只推地图）：①三江重排——赤龙江自西北斜贯东南出界，碧龙江自北向南再折西出界，'
        '黄龙江几字横贯并带青茅山北麓支流；赤×碧、赤×黄各一处交汇，碧×黄不交汇；'
        '两处漩涡分开（赤黄交汇为江心大漩涡，赤碧交汇为尸皇芋顶天）。'
        '②14 势力按原著校正：羊家·鬼手山（原「杨家」误字合并）、翼家迁南疆东北角鳞翅山、'
        '铁家东北万程山、武家赤黄×下口偏西南、商家×右、姚家尸皇芋顶天。'
        '③九处江滩刷怪点齐备（赤3/碧3/黄3 各 57 格）：黄龙江三滩本版补挂水系怪表'
        '（黄湾1转/深淤2转/黄口3转），此前无怪表会掉到兜底点位（刷出蜂类）。'
        '④碧龙江口径订正为「北源·西出」，无入海口；赤龙江至东南端出界域；仅黄龙江明写入海。'
        '不含图鉴/材料/蛊虫改动。老档坐标一次性重置（WORLD_REV 3b）。')

BEG_G = b'/* === WORLD_GRID_BEGIN'
END_G = b'/* === WORLD_GRID_END === */'
BEG_T = b'/* === GATE_BEGIN'
END_T = b'/* === GATE_END === */'
PAT_V = re.compile(r"window\.QM_(?:BUILD_ID|HOTFIX_VERSION)\s*=\s*'[^']*'")


def sha(b):
    return hashlib.sha256(b).hexdigest()


def read_raw(p):
    return io.open(p, 'r', encoding='utf-8', newline='').read()


def slice_block(buf, beg, end):
    i = buf.find(beg)
    assert i >= 0, 'BEG 未找到 ' + repr(beg)
    j = buf.find(end, i)
    assert j >= 0, 'END 未找到 ' + repr(end)
    j += len(end)
    k = i
    while k > 0 and buf[k - 1] in b' \t':
        k -= 1
    return k, j


def splice(base, donor, beg, end):
    bi, bj = slice_block(base, beg, end)
    di, dj = slice_block(donor, beg, end)
    out = base[:bi] + donor[di:dj] + base[bj:]
    assert out[:bi] == base[:bi] and out[bi + (dj - di):] == base[bj:], '块外字节不一致'
    return out, (bj - bi, dj - di)


# --- client.html：线上字节 + 只换版本戳 ---
ch_raw = read_raw(LIVE / 'client.html')
ch2 = re.sub(r"(window\.QM_BUILD_ID\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW_VER + m.group(2), ch_raw, count=1)
ch2 = re.sub(r"(window\.QM_HOTFIX_VERSION\s*=\s*')[^']*(')", lambda m: m.group(1) + NEW_VER + m.group(2), ch2, count=1)
assert PAT_V.sub('', ch2) == PAT_V.sub('', ch_raw), 'client.html 除版本戳外有改动'
b_ch = ch2.encode('utf-8')
b_ch_live = (LIVE / 'client.html').read_bytes()
print('client.html  %d -> %d（差 %d）' % (len(b_ch_live), len(b_ch), len(b_ch) - len(b_ch_live)))

# --- engine.js：线上字节 + 本地 GRID / GATE 两块 ---
b_le = (LIVE / 'engine.js').read_bytes()
b_lo = LOCAL_ENGINE.read_bytes()
b_e, sz = splice(b_le, b_lo, BEG_G, END_G)
print('engine.js    %d -> %d  GRID %d -> %d' % (len(b_le), len(b_e), sz[0], sz[1]))
b_e2, sz2 = splice(b_e, b_lo, BEG_T, END_T)
b_e3, sz3 = splice(b_e2, b_lo, BEG_G, END_G)   # 二次确认 GRID 未被撑坏
assert b_e3 == b_e2
print('             GATE %d -> %d  最终 %d 字节' % (sz2[0], sz2[1], len(b_e2)))
(OUT / 'engine_v056.js').write_bytes(b_e2)

blobs = {
    'client.html': b_ch,
    'engine.js': b_e2,
    '自创蛊_算法.js': (LIVE / '自创蛊_算法.js').read_bytes(),
}

# --- BUILD_ID.json ---
bd = json.loads(read_raw(LIVE / 'BUILD_ID.json'))
bd['build_id'] = NEW_VER
bd['patch'] = int(NEW_VER.rsplit('.', 1)[1])
bd['hotfix_version'] = NEW_VER
bd['说明'] = NOTE
bd['版本提升记录'] = {'日期': '2026-12-16', '从': OLD_VER, '到': NEW_VER,
                      '依据': '南疆大地图 v6.1：三江重排 + 14 势力原著校正 + 九处江滩刷怪点（只推地图）'}
blobs['BUILD_ID.json'] = (json.dumps(bd, ensure_ascii=False, indent=2) + '\n').encode('utf-8')

# --- 打包 ---
HD.mkdir(parents=True, exist_ok=True)
zp = HD / (NEW_VER + '.zip')
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for fn, b in blobs.items():
        z.writestr(fn, b)
zb = zp.read_bytes()

obj = {
    'version': NEW_VER,
    'base': 'v0.5',
    'min_native': 25,
    'note': NOTE,
    'zip': NEW_VER + '.zip',
    'zip_sha256': sha(zb),
    'zip_size': len(zb),
    'files': [{'path': fn, 'sha256': sha(b), 'size': len(b)} for fn, b in blobs.items()],
    'disabled': False,
    'built_at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
}
payload = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
key = serialization.load_pem_private_key(open(KEY, 'rb').read(), password=None)
sig = base64.b64encode(key.sign(payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())).decode('ascii')
man = {'payload': payload, 'sig': sig}
io.open(HD / 'manifest.json', 'w', encoding='utf-8', newline='\n').write(
    json.dumps(man, ensure_ascii=False, indent=2) + '\n')

# --- 自校验：公钥验签 + zip 内 sha ---
from cryptography.hazmat.primitives.asymmetric import rsa
pub = serialization.load_pem_public_key(open(PUB, 'rb').read())
pub.verify(base64.b64decode(sig), payload.encode('utf-8'), padding.PKCS1v15(), hashes.SHA256())
print('签名自校验 OK（SHA256withRSA）')
with zipfile.ZipFile(zp) as z:
    for f in obj['files']:
        b = z.read(f['path'])
        assert sha(b) == f['sha256'] and len(b) == f['size'], f['path']
print('zip 内文件哈希一致：', ', '.join('%s(%d)' % (f['path'], f['size']) for f in obj['files']))
print('包：%s  %d 字节  sha256 %s' % (zp, len(zb), obj['zip_sha256'][:16]))
print('清单：%s' % (HD / 'manifest.json'))