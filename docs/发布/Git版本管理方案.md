# Git / LFS 版本管理方案（蛊仙传 · E:/安卓工程）

> 状态：**方案稿，供用户拍板。未建仓、未推送、未改 git 配置、未提交任何内容。**
> 出具：路远行（release-ops-lead）｜日期：2026-12-19｜适用仓库：`E:/安卓工程`

---

## 0. 先纠正一个前提：仓库已经存在

任务描述称「完全无版本控制」，实测不成立。先给事实，避免拍板时基于错误前提：

| 项 | 实测值 |
| --- | --- |
| 是否 git 仓库 | **是**，`.git/` 存在，`git rev-parse --is-inside-work-tree` = true |
| 当前分支 | `main`（另有本地 `test-env`） |
| 远端 | `origin` → github.com/zmlydml/lianji.git；`target` → github.com/lindebumianye/-.git |
| 历史 | 5 个 commit（最新 `dd202ff chore(gitignore): 忽略 apk/aab…`） |
| 已跟踪文件 | **8,355** |
| 已跟踪二进制 | **7,005 张 png、3 个 apk（v0.4.0/v0.5.0/v0.5.1）、6 个 zip** |
| `.git/` 体积 | **约 1.9 GB**（`count-objects` 1.26 GiB loose + 584 MiB pack） |
| 工作区体积 | 约 15 GB |
| LFS | git-lfs **3.8.1 已安装**，但**无 `.gitattributes`、无 LFS 纳管** |
| 未提交改动 | `git status` 约 960 项（大量本轮改动 + 临时目录） |
| 换行符配置 | `core.autocrlf=false`、`core.eol=lf`（合理，建议保持） |
| 密钥 | `tools/hotfix_keys/private.pem` 存在但**未被跟踪**（`.gitignore` 已忽略），安全 |

**结论**：真正的问题不是「没建仓」，而是「**仓已建、但大二进制全量塞进了普通 Git 历史，`.git` 已 1.9GB，且从未推送**」。所以本方案的主线是「**就地治理 + 首次推送**」，不是从零 `git init`。若用户确认要「推到远端做异地备份」，这才是当务之急；若只是本地留档，则重点转为清理与 LFS 化。

> 下面 §1–§5 按要求给出完整策略（同时适用于「就地治理」与「万一要新建干净仓」两种拍板）。所有命令均为**建议执行**，本方案落地时一条都未跑。

---

## 1. 纳入 Git LFS 的目录 / 扩展名

原则：**只纳管「体积大、改动少、按整体替换」的二进制**。源码文本、小 json、小脚本一律留在普通 Git（LFS 对文本无意义且拖慢 diff）。

### 1.1 建议纳管的扩展名（写入 `.gitattributes`）

```
*.png    filter=lfs diff=lfs merge=lfs -text
*.jpg    filter=lfs diff=lfs merge=lfs -text
*.jpeg   filter=lfs diff=lfs merge=lfs -text
*.gif    filter=lfs diff=lfs merge=lfs -text
*.webp   filter=lfs diff=lfs merge=lfs -text
*.psd    filter=lfs diff=lfs merge=lfs -text
*.apk    filter=lfs diff=lfs merge=lfs -text
*.aab    filter=lfs diff=lfs merge=lfs -text
*.zip    filter=lfs diff=lfs merge=lfs -text
*.7z     filter=lfs diff=lfs merge=lfs -text
*.tgz    filter=lfs diff=lfs merge=lfs -text
*.tar.gz filter=lfs diff=lfs merge=lfs -text
*.mp3    filter=lfs diff=lfs merge=lfs -text
*.wav    filter=lfs diff=lfs merge=lfs -text
*.mp4    filter=lfs diff=lfs merge=lfs -text
```

### 1.2 按实际目录的取舍

实测目录与 png 数量（工作区）：

