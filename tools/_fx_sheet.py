# -*- coding: utf-8 -*-
"""把第 3~4 批特效截图拼成一张联系表（3 列），方便一眼验收。"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(ROOT, "_fx_shots")

ITEMS = [
    ("f3_burn.png",    "焚身蛊 · 状态/灼烧"),
    ("f3_poison.png",  "虎毒蛊 · 状态/中毒"),
    ("f3_frost.png",   "霜息蛊 · 状态/冻伤"),
    ("f3_bind.png",    "麻木蛊 · 状态/定身"),
    ("f3_summon3.png", "草傀蛊 · 召唤/魂柱"),
    ("f3_tame.png",    "驭兽蛊 · 驭兽/锁链"),
    ("f3_cleanse.png", "净水蛊 · 净化/扫光"),
    ("f3_scan.png",    "蛇信蛊 · 侦测/扫线"),
    ("f4_arrow.png",   "水箭蛊 · 攻击/蓝箭矢"),
]

SECOND = [
    ("f1_ball.png",    "爆蛋蛊 · 火道/火球"),
    ("f1_strike.png",  "炸雷蛊 · 雷道/雷柱砸落"),
    ("f1_serpent.png", "水龙蛊 · 水道/蛇形飞射"),
    ("f2_wind2.png",   "清风轮蛊 · 风道/椭圆风环"),
    ("f2_iceSh.png",   "雪女蛊 · 冰道/冰晶绕身"),
    ("f2_fireSh.png",  "炎胄蛊 · 火道/火边护体"),
]

CELL_W, CELL_H, PAD, LABEL_H = 350, 260, 10, 26


def build(items, out_name):
    rows = (len(items) + COLS - 1) // COLS
    W = COLS * CELL_W + (COLS + 1) * PAD
    H = rows * (CELL_H + LABEL_H) + (rows + 1) * PAD
    sheet = Image.new("RGB", (W, H), (14, 16, 18))
    draw = ImageDraw.Draw(sheet)
    for idx, (name, label) in enumerate(items):
        p = os.path.join(SHOT, name)
        if not os.path.exists(p):
            continue
        im = Image.open(p).convert("RGB").resize((CELL_W, CELL_H), Image.LANCZOS)
        c = idx % COLS
        r = idx // COLS
        x = PAD + c * (CELL_W + PAD)
        y = PAD + r * (CELL_H + LABEL_H + PAD)
        sheet.paste(im, (x, y))
        if font:
            draw.text((x + 2, y + CELL_H + 4), label, font=font, fill=(200, 208, 216))
    out = os.path.join(SHOT, out_name)
    sheet.save(out, "PNG")
    print("写入", out, sheet.size, os.path.getsize(out), "字节")


COLS = 3
font = None
for path in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"):
    if os.path.exists(path):
        try:
            font = ImageFont.truetype(path, 15)
            break
        except Exception:
            pass

build(ITEMS, "f3_总览.png")
build(SECOND, "fx_总览2.png")