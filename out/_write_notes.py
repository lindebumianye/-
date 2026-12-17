# -*- coding: utf-8 -*-
import io
p = r"E:\安卓工程\更新说明.md"
t = io.open(p, encoding="utf-8", newline="").read()
assert "第 11 批：实机核查" not in t
add = """

## 地图立绘 第 11 批：实机核查 + 桥朝向 / 底图对齐修复（未发版 · 2026-12-16）

> 接 r11「桥 / 渡口 改名适配收尾」：本地服（E:\\压测\\服_新系统，PORT=8795）+ 无头 Edge（Playwright）实机走完 注册 → 开窍×3 → 选天赋 → 进世界 → 设置面板切皮肤，逐皮肤核查 桥 / 渡口 / 商家城 / 毒水瀑布 / 紫幽山 / 铁家，并修掉第 10 批遗留与底图错位。本窗口仍只动 布局 + 地图立绘/贴图；未发版、未热更、未动 engine / server / map meta / settings。

### 一、实机发现并修复（4 个）

1. **RIVER_NAMES 当 Set 用，sweep 中断（严重）**：qm_skins.js / pixel_a js 的 `bridgeDir` 写 `W.RIVER_NAMES.has(t)`，引擎里 `RIVER_NAMES` 是数组 → `TypeError: W.RIVER_NAMES.has is not a function`，sweep 到第一个桥格就抛错，213 格中 136 格没皮肤数据（audit water 只 17、bridge 1）。改为 `RN.indexOf(t)>=0`（`styles/skins/qm_skins.js`、`styles/pixel_a/qm_tile_art_pixel_a.js`、`tools/加桥渡皮肤.py` 生成串、五份 client 的 canvas `roadAt` 同步）。
2. **桥朝向判反**：旧逻辑「左右皆江 → 横」反了；实图桥格是南北走向（竖桥 186，原版 road_wang16 的 17）。新 `bridgeDir`：左右接桥 → 横、上下接桥 → 竖；单格桥看水向（左右皆水 → 竖、上下皆水 → 横）；缺省竖。五份 client `roadAt` 同步 `bd`/`bi` 逻辑，`tools/同步皮肤块.py` 新增 `OLD_ROAD_V1 → 新` 幂等升级；`tools/测底图wang.js` D13 加「竖桥 17」「RN.indexOf」「无 RIVER_NAMES.has」三断言。
3. **像素贴图 185..187 超 8 色**：旧版 12/13/11 色 → 按 8 色板重画（水 `#06131f/#0c2740/#14405f/#1d5a7d/#2a6f92` + 木 `#4a3719/#6b5027/#8a6a3a`）；`tools/建桥渡贴图.py` 改为幂等（185 或 188 格都能重画 185..187）并逐格 assert ≤8 色；六处 png 同步，sha256 前 16 = `75a78b84f4dcf340`（取代第 10 批的 `9a777b652482caff`）。
4. **青岩底图 canvas 与 DOM 图格错位 ~25.5px**：布局层给 `#mapGrid` 写 `justify-content:center`，网格宽 1140 > 轨道总宽 17×63+16×1=1087 → 首格实际起点比 content box 左上角右移 25.5px、上移 1px（纵向 tracks 703 > 701）。QM_GROUND 的 `layout()` 原把 content box 左上角当原点，底图整层偏了大半格（实拍预览\\核查_1216\\_crop_桥_青岩.png）。修：`layout()` 直接量首个可见 `.tile` 的真实 rect 减网格内容区左上角，得 `BOX.ox/BOX.oy`；`cellRect()` 改为 `{x:j*(BOX.cw+BOX.gapX)+ox, y:i*(BOX.ch+BOX.gapY)+oy}`（不叠 BOX.x/BOX.y，测底图wang E3 仍 PASS）。五份 client 同步、INTEGRITY 重算。对齐后实拍 `桥_青岩_对齐后.png` / `_crop_桥_青岩_对齐后.png`。

### 二、四皮肤实机对照（预览\\核查_1216\\）

- 桥 (256,164)：`桥_{原版,dark,pixel,青岩}.png` + `桥_青岩_对齐后.png` —— off 基线棕金平铺；dark / pixel 竖桥 186 三连 + 下方单格竖桥全部出图；青岩对齐后木桥竖条落在 DOM 格正中。
- 渡口 (182,155 碧5 对)：`渡口_{原版,dark,pixel,青岩}.png` + `_crop_渡口.png` —— 原版基线蓝底木台；dark / pixel 出木栈码头（左伸栈台 + 系船桩）；青岩 canvas 画木台 + 「渡口」字，位置正常。
- 商家城 (245,372) / 毒水瀑布 (269,83) / 紫幽山 (126,374) / 铁家 (56,391)：`_grid_{商家城,毒水瀑布,紫幽山,铁家}.png`。
  - **结论**：这四类区域在 dark / pixel 下整屏是同一块暗底格（`spOf` 兜底 `sp=3` 暗草、`art='other'`），青岩是整屏同一张灰石砖；原版靠染色给的红心 / 蓝环层次在皮肤下完全消失。原因：这些格名是 185 名里的兜底名——势力驻地 34 名 / 3576 格、野外山 12 名 / 1260 格、水域江滩 13 名 / 779 格 = 59 名 / 5615 格（3.25%），不在任何皮肤名集里。→ 转入优化方案，本批未改。

### 三、验证

- `tools/测底图wang.js`：E3、D13、C7c、C10、G4d 等 PASS；仍红 C8 / D7 / D9b / D16 / H2b / H6 为既有红（他窗）。
- `契约/check_contract.py`：HARD 317 项，失败 **42**（修色数前 43 → 42 → 对齐后仍 42，无新增红）。剩余红为既有：地图 meta / PLACE_AREAS schema、发版版本戳 v0.5.54、settings 剥离管线、野怪 traits、养蛊 +25、pixel_a.css QM_CITY_PIXEL 旧管线（文件本身 12032 合规）等。
- 五份 client：styles/base、runtime/server、app/src/main/assets、runtime/android assets sha256 前 12 = `F15F2C8DEA4A`（同源）；server 版多 qm-new-sys 块（`A796438D4F78`，r10 已知）。
- INTEGRITY：两份 `INTEGRITY.json` 已由 `node tools\\重算INTEGRITY.js` 重算。
- 本地测试服（仅测试环境）：补拷 6 张材质 png（road_wang16 / grass_tile / pat_terrain / wall_wang16 / edge_wang16 / deco_atlas）+ client.html + qm_tiles_pixel.png 到 `E:\\压测\\服_新系统`（服务端按相对路径取图）。

### 四、下一批

优化方案已另写：`预览\\核查_1216\\地图皮肤优化方案_v1.md`（59 个兜底名在三皮肤下的归组建议，待用户拍板后动手）。
"""
if not t.endswith("\n"):
    t += "\n"