| 目录 | png 数 | 建议 | 理由 |
| --- | --- | --- | --- |
| `app/src/main/assets/` | 1,463（app 合计 2,530 含 build） | **LFS** | 游戏运行资源，必须随源码版本化；单张 <5MB，但量大，LFS 让历史只存指针 |
| `runtime/` | 2,932（含历史 lh_*.png） | **LFS**（资源）/ **忽略**（历史副本，见 §2） | 正式资源 LFS；`runtime/_release/`、`runtime/server/data/`、`lh_*.png` 历史留档不入库 |
| `server/` | 690 | **LFS** | 线上服务端贴图（deco_atlas/pat_terrain/grass_tile/place_art_*/tile）需版本化 |
| `出包/` | 897 | **忽略**（见 §2） | 出包产物+服务端同步包是「派生物」，不是源；靠构建可重建，不入库 |
| `预览/`、`美术源/` | 316 / 227 | **美术源 LFS，预览忽略** | `美术源/` 是设计真源（有 4–5MB 大图，如 `月兰花海.png`），值得 LFS；`预览/` 是核查截图，可重建，忽略 |
| `styles/`、`theme/` | 235 / 0 | **LFS**（仅实际被打包引用的） | 皮肤贴图若进 APK 则 LFS |
| `.backup_*.js`、根 `*.png`（grass/pat_terrain/river_shore 等） | 少量 | **LFS 或忽略** | 若是真源副本走 LFS，若是临时导出走忽略，拍板时定 |

**关键提醒**：GitHub 单文件硬上限 **100MB**。当前 `出包/蛊仙传_v0.6.0.apk` **571.9MB**、`v0.6.1/v0.6.3.apk` **430.4MB**、`app/build/.../app-release.apk` 430.4MB —— 这类超限文件**必须忽略 + 走 Release 附件/网盘**，即使 LFS 也要确认远端 LFS 配额（GitHub Free LFS 仅 10GB 存储/10GB 流量，1.9GB 历史 + 大量 apk 很容易爆）。已跟踪的 3 个 apk（v0.4.0/v0.5.0/v0.5.1，各 44–45MB）在历史里，虽未超 100MB，但属于「派生物入库」，建议一并从历史剔除（见 §4）。

---

## 2. 必须忽略的目录 / 文件（扩充 `.gitignore`）

现有 `.gitignore` 已覆盖：`.gradle/`、`build/`、`app/build/`、`local.properties`、`*.iml`、`*.pem`（含 `!runtime/tools/hotfix_keys/public.pem` 例外）、`*.key`、`*.jks`、`*.p12`、`*token*`、存档目录、`*.apk`、`*.aab`、`出包/*.zip`。**需补充**以下实测存在但尚未忽略的项：

```gitignore
# ===== 临时 / 测试 / 备份目录（实测根目录约 81 个，全部不入库）=====
_bak_*/
_test_*/
_qa_accept_*/
_mine_*/
_online_*/
.tmp_*/
.probe_*/
_定版备份_*/
_本轮修正_*/
_弃用_*/
_审贴图.csv
_命中闪避候选.csv
_战力量化*.csv

# ===== 热更历史包（只保留当前 manifest 指向的版本；其余 zip 不入库）=====
hotfix/*.zip
!hotfix/v0.6.4.zip        # 若决定留当前版做审计，按需保留一个；否则全忽略
runtime/hotfix/*.zip

# ===== 服务端存档 / 玩家数据（运行期生成，绝不入库）=====
runtime/server/data/
server/data/
存档/
runtime/存档/
lh_*.png                   # 565 张玩家头像/存档关联图，运行期生成

# ===== 出包产物（派生物，走 Release/网盘，不入库）=====
出包/
app/build/
build/
*.apk
*.aab

# ===== 预览 / 核查截图（可重建，不入库；如需审计 ODR 单独放 docs）=====
预览/

# ===== 依赖与缓存 =====
node_modules/
npm-debug.log*
yarn-error.log*
.pnpm-store/

# ===== 本地工具/IDE/系统 =====
.workbuddy/
*.pyc
__pycache__/
*.log
*.swp
.DS_Store
Thumbs.db
```

**注意**：`.gitignore` 只对「未跟踪文件」生效。已跟踪的 3 个 apk、6 个 zip（含 `hotfix/v0.5.58.zip`、`hotfix/v0.5.59.zip`、`runtime/_release/hotfix/v0.5.56.zip`）必须先 `git rm --cached` 才会真正从索引移除（见 §3 步骤）。

---

## 3. 首次提交 / 治理的具体步骤（命令序列）

> 前置：所有命令在 `E:/安卓工程`（Git Bash）执行。执行前先 `git status` 存一份基线，确保无未保存的 Editing 工作丢失。
> **本方案出具时这些命令一条都没执行。**

### 方案 A（推荐）：就地治理当前仓库

**第 0 步 — 备份与基线（必做）**
```bash
git status --porcelain > /tmp/git_status_before.txt   # 存改动基线
git log --oneline -10 > /tmp/git_log_before.txt
# 整仓冷备份（15G，确保磁盘空间）：把整个 E:/安卓工程 复制一份到备份盘
```

