# -*- coding: utf-8 -*-
"""新旧青茅山对比图"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

COL = {
 '草地': (166, 190, 130), '竹林': (108, 150, 96), '竹林深处': (62, 102, 64),
 '山岩': (146, 144, 138), '寨墙': (128, 88, 62), '路': (206, 188, 138),
 '寨门': (198, 72, 56), '黄龙江': (76, 132, 196), '赤龙江': (196, 108, 82),
 '碧龙江': (86, 172, 158), '渡口': (222, 196, 96), '浅滩': (216, 202, 166),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

def load(p):
    m = json.loads(Path(p).read_text(encoding='utf-8'))
    return m, m['grid']

def render(m, g, R0, R1, C0, C1, S, title, sub):
    core = m['meta']['青茅山核心区']
    cr0, cc0 = core['中心']['r'], core['中心']['c']
    rx, ry = core['半径']['rx'], core['半径']['ry']
    W, H = (C1-C0)*S, (R1-R0)*S
    img = Image.new('RGB', (W, H+92), (24, 22, 20))
    px = img.load()
    places = m['PLACES']
    for r in range(R0, R1):
        for c in range(C0, C1):
            t = g[r][c]
            if t in COL: col = COL[t]
            elif t == '青茅山': col = (206, 218, 158)
            elif t in places: col = (162, 130, 206) if (places[t].get('rx') or 9) >= 5 else (232, 168, 96)
            else: col = (150, 150, 150)
            for y in range((r-R0)*S+92, (r-R0)*S+92+S):
                for x in range((c-C0)*S, (c-C0)*S+S):
                    px[x, y] = col
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(721):
        a = i/720*2*math.pi
        pts.append(((cc0+ry*math.cos(a)-C0)*S, (cr0+rx*math.sin(a)-R0)*S+92))
    d.line(pts, fill=(250, 220, 70), width=2)
    reg = m['REGIONS']
    for k, v in reg.items():
        d.rectangle([(v['c0']-C0)*S, (v['r0']-R0)*S+92,
                     (v['c0']+v['w']-C0)*S-1, (v['r0']+v['h']-R0)*S+92-1], outline=(255,255,255), width=2)
    for a in m['meta']['地点区域统计']:
        r, c = a['中心']['r'], a['中心']['c']
        if not (R0 <= r < R1 and C0 <= c < C1): continue
        x, y = (c-C0)*S, (r-R0)*S+92
        if a['半径']['rx'] >= 5:
            d.text((x-10, y-7), a['名称'], font=F(13), fill=(255, 240, 200),
                   stroke_width=2, stroke_fill=(18, 16, 14))
    for k, v in reg.items():
        x = (v['c0']+v['w']/2-C0)*S; y = (v['r0']+v['h']/2-R0)*S+92
        d.text((x-20, y+2), k, font=F(14), fill=(255, 255, 255), stroke_width=3, stroke_fill=(18,16,14))
    d.text((16, 12), title, font=F(26), fill=(255, 226, 140))
    d.text((16, 52), sub, font=F(15), fill=(200, 196, 188))
    return img

old_m, old_g = load(r'E:\安卓工程\大地图_备份_20261215.json')
new_m, new_g = load(r'E:\安卓工程\大地图.json')

S = 8
a = render(old_m, old_g, 50, 140, 52, 152, S, '现状', '江从山中间穿过：24 个子地点有 13 个被切到对岸')
b = render(new_m, new_g, 26, 116, 74, 198, S, '重排后', '山是完整一块：黄龙江贴西侧山脚、碧龙江贴南侧山脚')

W = a.width + b.width + 24
H = max(a.height, b.height) + 60
img = Image.new('RGB', (W, H), (16, 15, 14))
img.paste(a, (0, 56)); img.paste(b, (a.width+24, 56))
d = ImageDraw.Draw(img)
d.text((16, 14), '青茅山布局重排 · 已写入工程（未发版，可回滚）', font=F(30), fill=(255, 232, 160))
img.save(r'E:\压测\hotfix2\青茅山_新旧对比.png')
print('对比图', img.size)