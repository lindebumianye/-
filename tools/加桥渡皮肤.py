# -*- coding: utf-8 -*-
"""第 10 批：桥 / 渡口 改名适配 —— 两皮肤 CSS + A 档独立运行时同步。
  · dark.css  追加 QM_BRIDGE_DARK 块：横桥 / 竖桥 / 渡口×3 内联 SVG。
  · pixel_a.css  雪碧宽 11840→12032 + QM_BRIDGE_PIXEL 边框块；
    并镜像到 styles/pixel_a/qm_tile_art_pixel_a.css（单一事实源）。
  · qm_tile_art_pixel_a.js  WATER 去渡口 / 寒潭·深处写法 / BRIDGE/DOCK /
    spOf / art / IDX / sheetW / count 同步。
跑法：py -3 tools/加桥渡皮肤.py   （幂等：检测标记块已存在则先剥离再追加）
"""
import os, re, base64, math, shutil

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SK = os.path.join(HERE, 'styles', 'skins')
PA = os.path.join(HERE, 'styles', 'pixel_a')


def uri(svg):
    s = re.sub(r'\s+', ' ', svg.strip()).replace('"', "'")
    return 'data:image/svg+xml;base64,' + base64.b64encode(s.encode('utf-8')).decode('ascii')


def water_bg():
    out = ["<defs><linearGradient id='w' x1='0' y1='0' x2='0' y2='1'>"
           "<stop offset='0' stop-color='#0a2135'/><stop offset='.5' stop-color='#123c5c'/>"
           "<stop offset='1' stop-color='#081c2e'/></linearGradient></defs>",
           "<rect width='64' height='64' fill='url(#w)'/>"]
    for base, amp, col, sw, phase in [(14, 3, '#1d5a80', 2, 0),
                                      (32, 4, '#2a7299', 2, 1.1),
                                      (50, 3, '#174c6d', 2, 2.2)]:
        pts = ['%d,%.1f' % (x, base + amp * math.sin(2 * math.pi * x / 64 + phase))
               for x in range(0, 65, 2)]
        out.append("<polyline points='%s' fill='none' stroke='%s' stroke-width='%d' opacity='.85'/>"
                   % (' '.join(pts), col, sw))
    for x, y in [(6, 12), (22, 30), (41, 48), (57, 18)]:
        out.append("<rect x='%d' y='%d' width='3' height='1' fill='#3c86ab' opacity='.55'/>" % (x, y))
    return out


def bridge_h_svg():
    out = water_bg()
    out.append("<rect x='0' y='20' width='64' height='2' fill='#241608'/>")
    out.append("<rect x='0' y='22' width='64' height='1' fill='#8a6a3a'/>")
    for i, x in enumerate(range(0, 64, 5)):
        out.append("<rect x='%d' y='23' width='4' height='18' fill='%s'/>"
                   % (x, '#6b5027' if i % 2 else '#7a5a30'))
        out.append("<rect x='%d' y='23' width='4' height='1' fill='#a98a50'/>" % x)
        out.append("<rect x='%d' y='23' width='1' height='18' fill='#3a2814'/>" % (x + 4))
    out.append("<rect x='0' y='41' width='64' height='1' fill='#8a6a3a'/>")
    out.append("<rect x='0' y='42' width='64' height='2' fill='#241608'/>")
    for x in (8, 32, 56):
        out.append("<rect x='%d' y='44' width='2' height='5' fill='#241608'/>" % x)
        out.append("<rect x='%d' y='44' width='2' height='1' fill='#4a3719'/>" % x)
    return uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" '
               'preserveAspectRatio="none">' + ''.join(out) + '</svg>')


def bridge_v_svg():
    out = water_bg()
    out.append("<rect x='20' y='0' width='2' height='64' fill='#241608'/>")
    out.append("<rect x='22' y='0' width='1' height='64' fill='#8a6a3a'/>")
    for i, y in enumerate(range(0, 64, 5)):
        out.append("<rect x='23' y='%d' width='18' height='4' fill='%s'/>"
                   % (y, '#6b5027' if i % 2 else '#7a5a30'))
        out.append("<rect x='23' y='%d' width='1' height='4' fill='#a98a50'/>" % y)
        out.append("<rect x='23' y='%d' width='18' height='1' fill='#3a2814'/>" % (y + 4))
    out.append("<rect x='41' y='0' width='1' height='64' fill='#8a6a3a'/>")
    out.append("<rect x='42' y='0' width='2' height='64' fill='#241608'/>")
    for y in (8, 32, 56):
        out.append("<rect x='44' y='%d' width='5' height='2' fill='#241608'/>" % y)
        out.append("<rect x='44' y='%d' width='1' height='2' fill='#4a3719'/>" % y)
    return uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" '
               'preserveAspectRatio="none">' + ''.join(out) + '</svg>')