**第 1 步 — 配置 LFS**
```bash
git lfs install --local
# 按 §1.1 写入 .gitattributes（用编辑器写入，不要用 echo 覆盖中文文件名）
git lfs track "*.png" "*.jpg" "*.apk" "*.zip" "*.7z" "*.psd" "*.mp3" "*.wav"
git add .gitattributes
git check-attr filter -- app/src/main/assets/deco_atlas.png   # 验证输出 filter: lfs
```

**第 2 步 — 扩充 `.gitignore`（按 §2 写入），清理索引中的派生物**
```bash
# 把已跟踪但应忽略的文件从索引移除（保留磁盘文件，不加 -f 删本地）
git rm --cached "出包/蛊仙传_v0.4.0.apk" "出包/蛊仙传_v0.5.0.apk" "出包/蛊仙传_v0.5.1.apk"
git rm --cached hotfix/v0.5.58.zip hotfix/v0.5.59.zip
git rm --cached "runtime/_release/hotfix/v0.5.56.zip"
git rm --cached -r runtime/server/data/        # 若有残留
git status --short | head                       # 复核：这些应显示为 D（staged deletion）
```

**第 3 步 — 分批提交（避免一次巨型 commit）**
```bash
git add .gitignore .gitattributes
git commit -m "chore(vcs): 配置 Git LFS 纳管图片/安装包并扩充忽略规则"

# 分目录提交，便于回溯与回滚
git add app/src/main/assets/ server/ styles/ theme/
git commit -m "chore(assets): 纳入运行资源（png 走 LFS）"

git add docs/ config/ tools/ *.json *.md 契约/
git commit -m "chore(project): 纳入配置/文档/工具与权威数据表"
# 注意：git add *.json 在 Git Bash 会展开当前目录文件；确认没有把临时 json 加进来
```

**第 4 步 — 验证后再推送（推送动作需用户单独批准，本方案不执行）**
```bash
git lfs ls-files | head                       # 确认 png/apk 已被 LFS 纳管
git lfs env | grep Endpoint                    # 确认 LFS 端点
git count-objects -vH                          # 治理后对比体积
# 用户批准后才执行：
# git push origin main
# git push --all origin
# git lfs push --all origin
```

### 方案 B（仅当拍板「推倒重建干净仓」时）

```bash
# 新建干净仓，只把「源」搬进来（手动拷贝，勿用 git mv from old repo）
mkdir qmxz-clean && cd qmxz-clean && git init
git lfs install --local
# 写 .gitattributes / .gitignore（同上）
# 只拷贝：app/src、server（不含 data/lh_*.png）、runtime（不含 _release/data）、
#        config、docs、tools、契约、权威 json/md、美术源
git add . && git commit -m "chore: initial clean import (sources only, LFS for binaries)"
git remote add origin <URL>    # URL 由用户拍板
```
> 方案 B 代价：丢失全部 5 个历史 commit 与审计链；仅当确认「历史无用、只要干净的异地备份」时选。

---

## 4. 回退策略

所有回退动作**先在本地验证，绝不直接对远端 force push**（除非用户明确批准并知悉影响）。

| 场景 | 回退命令 | 说明 |
| --- | --- | --- |
| 撤销最近一次 commit（保留改动在工作区） | `git reset --soft HEAD~1` | 最常用，安全 |
| 撤销最近一次 commit（丢弃改动） | `git reset --hard HEAD~1` | **危险**，先确认改动已备份 |
| 已推送的错误 commit | `git revert <sha>` | 生成反向提交，不改历史，团队协作首选 |
| 已推送且必须抹除（如误提交了密钥） | `git filter-repo` / BFG 重写 + `git push --force` | **需团队全员配合重克隆**，且**须用户书面批准**；密钥一旦推送视同泄露，先轮换密钥 |
| 误把大文件加入 LFS 想退回 | `git lfs untrack "*.ext"` + `git rm --cached -r .` + `git add .` 重提 | 或 `git lfs migrate export` 转为普通文件 |
| 治理前完整回滚 | 依赖 §3 第 0 步的整仓冷备份 + `/tmp/git_status_before.txt` | 这是终极兜底 |
| 二进制历史剔除（把已入库 apk/PNG 转 LFS 并清历史） | `git lfs migrate import --include="*.png,*.apk,*.zip" --everything` | **会重写全部历史**，先冷备份、全员协调、用户批准；体积可从 1.9GB 大幅下降 |

