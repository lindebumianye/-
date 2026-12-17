# -*- coding: utf-8 -*-
"""v4：客户端 —— 桥/渡口分流 + 乘船按钮"""
import io
from pathlib import Path

p = Path(r'E:\安卓工程\server\client.html')
s = io.open(p, encoding='utf-8', newline='').read()
n0 = len(s)

pairs = [
    # 1) 样式：新增渡口码头
    (".tile.bridge{background:#4a3c1d;border-color:#b58a2a;color:#ffd98a}",
     ".tile.bridge{background:#4a3c1d;border-color:#b58a2a;color:#ffd98a}\n"
     ".tile.dock{background:#3b2f22;border-color:#c98a4a;color:#ffd6a8}"),

    # 2) 地图格样式（主渲染）
    ("    else if(t==='渡口')cl+='bridge';\n    else if(t==='浅滩')cl+='wade';",
     "    else if(t==='桥')cl+='bridge';\n    else if(t==='渡口')cl+='dock';\n    else if(t==='浅滩')cl+='wade';"),

    # 3) 本格说明
    ("'大江 '+t+'：不可移动、不可涉水，只能在渡口过江'\n"
     "    :(t==='渡口')?'渡口 · 唯一可过江的通道，可通行'",
     "'大江 '+t+'：不可移动、不可涉水，走桥或到渡口乘船过江'\n"
     "    :(t==='桥')?'桥 · 横跨江面的木桥，可直接走过'\n"
     "    :(t==='渡口')?'渡口 · 在此乘船直达对岸渡口（江面本身不可走）'"),

    # 4) 小地图配色
    ("'黄龙江':'#1f5a86','赤龙江':'#7a2f2a','碧龙江':'#2f6a86','渡口':'#c8a45a','浅滩':'#3a7ca5'};",
     "'黄龙江':'#1f5a86','赤龙江':'#7a2f2a','碧龙江':'#2f6a86','桥':'#c8a45a','渡口':'#e08a4a','浅滩':'#3a7ca5'};"),

    # 5) 手绘路面层：桥走木桥贴图
    ("    if(nm==='渡口'){                           /* 渡口：木桥优先于石路 */",
     "    if(nm==='桥'){                             /* 桥：木桥优先于石路 */"),

    # 6) 装饰撒点：桥与渡口都不撒草木
    ("    if(nm.indexOf('渡口')>=0)return -1;",
     "    if(/桥|渡口/.test(nm))return -1;"),

    # 7) 第二套渲染器
    ("          else if(t==='渡口')cl+='bridge';\n          else if(t==='浅滩')cl+='wade';",
     "          else if(t==='桥')cl+='bridge';\n          else if(t==='渡口')cl+='dock';\n          else if(t==='浅滩')cl+='wade';"),
]
for a, b in pairs:
    assert a in s, a[:50]
    s = s.replace(a, b, 1)

# 8) 本格动作栏：渡口加「乘船过江」
anchor = "  if(t==='蛊室')a.appendChild(btn('查看蛊虫袋',()=>modal('蛊虫袋',(me.bag||[]).join('、')||'空')));"
add = anchor + """
  if(t==='渡口'&&E&&E.ferryOf){
    const _f=E.ferryOf(tile.r,tile.c);
    if(_f)a.appendChild(btn('乘船过江 → 对岸 r'+_f.to[0]+'c'+_f.to[1],()=>send({type:'ferry_cross'})));
  }"""
assert anchor in s
s = s.replace(anchor, add, 1)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('client patched', n0, '->', len(s))