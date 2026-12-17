# -*- coding: utf-8 -*-
# r14 水岸格：更新 更新说明.md 与 待办事项.md（只追加/定点更新，保留别窗内容）
import io

NOTE = r'''
## 水岸格：三大江与全部水域岸边改为水岸格（r14 · 未发版 · 2026-12-17）

- **用户口径**：把三大江和水域的岸边做成「水岸」格；仙元/先前 r13 收口要求不打包、不热更、不动线上，继续等地图立绘窗口完成后统一验收。
- **落地口径（已按此实现）**：以水域格（三大江 赤龙江/碧龙江/黄龙江 + 黄龙江支流 + 桥/渡口/浅滩 + 客户端皮肤 `WATER` 集合里的全部水景/江滩点位（含·深处）+ 城内 `三城·荷塘·01..04`）为水，在**上下左右 4 邻接**任一水格的「草地」改为「水岸」；道路、建筑、寨墙、石墙、竹林、竹林深处、山岩、青茅山、地点格等**一律保留不动**。共改 **2,864 格**（全在 REGIONS 外，城内 0 格），`草地` 145,244 → 142,380；按邻水来源：碧龙江 884 / 黄龙江 766 / 赤龙江 752 / 黄龙江入海口 48 / 江心大漩涡·尸皇芋顶天 48 / 毒水瀑布 48 / 深水 24 / 江湾 24 / 深淤 24 / 江口 24 / 地下溶洞·灵泉 24 / 碧口 23 / 黄湾 23 / 桥 22 / 渡口 22 / 碧湾 21 / 深潭 20 / 山溪瀑布 20 / 黄口 19 / 黄龙江支流 13 / 寒潭 8 / 浅滩 7。
- **生成器**：新增 `runtime/水岸格.py`（`SHORE_TILE='水岸'`、`WATER_TILE_NAMES` 与客户端 `WATER` 集合一致、`apply_water_shore(g, river_names, meta)`）；`runtime/建南疆地图.py` 在 `apply_layout_restore` **之后**调用（避免回植重算地形计数覆盖），`counts` 增加 `水岸`，输出 `大地图.json` 新增顶层 `SHORE_TILES`（2,864 个 `[r,c]`）与 `meta['水岸格']`（格数/规则/水域口径/邻水来源分布），并在 `meta['说明']` 追加一句、重算 `meta['地形计数']`。
- **引擎（根 `E:\\安卓工程\\engine.js` 为权威，已同步四份逐字节同源）**：`WORLD_SURFACE_BEGIN` 块新增 `WORLD.SHORE='水岸'`，`surfaceOf('水岸')` 返回 **0（草底）**——不能走默认分支否则会落 6 石地；`水岸` **不加入** `RIVER_NAMES`/`WADE`，`passableWorld` 默认可通行、`groundOf`=0（不铺路层）、`findPathWorld` 权重 1、不触发遭遇、`estateBuildable` 与旧草地一致（`{ok:true}`）。服务端 `server/index.js` 无需改动（通行/提示均按引擎走，未改线上）。
- **数据校验**：与改前 `大地图.json` 逐格比对 **172,800 格中仅 2,864 格由 草地→水岸（bad=0）**；`REGIONS` / `PLACES` / `PLACE_AREAS` / `PLACE_TILE_MAP` / `DEEP_TILES` / `RIVER_TILES` / `BRIDGE_TILES` / `WADE_TILES` 全部逐项相等；水面 `surfaceOf=1` 总数 7,596 不变；岸边无遗漏草地。
- **客户端（五份正式 + 测试服并行副本均已打补丁）**：
  - 两处 tile class 映射：`else if(t==='水岸')cl+='shore';`（基版 `renderMap` + 增量包装体）；
  - 格子详情 `#tbDesc`：`水岸 · 临水岸地，可行走；水面本身不可走，走桥或到两岸渡口乘船过江`；
  - `MM_FIXED` 新增 `'水岸':'#b8a06a'`（小地图/大地图共用沙色，已实拍验证江岸一圈沙边）；
  - 基础 CSS `.tile.shore{background:#2b2a20;border-color:#8a7a52;color:#e6d09a}`；主题 CSS 增加 `--qm-tile-shore-bg/line/ink` 令牌（暗色 `#2b2a20/#8a7a52/#e6d09a`，浅色 zhujian `#e2d5b0/#b39c6a/#6b5630`）；地面皮肤模式 `html[data-qm-ground="1"] #mapGrid .tile.shore{color:#f0deb0}`。
  - 文件指纹：四份正式基线 `styles/base/client.html`、`runtime/server/client.html`、`app/src/main/assets/client.html`、`runtime/android/app/src/main/assets/client.html` 均 **`151306660d3a` / 2,703,777 B**；正式 `server/client.html` **`a7b9f667013b` / 2,730,982 B**；测试服并行副本 `E:\\压测\\服_新系统\\server\\client.html` **`e05415d04848` / 2,735,678 B**（保留其 #34 水彩地表、#35 滩涂、#36 riverAt/river_shore 全部改动，仅叠加水岸两处 tile class/详情/小地图色/CSS/令牌）。
- **同源与测试**：四份 `engine.js`（根/runtime/app assets/runtime android assets）均 **`b1ffc97feff1` / 3,175,311 B**；两份 `大地图.json`（根/runtime）均 **`3fe631b8e671` / 3,727,172 B**；测试服 `E:\\压测\\服_新系统\\` 的 engine/大地图/客户端已同步同一版本（其 `server/index.js` 仍旧于根，合并验收时按原步骤覆盖，不影响水岸通行）。
- **验证**：
  - `node E:\\压测\\_q\\test_shore_r14.js` → **21 PASS / 0 FAIL**；
  - `node E:\\压测\\_q\\test_bridge_ferry_r11.js` → **23 PASS / 0 FAIL**（桥/渡口回归含新地图，桥渡「经桥寻路」示例已出现 `水岸` 字样）；`node E:\\压测\\_q\\verify_engine_world.js` → `ENGINE_WORLD_OK`；
  - 真实浏览器+真实服务端 E2E `test_shore_r14.py`（独立服 `服_水岸测试` 8799 端口，账号 skinview01 传送到 (233,297) 江岸水岸格）→ **7 PASS / 0 FAIL**，页面无 JS 报错：主视口 36 个 `.tile.shore` 文本均为「水岸」、暗色样式沙底/浅沙字、点击详情文案正确、`mmColor('水岸',true)='#b8a06a'`；实拍 `E:\\安卓工程\\预览\\核查_1217\\水岸格_主视口.png`、`水岸格_大地图.png`、`水岸格_全图.png`；测试服 8799 已停。
- **备份**：`E:\\压测\\备份_水岸r14_1217\\`（改前生成器/引擎/地图/五份客户端/测试服副本/两份文档）；补丁脚本 `E:\\压测\\_q\\patch_shore_r14.py`、`prep_shore_test.py`、`test_shore_r14.js`、`test_shore_r14.py`、`check_shore_syntax.js`。
- **注意（给地图立绘 / 合并验收窗口）**：
  1. 生成器 `ROOT=runtime`，只会写 `runtime/engine.js` 与 `runtime/大地图.json`；**重跑前务必先把根 `engine.js`（根权威，含别窗最新四味酒虫等配方）复制进 `runtime/engine.js`**，跑完再把 runtime 的 engine/大地图复制回根与 `app/src/main/assets`、`runtime/android/app/src/main/assets`，否则会把根独有改动回退（本次已按此顺序执行并逐项校验）。
  2. `水岸` 不是水面：不要写进 `RIVER_NAMES`/`WADE`，也不要改生成器让它被 `surfaceOf` 默认分类；`surface` 保持 0（草底）。`pat_terrain.png` 仍是 4×4=16 槽（材质码 0..15），**不要新增 surface 17**；如需专属水岸水彩贴图，在 `drawCell`/`surfAt` 按格名 `水岸` 特判复用/叠画，并保留 DOM `.tile.shore` 文字样式（地面皮肤模式靠它上字色）；#36 `riverAt` 的邻陆判定按 `surface!==1` 仍会把水岸当陆地，岸线带逻辑不变。
  3. 若以后想允许寨内事件刷在水岸，需要把 `server/index.js` 的 `taskEventSpot(fk, ['路','草地'], ...)` 加上 `'水岸'`；当前全图水岸都不落在 REGIONS 内，无实际影响，本次未改服务端。
  4. 未打包、未热更、未动线上；`INTEGRITY.json` 未重算，统一打包前按流程 `node tools\\重算INTEGRITY.js`。
'''

p = r'E:\安卓工程\更新说明.md'
s = open(p, encoding='utf-8').read()
if '水岸格：三大江与全部水域岸边改为水岸格（r14' not in s:
    if not s.endswith('\n'):
        s += '\n'
    s += NOTE
    open(p, 'w', encoding='utf-8', newline='').write(s)
    print('UPDATED 更新说明.md', len(s))
else:
    print('SKIP 更新说明.md already has r14')