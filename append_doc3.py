# -*- coding: utf-8 -*-
"""把两节「未发版」标为已发版，并追加 v0.5.51 发版记录"""
import io

P = r'E:\安卓工程\更新说明.md'
t = io.open(P, encoding='utf-8').read()

t = t.replace('（未发版）青茅山重排 · 方案2', '青茅山重排 · 方案2（v0.5.51 已发版）')
t = t.replace('（未发版）碧龙江南推 + 六处江滩刷怪节点', '碧龙江南推 + 六处江滩刷怪节点（v0.5.51 已发版）')
t = t.replace('- **`hotfix/manifest.json` 的 engine.js sha256 仍未重算，发版前必做**',
              '- `hotfix/manifest.json` 重算后见下方 v0.5.51 发版记录')

tail = """
---

## v0.5.51 已发版 · 只推地图

2026-12-15 18:38 上线。本次**只下发地图改动**，图鉴、材料、蛊虫、配方一律未动。

### 一、发版口径

以线上 v0.5.50 为基底，**只替换 `engine.js` 里 `WORLD_GRID_BEGIN/END` 这一段**，段外字节逐个比对完全一致——这一步不是靠"看起来没改"，是拿线上文件与本地文件做字节级拼接后再反证。

| 文件 | v0.5.50 | v0.5.51 | 说明 |
|---|---|---|---|
| `engine.js` | 2,388,440 | **2,398,281** | 只换地图块，块长 1,505,900 → 1,515,741 |
| `client.html` | 2,612,822 | 2,612,822 | 只改版本戳，字节数不变 |
| `自创蛊_算法.js` | 24,883 | 24,883 | 逐字节一致，未动 |
| `BUILD_ID.json` | 1,902 | 1,525 | 版本号 + 说明 + 版本提升记录 |

### 二、包与签名

| 项 | 值 |
|---|---|
| 包名 | `v0.5.51.zip` |
| 大小 | 660,804 字节 |
| sha256 | `de8db69ef4a5d654b419e825bee26f2d3e2e9a51ed104d58c67751e6bda52a6c` |
| version / base | v0.5.51 / v0.5 |
| min_native | 25（沿用，未提门槛） |
| 签名 | SHA256withRSA，公钥验签通过 |

各文件 sha256：

- `client.html` `c7ccc5c043efd886daf6b59e7234d7f9671c53b88e441d38a1fee08287b5fa4d`
- `engine.js` `e481733aef90a2c95e78e813ae7df0800e07c2aca40e06c38ec89d5292a1694d`
- `自创蛊_算法.js` `2a3d3ab5e63aae4d01a61b12c8b1a845372097b730e97ec70020815a29284c26`
- `BUILD_ID.json` `db79cf646cf0eefda208ccf9933d5cdfe1d8cb98dfb875028bc6158bd73a0c55`

### 三、线上落点

- `/opt/qms/engine.js`、`/opt/qms/client.html`、`/opt/qms/server/client.html`、`/opt/qms/BUILD_ID.json`
- `/opt/qms/hotfix/v0.5.51.zip`、`/opt/qms/hotfix/manifest.json`
- HTTP 复核：`engine.js` 返回 sha 与包内一致；`BUILD_ID.json` 为 v0.5.51；zip 可下载且字节数吻合；`client.html` 版本戳已切 v0.5.51
- 服务端对 `client.html` 的静态读取不做内存缓存，无需重启 pm2

### 四、发版时踩到的两个坑

1. **`read_text()` 会静默转换换行**：线上 `engine.js` 是 CRLF，按文本读入再写出会少 23,648 字节，块外内容"看起来一样"但字节全变。改用 `newline=''` 原样读写才做到真正的零漂移。
2. **首屏 client.html 不在根目录**：`index.js` 把 `/client.html` 映射到 `/opt/qms/server/client.html`。只换根目录那份，浏览器拿到的仍是旧版本戳。两份都换后才生效。

### 五、回滚

线上已留完整备份在 `/opt/qms/backup_v0.5.50/`，回滚一条命令：

```
sudo cp /opt/qms/backup_v0.5.50/engine.js /opt/qms/engine.js
sudo cp /opt/qms/backup_v0.5.50/client.html /opt/qms/server/client.html
sudo cp /opt/qms/backup_v0.5.50/client.html /opt/qms/client.html
sudo cp /opt/qms/backup_v0.5.50/BUILD_ID.json /opt/qms/BUILD_ID.json
sudo cp /opt/qms/backup_v0.5.50/manifest.json /opt/qms/hotfix/manifest.json
```

本地回滚仍是 `大地图_备份_20261215.json` + `engine_备份_20261215_1232.js` + `建南疆地图_备份_20261215.py` 三件套。
"""

io.open(P, 'w', encoding='utf-8', newline='\n').write(t.rstrip() + '\n' + tail)
print('更新说明已追加，现字符数：', len(io.open(P, encoding='utf-8').read()))