def dock_svg(v):
    out = water_bg()
    L = [34, 38, 42][v]
    bx = [44, 46, 48][v]
    out.append("<rect x='0' y='26' width='%d' height='17' fill='#4a3719'/>" % L)
    for i, y in enumerate(range(26, 43, 3)):
        out.append("<rect x='0' y='%d' width='%d' height='2' fill='%s'/>"
                   % (y, L, '#6b5027' if i % 2 else '#7a5a30'))
        out.append("<rect x='0' y='%d' width='%d' height='1' fill='#3a2814'/>" % (y + 2, L))
    out.append("<rect x='0' y='26' width='%d' height='1' fill='#a98a50'/>" % L)
    out.append("<rect x='%d' y='26' width='2' height='17' fill='#241608'/>" % L)
    for y in (24, 43):
        out.append("<rect x='%d' y='%d' width='2' height='3' fill='#241608'/>" % (L - 2, y))
        out.append("<rect x='%d' y='%d' width='2' height='1' fill='#a98a50'/>" % (L - 2, y))
    out.append("<line x1='%d' y1='32' x2='%d' y2='33' stroke='#a98a50' stroke-width='1'/>" % (L + 2, bx))
    out.append("<polygon points='%d,30 %d,30 %d,34 %d,38 %d,38 %d,34' fill='#6b5027'/>"
               % (bx, bx + 13, bx + 16, bx + 13, bx, bx - 2))
    out.append("<polygon points='%d,32 %d,32 %d,34 %d,36 %d,36 %d,34' fill='#241608'/>"
               % (bx + 1, bx + 12, bx + 14, bx + 12, bx + 1, bx))
    out.append("<rect x='%d' y='30' width='13' height='1' fill='#a98a50'/>" % bx)
    return uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" '
               'preserveAspectRatio="none">' + ''.join(out) + '</svg>')


def sel(art):
    return ('html[data-qm-tile-art-style="dark"] #mapGrid .tile[data-qm-art="%s"],\n'
            'html[data-qm-tile-art-style="dark"][data-qm-square] #mapGrid .tile[data-qm-art="%s"],\n'
            'html[data-qm-tile-art-style="dark"] .qm-art-board .tile[data-qm-art="%s"]'
            % (art, art, art))


def dark_block():
    ext = ['/* ===== QM_BRIDGE_DARK_BEGIN ===== */',
           '/* 第 10 批：桥=原渡口过江木桥（横/竖），渡口=新机制木栈码头。 */']
    for bd, fn in [('h', bridge_h_svg), ('v', bridge_v_svg)]:
        ext.append(sel('bridge') + '[data-qm-bdir="%s"]{\n'
                   '  background-image:url("%s")!important;\n'
                   '  background-size:100%% 100%%!important;\n'
                   '  background-position:center!important;\n'
                   '  border-color:#5c3a1c!important;\n}' % (bd, fn()))
    for v in range(3):
        ext.append(sel('dock') + '[data-qm-var="%d"]{\n'
                   '  background-image:url("%s")!important;\n'
                   '  background-size:100%% 100%%!important;\n'
                   '  background-position:center!important;\n'
                   '  border-color:#1c4a68!important;\n}' % (v, dock_svg(v)))
    ext.append('/* ===== QM_BRIDGE_DARK_END ===== */')
    return '\n'.join(ext) + '\n'


def pixel_block():
    s = ('html[data-qm-tile-art-style="pixel_a"] #mapGrid .tile[data-qm-art="%s"],\n'
         'html[data-qm-tile-art-style="pixel_a"][data-qm-square] #mapGrid .tile[data-qm-art="%s"],\n'
         'html[data-qm-tile-art-style="pixel_a"] .qm-art-board .tile[data-qm-art="%s"]')
    return ('\n/* ===== QM_BRIDGE_PIXEL_BEGIN ===== */\n'
            '/* 第 10 批：桥/渡口边框色（位图由通用 --qm-sp 规则铺 185..187）。 */\n'
            + (s % ('bridge', 'bridge', 'bridge')) + '{\n  border-color:#5c3a1c!important;\n}\n'
            + (s % ('dock', 'dock', 'dock')) + '{\n  border-color:#1c4a68!important;\n}\n'
            '/* ===== QM_BRIDGE_PIXEL_END ===== */\n')


def strip_markers(txt, begin, end):
    a = txt.find(begin)
    if a < 0:
        return txt
    b = txt.find(end, a)
    assert b >= 0
    return txt[:a] + txt[b + len(end):].lstrip('\n')


