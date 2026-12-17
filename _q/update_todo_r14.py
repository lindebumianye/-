# -*- coding: utf-8 -*-
# r14 水岸格：更新 待办事项.md（保留别窗内容）
p = r'E:\安卓工程\待办事项.md'
s = open(p, encoding='utf-8').read()

def rep1(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit('锚点数量不符 %s: %d' % (label, n))
    s = s.replace(old, new, 1)

rep1('> 最近更新：2026-12-16', '> 最近更新：2026-12-17', 'date')
rep1('## 待办 0｜【新窗口必读】本地新系统 r8–r10 + 桥/渡口 r11 + 地图回植 r12 + 资源点名/标点重做 r13 未发版，等统一打包验收',
     '## 待办 0｜【新窗口必读】本地新系统 r8–r10 + 桥/渡口 r11 + 地图回植 r12 + 资源点名/标点重做 r13 + 水岸格 r14 未发版，等统一打包验收', 'title')
rep1('- **状态**：等待（新系统 r8–r10、桥渡 r11、地图立绘第 10~12 批、地图回植 r12、资源点名/标点重做 r13 均已完成并回归，等统一打包验收）；**当前禁止发版、禁止热更、禁止动线上**',
     '- **状态**：等待（新系统 r8–r10、桥渡 r11、地图立绘第 10~12 批、地图回植 r12、资源点名/标点重做 r13、水岸格 r14 均已完成并回归，等统一打包验收）；**当前禁止发版、禁止热更、禁止动线上**', 'status')
rep1('以及 **r13 资源点名显名 + 标点交互重做**，全部已回归、**尚未打包更新**。',
     '**r13 资源点名显名 + 标点交互重做** 以及 **r14 水岸格（三大江与全部水域岸边 2,864 格草地 → 水岸）**，全部已回归、**尚未打包更新**。', 'version')
rep1('- **新窗口开工先读**：`更新说明.md` 末尾的「地图标点重做 + 已探索资源点显名（r13 · 未发版 · 2026-12-16）」',
     '- **新窗口开工先读**：`更新说明.md` 末尾的「水岸格：三大江与全部水域岸边改为水岸格（r14 · 未发版 · 2026-12-17）」「地图标点重做 + 已探索资源点显名（r13 · 未发版 · 2026-12-16）」', 'read')
rep1('、`E:\\压测\\备份_标点r13_1216\\`。',
     '、`E:\\压测\\备份_标点r13_1216\\`、`E:\\压测\\备份_水岸r14_1217\\`。', 'backup')

r14_bullet = (
    '- **r14 水岸格（2026-12-17，本窗口）**：① 口径：三大江（赤/碧/黄龙江）+ 黄龙江支流 + 桥/渡口/浅滩 + 客户端 `WATER` 集合全部水景/江滩点位（含·深处）+ 城内 `三城·荷塘·01..04` 为水域；与任一水域格**上下左右 4 邻接**的「草地」→「水岸」，共 **2,864 格**（`草地` 145,244→142,380；全在 REGIONS 外）；道路/建筑/寨墙/石墙/竹林/竹林深处/山岩/青茅山/地点格均保留。② 生成器：新增 `runtime/水岸格.py`，`runtime/建南疆地图.py` 在 `apply_layout_restore` 之后调用；`大地图.json` 新增顶层 `SHORE_TILES`（2,864 坐标）、`meta.水岸格`（邻水来源分布）并重算 `meta.地形计数`（水岸 2,864）。③ 引擎：`WORLD.SHORE=\'水岸\'`，`surfaceOf(水岸)=0`（草底，防落默认 6 石地）；不入 RIVER_NAMES/WADE，可通行、不铺路、不遇怪、`estateBuildable` 同草地；服务端无需改。④ 客户端：两处 tile class 加 `水岸→shore`、`#tbDesc` 补水岸说明、`MM_FIXED` 加 `\'水岸\':\'#b8a06a\'`（小地图/大地图共用沙色）、`.tile.shore` 基础/主题/地面皮肤 CSS 与浅/暗 `--qm-tile-shore-bg/line/ink` 令牌。⑤ 同步指纹：四份正式基线 client **`151306660d3a`**（2,703,777 B）/ 正式 server client **`a7b9f667013b`**（2,730,982 B）/ 测试服并行副本 **`e05415d04848`**（2,735,678 B，保留 #34 水彩/#35 滩涂/#36 riverAt）；四份 engine 同源 **`b1ffc97feff1`**（3,175,311 B，已含根权威最新四味配方等）；两份大地图同源 **`3fe631b8e671`**（3,727,172 B）；测试服 engine/大地图/client 已同步。⑥ 校验：`test_shore_r14.js` **21/0**；`test_bridge_ferry_r11.js` **23/0**；`verify_engine_world.js` OK；真实浏览器 `test_shore_r14.py` **7/0**（截图 `预览\\核查_1217\\水岸格_{主视口,大地图,全图}.png`，独立 8799 测试服已停）；新旧 `大地图.json` 逐格比对仅 2,864 格 草地→水岸（bad=0），其他地图数组逐项相等。⑦ 备份 `E:\\压测\\备份_水岸r14_1217\\`；未打包/未热更/未动线上；INTEGRITY 未重算，合并发布前补跑。\n'
)
marker = '- **桥 / 渡口 r11 已收口内容**'
if '**r14 水岸格（2026-12-17，本窗口）**' not in s:
    i = s.find(marker)
    if i < 0:
        raise SystemExit('缺 r11 marker')
    s = s[:i] + r14_bullet + s[i:]

old_bd = '若改 `client.html`，以当前五份基线（含 r11 桥渡 + r13 标点/资源点名，server 份另有 qm-new-sys 块；四份基线 `e60537a96204` / server 份 `95ab0ae68d8b`）为基线，不要用旧版覆盖；'
new_bd = '若改 `client.html`，以当前五份基线（含 r11 桥渡 + r13 标点/资源点名 + r14 水岸格，server 份另有 qm-new-sys 块；四份基线 `151306660d3a` / server 份 `a7b9f667013b`，测试服并行副本 `e05415d04848`）为基线，不要用旧版覆盖，**必须保留 `.tile.shore` 基础/主题/地面皮肤 CSS、两处 `水岸→shore` tile class、`#tbDesc` 水岸分支、`MM_FIXED` 的 `水岸:#b8a06a`、浅暗色 `--qm-tile-shore-bg/line/ink` 令牌**；'
rep1(old_bd, new_bd, 'boundary-client')

rep1('`engine.js`（含 r12 回植 + r11 桥渡，改完同步四份同源，`大地图.json` 改完同步根/runtime 两份并重算 INTEGRITY）',
     '`engine.js`（当前四份同源 `b1ffc97feff1`，含 r11 桥渡 + r12 回植 + r13/r14；改完同步四份同源，`大地图.json` 改完同步根/runtime 两份并重算 INTEGRITY）', 'boundary-engine')

rep1('全图预览 PNG 仍是回植前旧图，需要时重跑 `runtime\\建南疆地图.py` 出图（会自动回植）；',
     '全图预览 PNG 仍是回植前旧图，需要时重跑 `runtime\\建南疆地图.py` 出图（会自动回植 + 自动生成 r14 水岸格；**注意生成器 `ROOT=runtime`，只写 `runtime\\engine.js` 与 `runtime\\大地图.json`：重跑前必须先把根 `engine.js` 复制进 `runtime\\engine.js`，跑完再把 runtime 的 engine/大地图覆盖根与 app 资源副本，否则会把根独有的别窗新配方回退**）；r14 水岸格 `surface=0` 草底、DOM 走 `.tile.shore`、MM_FIXED 沙色 `#b8a06a`；`pat_terrain` 4×4 只有 16 槽（材质码 0..15），不要新增 surface 17，若做水岸专属水彩底请在 `drawCell`/`surfAt` 按格名 `水岸` 特判叠画并保留 DOM `.tile.shore` 字色；#36 `riverAt` 邻陆判定 `surface!==1` 仍把水岸当陆地，岸线带逻辑不变；', 'layout-notes')

rep1('`node E:\\压测\\_q\\test_bridge_ferry_r11.js`（23/0）、`node E:\\压测\\_q\\test_ferry_case_r11.js`（13/0）、`node E:\\压测\\_q\\verify_engine_world.js`（ENGINE_WORLD_OK）。',
     '`node E:\\压测\\_q\\test_bridge_ferry_r11.js`（23/0）、`node E:\\压测\\_q\\test_ferry_case_r11.js`（13/0）、`node E:\\压测\\_q\\verify_engine_world.js`（ENGINE_WORLD_OK）、`node E:\\压测\\_q\\test_shore_r14.js`（21/0）。', 'steps2')

rep1('截图在 `预览\\核查_1216\\资源点名_全图低缩放.png`、`标点_*.png`。',
     '截图在 `预览\\核查_1216\\资源点名_全图低缩放.png`、`标点_*.png`；r14 水岸 E2E：先跑 `E:\\压测\\_q\\prep_shore_test.py` 造独立副本，再起 8799 服后跑 `E:\\压测\\_q\\test_shore_r14.py` 应 **7 PASS / 0 FAIL**（截图 `预览\\核查_1217\\水岸格_{主视口,大地图,全图}.png`，跑完停测试服）。', 'steps4')

open(p, 'w', encoding='utf-8', newline='').write(s)
print('UPDATED 待办事项.md', len(s))