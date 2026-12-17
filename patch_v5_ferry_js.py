# -*- coding: utf-8 -*-
"""把 ferryOf / ferryTarget 写进生成器模板（否则每次重生成都会丢）"""
import io

GEN = r'E:\安卓工程\runtime\建南疆地图.py'
s = io.open(GEN, encoding='utf-8', newline='').read()

anchor = "  function regionFactionAt(r, c) {{"
assert anchor in s, '锚点未找到'
if 'function ferryOf' in s:
    print('已存在，跳过')
else:
    add = """  /** 站在渡口格时返回 {{ pair, to }}，否则 null（v0.5.56 乘船过江） */
  function ferryOf(r, c) {{
    const L = WORLD.FERRY_PAIRS || [];
    for (let i = 0; i < L.length; i++) {{
      const f = L[i];
      if (f.a[0] === r && f.a[1] === c) return {{ pair: f, to: f.b }};
      if (f.b[0] === r && f.b[1] === c) return {{ pair: f, to: f.a }};
    }}
    return null;
  }}
  function ferryTarget(r, c) {{
    const f = ferryOf(r, c);
    return f ? f.to : null;
  }}
"""
    s = s.replace(anchor, add + anchor, 1)
    io.open(GEN, 'w', encoding='utf-8', newline='').write(s)
    print('inserted')