t += add
io.open(p, "w", encoding="utf-8", newline="").write(t)
print("OK 更新说明 lines:", t.count("\n"))

p2 = r"E:\安卓工程\契约\UI定稿契约_v1.txt"
c = io.open(p2, encoding="utf-8", newline="").read()
sec = """第二十五节（Q 组）第 11 批：实机核查修正 + 青岩底图对齐
================================================================================
Q-1 实机核查口径：本地服 E:\\压测\\服_新系统（PORT=8795）+ 无头 Edge 四皮肤
      （off / dark / pixel_a / qingyan）走 注册 → 开窍 → 进世界 → 切皮肤，
      点检 桥 / 渡口 / 商家城 / 毒水瀑布 / 紫幽山 / 铁家。
Q-2 修正：bridgeDir 改 RN.indexOf（引擎 RIVER_NAMES 是数组，.has 抛错致
      sweep 中断）；桥朝向重定（左右接桥=横、上下接桥=竖、单格看水向、
      缺省竖）；五份 client roadAt 同步 bd/bi，同步皮肤块.py 加
      OLD_ROAD_V1 幂等升级；测底图wang D13 增三断言。
Q-3 像素雪碧图 185..187 按 8 色板重画（≤8 色/格），六处 png 同步，
      P-2 的 sha256 前 16 由 9a777b652482caff → 75a78b84f4dcf340；
      tools/建桥渡贴图.py 幂等 + assert ≤8 色。
Q-4 QM_GROUND layout() 以首个可见 .tile 真实 rect 定 BOX.ox/BOX.oy，
      cellRect 叠 ox/oy（不叠 BOX.x/BOX.y）；修 justify-content:center
      留白（网格 1140 vs 轨道 1087）造成的 ~25.5px 横向错位与 1px 纵向偏移。
      五份 client 同源 sha256 前 12 = F15F2C8DEA4A，INTEGRITY 重算。
Q-5 结论：59 个兜底格名 / 5615 格（3.25%）在 dark/pixel 落通用暗底（sp=3）、
      青岩落同一灰石砖；原版红心 / 蓝环层次在皮肤下消失 → 列入优化方案
      （预览\\核查_1216\\地图皮肤优化方案_v1.md），本批未改。
Q-6 契约：HARD 317 / FAIL 42（与第 10 批修色数后持平，无新增红）。未发版未热更。

变更记录：
"""
assert c.count("\n变更记录：\n") == 1
c = c.replace("\n变更记录：\n", "\n" + sec, 1)
if not c.endswith("\n"):
    c += "\n"
c += "  v1.17 追加第二十五节（Q 组）第 11 批：实机四皮肤核查；修 RIVER_NAMES.has 崩溃、桥朝向判反、像素 185..187 超 8 色、青岩底图 canvas 与 DOM 格错位（BOX.ox/oy 对齐）；契约 42 红均为既有红，无新增。\n"
io.open(p2, "w", encoding="utf-8", newline="").write(c)
print("OK 契约 lines:", c.count("\n"))