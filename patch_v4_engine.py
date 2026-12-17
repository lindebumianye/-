# -*- coding: utf-8 -*-
"""v4：引擎侧 —— 桥/渡口渲染分流 + ferryOf 助手（定位式插入）"""
import io, re
from pathlib import Path

p = Path(r'E:\安卓工程\runtime\engine.js')
s = io.open(p, encoding='utf-8', newline='').read()
n0 = len(s)

pairs = [
    ("WORLD.ROAD_NAMES = new Set(['路', '石路', '渡口', '巷道', '城外山道']);",
     "WORLD.ROAD_NAMES = new Set(['路', '石路', '桥', '巷道', '城外山道']);"),
    ("          else if (t === '渡口') code = 1;        /* 渡口是「水上的桥」：底子是水，桥由路层画 */",
     "          else if (t === '桥') code = 1;          /* 桥：底子是水，桥面由路层画 */\n"
     "          else if (t === '渡口') code = 6;        /* 渡口：岸边木栈台，是可站人的陆地 */"),
    ("else if (t === '浅滩' || RIVER.indexOf(t) >= 0 || /江|渡口/.test(t)) code = 1;",
     "else if (t === '浅滩' || RIVER.indexOf(t) >= 0 || /江|桥/.test(t)) code = 1;"),
    ("'销赃黑市', '阵法光幕', '巡逻队', '寨墙', '石墙', '山岩', '路', '渡口', '浅滩'",
     "'销赃黑市', '阵法光幕', '巡逻队', '寨墙', '石墙', '山岩', '路', '桥', '渡口', '浅滩'"),
]
for a, b in pairs:
    assert a in s, a[:40]
    s = s.replace(a, b, 1)

key = "  function passableWorld(r, c, wade) {"
i = s.index(key)
m = re.search(r'\n  \}\r?\n', s[i:])
assert m, 'passableWorld 结尾未找到'
j = i + m.end()
helper = """  /** v0.5.56 渡口：两岸成对，站上渡口选「乘船过江」直接到对岸渡口；江面仍不可走 */
  function ferryOf(r, c) {
    const arr = WORLD.FERRY_PAIRS || [];
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      if (f.a[0] === r && f.a[1] === c) return { pair: f, to: f.b };
      if (f.b[0] === r && f.b[1] === c) return { pair: f, to: f.a };
    }
    return null;
  }
  function ferryTarget(r, c) { const f = ferryOf(r, c); return f ? f.to : null; }
"""
s = s[:j] + helper + s[j:]

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('engine patched', n0, '->', len(s))