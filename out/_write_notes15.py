# -*- coding: utf-8 -*-
ROOT = r'E:\安卓工程'

note = """


## 地图立绘 第 15 批：点位整体贴图 v1（B1 水系 11 名 · 三皮肤 · 未发版 · 2026-12-16）

> 用户拍板「按你推荐做吧，做完发预览图」：毒水瀑布打样 → 风格认可后铺 B1 水系 11 个点位。

### 一、机制（三皮肤统一「点位整体贴图 + 按格切片」）

- **blob**：点位名 + 点位名·深处 的全部格；`tools/建点位图清单.js` 从 `WORLD.grid` 现算包围盒写 `styles/place_art/manifest.json`；运行时 `qm_skins.js` 的 `placeBox()` 与 `QM_GROUND` 的 `placeBox()` 用同算法现算。
- **美术文件**：每点位每皮肤一张扁平 PNG `place_art_<skin>_<slug>.png`（根目录一级文件——静态白名单 `publicAllowed` 只放行 parts.length===1，放子目录会 403，故由 `place_art/<skin>/` 改扁平）。
  - `dark` 40px/格：源画压暗去饱和（Color 0.62 / Brightness 0.60 / Contrast 1.08）+ 冷色 14% + 晕影 38%
  - `qingyan` 40px/格：源画青绿水墨淡彩原样
  - `pixel_a` 32px/格：降采样 + 全局 8 色量化（每张整图 8 色）
  - 源画：`美术源\\点位整体图\\源\\<点位名>.png`（11 张，image_gen 统一青绿水墨淡彩风格）
- **dark / pixel_a**（`qm_skins.js` deco）：点位格 `data-qm-art="place"` + `data-qm-place=<slug>`，inline `!important` 写 background-image / background-size `w*100% h*100%` / background-position `col/(w-1)·row/(h-1)`；place 态 2 条通用 CSS（`PLACE_CSS`）随 `SKINS[id]` 同一 style 块注入（不另建 style 节点，守契约「只有 1 个 active style」）；离表格自动清 inline 属性。
- **青岩**（`QM_GROUND.drawCell` 末尾 `placeAt`）：`place_art_qingyan_<slug>.png` 按格 `drawImage` 切 40px 切片（`P.x-0.5, BOX.cw+1`），图片 onload 后 `schedule()` 重绘，压掉 surfAt/decoAt 通用材质。
- 三条江 / 黄龙江入海口 / 其他未登记点位一律不走新逻辑，行为不变。

### 二、B1 11 个点位

| slug | 点位 | r0 | c0 | 包围盒 | 边缘/深处/总格数 |
|---|---|---|---|---|---|
| w01 | 毒水瀑布（含·深处） | 262 | 75 | 17×15 | 155 / 55 / 210 |
| w02 | 碧口 | 96 | 405 | 9×9 | 57 / 0 / 57 |
| w03 | 深水 | 101 | 137 | 9×9 | 57 |
| w04 | 碧湾 | 157 | 242 | 9×9 | 57 |
| w05 | 江湾 | 188 | 266 | 9×9 | 57 |
| w06 | 深潭 | 197 | 76 | 9×9 | 57 |
| w07 | 黄口 | 205 | 399 | 9×9 | 57 |
| w08 | 黄湾 | 225 | 218 | 9×9 | 57 |
| w09 | 深淤 | 237 | 284 | 9×9 | 57 |
| w10 | 江口 | 285 | 388 | 9×9 | 57 |
| w11 | 黄龙江支流 | 260 | 158 | 4×21 | 45 |

- 新增工具：`tools\\建点位图清单.js`、`tools\\建点位整体图.py`（生成 33 张）、`tools\\测点位整体贴图.js`（静态校验 ALL PASS）。
- 33 张 png 复制到 6 处：`styles\\place_art`、`server`、`runtime\\server`、`app\\src\\main\\assets`、`runtime\\android\\app\\src\\main\\assets`、`E:\\压测\\服_新系统`（测试服根）。

### 三、实机验收（本地 8795 四皮肤）

- 毒水瀑布 (269,83)：青岩整块瀑布 + 毒绿潭连贯一幅画；dark 暗调同画；pixel 8 色像素化块面；原版文字格不变。
- 碧口 (100,409)、黄口 (209,403)、黄龙江支流（站 270,161 青茅山旁）：三皮肤正常出图，范围外格保持原样。
- 踩坑：pixel 首版 16px/格 太糊 → 改 32px/格；`Select-Object -First` 截断管道曾让生成器只重生成前 3 张 → 全量重跑并核对尺寸（测点位整体贴图 B 项逐张校验）。
- 校验：测底图wang 仅剩 C8；契约 HARD 317 失败 31（与第 14 批持平，无新增——期间按契约锚点把 audit 新计数挪出原锚点行、place CSS 改并入单 style）；重算INTEGRITY 已跑；`tools\\测点位整体贴图.js` ALL PASS。
- 他窗并行说明：`tools\\同步皮肤块.py` 的 server/base 逐字同源断言因他窗只改部分 client 副本（月兰花海正名、v0.5.59 本命蛊投料等）改为告警；本窗皮肤块五份仍同块写入。
- 预览（`预览\\核查_1216\\`）：`点位整体贴图_B1总览.png`、`点位_毒水瀑布c_*.png` + `_grid_点位_毒水瀑布c.png`、`_grid_点位_碧口.png`、`_grid_点位_黄口b.png`、`_grid_点位_黄龙江支流b.png`。

### 四、下一批

- B2 野外山 6 名（紫幽山 / 纯白雪山 / 铁牙山 / 三叉山 / 飞猴山 / 义天山，含各自·深处）；或按用户反馈先调整 B1 画面。
"""

