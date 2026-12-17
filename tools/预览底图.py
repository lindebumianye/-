# -*- coding: utf-8 -*-
"""预览底图 v2（第 8 批）：按客户端同一套图层顺序渲染真实地图窗口。
输入 _tmp_win.json（node tools\\导出底图窗口.js 产出）；输出 预览_<类别>.png。
图层顺序：草 pattern → 地表材质 → 边缘羽化（黑 alpha 0.55）→ 墙 Wang → 路 Wang / 渡口木桥。
先用：node tools\\导出底图窗口.js 8 ；再：py -3 -X utf8 tools\\预览底图.py
"""
import json
import os

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CELL_W, CELL_H, COLS = 128, 68, 4
PAT_CELL = 64
OUT = (34, 18)                 # 预览每格像素（≈1.9:1）
EDGE_ALPHA = 0.55


def load(name):
    return Image.open(os.path.join(ROOT, name)).convert("RGBA")


def surf_mask(cells, i, j, s):
    m = 0
    for bit, (di, dj) in ((1, (-1, 0)), (2, (0, 1)), (4, (1, 0)), (8, (0, -1))):
        ii, jj = i + di, j + dj
        if 0 <= ii < len(cells) and 0 <= jj < len(cells[0]):
            if cells[ii][jj]["s"] == s:
                m |= bit
        else:
            m |= bit          # 视口外按同类处理，避免边缘出现假羽化
    return m


def road_mask(cells, i, j):
    m = 0
    for bit, (di, dj) in ((1, (-1, 0)), (2, (0, 1)), (4, (1, 0)), (8, (0, -1))):
        ii, jj = i + di, j + dj
        if 0 <= ii < len(cells) and 0 <= jj < len(cells[0]):
            if cells[ii][jj]["g"] == 1:
                m |= bit
    return m


def wall_mask(cells, i, j):
    m = 0
    for bit, (di, dj) in ((1, (-1, 0)), (2, (0, 1)), (4, (1, 0)), (8, (0, -1))):
        ii, jj = i + di, j + dj
        if 0 <= ii < len(cells) and 0 <= jj < len(cells[0]):
            if cells[ii][jj]["s"] == 8:
                m |= bit
    return m


def render(win, atlas_road, atlas_wall, atlas_edge, strip, grass):
    cells = win["cells"]
    rows, cols = len(cells), len(cells[0])
    W, H = cols * OUT[0], rows * OUT[1]

    # 1) 草 pattern 整屏
    canvas = Image.new("RGBA", (W, H))
    for y in range(0, H, grass.size[1]):
        for x in range(0, W, grass.size[0]):
            canvas.paste(grass, (x, y))

    def cell_px(j, i):
        return j * OUT[0], i * OUT[1]

    # 2) 地表材质（草跳过、墙交给墙层）
    for i in range(rows):
        for j in range(cols):
            s = cells[i][j]["s"]
            if s <= 0 or s == 8:
                continue
            mat = strip.crop((s * PAT_CELL, 0, (s + 1) * PAT_CELL, PAT_CELL)).resize(OUT, Image.LANCZOS)
            canvas.paste(mat, cell_px(j, i))

    # 3) 边缘羽化
    for i in range(rows):
        for j in range(cols):
            s = cells[i][j]["s"]
            if s <= 0 or s == 8:
                continue
            m = surf_mask(cells, i, j, s)
            e = atlas_edge.crop(((m % 4) * PAT_CELL, (m // 4) * PAT_CELL,
                                 (m % 4 + 1) * PAT_CELL, (m // 4 + 1) * PAT_CELL)).resize(OUT, Image.LANCZOS)
            alpha = e.split()[3].point(lambda v: int(v * EDGE_ALPHA))
            black = Image.new("RGBA", OUT, (0, 0, 0, 255))
            black.putalpha(alpha)
            canvas.alpha_composite(black, cell_px(j, i))

    # 4) 墙
    for i in range(rows):
        for j in range(cols):
            if cells[i][j]["s"] != 8:
                continue
            m = wall_mask(cells, i, j)
            tile = atlas_wall.crop(((m % 4) * CELL_W, (m // 4) * CELL_H,
                                    (m % 4 + 1) * CELL_W, (m // 4 + 1) * CELL_H)).resize(OUT, Image.LANCZOS)
            canvas.alpha_composite(tile, cell_px(j, i))

    # 5) 路 / 渡口木桥
    for i in range(rows):
        for j in range(cols):
            nm = cells[i][j]["n"]
            if nm == "渡口":
                m = road_mask(cells, i, j)
                bi = 16 if (m & 2 or m & 8) else 17
            elif cells[i][j]["g"] == 1:
                bi = road_mask(cells, i, j)
            else:
                continue
            tile = atlas_road.crop(((bi % COLS) * CELL_W, (bi // COLS) * CELL_H,
                                    (bi % COLS + 1) * CELL_W, (bi // COLS + 1) * CELL_H)).resize(OUT, Image.LANCZOS)
            canvas.alpha_composite(tile, cell_px(j, i))
    return canvas.convert("RGB")


def main():
    with open(os.path.join(ROOT, "_tmp_win.json"), encoding="utf-8") as f:
        doc = json.load(f)
    road, wall, edge = load("road_wang16.png"), load("wall_wang16.png"), load("edge_wang16.png")
    strip, grass = load("pat_terrain.png"), load("grass_tile.png")

    made = []
    for name, win in doc["windows"].items():
        if not win:
            print(name, "本轮地图里没有落点，跳过")
            continue
        img = render(win, road, wall, edge, strip, grass)
        p = os.path.join(ROOT, "预览_%s.png" % name)
        img.save(p)
        made.append((name, img.size))
    print("预览已生成：" + " / ".join("%s %s" % (n, s) for n, s in made))


if __name__ == "__main__":
    main()