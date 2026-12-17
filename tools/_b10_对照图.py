# -*- coding: utf-8 -*-
"""生成 预览/_b10_对照.html：三皮肤 × 桥横/桥竖/渡口 对照表（不依赖游戏登录）。"""
import os, re, base64
WB = r'E:\安卓工程'
dark = open(os.path.join(WB, 'styles', 'skins', 'dark.css'), encoding='utf-8').read()
seg = dark[dark.find('QM_BRIDGE_DARK_BEGIN'):dark.find('QM_BRIDGE_DARK_END')]
svgs = re.findall(r'url\("data:image/svg\+xml;base64,([^"]+)"\)', seg)
assert len(svgs) == 5, len(svgs)  # 桥横 桥竖 渡口 渡口h 渡口v
dec = [base64.b64decode(s).decode('utf-8') for s in svgs]

def tile_svg(s):
    return '<div class="t">%s</div>' % s

rows = []
# 桥横
rows.append(('桥 · 横',
             '<div class="t orig" style="background-position:0px -544px"></div>',
             tile_svg(dec[0]),
             '<div class="t"><img src="_b10_185.png"></div>'))
# 桥竖
rows.append(('桥 · 竖',
             '<div class="t orig" style="background-position:-256px -544px"></div>',
             tile_svg(dec[1]),
             '<div class="t"><img src="_b10_186.png"></div>'))
# 渡口
rows.append(('渡口 · 码头',
             '<div class="t grass"></div>',
             tile_svg(dec[2]),
             '<div class="t"><img src="_b10_187.png"></div>'))

html = ['<!doctype html><meta charset="utf-8"><style>',
        'body{background:#101418;color:#dfe6ec;font:14px/1.5 sans-serif;margin:24px}',
        'table{border-collapse:collapse}td,th{border:1px solid #2a343c;padding:10px 14px;text-align:center}',
        '.t{width:128px;height:128px;image-rendering:pixelated;position:relative;overflow:hidden}',
        '.t svg{width:128px;height:128px;display:block}',
        '.t img{width:128px;height:128px;image-rendering:pixelated;display:block}',
        '.orig{background:url("../road_wang16.png");background-size:1024px 680px;image-rendering:pixelated}',
        '.grass{background:#3f6b35}',
        'th{color:#9fb2c0}</style>',
        '<h3>第 10 批 · 桥 / 渡口 三皮肤对照（64 格放大 2×）</h3>',
        '<table><tr><th>格</th><th>原版</th><th>dark 暗黑厚涂</th><th>pixel_a 像素</th></tr>']
for name, o, d, p in rows:
    html.append('<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (name, o, d, p))
html.append('</table><p>原版·桥=road_wang16 的 16/17 木桥；原版·渡口=草地（新机制码头贴图仅皮肤层）。<br>渡口朝向变体（h/v）见 dark.css QM_BRIDGE_DARK 块。</p>')
open(os.path.join(WB, '预览', '_b10_对照.html'), 'w', encoding='utf-8', newline='\n').write('\n'.join(html))
print('ok')
