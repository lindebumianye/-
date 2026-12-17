# -*- coding: utf-8 -*-
"""方案2落地效果：左基线 / 右新图"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

old = json.loads(Path(r'E:\安卓工程\大地图_备份_20261215.json').read_text(encoding='utf-8'))
new = json.loads(Path(r'E:\安卓工程\大地图.json').read_text(encoding='utf-8'))

COL = {
 '草地': (168, 186, 132), '竹林': (110, 148, 96), '竹林深处': (66, 102, 66),
 '山岩': (148, 146, 140), '寨墙': (132, 92, 64), '路': (208, 190, 142),
 '寨门': (200, 74, 56), '渡口': (226, 200, 98), '浅滩': (218, 204, 168),
 '黄龙江': (72, 130, 198), '赤龙江': (198, 110, 84), '碧龙江': (86, 174, 160),
}
FONT = r'C:\Windows\Fonts\msyh.ttc'
def F(sz): return ImageFont.truetype(FONT, sz)

R0, R1 = 20, 172
C0, C1 = 20, 216
S = 7
W, H = (C1-C0)*S, (R1-R0)*S
HDR = 100

def color_of(m, r, c):
    t = m['grid'][r][c]
    if t in COL: return COL[t]
    if t == '青茅山': return (206, 216, 158)
    reg = m['PLACE_AREAS'].get(t)
    if reg:
        return (232, 168, 96) if reg.get('rx', 99) < 5.5 else (178, 152, 216)
    return (152, 150, 146)

def panel(m, title, sub, note, yin=True):
    img = Image.new('RGB', (W, H+HDR), (20, 19, 17))
    px = img.load()
    for r in range(R0, R1):
        base = (r-R0)*S + HDR
        for c in range(C0, C1):
            col = color_of(m, r, c)
            x0 = (c-C0)*S
            for y in range(base, base+S):
                for x in range(x0, x0+S):
                    px[x, y] = col
    d = ImageDraw.Draw(img)
    core = m['meta']['青茅山核心区']
    cr0, cc0 = core['中心']['r'], core['中心']['c']
    rx, ry = core['半径']['rx'], core['半径']['ry']
    d.ellipse([(cc0-ry-C0)*S, (cr0-rx-R0)*S+HDR, (cc0+ry-C0)*S, (cr0+rx-R0)*S+HDR],
              outline=(250, 214, 60), width=3)
    # 三寨出生点
    for k in ('熊家寨', '古月寨', '白家寨'):
        v = m['REGIONS'][k]
        b = v['birth']
        x, y = (b['c']-C0)*S, (b['r']-R0)*S+HDR
        d.ellipse([x-5, y-5, x+5, y+5], fill=(255, 255, 255), outline=(210, 40, 40), width=2)
        d.text((x+9, y-8), k, font=F(14), fill=(255, 255, 255),
               stroke_width=3, stroke_fill=(18, 16, 14))
    d.text((16, 12), title, font=F(26), fill=(255, 228, 150))
    d.text((16, 50), sub, font=F(15), fill=(200, 196, 188))
    d.text((16, H+HDR-30), note, font=F(15), fill=(255, 236, 170))
    return img

core_river_old, core_river_new = 0, 0
for tag, m in (('old', old), ('new', new)):
    c = m['meta']['青茅山核心区']
    cr0, cc0 = c['中心']['r'], c['中心']['c']
    rx, ry = c['半径']['rx'], c['半径']['ry']
    n = 0
    for r in range(max(0, cr0-rx), min(len(m['grid']), cr0+rx+1)):
        for cc in range(max(0, cc0-ry), min(len(m['grid'][0]), cc0+ry+1)):
            if ((r-cr0)/rx)**2 + ((cc-cc0)/ry)**2 <= 1 and m['grid'][r][cc] in ('黄龙江', '赤龙江', '碧龙江'):
                n += 1
    if tag == 'old': core_river_old = n
    else: core_river_new = n

left = panel(old, '改动前', f'黄龙江从青茅山正中穿过，山体被劈成两半（区内江格 {core_river_old}）',
             '三寨出生点：熊(66,100) 古(66,120) 白(86,110)')
right = panel(new, '改动后', f'黄龙江沿西麓绕行、碧龙江南移让位，核心区内江格 {core_river_new}',
              '三寨出生点、38 片大区坐标一字未动')

out = Image.new('RGB', (W*2+12, H+HDR), (10, 9, 8))
out.paste(left, (0, 0))
out.paste(right, (W+12, 0))
dst = Path(r'E:\压测\hotfix2\方案2_落地.png')
out.save(dst, quality=95)
print(dst, out.size)