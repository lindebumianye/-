# -*- coding: utf-8 -*-
# 修 QM_GROUND roadAt：只查四邻石面、不查本格 → 桥(ground=1)/路 的 4 邻水格、草格被误画石板。
import io, sys
FILES = [
    r"E:\安卓工程\styles\base\client.html",
    r"E:\安卓工程\server\client.html",
    r"E:\安卓工程\runtime\server\client.html",
    r"E:\安卓工程\app\src\main\assets\client.html",
    r"E:\安卓工程\runtime\android\app\src\main\assets\client.html",
]
OLD = ("      dockAt(P,r,c);\n"
       "      return true;\n"
       "    }\n"
       "    var sm=0;                                  /* 石面掩码：路格与石地格算同一种面，街道才连成一片 */")
NEW = ("      dockAt(P,r,c);\n"
       "      return true;\n"
       "    }\n"
       "    /* 第 12 批：只给石面本格画铺面。此前只查四邻不查自己，桥(ground=1)与路 的 4 邻\n"
       "       水格（黄龙江）/草格都被石面掩码命中，水上、草上长出一块石板。 */\n"
       "    if(!stoneBit(r,c))return false;\n"
       "    var sm=0;                                  /* 石面掩码：路格与石地格算同一种面，街道才连成一片 */")
for f in FILES:
    t = io.open(f, encoding="utf-8", newline="").read()
    c = t.count(OLD)
    if c != 1:
        print("FAIL", f, "count", c); sys.exit(1)
    io.open(f, "w", encoding="utf-8", newline="").write(t.replace(OLD, NEW, 1))
    print("OK", f)