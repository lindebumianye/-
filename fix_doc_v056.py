# -*- coding: utf-8 -*-
"""修掉转义污染：回退到追加前字节长度，再用原始字符串重写这一段"""
import io, os

P = r'E:\安卓工程\更新说明.md'
ORIG = 173471
b = open(P, 'rb').read()
print('当前', len(b), '回退到', ORIG)
b = b[:ORIG]
open(P, 'wb').write(b)

TEXT = r'''

---

## v0.5.56 发版记录（2026-12-16 · 只推地图）

南疆大地图 v6.1 正式上线：v0.5.55 → **v0.5.56**，本次只推地图，不含图鉴 / 材料 / 蛊虫改动。

### 一、这一版改了什么

1. **三江重排**：赤龙江自西北斜贯东南出界；碧龙江自北向南再折西出界（无入海口）；黄龙江几字横贯并带青茅山北麓支流。赤×碧、赤×黄各一处交汇，碧×黄不交汇；两处漩涡分开（赤黄交汇=江心大漩涡，赤碧交汇=尸皇芋顶天）。
2. **14 势力原著校正**：羊家·鬼手山（原「杨家」误字合并，杨家 14 处全在北原）、翼家迁南疆东北角鳞翅山、铁家东北万程山、武家赤黄×下口偏西南、商家×右、姚家尸皇芋顶天。
3. **九处江滩刷怪点**：赤 3 / 碧 3 / 黄 3，每处 57 格，贴本江 25–35 设计 px。
4. **补黄龙江三滩怪表（本版新修的实装缺口）**：`历练点怪物表.json` 原来只有 6 处江滩（江口/江湾/深水/碧口/碧湾/深潭）。黄口、黄湾、深淤 没有怪表行，`server/index.js` 的「地点映射未挂 → 兜底复用首个已挂点位」会把这三处接到**东坡蜂箱**，玩家在江滩刷出来的是工蜂野蜂。本版补 3 行历练点 + 3 条地点映射：

| 江滩 | 档位 | 普通怪 | 首领 |
|---|---|---|---|
| 黄湾 | 1转档 | 水蟒 380/22、河鳄 395/23 | 老鼍龙 800/36 |
| 深淤 | 2转档 | 蛟龙幼体 780/61、水蟒 795/62 | 蛟龙幼体 · 巨 1600/100 |
| 黄口 | 3转档 | 鼍龙 1930/170、鱼龙 1945/171 | 蛟龙 4000/275 |

数值全部沿用同种怪在对应档位的既有档案（只改名称/地形/备注），不新增怪物种类、不新增材料名；档位落在 meta「怪物数值档位」区间内（脚本内断言校验）。九处江滩的 `遇怪` 文案同步改成「普通40% / 已挂怪表（N转档）」，不再写「数值待配」。

### 二、线上部署（8.138.91.66 · /opt/qms）

| 文件 | 体积 | sha256 前 16 |
|---|---|---|
| engine.js | 3,099,549 | ca5225d0d3ec0b01 |
| client.html | 2,617,372 | — |
| BUILD_ID.json | 2,192 | — |
| hotfix/v0.5.56.zip | 679,872 | 6d336c8f15ae7bc2 |
| hotfix/manifest.json | 2,113 | — |
| 历练点怪物表.json | 82,512 | 7670923443936cbc |

做法：以线上 v0.5.55 的 engine.js 为**字节基底**，只替换 `WORLD_GRID` 与 `GATE` 两块（块外字节逐位一致，脚本内断言）；client.html 只换 `QM_BUILD_ID` / `QM_HOTFIX_VERSION` 两个戳，其余字节不动。热更包内含 client.html / engine.js / 自创蛊_算法.js / BUILD_ID.json 四项，manifest 用 `tools/hotfix_keys/private.pem` 做 **SHA256withRSA** 签名，已用 public.pem 自验通过。

- `server/index.js` 第 644 行 `WORLD_REV` `3a` → **`3b`**：老档一次性送回本寨出生点并重建迷雾位图（三江重排后旧坐标可能落在江面/山体里）。
- `pm2 restart qms` 后核验：`/health` 返回 `build v0.5.56 / hotfix v0.5.56 / ok:true`；`/engine.js` 3,099,549B、`/client.html` 200 且页内两戳 v0.5.56、`/hotfix/manifest.json` 200、`/hotfix/v0.5.56.zip` 679,872B，全部 200；错误日志无新增。
- 注意：`/` 与 `/client.html` 实际读的是 `/opt/qms/server/client.html`（server/index.js 5726 行改写路径），两份 client.html 都要覆盖。

### 三、核验

- `E:\压测\verify_v6.py` 27/27 通过（大区 49 / 地点 89 / 节点 50 / 江格 7042 / 桥 50 / 渡口 7 对 / 浅滩 18 / 赤>碧>黄 / 赤×碧 42、赤×黄 32、碧×黄 0）。
- `E:\压测\check_beach.py`：九处江滩 3/3/3、各 57 格、距本江 25–35 px。
- `E:\压测\chk_mobmap.js`：复刻 server 的 MOB_TILES 构建逻辑，九处江滩全部映射到自身点位，未命中 0（不再落到兜底点位）。
- `E:\压测\smoke_v056.js`：打包后的 engine.js `node --check` 通过，WORLD 360×480、地点 89、江格 6974（7042 − 桥 50 − 浅滩 18）、江格可走 0、桥 50、渡口 7 对。

### 四、回滚

```
sudo cp -p /opt/qms/backup_v0.5.56/engine.js /opt/qms/engine.js
sudo cp -p /opt/qms/backup_v0.5.56/client.html /opt/qms/client.html /opt/qms/server/client.html
sudo cp -p /opt/qms/backup_v0.5.56/BUILD_ID.json /opt/qms/BUILD_ID.json
sudo cp -p /opt/qms/backup_v0.5.56/历练点怪物表.json /opt/qms/历练点怪物表.json
sudo cp -p /opt/qms/backup_v0.5.56/manifest.json /opt/qms/hotfix/manifest.json
sudo cp -p /opt/qms/backup_v0.5.56/v0.5.55.zip /opt/qms/hotfix/
sudo cp -p /opt/qms/backup_v0.5.56/index.js /opt/qms/server/index.js
sudo pm2 restart qms
```
（备份目录里的 `index.js` 是改动前的 server/index.js，`WORLD_REV` 为 `3a`。）

本地备份：`历练点怪物表_备份_丁v56.json`、两份 `client.html.bak.v055`；生成器与节点表的 v5/v6.1 备份沿用 `*_备份_丙v5_20261215_2329.*`。
'''

with io.open(P, 'a', encoding='utf-8', newline='\n') as f:
    f.write(TEXT)

b2 = open(P, 'rb').read()
bad = [(i, hex(c)) for i, c in enumerate(b2) if c < 9 or (13 < c < 32)]
print('新大小', len(b2), '| 控制字符残留', bad[:5], '共', len(bad))