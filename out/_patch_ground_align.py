# -*- coding: utf-8 -*-
# 修 QM_GROUND 底图 canvas 与 DOM 图格错位：布局窗把 #mapGrid 设成 justify-content:center
# 且网格宽度 > 轨道总宽（1140 vs 1087），首格实际起点比 content box 左上角右移 25.5px、上移 1px。
# 改为在 layout() 里直接量首格真实位置得偏移 BOX.ox/BOX.oy，cellRect 统一叠上。
import io, sys
FILES = [
    r"E:\安卓工程\styles\base\client.html",
    r"E:\安卓工程\server\client.html",
    r"E:\安卓工程\runtime\server\client.html",
    r"E:\安卓工程\app\src\main\assets\client.html",
    r"E:\安卓工程\runtime\android\app\src\main\assets\client.html",
]
OLD1 = "    BOX.gapX=gapX; BOX.gapY=gapY;\n    var ts=g.getElementsByClassName('tile');"
NEW1 = ("    BOX.gapX=gapX; BOX.gapY=gapY;\n"
        "    /* 第 11 批：布局层给 #mapGrid 写了 justify-content:center，网格宽度(如 1140)大于轨道总宽(17x63+16=1087)时\n"
        "       首格并不在 content box 左上角（横向居中留白 ~25.5px，纵向 even 负 1px）。\n"
        "       这里直接用首格真实 rect 减网格内容区左上角，得出底图原点偏移 BOX.ox/BOX.oy。 */\n"
        "    BOX.ox=0; BOX.oy=0;\n"
        "    var ts=g.getElementsByClassName('tile');")
OLD2 = "      BOX.cw=r0.width; BOX.ch=r0.height;\n      if(t1){"
NEW2 = ("      BOX.cw=r0.width; BOX.ch=r0.height;\n"
        "      if(t0&&r0.width){BOX.ox=r0.left-(rr.left+bl+pl); BOX.oy=r0.top-(rr.top+bt+pt);}\n"
        "      if(t1){")
OLD3 = ("  function cellRect(i,j){\n"
        "    /* canvas 已经用 CSS 定位到 #mapGrid 的 content box 左上角，所以这里一律用画布本地坐标；\n"
        "       再叠一次 BOX.x/BOX.y 会把整层往右下平移（实测偏 1 格高、半格宽）。 */\n"
        "    return {x:j*(BOX.cw+BOX.gapX), y:i*(BOX.ch+BOX.gapY)};\n"
        "  }")
NEW3 = ("  function cellRect(i,j){\n"
        "    /* canvas 已经用 CSS 定位到 #mapGrid 的 content box 左上角，所以这里一律用画布本地坐标；\n"
        "       再叠一次 BOX.x/BOX.y 会把整层往右下平移（实测偏 1 格高、半格宽）。\n"
        "       第 11 批：layout() 用首格真实 rect 算出居中留白偏移 BOX.ox/BOX.oy，这里叠上，首格与 DOM 图格对齐。 */\n"
        "    var ox=BOX.ox||0, oy=BOX.oy||0;\n"
        "    return {x:j*(BOX.cw+BOX.gapX)+ox, y:i*(BOX.ch+BOX.gapY)+oy};\n"
        "  }")
for f in FILES:
    t = io.open(f, encoding="utf-8", newline="").read()
    for k, (o, n) in enumerate([(OLD1, NEW1), (OLD2, NEW2), (OLD3, NEW3)]):
        c = t.count(o)
        if c != 1:
            print("FAIL", f, "step", k + 1, "count", c); sys.exit(1)
        t = t.replace(o, n, 1)
    io.open(f, "w", encoding="utf-8", newline="").write(t)
    print("OK", f)