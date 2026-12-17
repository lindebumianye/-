# -*- coding: utf-8 -*-
"""校验：本地新 engine.js 与线上 engine.js 除地图块外完全一致"""
import re, hashlib
from pathlib import Path

PAT = re.compile(r'[ \t]*/\* === WORLD_GRID_BEGIN ===.*?/\* === WORLD_GRID_END === \*/', re.S)

def strip_block(p):
    s = Path(p).read_text(encoding='utf-8')
    m = PAT.search(s)
    if not m:
        return None, None, None
    return s[:m.start()] + s[m.end():], m.group(0), s

locals_ = [
    (r'E:\安卓工程\engine.js', '本地根'),
    (r'E:\安卓工程\runtime\engine.js', '本地runtime'),
    (r'E:\安卓工程\app\src\main\assets\engine.js', '本地assets'),
    (r'E:\安卓工程\runtime\android\app\src\main\assets\engine.js', '本地assets2'),
]
live = r'E:\压测\live\engine_live.js'

ls, lb, lraw = strip_block(live)
lh = hashlib.sha256(ls.encode('utf-8')).hexdigest()
print(f"线上   去块后 {len(ls):>9} 字符  sha256={lh[:16]}  块={len(lb)}")
print()
for p, tag in locals_:
    s, b, raw = strip_block(p)
    if s is None:
        print(f'{tag}: 无标记块'); continue
    h = hashlib.sha256(s.encode('utf-8')).hexdigest()
    same = (h == lh)
    print(f"{tag:<12} 去块后 {len(s):>9} 字符  sha256={h[:16]}  {'一致 OK' if same else '不一致 !!'}")
    if not same:
        # 找第一个差异位置
        n = min(len(s), len(ls))
        for i in range(n):
            if s[i] != ls[i]:
                print('   首个差异 @', i)
                print('   本地:', repr(s[max(0,i-60):i+60]))
                print('   线上:', repr(ls[max(0,i-60):i+60]))
                break
        else:
            print('   仅长度不同：本地', len(s), '线上', len(ls))