# -*- coding: utf-8 -*-
"""r14 水岸格客户端补丁（幂等）：五份正式 client.html + 测试服并行副本（保留 #34-#36 等改动）。
只做定点字节替换，保留原文件行尾与其余全部字节。
"""
import os, hashlib

ROOT = r'E:\安卓工程'
FILES = [
    os.path.join(ROOT, r'styles\base\client.html'),
    os.path.join(ROOT, r'server\client.html'),
    os.path.join(ROOT, r'runtime\server\client.html'),
    os.path.join(ROOT, r'app\src\main\assets\client.html'),
    os.path.join(ROOT, r'runtime\android\app\src\main\assets\client.html'),
    r'E:\压测\服_新系统\server\client.html',
]

def rep_once(s, old, new, label, expect=1):
    n = s.count(old)
    if n != expect:
        raise SystemExit('锚点数量不符 %s: %d != %d' % (label, n, expect))
    return s.replace(old, new)

def patch_text(s):
    nl = '\r\n' if '\r\n' in s else '\n'

    # 1) tile class：两处（基版 renderMap + 增量包装体）
    if "else if(t==='水岸')cl+='shore';" not in s:
        old = "else if(t==='浅滩')cl+='wade';"
        s = rep_once(s, old, old + " else if(t==='水岸')cl+='shore';", 'tile-class', 2)

    # 2) 格子详情 tbDesc：在浅滩分支后补水岸分支
    if '水岸 · 临水岸地' not in s:
        old = "(t==='浅滩')?'浅滩 · 默认不可涉水，特殊情况（避水类蛊虫 / 服务端许可）才可放行'" + nl
        ins = "    :(t==='水岸')?'水岸 · 临水岸地，可行走；水面本身不可走，走桥或到两岸渡口乘船过江'" + nl
        s = rep_once(s, old, old + ins, 'tbDesc', 1)

    # 3) 小地图/大地图共用 MM_FIXED 配色
    if "'水岸':'#b8a06a'" not in s:
        old = "'渡口':'#e08a4a','浅滩':'#3a7ca5'}"
        s = rep_once(s, old, "'渡口':'#e08a4a','浅滩':'#3a7ca5','水岸':'#b8a06a'}", 'MM_FIXED', 1)

    # 4) 基础 CSS
    if '.tile.shore{background:#2b2a20' not in s:
        old = ".tile.wade{background:#173044;border-color:#4a8fb4;color:#a8d8ec;cursor:default;pointer-events:none}"
        new = old + ".tile.shore{background:#2b2a20;border-color:#8a7a52;color:#e6d09a}"
        s = rep_once(s, old, new, 'base-css', 1)

    # 5) 主题 CSS（令牌覆盖）
    if '--qm-tile-shore-bg,#2b2a20' not in s:
        old = "html[data-qm-theme] #mapGrid .tile.wade,html[data-qm-theme] .tile.wade{background:var(--qm-tile-wade-bg,#173044)!important;border-color:var(--qm-tile-wade-line,#4a8fb4)!important;color:var(--qm-tile-wade-ink,#a8d8dc)!important}"
        new = old + "html[data-qm-theme] #mapGrid .tile.shore,html[data-qm-theme] .tile.shore{background:var(--qm-tile-shore-bg,#2b2a20)!important;border-color:var(--qm-tile-shore-line,#8a7a52)!important;color:var(--qm-tile-shore-ink,#e6d09a)!important}"
        s = rep_once(s, old, new, 'theme-css', 1)

    # 6) 地面皮肤模式（tile 背景透明，只叠文字色）
    if 'html[data-qm-ground="1"] #mapGrid .tile.shore{' not in s:
        old = 'html[data-qm-ground="1"] #mapGrid .tile.wade{color:#c2e8f7}'
        new = old + ' html[data-qm-ground="1"] #mapGrid .tile.shore{color:#f0deb0}'
        s = rep_once(s, old, new, 'ground-css', 1)

    # 7) 主题令牌表：浅色 zhujian + 暗色 BASE_TOKENS
    for old_tok, add_toks, bg_marker, indent, label in [
        ('"--qm-tile-wade-ink": "#33627d",',
         ['"--qm-tile-shore-bg": "#e2d5b0",', '"--qm-tile-shore-line": "#b39c6a",', '"--qm-tile-shore-ink": "#6b5630",'],
         '"--qm-tile-shore-bg": "#e2d5b0",', '      ', 'token-light'),
        ('"--qm-tile-wade-ink": "#a8d8dc",',
         ['"--qm-tile-shore-bg": "#2b2a20",', '"--qm-tile-shore-line": "#8a7a52",', '"--qm-tile-shore-ink": "#e6d09a",'],
         '"--qm-tile-shore-bg": "#2b2a20",', '  ', 'token-dark'),
    ]:
        if bg_marker in s:
            continue
        old = indent + old_tok + nl
        new = old + ''.join(indent + t + nl for t in add_toks)
        s = rep_once(s, old, new, label, 1)
    return s

def main():
    for p in FILES:
        b = open(p, 'rb').read()
        h0 = hashlib.sha256(b).hexdigest()[:12]
        s = b.decode('utf-8')
        ns = patch_text(s)
        nb = ns.encode('utf-8')
        if nb != b:
            open(p, 'wb').write(nb)
        h1 = hashlib.sha256(nb).hexdigest()[:12]
        print(('OK  ' if nb != b else 'SAME') + ' %s  %d -> %d  %s -> %s  shoreClass:%d' % (
            p, len(b), len(nb), h0, h1, ns.count("else if(t==='水岸')cl+='shore';")))
    print('PATCH_DONE')

if __name__ == '__main__':
    main()