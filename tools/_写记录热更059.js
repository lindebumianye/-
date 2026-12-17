const fs = require('fs');
function must(c, m) { if (!c) { console.error('[FAIL] ' + m); process.exit(1); } }

// 1) 更新说明.md 末尾追加
const up = '更新说明.md';
let u = fs.readFileSync(up, 'utf8');
must(!u.includes('## 在线热更补发：v0.5.59'), '更新说明已写过');
if (!u.endsWith('\n')) u += '\n';
u += `
## 在线热更补发：v0.5.59（热更未触发修复 · 2026-12-16）

- **问题确认**：上一轮四味拆分 + 玉盘 UI 修复只推了 5 个服务器文件，但线上 \`/opt/qms/hotfix/manifest.json\` 仍是 01:04 打包的 **v0.5.58** 旧热更（包内 client.html 2,627,545 B / engine.js 3,133,877 B 均为 v0.5.58 旧基线，不含本日任何在线修正）。安卓原生壳 \`checkHotfix()\` 只在「manifest.version 大于已应用版本 v0.5.58」时才下载，且只在启动时或手动「检查更新」时跑；所以玩家端没有触发热更，仍停在旧前端/旧引擎，玉盘遮挡和四味配方都没有到达客户端。服务端网页 \`/server/client.html\` 本身已是含修复版本（含 \`min-height:72px\`、\`/ 10 格\`、四味配方补丁），问题是安卓壳拿的是热更包而不是网页。
- **热更补发 v0.5.59**：只基于**线上当前（已含今日各项在线修正）**的三份文件打版本戳后打包：\`client.html\`（\`QM_BUILD_ID\` / \`QM_HOTFIX_VERSION\` v0.5.58→v0.5.59；保留四味拆分、10 格文案与玉盘 \`.jd-grid\` / \`.jd-info\` / \`.jd-putlist\` 可滑动修复）、\`engine.js\`（线上当前 \`6dd5b345a7\`）、\`BUILD_ID.json\`（\`build_id\` / \`hotfix_version\`→v0.5.59、\`patch\` 58→59）。用 \`tools/hotfix_keys/private.pem\` 做 SHA256withRSA 签名，deflate 打包 \`v0.5.59.zip\`（670,375 B，zip_sha256 \`2f9a7a80b3043eb4e73bd6c17caf3366ca5a86223ab288f97181f130ba5a79b1\`），生成 \`manifest.json\`（min_native 25、3 个文件）。产物存 \`_本轮修正_20261216_热更触发/{前,推}\`，本地 \`hotfix/manifest.json\` 与 \`hotfix/v0.5.59.zip\` 同步存档。**不含**本地开发分支 r8–r13 / 立绘。
- **线上同步与验证**：更新 \`/opt/qms/hotfix/v0.5.59.zip\`（md5 \`2d6447d0c0\`）、\`/opt/qms/hotfix/manifest.json\`（\`b3e0fc09ab\`）、\`/opt/qms/BUILD_ID.json\`（\`d436964d5f\`）、\`/opt/qms/server/client.html\`（\`ff467bc4e8\`）；材料总表 / 材料获取方式 / 自创蛊_运行时 / engine.js 沿用上一轮已推版本。改前备份 \`/tmp/backup_before_hotfix059.tgz\`（另本地存 \`前/\`）。重启 qms 后 \`/health\` 返回 \`build v0.5.59 / hotfix v0.5.59\`，网页首页 200、含 \`min-height:72px\` 与 v0.5.59 版本戳；外网 \`tools\\验热更.js\` 复验通过（RSA 验签 OK、zip sha/size 一致、3 个文件 sha 全对）；按安卓壳 \`checkHotfix()\` 条件逐项模拟通过（v0.5.59 > 已应用 v0.5.58、min_native 25 ≤ versionCode 26、zip 条目 method 8 可解、文件名与数量合法）。**玩家端重启游戏或点设置里的「检查更新」即可拉到 v0.5.59 并自动 reload**（热更检查不在局内轮询）。
- **未动**：地图文件、\`server/index.js\`、本地开发分支的 client/engine/BUILD_ID、\`/opt/qms/client.html\`（服务端不读取的旧副本）；线上旧热更 \`v0.5.58.zip\` 保留未删。
`;
fs.writeFileSync(up, u, 'utf8');

// 2) 待办事项.md 更新版本关系 + 追加第六次线上例外
const td = '待办事项.md';
let t = fs.readFileSync(td, 'utf8');
const oldLine = '- **版本关系**：线上仍是 **v0.5.58**（另做过五项只推改动文件的在线数据修正：月兰花海正名 + 野猪/野猪王补转数、本命蛊合炼、杀招核心位正名、未炼化蛊可作合炼材料）；';
const newLine = '- **版本关系**：线上热更版本现为 **v0.5.59**（补发 v0.5.58 基线 + 六项在线数据修正的热更包：月兰花海正名 + 野猪/野猪王补转数、本命蛊合炼、杀招核心位正名、未炼化蛊可作合炼材料、四味酒虫拆四味美酒 + 玉盘结果栏修复；**不含本地新系统 r8–r13 / 立绘**）；';
must(t.includes(oldLine), '待办 版本关系 行未匹配');
t = t.replace(oldLine, newLine);
const anchor = '\n---\n\n## 待办 1｜热更自检过严';
must(t.includes(anchor), '待办 待办1 锚点未匹配');
const bullet = '- **线上例外（2026-12-16 · 第六次 / 热更 v0.5.59 补发）**：上一轮只推了服务端 5 个文件，线上 `/opt/qms/hotfix/manifest.json` 仍是 01:04 的 **v0.5.58 旧包**（不含今日任何在线修正），安卓壳 `checkHotfix()` 只认 manifest.version > 已应用版本 v0.5.58，故未触发热更、玩家端也没看到玉盘修复。现基于**线上当前**三份文件只打版本戳生成并签名 **v0.5.59 热更包**：`client.html`（`QM_BUILD_ID`/`QM_HOTFIX_VERSION`→v0.5.59，`ff467bc4e8`）、`engine.js`（`6dd5b345a7`）、`BUILD_ID.json`（`build_id`/`hotfix_version`→v0.5.59、`patch`→59）；`v0.5.59.zip` 670,375 B（zip_sha256 `2f9a7a80…`），manifest min_native 25。线上更新 `/opt/qms/hotfix/v0.5.59.zip`、`/opt/qms/hotfix/manifest.json`、`/opt/qms/BUILD_ID.json`（`d436964d5f`）、`/opt/qms/server/client.html`，重启后 health `build/hotfix = v0.5.59`、外网 `tools\\验热更.js` 复验通过、模拟安卓壳条件通过；改前备份 `/tmp/backup_before_hotfix059.tgz`。本地 `hotfix/manifest.json` 与 `hotfix/v0.5.59.zip` 同步存档；**未动**地图/本地开发分支/`server/index.js`。详见 `更新说明.md`「在线热更补发：v0.5.59（热更未触发修复 · 2026-12-16）」节。';
t = t.replace(anchor, '\n' + bullet + anchor);
fs.writeFileSync(td, t, 'utf8');
console.log('记录写入 OK');