---

## 5. 需要注意的坑（基于本项目实际）

1. **大文件 / 单文件上限**：`出包/*.apk` 最大 571.9MB，超 GitHub 100MB 硬限，**普通 push 必失败**。解法：忽略 + Release 附件/网盘；或 LFS（但要算配额：GitHub Free LFS 10GB，当前历史 1.9GB + 后续 apk 易爆）。先拍板「apk 到底要不要进版本库」，答案通常是**不要**。
2. **历史已污染**：7,005 张 png + 3 个 apk + 6 个 zip 已在普通 Git 历史里，`.gitignore` 对这些**无效**。要真正瘦身必须 `git lfs migrate import --everything` 重写历史（§4），这是一次性高风险操作，需冷备份 + 用户批准。
3. **中文路径**：本项目大量中文文件名/目录（`出包/`、`美术源/`、`_本轮修正_20261216_热更触发/` 等）。
   - Git 默认 `core.quotepath=true`，`git status` 会显示转义八进制（如上 `git ls-files` 输出）；可设 `git config core.quotepath false` 提升可读性（仅影响显示，不影响入库）。
   - `.gitattributes` / `.gitignore` 里的中文模式在 Windows + 某些旧版 git-lfs 上有编码坑；**建议 LFS 规则只按扩展名匹配**（`*.png`），不写中文目录路径，规避编码问题。
   - 避免用 `echo` 重定向写含中文的 ignore 行，用编辑器以 UTF-8 保存。
4. **换行符**：当前 `core.autocrlf=false` + `core.eol=lf` 合理，**保持不动**。本仓含 `.bat`（`gradlew.bat`）、`.sh`（`tools/取签名指纹.sh`）与大量 Windows 生成的 js/json；若贸然设 `autocrlf=true`，会把 CRLF 规范化引发大面积 diff 噪声，甚至破坏 `.bat`。统一用 LF 提交、编辑器保存为 LF。
5. **签名密钥绝不入库**：`tools/hotfix_keys/private.pem`（manifest 签名私钥）、`*.jks`/`*.keystore`（APK 签名）已由 `.gitignore` 忽略且当前**未被跟踪**——保持。APK 签名走 CI Secrets（`QM_KEYSTORE_BASE64` / `QM_KEYSTORE_PASSWORD` / `QM_KEY_ALIAS` / `QM_KEY_PASSWORD`，见 `app/build.gradle`），热更私钥留本地。**任何情况下不要把私钥 push 到 origin/target**；一旦误推，立即轮换密钥并重写历史。
6. **两个远端要分清**：`origin`（zmlydml/lianji）与 `target`（lindebumianye/-）指向不同仓库。推送前确认目标；`git push` 默认只推 `origin`，别以为推了一个就都同步了。拍板时明确「备份推哪个」。
7. **`git add -A` 的陷阱**：根目录有 81 个 `_bak_*/_test_*/_qa_accept_*` 临时目录、`.workbuddy/`、大量 `_bak_engineer_*.js`（单文件 460–490KB）。用 `git add -A` 会把这些全塞进来。**必须靠 §2 的 `.gitignore` 兜底，且提交前 `git status --short` 逐项扫一眼**。
8. **LFS 配额与流量**：推送走 LFS 会消耗存储+下载流量；小团队 Free 额度紧张。建议只 LFS 化「真源贴图」，派生物（出包/预览/旧热更包）一律忽略。
9. **提交粒度**：不要把「本轮 960 项改动」一次性 commit。按「配置/文档 → 资源 → 代码 → 工具」分批，每批一个语义化 commit message，便于回滚与审计。

---

## 6. 待用户拍板项（go/no-go 前置）

1. **要不要推送到远端做异地备份？** 当前「无异地副本」是单点故障根源。若要，推 `origin` 还是 `target`？
2. **apk 是否入库？** 建议：**否**（忽略，走 Release/网盘）。若「是」，需接受 LFS 配额压力并确认远端支持。
3. **是否重写历史做瘦身（§4 `lfs migrate import`）？** 收益：`.git` 从 1.9GB 大幅下降；代价：改写 5 个 commit、全员需重克隆。建议**在首次推送前做**，否则推完再改代价更大。
4. **美术源/预览的取舍**：`美术源/` LFS 入库、`预览/` 忽略——是否认可？
5. 以上拍板后，由用户单独批准「执行推送」这一高影响动作；本方案出具阶段**不建仓、不推送、不改配置、不提交**。