def main():
    # ── dark.css ──
    p = os.path.join(SK, 'dark.css')
    t = open(p, encoding='utf-8').read()
    t = strip_markers(t, '/* ===== QM_BRIDGE_DARK_BEGIN ===== */',
                      '/* ===== QM_BRIDGE_DARK_END ===== */\n')
    t = t.rstrip('\n') + '\n' + dark_block()
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    # ── pixel_a.css ──
    p = os.path.join(SK, 'pixel_a.css')
    t = open(p, encoding='utf-8').read()
    t = strip_markers(t, '/* ===== QM_BRIDGE_PIXEL_BEGIN ===== */',
                      '/* ===== QM_BRIDGE_PIXEL_END ===== */\n')
    assert t.count('background-size:11840px 64px!important;') <= 1
    t = t.replace('background-size:11840px 64px!important;',
                  'background-size:12032px 64px!important;')
    t = t.rstrip('\n') + '\n' + pixel_block()
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    shutil.copyfile(p, os.path.join(PA, 'qm_tile_art_pixel_a.css'))
    # ── A 档独立运行时 ──
    p = os.path.join(PA, 'qm_tile_art_pixel_a.js')
    t = open(p, encoding='utf-8').read()
    t = t.replace('"溪流分支", "渡口", "大瀑布·深处"', '"溪流分支", "大瀑布·深处"')
    t = t.replace('"深潭·苦贝·深处", "寒潭深处", "溪流分支·深处"',
                  '"深潭·苦贝·深处", "寒潭·深处", "溪流分支·深处"')
    if 'BRIDGE_NAME' not in t:
        t = t.replace("  var CAVE_NAME = new Set(['花酒传承']);",
                      "  var CAVE_NAME = new Set(['花酒传承']);\n"
                      "  /* 第 10 批：桥=原渡口木桥（横/竖 185/186），渡口=木栈码头 187。 */\n"
                      "  var BRIDGE_NAME = new Set(['桥']);\n"
                      "  var DOCK_NAME = new Set(['渡口']);\n"
                      "  function bridgeDir(p){\n"
                      "    var W=window.E&&window.E.WORLD; if(!W||!W.grid)return 'v';\n"
                      "    var g=W.grid, RN=W.RIVER_NAMES||[];      /* RIVER_NAMES 在引擎里是数组，不是 Set */\n"
                      "    function nb(r,c){var row=g[r];return row?row[c]:'';}\n"
                      "    function isB(r,c){return nb(r,c)==='桥';}\n"
                      "    function isW(r,c){var t=nb(r,c);return t==='桥'||RN.indexOf(t)>=0;}\n"
                      "    if(isB(p.r,p.c-1)||isB(p.r,p.c+1))return 'h';   /* 左右接桥 → 桥走东西(横) */\n"
                      "    if(isB(p.r-1,p.c)||isB(p.r+1,p.c))return 'v';   /* 上下接桥 → 桥走南北(竖) */\n"
                      "    /* 单格桥：看水在哪边——左右是水=江横穿→桥南北向(竖)；上下是水=江纵穿→桥东西向(横) */\n"
                      "    var lr=isW(p.r,p.c-1)&&isW(p.r,p.c+1), ud=isW(p.r-1,p.c)&&isW(p.r+1,p.c);\n"
                      "    if(lr&&!ud)return 'v';\n"
                      "    if(ud&&!lr)return 'h';\n"
                      "    return (!isW(p.r-1,p.c)||!isW(p.r+1,p.c))?'v':'h';\n"
                      "  }")
        t = t.replace("      if(name==='石墙') return 72+v;         /* 山洞 69..71 */",
                      "      if(name==='石墙') return 72+v;         /* 山洞 69..71 */\n"
                      "    if(BRIDGE_NAME.has(name)) return bridgeDir(p)==='h'?185:186;\n"
                      "    if(DOCK_NAME.has(name)) return 187;")
        t = t.replace("    else if(n==='石墙')art='stone_wall';",
                      "    else if(n==='石墙')art='stone_wall';\n"
                      "    else if(BRIDGE_NAME.has(n))art='bridge';\n"
                      "    else if(DOCK_NAME.has(n))art='dock';")
        t = t.replace('"花酒传承|-|0": 69, "花酒传承|-|1": 70, "花酒传承|-|2": 71};',
                      '"花酒传承|-|0": 69, "花酒传承|-|1": 70, "花酒传承|-|2": 71, '
                      '"桥|横": 185, "桥|竖": 186, "渡口": 187};')
        t = t.replace('sheetW:4608,', 'sheetW:12032,').replace('count:72,', 'count:188,')
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('dark.css / pixel_a.css / pixel_a 源 css / A 档 js 已同步第 10 批')


if __name__ == '__main__':
    main()
