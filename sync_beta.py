# -*- coding: utf-8 -*-
"""把 runtime/engine.js 里的 WORLD_GRID 块同步到四份引擎（只换块，保留块外）。
同时检查硬编码的 后山瀑布/花酒传承 两格是否被寨墙或子地点占用。
"""
import hashlib, json, re
from pathlib import Path

ROOT = Path(r'E:\安卓工程')
src = (ROOT / 'runtime' / 'engine.js').read_bytes().decode('utf-8')
pat = re.compile(r'[ \t]*/\* === WORLD_GRID_BEGIN ===.*?/\* === WORLD_GRID_END === \*/', re.S)
m = pat.search(src)
if not m:
    raise SystemExit('runtime/engine.js 缺 WORLD_GRID 块')
block = m.group(0)
print('新块长度 %d 字符, sha %s' % (len(block), hashlib.sha256(block.encode()).hexdigest()[:12]))

targets = [
    ROOT / 'engine.js',
    ROOT / 'runtime' / 'engine.js',
    ROOT / 'app' / 'src' / 'main' / 'assets' / 'engine.js',
    ROOT / 'runtime' / 'android' / 'app' / 'src' / 'main' / 'assets' / 'engine.js',
]
for p in targets:
    if not p.exists():
        print('缺文件', p); continue
    s = p.read_bytes().decode('utf-8')
    n = len(pat.findall(s))
    if n != 1:
        print('!! %s 有 %d 个标记块，跳过' % (p, n)); continue
    old = pat.search(s).group(0)
    out = pat.sub(lambda _m: block, s, count=1)
    p.write_bytes(out.encode('utf-8'))
    print('%-58s 旧块 %8d -> 新块 %8d  文件 %9d -> %9d' % (
        str(p).replace(str(ROOT) + '\\', ''), len(old), len(block),
        len(s.encode('utf-8')), len(out.encode('utf-8'))))

# 检查硬编码两格
d = json.loads((ROOT / 'runtime' / '大地图.json').read_text(encoding='utf-8'))
g = d['grid']
for r, c in ((81, 109), (82, 109)):
    print('格 (%d,%d) = %s' % (r, c, g[r][c]))
reg = d['REGIONS']
for name, v in reg.items():
    print('%s 寨框 R0=%d C0=%d -> 行 %d~%d 列 %d~%d' % (
        name, v['r0'], v['c0'], v['r0'], v['r0'] + 13, v['c0'], v['c0'] + 12))