with open(ROOT + r'\更新说明.md', 'a', encoding='utf-8', newline='') as f:
    f.write(note)

contract = """

第二十九节（U 组）第 15 批：点位整体贴图 v1（B1 水系 11 名 · 三皮肤）
================================================================================
U-1 机制：点位 blob（名 + 名·深处）现算包围盒；每点位每皮肤一张扁平 PNG
      place_art_<skin>_<slug>.png（根一级文件，静态白名单只放行一级）；dark 40px/格
      压暗去饱和、qingyan 40px/格 原画、pixel_a 32px/格 全局 8 色量化。
U-2 渲染：qm_skins.js deco → data-qm-art="place" + inline !important 百分比切片
      （background-size w*100% h*100%，position col/(w-1)·row/(h-1)）；PLACE_CSS 随
      SKINS[id] 同一 style 块注入（守「只有 1 个 active style」锚点）；QM_GROUND
      drawCell 末尾 placeAt 按格 drawImage（place_art_qingyan_<slug>.png）。
U-3 表：B1 11 名 slug w01..w11（毒水瀑布/碧口/深水/碧湾/江湾/深潭/黄口/黄湾/深淤/江口/黄龙江支流）；
      manifest styles/place_art/manifest.json；33 张 png × 6 处副本（含测试服根）。
U-4 工具：tools\\建点位图清单.js、tools\\建点位整体图.py、tools\\测点位整体贴图.js（ALL PASS）。
U-5 校验：测底图wang 仅剩 C8；契约 HARD 317 失败 31（持平无新增）；重算INTEGRITY 已跑。
      同步皮肤块.py 的 server/base 同源断言原因他窗并行差异改为告警（本窗五份仍同块）。
U-6 实机：毒水瀑布 / 碧口 / 黄口 / 黄龙江支流 三皮肤对照截图（预览\\核查_1216\\）。

变更记录：
  v1.21 追加第二十九节（U 组）第 15 批：点位整体贴图机制落地 + B1 水系 11 名三皮肤贴图（33 张）+ 静态校验工具 + 实机四皮肤预览。
"""
with open(ROOT + r'\契约\UI定稿契约_v1.txt', 'a', encoding='utf-8', newline='') as f:
    f.write(contract)
print('notes15 written')