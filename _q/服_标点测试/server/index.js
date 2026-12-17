/* =========================================================================
 * server/index.js —— 青茅山 · 权威服务端（零 npm 依赖）
 *
 * 启动：node server/index.js            （默认监听 :: 双栈，IPv6 + IPv4 映射都能连）
 * 联机客户端：http://127.0.0.1:8787/client.html 或 http://[::1]:8787/client.html
 * IPv6 公网：http://[本机全局IPv6]:8787/client.html（启动日志会打印全部可用地址）
 * 可用环境变量：PORT / HOST（默认 ::）/ DB / QM_AUTO_WS=1 开启下发页地址按 host 回填（默认关）
 * 管理：node server/admin.js list | rename <id> <nick> | addcode <code> | del <id>（3m 起无需审核）
 *
 * 架构：权威服务端 / 客户端只发意图 / 单线程命令队列 /
 *       player 与 world 分 scope / once + event_id 幂等 / SQLite 存档 /
 *       新增 tile scope（同格玩家）。随机数全部服务端 RNG。
 * ========================================================================= */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
// 阶段3j：自创蛊 / 合炼双通道（3c-3 同源算法，随机仅服务端给）
const GuCreate = require(path.join(ROOT, '自创蛊_算法.js'));
// v0.5.42：建筑体系（掌柜 / 台词 / 好感 / 功能），数据源 建筑总表.json
const BLD = require(path.join(ROOT, '建筑体系.js'));
const CRAFT = require(path.join(__dirname, '自创蛊_运行时.json'));
const CFG = E.CFG;
/* v0.5.42：舍利系只由野外／秘境掉落 —— 炼制、赌石、蛊铺、行商一律不出。
   这条口径原来只写在固定配方表上（v0.4.14），自由合炼和赌石池都是后来才加的，
   两头都漏了：金人骨×3 能炼出白银舍利蛊，赌石也能开出舍利。这里收成一个常量统一拦。 */
const SARI_NO_OUT = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'];

const TUNING = E.TUNING;
// ===== v0.3 前期玩法：时间尺度与节奏（2026-12-11，用户拍板）=====
// 口径：现实 4 小时 = 游戏 1 年（原 1 小时）。engine.js 一行不动 —— CFG 是普通对象，
// tickDays() 每次调用都读 CFG.REAL_SEC_PER_DAY，这里改的是同一个引用，sha256 不受影响。
// v0.4.5：V03 各值改为读 TUNING.成长 / 战斗 / 经济 / 猎场，单一来源 runtime/调参.json。
const V03 = {
  YEAR_SEC: TUNING.成长.游戏年现实秒,
  WIN_EXP: TUNING.成长.打怪经验,
  KO_SEC: TUNING.战斗.昏迷现实秒,
  TASK_PENALTY: TUNING.经济.悬赏超时惩罚,
  REFINE_DAYS: TUNING.经济.合炼天数.slice(),
  HEAL_MUL: TUNING.成长.每日回复倍率,
  HUNT_MAX: TUNING.猎场.上限,
  HUNT_DECAY_DAYS: TUNING.猎场.衰减天数
};
CFG.REAL_SEC_PER_DAY = V03.YEAR_SEC / CFG.DAYS_PER_YEAR;   // ≈39.45 秒/天
// r10：测试专用时钟覆盖（仅压测冒烟脚本设置 QM_TEST_SEC_PER_DAY，线上不设此环境变量则不生效）
if (process.env.QM_TEST_SEC_PER_DAY) { const _spd = Number(process.env.QM_TEST_SEC_PER_DAY); if (_spd > 0) CFG.REAL_SEC_PER_DAY = _spd; }
CFG.WIN_EXP = V03.WIN_EXP;
CFG.KO_DAYS = V03.KO_SEC / CFG.REAL_SEC_PER_DAY;           // ≈0.127 天
CFG.TASK_TIMEOUT_PENALTY = V03.TASK_PENALTY;
CFG.REFINE_DAYS = V03.REFINE_DAYS.slice();
CFG.DAILY_HEAL = (CFG.DAILY_HEAL || 0.15) * V03.HEAL_MUL;
CFG.DAILY_ZY_HEAL = (CFG.DAILY_ZY_HEAL || 0.15) * V03.HEAL_MUL;
// v0.4.5：经济常数同样以调参.json 为准（engine 默认值与之一致，这里只做覆盖）
CFG.TASK_DAYS = TUNING.经济.任务.天数;
CFG.TASK_STONE = TUNING.经济.任务.元石;
CFG.TASK_MERIT = TUNING.经济.任务.功勋;
CFG.SHOP_BUY = TUNING.经济.买价;
CFG.SHOP_SELL = TUNING.经济.卖价;
CFG.MERIT_RATE = TUNING.经济.功勋折算;
CFG.INN_HEAL = TUNING.经济.客栈回满;
CFG.REST_HP = TUNING.经济.打坐.血;
CFG.REST_ZY = TUNING.经济.打坐.真元;
const ws = require('./ws.js');
const store = require('./store.js').open(process.env.DB || path.join(__dirname, 'data', 'qingmao.db'));
// ===== v0.1.3 / C-1：L1 协议地基 + L0 埋点聚合（零外部依赖）=====
// 老帧不带 net_seq → 完全走原路径；新帧只是附加字段，不切强制更新。
const NET = require('./netlayer.js').init({
  store, dir: path.dirname(path.resolve(process.env.DB || path.join(__dirname, 'data', 'qingmao.db'))),
  dbFile: path.resolve(process.env.DB || path.join(__dirname, 'data', 'qingmao.db')),
  getPlayer: playerOf, savePlayer: savePlayer,
  // 步骤 3：锚点需要世界时钟；宏观校验取同源死口径，不另写阈值
  worldOf: () => WORLD,
  rulesOf: () => ({ pathMaxSteps: E.WORLD.PATH_MAX_STEPS,
    moveBonusOf: p => (p ? adventureOfP(p).moveBonus : 0) })
});
// ===== Tap 登录接入：独立映射表 + OpenAPI 适配层 =====
// 不碰 store / netlog / anchors / qingmao.db 三件套 / ROOT / require / npm install。
const TAPMAP = require('./tap_account_map.js').init();
const TAPAPI = require('./tap_openapi.js');
// 官方 v4：服务端只需公开 Client ID 拼 query string，不需要任何 Server Secret / 环境变量。
// mac_key 由客户端每次登录动态下发，仅在内存里签算，不落库不落日志。
const TAP_CONF = TAPAPI.configure({});
const PORT = Number(process.env.PORT || 8787);
// IPv6 公开测试：默认 '::' —— Node 在双栈系统上会同时接受 IPv6 与 IPv4 映射连接。
// 覆盖示例：HOST=0.0.0.0 强制仅 IPv4 / HOST=::1 只本机 IPv6 / HOST=:: 全局 IPv6。
const HOST = process.env.HOST || '::';

// ===== 阶段3c：版本契约（两端同源校验）=====
// 3c-r2：根 BUILD_ID.json 缺失/损坏时不再让整个服务端崩掉（挑文件覆盖的常见后果）。
// 按内置 3g 契约继续启动，游戏可用，只是日志里明确报警要求整包覆盖。
const BUILD_ID_FILE = path.join(ROOT, 'BUILD_ID.json');
const BUILD_FALLBACK = {
  build_id: '3m',
  app: '蛊仙传',
  required_intents: ["stall_list", "stall_add", "stall_buy", "stall_cancel", "gu_refine", "refine_start", "battle_start", "battle_action", "world_chat", "friend_add", "friend_accept", "friend_reject", "chat", "killmove_set", "killmove_deduce_start", "killmove_name", "killmove_delete", "gu_craft"],
  说明: '内置兜底契约：根目录 BUILD_ID.json 缺失时使用'
};
let BUILD_DOC = null, BUILD_FROM_FILE = true;
try {
  BUILD_DOC = JSON.parse(fs.readFileSync(BUILD_ID_FILE, 'utf8'));
} catch (e) {
  BUILD_FROM_FILE = false;
  BUILD_DOC = BUILD_FALLBACK;
  console.warn('[蛊仙传][警告] 读不到 BUILD_ID.json：' + e.message);
  console.warn('[蛊仙传][警告] 已按内置 3g 契约启动，游戏可用；请整包覆盖 青茅山_v3c.zip 补齐版本戳。');
}
if (!BUILD_DOC.build_id) BUILD_DOC.build_id = BUILD_FALLBACK.build_id;
if (!BUILD_DOC.app) BUILD_DOC.app = BUILD_FALLBACK.app;
if (!Array.isArray(BUILD_DOC.required_intents) || !BUILD_DOC.required_intents.length)
  BUILD_DOC.required_intents = BUILD_FALLBACK.required_intents;
const BUILD_ID = BUILD_DOC.build_id;
// v0.1.0：热更新只动前端 patch 位，服务端始终报 base=v0.1；
// 客户端按 base 比对，避免「前端 v0.1.2 / 服务端 v0.1.0」误报版本不同步。
const BUILD_BASE = BUILD_DOC.base || String(BUILD_ID).replace(/\.\d+$/, '');
const BUILD_PATCH = Number(BUILD_DOC.patch || 0);

// ---------- 权威数据 ----------
const GUDOC = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫图鉴.json'), 'utf8'));
const GU_LIST = GUDOC.蛊虫 || [];
const MECH = GUDOC.修订机制 || null;                 // 第十轮：手册修订词条（仅登记）
// 阶段2o：机制图鉴落地台账（同源统计 / 词条状态 / 还差什么），不改战斗数值
const MECH_LAND = JSON.parse(fs.readFileSync(path.join(ROOT, '机制落地台账.json'), 'utf8'));
// 阶段2p：悬赏任务池（用户文案生成，服务端权威接取 / 事件点 / 战斗怪）
const TASK_POOL = JSON.parse(fs.readFileSync(path.join(ROOT, '任务池.json'), 'utf8'));
const TASK_BY_ID = Object.fromEntries(TASK_POOL.接入.map(x => [x.id, x]));
const TASK_BOARD_TEXT = Object.assign({}, TASK_POOL.看板);
// 阶段3l：第二辑《悬赏与任务设计·按转数分辑》30 条，与第一辑并列挂榜，
// 不覆盖、不改第一辑文案；刷新时按「玩家转数摞」分别取。
const TASK_POOL_2 = JSON.parse(fs.readFileSync(path.join(ROOT, '悬赏任务池·第二辑.json'), 'utf8'));
const TASK2_BY_ID = Object.fromEntries(TASK_POOL_2.接入.map(x => [x.id, x]));
Object.assign(TASK_BY_ID, TASK2_BY_ID);
Object.assign(TASK_BOARD_TEXT, TASK_POOL_2.看板);
const TASK_BOARD_SIZE = 6;
// 阶段2r：施工单数据（基础材料商铺 / 掉落映射 / 冒险层效果 / 标记分类）
const D2 = JSON.parse(fs.readFileSync(path.join(ROOT, '2r数据.json'), 'utf8'));
// 阶段2s：三份修订版 CSV 统一收录索引（不可使用蛊只收录，图鉴详情标注状态）
const REV_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '修订蛊虫收录表.json'), 'utf8'));
const REV_IDX = {};
for (const [k, v] of Object.entries(REV_DOC.蛊虫 || {}))
  REV_IDX[k] = { 状态: v.状态, 类别: v.类别, 落地: v.落地 };
// 阶段2t / q2：图鉴主列表按三份修订 CSV（640 条）；新增材料图鉴并列 21 条
const REV_CODEX = JSON.parse(fs.readFileSync(path.join(ROOT, '修订图鉴数据.json'), 'utf8')).蛊虫 || [];
/* v0.5.7：掉落 / 商店 / 转生礼盒池只取「图鉴主列表」里的蛊 ——
 * 旧版 GU_LIST 直接取 GUDOC（275 条），其中 30 余条不在图鉴（书虫、熊力蛊、
 * 乞丐蛾（五转档）等），玩家掉落拿到却查不到条目。这里以图鉴为权威名单过滤。 */
const CODEX_NAMES = new Set((REV_CODEX || []).map(g => g && g.名称).filter(Boolean));
if (CODEX_NAMES.size) {
  const _before = GU_LIST.length;
  const _kept = GU_LIST.filter(g => CODEX_NAMES.has(g.名称));
  if (_kept.length) { GU_LIST.splice(0, GU_LIST.length, ..._kept); }
  const _dropped = _before - GU_LIST.length;
  if (_dropped > 0) console.log('[蛊仙传] 掉落池按图鉴过滤：' + _before + ' → ' + GU_LIST.length + '（剔除 ' + _dropped + ' 条图鉴外蛊）');
}
const NEW_MAT = JSON.parse(fs.readFileSync(path.join(ROOT, '新增材料图鉴.json'), 'utf8')).材料 || [];
/* ===== v0.5.40：材料分级（材料总表.json）=====
 * 转数 1~5 + 品相 凡/精/珍。掉落按玩家转数裁剪：
 *   材料转数 ≤ 玩家转数      → 正常掉
 *   材料转数 = 玩家转数 + 1  → 掉率 ×0.1（越阶偶得）
 *   材料转数 ≥ 玩家转数 + 2  → 不掉
 * 表未就位时（旧部署）自动降级为不裁剪，不影响开服。 */
let MAT_GRADE = {};
try {
  const _mg = JSON.parse(fs.readFileSync(path.join(ROOT, '材料总表.json'), 'utf8').replace(/^\uFEFF/, ''));
  MAT_GRADE = _mg.材料 || {};
  console.log('[蛊仙传] 材料分级载入：' + Object.keys(MAT_GRADE).length + ' 种');
} catch (e) { console.log('[蛊仙传] 材料总表.json 未就位，掉落分级关闭'); }
function matTurnOf(n) { const m = MAT_GRADE[n]; return m ? (Number(m.转数) || 0) : 0; }
function matGradeOf(n) { const m = MAT_GRADE[n]; return m ? (m.品相 || '凡') : '凡'; }
function matTierOk(p, n) {
  const t = matTurnOf(n);
  if (!t) return true;                       // 未登记材料不受限
  const pz = Math.max(1, Number(p && p.zhuan) || 1);
  if (t <= pz) return true;
  if (t === pz + 1) return rng() < 0.1;
  return false;
}
function matTierFilter(p, arr) { return (arr || []).filter(m => matTierOk(p, m)); }
/* ===== v0.5.40：野怪分级（野怪分级.json）=====
 * 战斗卡片显示「三转·首领 金甲犀王」。逻辑仍走 name（掉落 / 奴役 / 兽栏），只多挂 label。 */
let MOB_GRADE = {}, MOB_POINTS = {};
try {
  const _mgAll = JSON.parse(fs.readFileSync(path.join(ROOT, '野怪分级.json'), 'utf8').replace(/^\uFEFF/, ''));
  MOB_GRADE = _mgAll.怪物 || {};
  MOB_POINTS = _mgAll.点位 || {};
  console.log('[蛊仙传] 野怪分级载入：' + Object.keys(MOB_GRADE).length + ' 只 / 点位 ' + Object.keys(MOB_POINTS).length + ' 个');
} catch (e) { console.log('[蛊仙传] 野怪分级.json 未就位，战斗不显示转数阶级'); }
/* ===== 新系统：兽王阶 / 魂魄 / 升仙 / 仙窍 四张表（缺表时安全降级） ===== */
let BEAST_DOC = { 阶次: [], 溃散: { 回合: 3, 攻系数: 0.6, 防系数: 0.6, 每回合逃跑概率: 0.35 }, 野蛊: { 间隔回合: 3, 伤害系数: 0.5 } };
let BEAST_TIER = {}, BEAST_ROUT = BEAST_DOC.溃散, SOUL_DOC = {}, ASCEND_DOC = {}, APERTURE_DOC = {};
try {
  BEAST_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '兽王阶.json'), 'utf8').replace(/^\uFEFF/, ''));
  BEAST_TIER = Object.fromEntries((BEAST_DOC.阶次 || []).map(x => [x.阶, x]));
  BEAST_ROUT = BEAST_DOC.溃散 || BEAST_ROUT;
  SOUL_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '魂魄.json'), 'utf8').replace(/^\uFEFF/, ''));
  ASCEND_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '升仙.json'), 'utf8').replace(/^\uFEFF/, ''));
  APERTURE_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '仙窍.json'), 'utf8').replace(/^\uFEFF/, ''));
  console.log('[蛊仙传] 新系统表载入：兽王阶 ' + Object.keys(BEAST_TIER).length + ' 阶 / 魂魄档 ' + (SOUL_DOC.档位 || []).length + ' / 荒兽 ' + (ASCEND_DOC.荒兽 || []).length + ' / 仙窍品级 ' + Object.keys(APERTURE_DOC.品级 || {}).length);
} catch (e) { console.log('[蛊仙传] 新系统表载入失败（按旧逻辑运行）：' + (e && e.message)); }
const SOUL_GATE = (SOUL_DOC.常人极限 && SOUL_DOC.常人极限.值) || 999;
const SOUL_SWALLOW = SOUL_DOC.吞噬 || { 残魂: 1, 魂晶: 50, 魂核: 500 };
const SOUL_TAME = SOUL_DOC.奴役 || { 门槛倍率: 1.5, 奴道魂道折算: 1.2, 基础成功率: 0.5, 成功率下限: 0.1, 成功率上限: 0.95, 每万魂魄带群: 1 };
const SOUL_REFINE = SOUL_DOC.炼蛊 || { 每档成功率: 0.01, 封顶: 0.08 };
const BEAST_SOUL = SOUL_DOC.兽魂魄 || { 普通: 1, 精英: 10, 普通首领: 100 };
function decorateEnemy(e) {
  if (!e || !e.name) return e;
  const g = MOB_GRADE[e.name];
  if (g) {
    e.label = g.显示名; e.grade = g.阶级; e.zhuan = g.转数;
    /* 新系统：兽王阶（叠加在既有首领上）与魂魄值 */
    if (g.兽王阶) { e.king = true; e.beastTier = g.兽王阶; }
    e.soul = g.魂魄 != null ? Number(g.魂魄) : (g.阶级 === '首领' ? (BEAST_SOUL.普通首领 || 100) : (g.阶级 === '精英' ? (BEAST_SOUL.精英 || 10) : (BEAST_SOUL.普通 || 1)));
  }
  return e;
}
/** v0.5.42：客栈 / 酒肆打听消息 —— 只讲真数据（历练点转数、首领、材料产地），不编剧情 */
function bldRumor(p) {
  const pts = Object.keys(MOB_POINTS);
  if (pts.length) {
    const here = pts[Math.floor(rng() * pts.length)];
    const pt = MOB_POINTS[here] || {};
    const adv = pt['建议'] || (pt['转数'] ? '建议' + pt['转数'] + '转' : '');
    if (pt['首领']) return here + '（' + adv + '）深处有只「' + pt['首领'] + '」，首领级，别一个人去';
    const ns = (pt['普通怪'] || []).slice(0, 2).join('、');
    if (ns) return here + '（' + adv + '）那边' + (pt['类型'] || '有怪') + '，' + ns + '成群';
  }
  return '这一带没什么新鲜事，倒是城里几家铺子都缺料';
}
const ITEM_ALL = Object.assign({}, E.ITEM_FIXED, D2.基础材料商铺);
// 阶段3j：144 条配方里 103 个「输入材料串」在 187 种库内实物材料里没有登记。
// 按 3c 落地说明「不替你猜材料是什么」：登记为可购买实物，只按名称核对固定配方；
// 向量全 0（权重 w=T×(1+R×.2)=0），不参与 6 维匹配 / 跨转闸 / 元素闸门。
const CRAFT_EXTRA = (() => {
  const out = {}, mat = CRAFT.材料 || {};
  for (const r of Object.values(CRAFT.配方 || {}))
    for (const m of (r.输入材料 || [])) {
      const n = String(m || '');
      if (!n || mat[n] || n.includes('＋') || n.includes('×') || n.includes('／')) continue;
      out[n] = { 买价: 12, 卖价: 6, 分类: '合炼材料',
        介绍: '配方所需材料串 · 仅按名称核对固定配方，不参与 6 维向量推演', 仅配方: true };
    }
  return out;
})();
Object.assign(ITEM_ALL, CRAFT_EXTRA);

/* ===== v0.5.36：行商 / 山寨蛊铺 / 赌石场 =====
 * 口径全部收在服务端私有表（不进 engine.js，避免与其它线撞文件）：
 * 价格 / 概率 / 点位一处定义，客户端只读 cfg 下发值，不自己造口径。
 */
const SHOP35 = {
  SHOP_GU_PRICE: { 1: 60, 2: 240, 3: 900, 4: 3200, 5: 12000 },
  PEDDLER_MAT_MARKUP: 1.15,
  PEDDLER_GU_MARKUP: 1.25,
  PEDDLER_MAT_N: 8,
  PEDDLER_GU_N: 3,
  PEDDLER_SITES: [
    { id: 'guyue', 名称: '驼铃行商·沙九', 属地: '古月寨', r: 67, c: 120, 转数: [1, 2, 3] },
    { id: 'xiongjia', 名称: '皮毛行商·巴图', 属地: '熊家寨', r: 67, c: 100, 转数: [1, 2, 3] },
    { id: 'baijia', 名称: '药草行商·柳三娘', 属地: '白家寨', r: 87, c: 110, 转数: [1, 2, 3] },
    { id: 'huajiu', 名称: '花酒行商·柳七', 属地: '古月寨', r: 289, c: 178, 转数: [1, 2, 3] },   // v0.5.58：寨内「花酒行商」原本没有驻点，点开是「这里没有行商」
    { id: 'shangjia', 名称: '行商·贾六', 属地: '商家·商家城', tile: '商队棚户', 转数: [2, 3, 4] },
    { id: 'tiejia', 名称: '行商·铁算盘', 属地: '铁家·万程山', tile: '商队棚户', 转数: [2, 3, 4] }
  ],
  /* v0.5.38：寨子里的赌石摊只摆前三档（1~3 转），价格按「小摊次货」打八折 →
   * 杂等 25 / 下等 75 / 中等 240（城内 30 / 90 / 300）。寨民一场野猪 5 元石，
   * 25 元石 ≈ 5 场，中等 240 ≈ 48 场，刚好是「攒得出来、输了心疼」的量级。
   * 高等 / 特等 的 寨价 为 null → 寨摊不接这两档。 */
  GAMBLE_TIERS: [
    { key: '杂等', 转: 1, 价: 30, 寨价: 25, 材料件: [1, 2], 材料种: 1 },
    { key: '下等', 转: 2, 价: 90, 寨价: 75, 材料件: [3, 6], 材料种: 2 },
    { key: '中等', 转: 3, 价: 300, 寨价: 240, 材料件: [10, 20], 材料种: 2 },
    { key: '高等', 转: 4, 价: 1000, 寨价: null, 材料件: [32, 64], 材料种: 3 },
    { key: '特等', 转: 5, 价: 3500, 寨价: null, 材料件: [110, 220], 材料种: 3 }
  ],
  GAMBLE_GU_P: 0.05,
  GAMBLE_MAT_P: 0.60,
  GAMBLE_STONE_MIN: 0.30,
  GAMBLE_STONE_MAX: 0.80,
  /* v0.5.39：保底。同一档连续 GAMBLE_PITY-1 次没出蛊，第 GAMBLE_PITY 次强制出。
   * 按玩家 × 档位各记一份（p.gamblePity），出蛊清零、跨档不互相顶。
   * 自然 5% 下 10 次全不出的概率是 60%，保底把「实际出蛊间隔」压到最长 10 次。 */
  GAMBLE_PITY: 10
};
function splitSchool35(v) {
  return String(v || '通用').split(/[\/／、,，|｜]+/).map(x => x.trim()).filter(Boolean);
}
function guSchoolMatch35(g, schools) {
  const own = splitSchool35(g && g.流派);
  return own.some(x => (schools || []).indexOf(x) >= 0);
}
/* 赌石蛊池：修订图鉴（667 条）里「有战斗表」的蛊，按 1~5 转分组。
 * 之前用 蛊虫图鉴.json（272 条），4/5 转各只有 3 只，赌石开到高阶永远是同三只；
 * 换成这套池子后：1 转 53 / 2 转 88 / 3 转 134 / 4 转 122 / 5 转 118（共 515 只可开）。
 * 必须取「有战斗表」的，否则 guRankOf 查不到转数，会按 1 转塞进背包。 */
const GU_BATTLE_SET = (() => {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫战斗表.json'), 'utf8'));
    return new Set(Object.keys(j.蛊虫 || {}));
  } catch (e) {
    console.warn('[shop] 战斗表读取失败，赌石池退回图鉴同源：', e && e.message);
    return null;
  }
})();
const GAMBLE_GU_BY_Z = (() => {
  const m = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const seen = {};
  for (const g of REV_CODEX) {
    const z = Number(g && g.转数) || 0;
    if (z < 1 || z > 5) continue;
    if (GU_BATTLE_SET && !GU_BATTLE_SET.has(g.名称)) continue;
    if (SARI_NO_OUT.indexOf(g.名称) >= 0) continue;   // v0.5.42：赌石池不出舍利
    const k = z + '|' + g.名称;
    if (seen[k]) continue;
    seen[k] = 1;
    m[z].push(g);
  }
  return m;
})();
/** 行商 / 赌石可出的材料池：常驻可买、非酒肆专属、非配方虚拟材料 */
const PEDDLER_MATS = (() => {
  const out = [];
  for (const k of Object.keys(ITEM_ALL)) {
    const v = ITEM_ALL[k];
    if (!v || v.仅酒肆 || v.仅配方) continue;
    if (k === '青竹酒' || k === '开窍礼盒') continue;
    if (!(Number(v.买价) > 0)) continue;
    out.push(k);
  }
  return out;
})();
function guPriceOf(z, markup) {
  const base = SHOP35.SHOP_GU_PRICE[z] || 60;
  return Math.ceil(base * (markup || 1));
}
/** 本寨蛊铺：当前寨的流派 × 1~3 转，全部上架 */
function villageGuShopOf(p) {
  const fk = factionKey(p);
  const reg = (E.WORLD.REGIONS || {})[fk] || {};
  const lp = reg.流派 || [];
  const list = [];
  for (const z of [1, 2, 3])
    for (const g of (GU_BY_Z[z] || []))
      if (guSchoolMatch35(g, lp) && SARI_NO_OUT.indexOf(g.名称) < 0) list.push({ 名称: g.名称, 转数: z, 流派: g.流派 || null, 价: guPriceOf(z) });
  return { 寨: fk, 流派: lp, list,
    全部: (GU_BY_Z[1] || []).length + (GU_BY_Z[2] || []).length + (GU_BY_Z[3] || []).length };
}
/** v0.5.42：能不能上柜台 —— 舍利系（只走野外/秘境）与「可产出=false」的仙蛊/伪蛊都不卖 */
function guSellable(n) {
  if (SARI_NO_OUT.indexOf(n) >= 0) return false;
  const p = CRAFT.原型[n];
  if (p && p['可产出'] === false) return false;
  return true;
}
/** v0.5.42：建筑铺货 —— 城档决定转数（一城5 / 二城4 / 三城3 / 四城2 / 五城1 / 外城1）。
 *  蛊铺只卖该档的蛊；材料铺按 v0.5.43 法则铺货。
 *  v0.5.43 材料法则：
 *    · 三个寨子的商铺（本寨商铺 / 材料铺）常驻全部 1~3 转材料
 *    · 城内材料铺常驻 1~5 转全部材料
 *    · 4~5 转的额外来源走行商随机刷新
 *  舍利系一律不上架（只走野外／秘境）。整表按「天 + 地块 + 寨」缓存，避免每帧重算 370 条。 */
const _STOCK_CACHE = new Map();
function _stockKey(p, k, t) { return k + '|' + t + '|' + factionKey(p) + '|' + WORLD.days; }
function _matRows(maxTurn, minTurn) {
  const out = [];
  for (const n of Object.keys(MAT_GRADE)) {
    const m = MAT_GRADE[n];
    const t = Number(m && m['转数']) || 0;
    if (!t || t < (minTurn || 1) || t > maxTurn) continue;
    const sp = m['商铺'] || {};
    const price = Number(sp['买价']) || 0;
    if (!(price > 0)) continue;
    out.push({ 名称: n, 转数: t, 品相: m['品相'] || '凡', 价: price });
  }
  out.sort((a, b) => a.转数 - b.转数 || a['名称'].localeCompare(b['名称'], 'zh'));
  return out;
}
function bldStockOf(p) {
  const t = tileOf(p), b = BLD.find(t);
  if (!b) return null;
  const k = b['键'];
  if (k !== 'gu_shop' && k !== 'mat_shop' && k !== 'village_shop' && k !== 'cai_fang') return null;
  const ck = _stockKey(p, k, t);
  const hit = _STOCK_CACHE.get(ck);
  if (hit) return hit;
  const raw = BLD.tierOf(t);
  const z = raw == null ? (k === 'village_shop' ? Math.min(3, Number(p.zhuan) || 1) : 1) : (raw === 0 ? 1 : raw);
  const inVillage = k === 'village_shop' || raw == null;
  const out = { kind: k, tier: inVillage ? '一~三' : z, gu: [], mat: [] };
  if (k === 'cai_fang') {
    // v0.5.58：寨属聚材坊 —— 只卖材料，1~3 转常驻（和寨内商铺同规格），不卖蛊
    out.tier = '一~三';
    out.mat = _matRows(3, 1);
  } else if (k === 'village_shop') {
    out.gu = villageGuShopOf(p).list.slice(0, 40);
    out.mat = _matRows(3, 1);
  } else if (k === 'gu_shop') {
    out.tier = z;
    out.gu = (GAMBLE_GU_BY_Z[z] || [])
      .filter(g => guSellable(g['名称']))
      .slice(0, 60)
      .map(g => ({ 名称: g['名称'], 转数: z, 价: guPriceOf(z) }));
  } else {
    out.tier = inVillage ? '一~三' : '一~五';
    out.mat = inVillage ? _matRows(3, 1) : _matRows(5, 1);
  }
  if (_STOCK_CACHE.size > 400) _STOCK_CACHE.clear();
  _STOCK_CACHE.set(ck, out);
  return out;
}
/** 快照只发货单摘要（件数），完整货单由 bld_stock 按需拉取 —— 370 条材料不再每帧下发 */
function bldStockBrief(p) {
  const st = bldStockOf(p);
  if (!st) return null;
  return { kind: st.kind, tier: st.tier, guN: (st.gu || []).length, matN: (st.mat || []).length };
}
function inPlaceRect(p, key) {
  const pl = (E.WORLD.PLACES || {})[key];
  const rc = pl && pl.区域 && pl.区域.矩形;
  return !!rc && p.mapR >= rc.r0 && p.mapR <= rc.r1 && p.mapC >= rc.c0 && p.mapC <= rc.c1;
}
/** 脚下是否有行商：三寨固定坐标，或城市里的「商队棚户」 */
function peddlerSiteOf(p) {
  const t = tileOf(p);
  for (const site of SHOP35.PEDDLER_SITES) {
    if (site.r != null) { if (p.mapR === site.r && p.mapC === site.c) return site; continue; }
    if (site.tile && t === site.tile && inPlaceRect(p, site.属地)) return site;
  }
  return null;
}
/** 脚下是否是赌石场。
 *  商家城五城（赌石坊 / 赌石商铺 / 解石台）与铁家城街边小摊：五档全开，原价；
 *  v0.5.38 新增：三寨「演武广场」摆寨中赌石摊，只接前三档（1~3 转），走寨价。 */
function gambleHere(p) {
  const t = tileOf(p);
  const ALL = ['杂等', '下等', '中等', '高等', '特等'];
  const pity = Object.assign({}, (p && p.gamblePity) || {});
  if (/赌石坊|赌石商铺|解石台/.test(t))
    return { 名: '商家城·五城赌石场', 城: '商家·商家城', 地块: t, 档位: ALL, 寨内: false, 连败: pity };
  if (t === '街边小摊')
    return { 名: '万程山·街边赌石摊', 城: '铁家·万程山', 地块: t, 档位: ALL, 寨内: false, 连败: pity };
  const fk = factionKey(p);
  if (t === '演武广场' && (E.VILLAGES || []).indexOf(fk) >= 0)
    return { 名: '寨中赌石摊 · ' + fk, 城: fk, 地块: t,
             档位: ['杂等', '下等', '中等'], 寨内: true, 连败: pity };
  return null;
}
/* ---- 行商：货架按游戏年生成，一年一换 ---- */
function peddlerYearOf(days) { return Math.floor((days || 0) / E.CFG.DAYS_PER_YEAR); }
function genPeddlerStock(site) {
  const mats = [], gus = [];
  // v0.5.43：4~5 转材料不走常驻铺，只由行商随机刷 —— 每次至少 6 格留给高阶料
  const highPool = Object.keys(MAT_GRADE).filter(n => {
    const t = matTurnOf(n);
    return t >= 4 && t <= 5 && Number((MAT_GRADE[n]['商铺'] || {})['买价']) > 0;
  });
  const nHigh = Math.min(highPool.length, Math.max(0, SHOP35.PEDDLER_MAT_N - 2));
  for (let i = 0; i < nHigh; i++) {
    const name = highPool.splice(Math.floor(rng() * highPool.length), 1)[0];
    const base = Number((MAT_GRADE[name]['商铺'] || {})['买价']) || 700;
    mats.push({ 名称: name, 转数: matTurnOf(name), 数量: 1 + Math.floor(rng() * 2), 价: Math.ceil(base * SHOP35.PEDDLER_MAT_MARKUP) });
  }
  const pool = PEDDLER_MATS.slice();
  const n = Math.min(SHOP35.PEDDLER_MAT_N - mats.length, pool.length);
  for (let i = 0; i < n; i++) {
    const name = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const base = (ITEM_ALL[name] && ITEM_ALL[name].买价) || 10;
    mats.push({ 名称: name, 数量: 1 + Math.floor(rng() * 3), 价: Math.ceil(base * SHOP35.PEDDLER_MAT_MARKUP) });
  }
  const zones = site.转数 || [1, 2, 3];
  const used = {};
  for (let i = 0; i < SHOP35.PEDDLER_GU_N; i++) {
    const z = zones[Math.floor(rng() * zones.length)];
    const pz = (GU_BY_Z[z] || []).filter(g => !used[g.名称]);
    if (!pz.length) continue;
    const g = pz[Math.floor(rng() * pz.length)];
    used[g.名称] = 1;
    gus.push({ 名称: g.名称, 转数: z, 流派: g.流派 || null, 价: guPriceOf(z, SHOP35.PEDDLER_GU_MARKUP) });
  }
  return { mats, gus };
}
function ensurePeddlers() {
  const y = peddlerYearOf(WORLD.days);
  // v0.5.43：货架带版本号 —— 旧年份缓存里没有「4~5 转随机料」，升级后强制重刷一次
  const VER = 'v0.5.43';
  if (!WORLD.peddlers || WORLD.peddlers.year !== y || !WORLD.peddlers.stock || WORLD.peddlers.ver !== VER) {
    const stock = {};
    for (const site of SHOP35.PEDDLER_SITES) stock[site.id] = genPeddlerStock(site);
    WORLD.peddlers = { year: y, ver: VER, stock, 第几年: y + 1, bornDay: WORLD.days };
    persistWorld();
    console.log('[world] 行商换货 · 第 ' + (y + 1) + ' 年 · ' + Object.keys(stock).length + ' 处 · ver=' + VER);
  }
  return WORLD.peddlers;
}
function peddlerViewFor(p) {
  const site = peddlerSiteOf(p);
  if (!site) return null;
  const pd = ensurePeddlers();
  const st = pd.stock[site.id] || { mats: [], gus: [] };
  return { id: site.id, 名称: site.名称, 属地: site.属地, 年: pd.第几年 || 1,
           下次换货: (pd.year + 1) * E.CFG.DAYS_PER_YEAR, mats: st.mats, gus: st.gus };
}
/* ---- 赌石：五档，5% 出对应转数的蛊，其余材料包 / 回本元石 ---- */
function gambleRoll(tier, forceGu) {
  const C = SHOP35;
  const r = rng();
  if (forceGu || r < C.GAMBLE_GU_P) {
    const pool = GAMBLE_GU_BY_Z[tier.转] || [];
    if (!pool.length) return { kind: 'stone', stones: Math.max(1, Math.round(tier.价 / 2)) };
    const g = pool[Math.floor(rng() * pool.length)];
    return { kind: 'gu', gu: { 名称: g.名称, 转数: tier.转, 流派: g.流派 || null,
      图鉴: (g.机制陈述 || '').slice(0, 60) } };
  }
  if (r < C.GAMBLE_GU_P + C.GAMBLE_MAT_P) {
    const total = tier.材料件[0] + Math.floor(rng() * (tier.材料件[1] - tier.材料件[0] + 1));
    const kinds = Math.min(tier.材料种, PEDDLER_MATS.length);
    const pool2 = PEDDLER_MATS.slice(), picks = [];
    for (let i = 0; i < kinds && pool2.length; i++)
      picks.push(pool2.splice(Math.floor(rng() * pool2.length), 1)[0]);
    const out = [];
    let left = total;
    for (let i = 0; i < picks.length; i++) {
      const q = i === picks.length - 1 ? left : Math.max(1, Math.round(total / picks.length));
      left -= q;
      if (q > 0) out.push({ 名称: picks[i], 数量: q });
    }
    return { kind: 'mat', mats: out };
  }
  const pct = C.GAMBLE_STONE_MIN + rng() * (C.GAMBLE_STONE_MAX - C.GAMBLE_STONE_MIN);
  return { kind: 'stone', stones: Math.max(1, Math.round(tier.价 * pct)) };
}


// ===== 阶段2x：摊位元数据 + 统一下发（摆摊面板同源） =====
function itemMeta(name) {
  const g = REV_CODEX.find(x => x && x.名称 === name);
  if (g) {
    const parts = (E.splitSchools ? E.splitSchools(g.流派) :
      String(g.流派 || '通用').split(/[\/／、,，|｜]+/));
    return { school: (parts[0] || '通用'), turn: Number(g.转数) || 0,
             desc: g.机制陈述 || '蛊虫 · 已收录' };
  }
  const m = (MATDOC.材料 || []).find(x => x.名称 === name) ||
            (NEW_MAT || []).find(x => x.名称 === name);
  if (m) return { school: '通用', turn: 0, desc: m.作用说明 || '' };
  const it = ITEM_ALL[name];
  if (it) return { school: '通用', turn: 0, desc: it.介绍 || '' };
  return { school: '通用', turn: 0, desc: '可交易物品' };
}
function stallPayload(p, list) {
  const arr = list || [];
  const withMeta = x => Object.assign({}, x, itemMeta(x.name));
  return { type: 'stall', items: arr.map(withMeta),
           mine: arr.filter(x => x.seller === p.accountId).map(withMeta),
           fee: E.U2.STALL_FEE, stones: p.stones, accountId: p.accountId };
}
function sendStall(client, p) { client.send(stallPayload(p, WORLD.stalls || [])); }
function teleportGuOf(p) {
  const adv = D2.冒险层效果 || {};
  return (p.equipped || []).filter(n => /直达|传送/.test(JSON.stringify(adv[n] || '')));
}
function adventureOfP(p) { return E.adventureOf(D2.冒险层效果, p.equipped || []); }
function lifeBonusOf(p) { return adventureOfP(p).lifeBonusDays; }
const MATDOC = JSON.parse(fs.readFileSync(path.join(ROOT, '材料图鉴.json'), 'utf8'));
const MAT_LIST = MATDOC.材料 || [];
// 阶段2e：四至五转蛊虫收录（独立表，不进商店池 / 掉落池；只在图鉴查 4/5 转时并入）
const GU45DOC = JSON.parse(fs.readFileSync(path.join(ROOT, '四至五转蛊虫表.json'), 'utf8'));
const GU_EXT = (GU45DOC.蛊虫 || []).map(x => ({
  名称: x.名称, 转数: x.转数, 流派: x.流派 || null,
  机制陈述: x.战斗 || x.原文 || '作用原文未给出 · 待校订',
  描述: '【' + x.转数 + '转 · ' + (x.置信度 || '未标注') + '】' + (x.战斗 || x.原文 || ''),
  校订状态: x.置信度 || '未标注', 收录册: '四~五转',
  冒险: x.冒险 || '', 词条: x.词条 || [],
  // 阶段2g：机制描述补全展示字段（战斗原文已在 机制陈述，这里只补考据 / 冒险）
  机制来源: '四至五转蛊虫表 · 战斗原文',
  形态考据: [x.原文, x.订正].filter(Boolean).map(String),
  冒险层: x.冒险 ? [String(x.冒险)] : [], 机制分句: []
}));
// 阶段2b：用户提供的两份数值资料（由 建战斗数据.py 解析成权威 JSON）
const MOB_TABLE = JSON.parse(fs.readFileSync(path.join(ROOT, '历练点怪物表.json'), 'utf8'));
const GU_BOOST = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫加强表.json'), 'utf8'));
// 阶段2c：怪表映射键改为【地形值】，地点的「名」与「名·深处」都登记到同一怪表点位；
// MOB_DEEP_TILES 供 encounter 判定「只有深处高危才有首领段」。
const MOB_TILES = (() => {
  const m = {};
  for (const row of MOB_TABLE.地点映射.filter(r => r.已挂载)) {
    const P = E.WORLD.PLACES[row.地图地点];
    // 阶段2d：7 个建筑类地点已收回寨内，寨内不刷怪；怪表文件本身不动（数值留档）
    if (P && P.类别 === '寨内建筑') continue;
    const a = E.WORLD.PLACE_AREAS[row.地图地点];
    if (a) { m[a.边缘] = row.怪表点位; m[a.深处] = row.怪表点位; }
    else m[row.地图地点] = row.怪表点位;      // 兜底：怪表点位未区域化时仍可挂
  }
  // v0.5.57：兜底只给「野外类」区域；势力驻地是聚落（不该刷野猪），
  // 青茅山三寨是家（非竹林格不刷怪，竹林段由 isDanger 单独保底）。
  const WILD_CATS = ['资源', '危险', '禁地', '群山'];
  const fb = MOB_TABLE.地点映射.find(r => r.已挂载);
  if (fb) for (const [name, a] of Object.entries(E.WORLD.PLACE_AREAS)) {
    if (a.来源 === '原青茅山' || m[a.边缘]) continue;
    const P = E.WORLD.PLACES[name];
    if (!P || WILD_CATS.indexOf(P.类别) < 0) continue;
    m[a.边缘] = fb.怪表点位; if (a.深处) m[a.深处] = fb.怪表点位;
  }
  return m;
})();
const MOB_DEEP_TILES = Object.assign({}, E.WORLD.DEEP_TILES);
/* v0.5.57：江滩九点是平铺地块（没有「·深处」），首领要照刷 —— 单独放开首领段。 */
const FLAT_BOSS_TILES = (() => {
  const m = {};
  for (const n of ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄湾', '深淤', '黄口']) {
    const a = E.WORLD.PLACE_AREAS[n];
    if (a && a.边缘) m[a.边缘] = 1;
    if (a && a.深处) m[a.深处] = 1;
  }
  return m;
})();
const MOB_BY_POINT = Object.fromEntries(MOB_TABLE.历练点.map(p => [p.名称, p]));
// v0.4：高转委托借用低转点位时按阶差放大（例：五转榜仍去打四转的灵泉，
// 但怪要按五转强度结算，否则五转号一刀一个、榜等于白送）
const POINT_TIER = (() => {
  const m = {};
  for (const [k, v] of Object.entries(MOB_BY_POINT)) {
    const mm = String(v.推荐档位 || '').match(/([1-5])转/);
    m[k] = mm ? Number(mm[1]) : 1;
  }
  return m;
})();
function scaleProfile(profile, steps) {
  if (!profile || steps <= 0) return profile;
  const hpMul = Math.pow(2.4, steps), atkMul = Math.pow(2.6, steps);
  return Object.assign({}, profile, {
    HP: Math.round(profile.HP * hpMul),
    攻: Math.round(profile.攻 * atkMul),
    缩放依据: '按阶差 ×' + hpMul.toFixed(2) + ' HP / ×' + atkMul.toFixed(2) + ' 攻'
  });
}
const MOB_PLACES_SNAP = Object.fromEntries(Object.entries(MOB_TILES).map(([place, point]) => {
  const pt = MOB_BY_POINT[point];
  return [place, { 点位: point, 档位: pt.推荐档位,
    普通怪: pt.普通怪.map(x => x.名称), 首领: pt.首领 ? pt.首领.名称 : null }];
}));
const GU_BY_Z = (() => {
  const m = {};
  for (let z = 1; z <= 5; z++) m[z] = GU_LIST.filter(g => Number(g.转数) === z);
  return m;
})();
const GU_BY_NAME = Object.fromEntries(GU_LIST.map(g => [g.名称, g]));
const CODES_FILE = path.join(__dirname, 'codes.json');
function codes() {
  try { return JSON.parse(fs.readFileSync(CODES_FILE, 'utf8')).codes || []; }
  catch (e) { return ['QINGMAO-2026']; }
}
function saveCodes(arr) { fs.writeFileSync(CODES_FILE, JSON.stringify({ codes: arr }, null, 2)); }

// ---------- 服务端 RNG（不可预测） ----------
function rng() { return crypto.randomBytes(4).readUInt32LE(0) / 4294967296; }
function randInt(n) { return crypto.randomInt(0, Math.max(1, n)); }

// ---------- world scope ----------
const WORLD = {
  days: store.worldGet('days', 0),
  shops: store.worldGet('shops', null),
  refreshKey: store.worldGet('refreshKey', ''),
  peddlers: store.worldGet('peddlers', null),   // v0.5.36：行商货架（每年整批换）
  stalls: store.worldGet('stalls', []),
  shared: store.worldGet('shared', {}),
  startWall: Date.now()
};
if (!WORLD.worldChat) { WORLD.worldChat = []; persistWorld(); }
if (!WORLD.shops) { WORLD.shops = {}; E.VILLAGES.forEach(v => { WORLD.shops[v] = E.refreshShop(GU_BY_Z, v, rng); }); persistWorld(); }
function persistWorld() {
  store.worldSet('days', WORLD.days);
  store.worldSet('shops', WORLD.shops);
  store.worldSet('refreshKey', WORLD.refreshKey);
  store.worldSet('stalls', WORLD.stalls || []);
  store.worldSet('worldChat', WORLD.worldChat || []);
  store.worldSet('shared', WORLD.shared || {});
  store.worldSet('peddlers', WORLD.peddlers || null);   // v0.5.36：行商货架落档   // v0.4：多人悬赏榜（全服共享，先到先得）
}

// ---------- 连接与在线表 ----------
// 阶段2m：地图重排（三寨全局坐标变化）后，老档一次性送回本寨出生点并重建迷雾
const WORLD_REV = '3b';
const online = new Map();       // accountId -> client
const playerCache = new Map();  // accountId -> 同一份 player 对象（命令队列与世界时钟共享）
// v0.1.2：断线宽限期。socket 关闭后不立刻清会话 / 结束切磋，给「切后台再回来 / 弱网」留重连窗口；
// 重连 hello 会取消宽限并接管，超时才真正离线。零 npm 依赖、纯内存、不落档。
const grace = new Map();        // accountId -> 已断开但仍保留现场的 client
// 可用环境变量调参（自检也用这个口子缩短等待），下限 5 秒防止误配成 0
const GRACE_SPAR_MS = Math.max(5000, Number(process.env.QM_GRACE_SPAR_MS) || 20 * 1000);
const GRACE_IDLE_MS = Math.max(5000, Number(process.env.QM_GRACE_IDLE_MS) || 120 * 1000);
/* v0.4.14：按 E 盘「按核查后转数重新分类」权威名单（634 条/635 名）收敛后，
 * 从游戏里删掉的 12 只。值 = 删除时的转数，用于老存档退元石（20 × 转数）。
 *   名单查无 11：传奇蛊（稀有度称谓非蛊）、力气仙蛊（仙蛊名误入）、灵涎蛊/熊力蛊（参考蛊不入正表）、
 *                三气仙蛊（实为天气/地气/人气三只六转仙蛊）、地气/人气/天气/定仙游仙蛊（六转）、
 *                锁蛊（确认残片）、招灾蛊（原著提及未落库）
 *   异名副本  1：阴阳转生蛊（名单正名「阴阳转身蛊」，且被错做成 2850 伤害，与四转治疗蛊定位相反）
 */
const SWEPT_GU = {
  传奇蛊: 3, 力气仙蛊: 3, 灵涎蛊: 1, 三气仙蛊: 1,
  // v0.4.14：熊力蛊已恢复为合法蛊（熊家寨本命蛊），不可再进清理表
  地气仙蛊: 6, 定仙游蛊: 6, 人气仙蛊: 6, 天气仙蛊: 6, 锁蛊: 5, 招灾蛊: 3, 阴阳转生蛊: 4
};
const SWEPT_REFUND_PER_ZHUAN = 20;
function sweepRemovedGu(p) {
  const names = Object.keys(SWEPT_GU);
  let refund = 0;
  const changed = [];
  for (const n of names) {
    let hit = 0;
    for (const k of ['bag', 'equipped', 'refinedGu', 'guEggs', 'party', 'stall']) {
      if (!Array.isArray(p[k])) continue;
      const before = p[k].length;
      p[k] = p[k].filter(x => x !== n);
      hit += before - p[k].length;
    }
    if (p.damagedGu && p.damagedGu[n]) { delete p.damagedGu[n]; hit++; }
    if (p.pets && p.pets[n]) { delete p.pets[n]; hit++; }
    if (p.benming === n) p.benming = null;
    if (p.killmove && p.killmove.core === n) p.killmove.core = null;
    if (hit) { refund += SWEPT_REFUND_PER_ZHUAN * Math.max(1, SWEPT_GU[n]); changed.push(n + '×' + hit); }
  }
  p.codexSeen = (p.codexSeen || []).filter(n => !SWEPT_GU[n]);
  if (refund) {
    p.stones = (p.stones || 0) + refund;
    log(p, '【蛊表收敛】' + changed.join('、') + ' 已按权威名单移除，退回 ' + refund + ' 元石');
  }
  return changed.length;
}
// ---------- v0.4.16：信件（运营发奖励 / 物品的通道） ----------
const MAIL_MAX = 60;
function ensureMail(p) { if (!Array.isArray(p.mail)) p.mail = []; return p.mail; }
/** 超过上限时先丢最旧的「已领取」，不够再从旧到新丢 */
function mailCleanup(p) {
  const list = ensureMail(p);
  if (list.length <= MAIL_MAX) return;
  list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const keep = list.filter(m => !m.claimed);
  p.mail = (keep.length >= MAIL_MAX ? keep : keep.concat(list.filter(m => m.claimed))).slice(0, MAIL_MAX);
}
/** 发一封：o = { title, body, stones, items:[{n,k}], from } */
function sendMail(p, o) {
  ensureMail(p);
  const items = (o.items || []).filter(x => x && x.n && Number(x.k) > 0)
    .map(x => ({ n: String(x.n), k: Math.max(1, Math.floor(Number(x.k) || 1)) }));
  const stones = Math.max(0, Math.floor(Number(o.stones) || 0));
  const m = {
    id: 'M' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'),
    from: String(o.from || '蛊仙传').slice(0, 20),
    title: String(o.title || '系统信件').slice(0, 40),
    body: String(o.body || '').slice(0, 600),
    stones, items, ts: Date.now(), read: false,
    claimed: !(stones > 0 || items.length > 0)   // 无附件直接视为已领
  };
  if (o.tag) m.tag = String(o.tag).slice(0, 40);   // v0.4.18：运营信幂等标记
  p.mail.unshift(m);
  mailCleanup(p);
  savePlayer(p);
  return m;
}

function playerOf(id) {
  if (playerCache.has(id)) return playerCache.get(id);
  const p = store.player(id);
  if (p) {
    // 阶段1：老档（寨内局部坐标）一次性重映射为全局坐标，跑两次不漂移
    if (!p.global) {
      const reg = E.WORLD.REGIONS[p.village] || E.WORLD.REGIONS['古月寨'];
      p.mapR = Number(p.mapR || 0) + reg.innerR0;
      p.mapC = Number(p.mapC || 0) + reg.innerC0;
      p.pathQueue = []; p.moving = false;
      if (p.task && !p.task.faction) p.task.faction = p.village;
      if (p.task && typeof p.task.done === 'undefined') p.task.done = false;
      p.global = true;
      store.savePlayer(p.accountId, p);
    }
    // 阶段2m：三寨全局坐标重排；老档若非本版，送回本寨出生点 + 重建 explored 位图
    if (p.worldRev !== WORLD_REV) {
      const reg = E.WORLD.REGIONS[p.village] || E.WORLD.REGIONS['古月寨'];
      p.mapR = reg.birth.r; p.mapC = reg.birth.c;
      p.pathQueue = []; p.moving = false;
      p.explored = new Array(EXPL_WORDS).fill(0);
      p.marks = [];
      p.worldRev = WORLD_REV;
      store.savePlayer(p.accountId, p);
    }
    // 阶段2n：门槛字段老档兜底（只补字段，不动坐标 / explored / 背包）
    E.ensureGateFields(p);
    // 阶段2r：新增字段老档兜底，不动坐标 / 背包 / 已有蛊
    if (!p.guStock || typeof p.guStock !== 'object') p.guStock = {};
    if (!Array.isArray(p.refining)) p.refining = [];
    if (!Array.isArray(p.friends)) p.friends = [];
    if (!Array.isArray(p.chatInbox)) p.chatInbox = [];
    // 3h：杀招推演槽位老档兜底（核心位 1 + 辅助蛊 9）
    if (!p.killmove || !Array.isArray(p.killmove.aux) || p.killmove.aux.length !== 9)
      p.killmove = { core: null, aux: new Array(9).fill(null) };
    // 3i：杀招名录 / 推演任务 / 待命名（老档兜底）
    if (!Array.isArray(p.killmoves)) p.killmoves = [];
    if (!p.killmovePending) p.killmovePending = null;
    if (!p.killmoveDeduce) p.killmoveDeduce = null;
    // 3j：玉盘炼制任务 / 自创蛊登记 / 最近一次结果（老档兜底）
    if (!Array.isArray(p.craftJobs)) p.craftJobs = [];
    if (!p.customGu || typeof p.customGu !== 'object') p.customGu = {};
    if (!p.lastCraftResult) p.lastCraftResult = null;
    if (!Array.isArray(p.marks)) p.marks = [];
    for (const m of p.marks) {
      if (!m.kind) m.kind = '其他';
      if (!/^#[0-9a-fA-F]{6}$/.test(String(m.color || ''))) m.color = '#ffffff';
      else m.color = String(m.color).toLowerCase();
      const _t = Array.from(String(m.text == null ? '' : m.text).trim()).slice(0, 5).join('');
      m.text = _t || '标记';
    }
    if (p.marks.length > 10) p.marks = p.marks.slice(-10);
    // 2u：损伤蛊 / 蛊卵 / 队伍 / 摊位 / 昵称状态标记
    if (!p.damagedGu || typeof p.damagedGu !== 'object') p.damagedGu = {};
    if (!Array.isArray(p.guEggs)) p.guEggs = [];
    if (!Array.isArray(p.party)) p.party = [];
    if (!Array.isArray(p.stall)) p.stall = [];
    if (!p.nickAudit) p.nickAudit = '无需审核';
  // 阶段3a：本命 / 炼化字段老档兜底（不动坐标 / 背包 / 已装备）
  if (!Array.isArray(p.refinedGu)) {
    p.refinedGu = [];
    for (const _n of [...(p.equipped || []), ...(p.bag || [])])
      if (p.refinedGu.indexOf(_n) < 0) p.refinedGu.push(_n);
  }
  if (p.benming === undefined) p.benming = (p.refinedGu[0] || null);
  if (p.guRefine === undefined) p.guRefine = null;
  // 旧版「外来蛊自动炼化队列」直接视为已炼化并退回背包，避免老号卡死
  if (Array.isArray(p.refining) && p.refining.length) {
    for (const _x of p.refining) {
      if (_x.name) {
        (p.bag = p.bag || []).push(_x.name);
        if (p.refinedGu.indexOf(_x.name) < 0) p.refinedGu.push(_x.name);
      }
    }
    p.refining = [];
  }
    // v0.4.14：蛊表收敛后的老档清理（只动被删的 12 只，其余不碰）
    sweepRemovedGu(p);
    playerCache.set(id, p);
  }
  return p;
}
function savePlayer(p) {
  playerCache.set(p.accountId, p);       // 先更新权威内存态
  store.savePlayer(p.accountId, p);      // 再落 SQLite / 快照
}

function newPlayer(accountId, hello) {
  const birth = E.VILLAGES.includes(hello.birth) ? hello.birth : '古月寨';
  const b = (E.guRoomOf && E.guRoomOf(birth)) || E.WORLD.REGIONS[birth].birth;   // 阶段3a：出生在各寨蛊室
  const p = {
    accountId, nick: E.normNick(hello.nick) || '无名',
    gender: hello.gender === '女' ? '女' : '男',
    birth, village: birth, phase: 'kaiqiao', global: true, worldRev: WORLD_REV,
    permits: [], gatePass: {}, gateRules: [], wanted: false,
    vassalOf: '', dao: '正道', aptitudeTag: '', invited: false,
    aptitude: '', seaRatio: 0, talentRate: 0,
    kai: { step: 0, round: 0, results: [], picked: -1, done: false, settled: false, holding: false },
    zhuan: 1, xiao: 0, exp: 0, expNeed: CFG.EXP_BASE,
    hpMax: CFG.HP_BASE, hp: CFG.HP_BASE, qiaoCap: CFG.QIAO_BASE, speed: CFG.SPEED_BASE,
    power: CFG.POWER_BASE, zhenyuanMax: 0, zhenyuan: 0,
    stones: 0, merit: { 古月寨: 0, 白家寨: 0, 熊家寨: 0 },
    inventory: {}, bag: [], equipped: [], codexSeen: [], refineJobs: [],
    burnedDays: CFG.startAge * CFG.DAYS_PER_YEAR, dead: false,
    task: null, expBuffDays: 0, wineUntilDays: 0,
    mapR: b.r, mapC: b.c, moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '',
    fight: null, waitingAction: false, cooldowns: {}, buffs: {}, wet: 0, hots: {},
    lastAct: Date.now(), idle: false, logs: [],
    explored: new Array(EXPL_WORDS).fill(0), marks: [],
    // 阶段2r：A13 背包容蛊 / B17 外来蛊炼化 / D11 好友私聊
    guStock: {}, refining: [], friends: [], chatInbox: [], lifeBonusDays: 0,
    killmove: null, killmoves: [], killmovePending: null, killmoveDeduce: null,
    craftJobs: [], customGu: {}, lastCraftResult: null,
    // 阶段3a：所有蛊初始「未炼化」；guRefine 是当前手动炼化任务（最多 1 个）
    refinedGu: [], benming: null, guRefine: null,
    damagedGu: {}, guEggs: [], party: [], stall: [], nickAudit: '无需审核',
    guCare: {},         // v0.4.4：每只蛊的饱食 / 成长（惰性衰减，按现实小时算）
    pets: {},           // v0.4.12：被奴役野兽 { 蛊名: {怪,max,atk,speed,boss} }，一只蛊绑一只
    // ===== 新系统：魂魄 / 升仙 / 仙窍（全本地，旧档读到时按默认补齐） =====
    soul: 1, soulImpurity: 0, soulDaily: {}, beastGroups: 0, soulForms: [],
    ascend: null, aperture: null, xianyuan: 0, xianyuanMax: 0, xianyuanStone: 0
  };
  exploreAround(p, b.r, b.c);   // 出生视口直接算已探索，迷雾不会盖住自己脚下
  return p;
}
function log(p, s) { p.logs = (p.logs || []).concat('> ' + s).slice(-60); }
function gridOf(p) { return E.WORLD.grid; }
function tileOf(p) { return E.tileWorld(p.mapR, p.mapC); }
/* v0.5.42：脚下建筑类型（长键优先，见 建筑体系.js）。原来的 `tileOf(p)==='客栈'` 只能认出
   三寨那一格「客栈」，商家城 389 个建筑格（客栈·01 / 三转蛊虫商铺·04 / 藏蛊楼…）全部认不出来，
   所以那些格子点开只有「功能挂起」。这里统一走建筑表判定。 */
function bkeyOf(p) { const b = BLD.find(tileOf(p)); return b ? b['键'] : null; }
function isB(p, key) { return bkeyOf(p) === key; }

// ---------- 阶段2c：探索位图（迷雾） / 地图标记 ----------
// 12288 格 → 384 个 32 位整数，存档只多约 1.5KB；位运算统一 >>>0 避免符号位。
const EXPL_ROWS = E.WORLD.rows, EXPL_COLS = E.WORLD.cols;
const EXPL_WORDS = Math.ceil(EXPL_ROWS * EXPL_COLS / 32);
function ensureExplored(p) {
  if (!Array.isArray(p.explored) || p.explored.length !== EXPL_WORDS)
    p.explored = new Array(EXPL_WORDS).fill(0);
  return p.explored;
}
function exploreAround(p, r, c) {
  const a = ensureExplored(p), k = E.WORLD.VIEW_RADIUS;
  for (let rr = r - k; rr <= r + k; rr++) {
    for (let cc = c - k; cc <= c + k; cc++) {
      if (rr < 0 || rr >= EXPL_ROWS || cc < 0 || cc >= EXPL_COLS) continue;
      const i = rr * EXPL_COLS + cc, w = i >>> 5, b = i & 31;
      a[w] = (a[w] | (1 << b)) >>> 0;
    }
  }
}
function isExplored(p, r, c) {
  const a = ensureExplored(p);
  if (r < 0 || r >= EXPL_ROWS || c < 0 || c >= EXPL_COLS) return false;
  const i = r * EXPL_COLS + c;
  return ((a[i >>> 5] >>> (i & 31)) & 1) === 1;
}
/** 玩家脚下所属阵营（站在野外为 null） */
function currentFaction(p) { return E.regionFactionAt(p.mapR, p.mapC); }
/** 取商店 / 扣功绩用的键：站寨内用该寨，野外兜底本寨 */
function factionKey(p) { return currentFaction(p) || p.village; }
/* ================= 新系统：魂魄（全玩家共有） ================= */
function soulOf(p) { return Math.max(1, Math.round(Number(p && p.soul) || 1)); }
function soulView(p) {
  const v = soulOf(p); const tier = E.soulTier(v);
  const atLimit = v >= SOUL_GATE && v < 1000 && !p.ascend;
  /* r8：魂形态 = 一次性魂形蛊的使用记录（player.soulForms，上限 9）→ 每只 +1.5%，同类满 9 只合计 +18% */
  const _st = (typeof E.soulFormState === 'function') ? E.soulFormState(p) : { 已用: 0, 上限: 9, 每只: 0.015, 满额只数: 9, 满额额外: 0.045, 满额总计: 0.18, 记录: [], 频道: { 流派: {}, 兽: {}, 词: {}, 属: {} }, 记录原样: [] };
  const _docForm = (SOUL_DOC && SOUL_DOC.魂形态 && SOUL_DOC.魂形态.蛊) || {};
  const _shAll = (typeof E.SOUL_SHAPES === 'object' && E.SOUL_SHAPES) ? Object.keys(E.SOUL_SHAPES).map(k => ({ 蛊: k, 形: E.SOUL_SHAPES[k].形, 类: E.SOUL_SHAPES[k].类, 标: E.SOUL_SHAPES[k].标, 转: E.SOUL_SHAPES[k].转, 单只: (_docForm[k] && _docForm[k].单只) || '', 说明: E.SOUL_SHAPES[k].说明 })) : [];
  const _bagCnt = {}; (p.bag || []).forEach(n => { if (E.SOUL_SHAPES && E.SOUL_SHAPES[n]) _bagCnt[n] = (_bagCnt[n] || 0) + 1; });
  const _formBag = Object.keys(_bagCnt).map(k => ({ 蛊: k, 形: E.SOUL_SHAPES[k].形, 余: _bagCnt[k], 单只: (_docForm[k] && _docForm[k].单只) || '' }));
  return { 值: v, 档: tier, 名: E.soulNameOf(v), 文本: E.soulTextOf(v),
    常规上限: SOUL_GATE, 常人极限: atLimit, 杂质: Math.round((p.soulImpurity || 0) * 100),
    提示: atLimit ? ((SOUL_DOC.常人极限 || {}).提示 || '百人魂为常人极限（999）；破百途径暂未实装') : '',
    炼蛊加成: soulRefineBonus(p),
    带群上限: Math.max(1, Math.floor(v / 10000)), 已带群: p.beastGroups || 0,
    魂形态: Object.assign({}, _st, { 背包: _formBag, 已满: (_st.已用 || 0) >= (_st.上限 || 9) }), 魂形态表: _shAll,
    魂道加成: +((E.soulTier(v) * 0.12)).toFixed(2), 魂伤减免: Math.min(0.5, E.soulTier(v) * 0.10).toFixed(2) };
}
function soulRefineBonus(p) { return Math.min(Number((SOUL_REFINE && SOUL_REFINE.封顶) || 0.08), E.soulTier(soulOf(p)) * Number((SOUL_REFINE && SOUL_REFINE.每档成功率) || 0.01)); }
function soulAdd(p, n, why, bypassCap) {
  const before = soulOf(p); let v = before + Math.round(Number(n) || 0); let capped = false;
  if (v > SOUL_GATE && before < 1000 && !p.ascend && !bypassCap) { v = SOUL_GATE; capped = true; }
  v = Math.max(1, Math.min(1e9, v)); p.soul = v;
  log(p, '魂魄 ' + (v >= before ? '+' : '') + (v - before) + (why ? '（' + why + '）' : '') + ' → ' + E.soulTextOf(v));
  if (capped) log(p, '⚠ ' + ((SOUL_DOC.常人极限 || {}).提示 || '百人魂为常人极限，再进一步须魂道手段'));
  return v;
}
function isSlavePath(p) {
  for (const n of (p.equipped || [])) { const g = E.GU_SKILLS[n]; if (g && /奴道|魂道/.test(String(g.流派 || ''))) return true; }
  return false;
}
/* ================= 新系统：升仙 / 仙窍 / 荒兽 ================= */
function renqiOf(p) {
  const lv = E.levelStats(p.zhuan || 1, p.xiao || 0);
  const soulT = E.soulTier(soulOf(p));
  const guCnt = (p.refinedGu || []).length;
  const days = Math.floor(WORLD.days || 0);
  return Math.round(lv.power / 40 + (p.zhuan || 1) * 8 + soulT * 14 + Math.min(20, guCnt) * 2 + Math.min(20, days / 30));
}
/* ===== r9 升仙细化（照原著）：纳气平衡 / 品级评分 / 福地信息 ===== */
/** 纳气带宽：5 + floor(人气/40)（人气越高，三气可容忍的差距越大） */
function ascendBandOf(人气) { return 5 + Math.floor((Number(人气) || 0) / 40); }
/** 三气极差 */
function ascendSpreadOf(a) { const n = (a && a.纳气) || {}; const vs = [n.天气 || 0, n.地气 || 0, n.人气 || 0]; return Math.max.apply(null, vs) - Math.min.apply(null, vs); }
/** 三气均量（「融合的天地人三气越多，福地越高等」） */
function ascendAvgOf(a) { const n = (a && a.纳气) || {}; return ((n.天气 || 0) + (n.地气 || 0) + (n.人气 || 0)) / 3; }
/** 平衡：三气都 ≥ 50 且极差 ≤ 带宽（之后即可放蛊） */
function ascendBalancedOf(a, bw) { const n = (a && a.纳气) || {}; const vs = [n.天气 || 0, n.地气 || 0, n.人气 || 0]; return Math.min.apply(null, vs) >= 50 && (Math.max.apply(null, vs) - Math.min.apply(null, vs)) <= bw; }
/** 品级评分 v2：0.30×人气/阈值 + 0.15×魂魄档/4 + 0.15×资质(seaRatio 归一) + 0.40×纳气均量/100；十绝体直判特等 */
function ascendGradeOf(p, avg) {
  const rq = renqiOf(p), th = (ASCEND_DOC.前置 || {}).人气阈值 || 110;
  const st = E.soulTier(soulOf(p));
  const zz = E.clamp((((Number(p.seaRatio) || 0.5) - 0.3) / 0.5), 0, 1);
  const score = 0.30 * Math.min(1, rq / th) + 0.15 * Math.min(1, st / 4) + 0.15 * zz + 0.40 * Math.min(1, (Number(avg) || 0) / 100);
  const J = ASCEND_DOC.品级判定 || {};
  const T = { 特等: (J.特等 && J.特等.分 && J.特等.分[0]) || 0.75, 上: (J.上 && J.上.分 && J.上.分[0]) || 0.55, 中: (J.中 && J.中.分 && J.中.分[0]) || 0.36 };
  let 品级 = score >= T.特等 ? '特等' : score >= T.上 ? '上' : score >= T.中 ? '中' : '小';
  if (String(p.physique || '').indexOf('十绝') >= 0) 品级 = '特等';
  return { 品级, 分: Math.round(score * 1000) / 1000 };
}
function ascendPrecheck(p) {
  const A = ASCEND_DOC.前置 || { 转数: 5, 小境: 3, 魂魄: 999, 人气阈值: 110, 材料: {} };
  const miss = [];
  if ((p.zhuan || 1) !== (A.转数 || 5) || (p.xiao || 0) !== (A.小境 || 3)) miss.push('须五转·巅峰');
  if (soulOf(p) < (A.魂魄 || 999)) miss.push('魂魄须 ≥ ' + (A.魂魄 || 999) + '（百人魂·常人极限）');
  const rq = renqiOf(p);
  if (rq < (A.人气阈值 || 110)) miss.push('人气须 ≥ ' + (A.人气阈值 || 110) + '（当前 ' + rq + '）');
  for (const m of Object.keys(A.材料 || {})) if ((p.inventory[m] || 0) < A.材料[m]) miss.push('材料【' + m + '】×' + A.材料[m] + '（有 ' + (p.inventory[m] || 0) + '）');
  if (!p.benming) miss.push('须有本命蛊（放蛊要用）');
  return { ok: !miss.length, miss, 人气: rq, 人气阈值: A.人气阈值 || 110 };
}
function ascendView(p) {
  if (!p.ascend) {
    if ((p.zhuan || 1) >= 6) return { 步: 5, 已升仙: true, 完成: true, 纳气: null, 带宽: 0, 品级: p.aperture ? p.aperture.品级 : '', 师法: p.ascendChoice || '', 人气: renqiOf(p), 前置: null };
    return { 步: 0, 已升仙: false, 纳气: null, 带宽: 0, 品级: '', 师法: '', 完成: false, 人气: renqiOf(p), 前置: ascendPrecheck(p) };
  }
  const a = p.ascend;
  const _avg = ascendAvgOf(a), _sp = ascendSpreadOf(a), _bw = a.带宽 || ascendBandOf(renqiOf(p));
  const _v = { 步: a.步, 纳气: a.纳气 || null, 带宽: _bw, 品级: a.品级 || '', 师法: a.师法 || '',
    完成: (a.步 || 1) >= 5, 人气: renqiOf(p), 前置: (a.步 || 1) === 1 ? ascendPrecheck(p) : null };
  if ((a.步 || 0) === 2 || (a.步 || 0) === 3) { _v.极差 = _sp; _v.均量 = Math.round(_avg * 10) / 10; _v.可放蛊 = (_bw ? ascendBalancedOf(a, _bw) : false); _v.预估 = ascendGradeOf(p, _avg).品级; }
  return _v;
}
/** 仙元石换算比（r10，口径订正）：每 1 颗本转仙元可凝结 N 颗仙元石；六转 1 青提仙元 = 1 仙元石（1:1），七转 1 红枣仙元 = 2 仙元石（即 1 石 = 0.5 颗七转仙元），八转 1 = 4 石（0.25 颗），九转 1 = 8 石（0.125 颗）；凝结/吸收同比例 */
function xyStoneRatioOf(p) { const m = (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 }; const z = Math.max(6, Math.min(9, (p && p.zhuan) || 6)); return Number(m[['六转', '七转', '八转', '九转'][z - 6]]) || 1; }
/** 仙窍品级容量（仙元池上限） */
function xyCapOf(p) { const a = p.aperture; if (!a) return 0; const m = { 小: 100, 中: 200, 上: 320, 特等: 480 }; return (m[a.品级] || 100) + (p.xiao || 0) * 20 + Math.max(0, (p.zhuan || 6) - 6) * 40; }
function apertureView(p) {
  const a = p.aperture; if (!a) return null;
  const g = (APERTURE_DOC.品级 || {})[a.品级] || {};
  const _day = Math.floor(WORLD.days || 0), _start = a.起 != null ? a.起 : _day, _el = Math.max(0, _day - _start);
  return { 品级: a.品级, 名: g.名 || a.品级, seed: a.seed || 0, 行: a.行 || g.行, 列: a.列 || g.列,
    亩: g.亩 || '', 光阴支流: g.光阴支流 || '', 时光流速: g.时光流速 || 0, 时光流速口径: g.时光流速口径 || '', 仙元名: g.仙元名 || '青提仙元', 原著年产: g.原著年产 || '',
    灾劫: { 转: p.zhuan || 6, 已渡: a.劫 || { 地灾: 0, 天劫: 0 }, 距地灾天: Math.max(0, 3650 - (_el % 3650)), 距天劫天: Math.max(0, 36500 - (_el % 36500)), 规则: (ASCEND_DOC.灾劫 || {}) },
    月产仙元: a.月产仙元 || g.月产仙元 || [1, 2], 结算周期天: 30, 下次结算天: Math.max(0, 30 * (Math.floor(_day / 30) + 1) - _day),
    仙元: p.xianyuan || 0, 仙元上限: p.xianyuanMax || 0,
    仙元石: p.xianyuanStone || 0, 仙元石比: xyStoneRatioOf(p), 仙元石比单位: '每 1 颗本转仙元可凝结的仙元石颗数', 仙元石比表: (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 },
    位置: a.位置 || { 行: Math.floor((g.行 || 24) / 2), 列: Math.floor((g.列 || 32) / 2) },
    建筑: a.建筑 || [], 已挖: a.已挖 || [], 账本: { 仙元: (a.账本 && a.账本.仙元) || 0, 上月: (a.账本 && (a.账本.上月 != null ? a.账本.上月 : a.账本.昨日)) || 0, 累计: (a.账本 && a.账本.累计) || 0 },
    灵田: a.灵田 || [], 兽栏: a.兽栏 || [], 在窍内: !!p.inAperture };
}
/** 客户端/服务端同一套：由 seed 推矿脉位置（纯函数，不依赖地图噪声） */
function apexHash(seed, i, j) { let h = ((seed | 0) ^ Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function apexLayout(seed, R, C) {
  const 矿 = []; const n矿 = Math.max(3, Math.round(R * C / 260));
  for (let k = 0; k < n矿 * 8 && 矿.length < n矿; k++) {
    const r = 1 + Math.floor(apexHash(seed, k, 7) * (R - 2)), c = 1 + Math.floor(apexHash(seed, k, 11) * (C - 2));
    if (!矿.some(x => x.行 === r && x.列 === c)) 矿.push({ 行: r, 列: c });
  }
  return { 矿 };
}
function apertureInit(p, 品级) {
  const g = (APERTURE_DOC.品级 || {})[品级] || (APERTURE_DOC.品级 || {}).小 || { 行: 24, 列: 32, 月产仙元: [1, 2], 初始仙元: 3 };
  const day = Math.floor(WORLD.days || 0);
  const seed = Math.abs(E.hashStr(String(p.id) + ':' + day + ':' + 品级)) % 1000000007;
  p.aperture = { 品级, seed, 行: g.行, 列: g.列, 月产仙元: g.月产仙元 || [1, 2],
    位置: { 行: Math.floor(g.行 / 2), 列: Math.floor(g.列 / 2) },
    建筑: [], 已挖: [], 账本: { 仙元: 0, 上月: 0, 累计: 0 }, 灵田: [], 兽栏: [], 起: day, 劫: { 地灾: 0, 天劫: 0 }, 上次结算月: Math.floor(day / 30) };
  p.xianyuan = Math.max(Number(p.xianyuan) || 0, g.初始仙元 || 3);
  p.xianyuanStone = Math.max(0, Math.floor(Number(p.xianyuanStone) || 0));
  p.xianyuanMax = xyCapOf(p);
  return p.aperture;
}
/** 仙窍月结（r10，worldTick 调）：每 30 游戏天结算一次，按品级区间 + seed 当月复算，不信客户端上报
 *  月产 1~5 颗（仙元极稀有）：小 1–2 / 中 2–3 / 上 3–4 / 特等 4–5；不再是日结 */
function apertureDaily(p) {
  const a = p.aperture; if (!a) return;
  const day = Math.floor(WORLD.days || 0);
  const month = Math.floor(day / 30);
  if (a.上次结算月 == null && a.上次结算 != null) { a.上次结算月 = Math.floor(Number(a.上次结算) / 30); delete a.上次结算; }
  if (a.上次结算月 == null) a.上次结算月 = month;
  if (a.上次结算月 >= month) return;
  const from = Math.max(a.上次结算月, month - 120);   // 离线跨多月逐月补结，最多 120 月
  const g = (APERTURE_DOC.品级 || {})[a.品级] || {}; const rg = g.月产仙元 || a.月产仙元 || [1, 2];
  let total = 0, last = 0;
  a.账本 = a.账本 || { 仙元: 0, 上月: 0, 累计: 0 };
  for (let m = from + 1; m <= month; m++) {
    const h = apexHash(a.seed, m, 3);
    let gain = Math.round(rg[0] + (rg[1] - rg[0]) * h);
    gain = Math.max(1, Math.min(5, gain));
    total += gain; last = gain;
  }
  a.账本.上月 = last; a.账本.仙元 = (a.账本.仙元 || 0) + total; a.账本.累计 = (a.账本.累计 || 0) + total;
  p.xianyuanMax = xyCapOf(p);
  p.xianyuan = Math.min(p.xianyuanMax, (p.xianyuan || 0) + total);
  a.上次结算月 = month;
  log(p, '仙窍月结（第 ' + (month + 1) + ' 月）：+ ' + total + ' 仙元（' + (g.名 || a.品级) + ' 月产 ' + rg[0] + '~' + rg[1] + '，账本累计 ' + a.账本.累计 + '）');
}
function apertureEnter(p) {
  if (!p.aperture) return '你还没有仙窍（须先升仙）';
  if (p.fight) return '战斗中不能入仙窍';
  p.inAperture = true; p.aperturePos = p.aperture.位置 || { 行: 0, 列: 0 };
  return '';
}
function apertureMove(p, dr, dc) {
  const a = p.aperture; if (!a || !p.inAperture) return;
  if (Math.abs(dr | 0) + Math.abs(dc | 0) !== 1) return;
  const pos = p.aperturePos || (p.aperturePos = { 行: a.位置.行, 列: a.位置.列 });
  const nr = E.clamp((pos.行 | 0) + (dr | 0), 0, (a.行 || 24) - 1), nc = E.clamp((pos.列 | 0) + (dc | 0), 0, (a.列 || 32) - 1);
  pos.行 = nr; pos.列 = nc; a.位置 = { 行: nr, 列: nc };
}
function huangOf(name) { return (ASCEND_DOC.荒兽 || []).find(h => h.名称 === name) || null; }
function huangProfile(h) { return { 名称: h.名称, HP: h.HP, 攻: h.攻, 减伤: (h.减伤 || 0) / 100, 速: h.速, 转数: h.转数 || 6, 阶级: h.阶级 || '首领' }; }

function recalcStats(p) {
  if (!p.soul || p.soul < 1) p.soul = 1;
  const s = E.levelStats(p.zhuan, p.xiao);
  const hr = p.hpMax > 0 ? p.hp / p.hpMax : 1, zr = p.zhenyuanMax > 0 ? p.zhenyuan / p.zhenyuanMax : 1;
  p.hpMax = s.hpMax;
  /* v0.4.14 血瑰蛊：永久提升最大生命 10%（比例法，基数随初始最大生命一起涨） */
  if (p.bloodRose) p.hpMax = Math.round(p.hpMax * 1.10);
  p.qiaoCap = s.qiaoCap; p.speed = s.speed;
  /* v0.4.14：空窍里「每游戏天成长」被动（白豕 / 黑豕）计入面板力量 */
  p.worldDays = (typeof WORLD !== 'undefined' && WORLD.days) || p.worldDays || 0;
  const _pas = E.equipPassiveOf(p.equipped || [], p.worldDays, p.equipSince || {}, { zhuan: p.zhuan });
  /* 棕熊本力：永久力量（powerBonus）单独累加，不随转数重算被覆盖 */
  p.power = s.power + Math.round(_pas.growAdd || 0) + (Number(p.powerBonus) || 0);
  p.zhenyuanMax = E.zhenyuanMaxOf(p.qiaoCap, p.seaRatio);
  p.hp = E.clamp(Math.round(p.hpMax * hr), 0, p.hpMax);
  p.zhenyuan = E.clamp(Math.round(p.zhenyuanMax * zr), 0, p.zhenyuanMax);
  /* 新系统·升仙：六转起真元整条换成仙元（六转以下蛊免真元；六转蛊每次 1 仙元） */
  if ((p.zhuan || 1) >= 6) {
    p.zhenyuanMax = 0; p.zhenyuan = 0;
    p.xianyuanMax = xyCapOf(p);
    p.xianyuan = E.clamp(Number(p.xianyuan) || 0, 0, p.xianyuanMax);
  } else { p.xianyuanMax = 0; p.xianyuan = 0; }
}

// ---------- 阶段2r：A13 背包容蛊 / B17 外来蛊炼化 ----------
/** 阶段3a：所有获得的蛊（本命 / 掉落 / 交易 / 兑换 / 自炼）一律「未炼化」。
 *  玩家在背包点开蛊虫 → 选「炼化」→ 一游戏日 → 才可装入空窍。 */
// ===== v0.1.8：悬赏并发（最多同时 3 条）=====
// p.tasks 为权威数组；p.task 保留为「主任务」镜像，老前端 / 老代码继续可读。
const TASK_CAP = 3;
function taskList(p) {
  if (!Array.isArray(p.tasks)) p.tasks = p.task ? [p.task] : [];
  return p.tasks;
}
function syncTask(p) {
  const L = taskList(p);
  p.task = L[0] || null;
  return L;
}
function pickTask(p, id, doneOnly) {
  const L = syncTask(p);
  if (id) { const t = L.find(x => String(x.id) === String(id)); if (t && (!doneOnly || t.done)) return t; }
  return L.find(x => doneOnly ? x.done : (!x.done && x.event && !x.event.done)) || null;
}
// 历史地形别名：老存档 / 旧热更残留的「寒潭·老千八」一律显示新名
const TILE_ALIAS = Object.freeze({
  '寒潭·老千八': '寒潭', '寒潭·老千八·深处': '寒潭深处',
  '寒潭·老千八深处': '寒潭深处', '寒潭老千八': '寒潭', '寒潭老千八深处': '寒潭深处'
});
function tileName(x) { return TILE_ALIAS[x] || x; }

// ===== v0.1.0：开局礼物 =====

// 新注册账号背包放入 10 个「开窍礼盒」，每个可任选一只「一转且可使用」的蛊。
const GIFT_ITEM = '开窍礼盒';

// v0.4.17 测试服福利：新注册角色直接到账的元石。正式服把它改回 0 即可停发。
const NEW_PLAYER_STONES = 1000;

// ===== v0.2.2 主线·升转 =====
// 每升一个大境界（转数 +1）送 1 个「N 转礼盒」，可任选一只该转数且实际可用的蛊。
// 境界上限锁在五转·巅峰：不允许进入六转及以后。
const MAX_ZHUAN = 5;
const MAX_XIAO = 3;
const RANK_CN = ['', '一', '二', '三', '四', '五'];
const MAX_REALM_CN = '五转·巅峰';
const rankGiftItem = z => (RANK_CN[z] || '') + '转礼盒';
/** 礼盒名 → 可开的转数（开窍礼盒=1，2~5 转礼盒=对应转数），非法返回 0 */
function giftRankOf(item) {
  if (!item) return 0;
  if (item === GIFT_ITEM) return 1;
  for (let z = 2; z <= MAX_ZHUAN; z++) if (item === rankGiftItem(z)) return z;
  return 0;
}
/** 是否已到本作顶点（五转巅峰） */
const isAtRealmCap = p => (p.zhuan || 1) >= 6 ? ((p.xiao || 0) >= MAX_XIAO) : ((p.zhuan || 1) >= MAX_ZHUAN && (p.xiao || 0) >= MAX_XIAO);

const GIFT_POOLS = (() => {
  const out = {};
  // v0.1.8：不可用蛊一律禁选（内建标记 + 不可使用蛊虫表 + 一转实际可释放）
  const bad = new Set();
  try {
    const tbl = JSON.parse(fs.readFileSync(path.join(ROOT, '不可使用蛊虫表.json'), 'utf8'));
    const g = tbl['蛊虫'] || {};
    for (const k of (Array.isArray(g) ? g : Object.keys(g))) {
      const nm = typeof k === 'string' ? k : (k && (k['蛊名'] || k['名称'])) || '';
      if (nm) bad.add(nm);
    }
  } catch (e) { /* 表缺失时退化为内建标记，不阻断启动 */ }
  for (const name of Object.keys(E.GU_SKILLS || {})) {
    const z = E.guRankOf(name);
    if (!z || z < 1 || z > MAX_ZHUAN) continue;
    const sk = E.GU_SKILLS[name] || {};
    if (sk.禁用 || sk.不可使用 || sk.仅收录) continue;
    if (bad.has(name)) continue;
    // v0.1.8：不可用蛊一律禁选（内建标记 + 不可使用蛊虫表 + 该转数实际可释放）
    if (typeof E.canCastGu === 'function' && !E.canCastGu(name, z)) continue;
    (out[z] = out[z] || []).push(name);
  }
  for (const z of Object.keys(out)) out[z].sort();
  return out;
})();
/** 一转池（老接口，开窍礼盒沿用） */
const GIFT_POOL = GIFT_POOLS[1] || [];
/* v0.5.27：多转系列蛊（驭兽蛊 1~5 转 / 奴隶蛊 1~5 转）——
 * 系统给蛊时按玩家当前转数取「不超过玩家的最高档」，不再把高转蛊塞成用不了的蛊卵。
 * 非多转蛊保持 grantGu 原有的「超转 → 未炼化蛊卵」口径不动。 */
const REV_TURN = Object.fromEntries((REV_CODEX || []).map(g => [g.名称, Number(g.转数) || 0]));
const GU_SERIES_OF = {}, GU_SERIES_TURNS = {};
for (const g of (REV_CODEX || [])) {
  if (!g || !g.系列) continue;
  GU_SERIES_OF[g.名称] = g.系列;
  (GU_SERIES_TURNS[g.系列] = GU_SERIES_TURNS[g.系列] || []).push({ 名称: g.名称, 转数: Number(g.转数) || 1 });
}
function turnFitName(p, name) {
  if (!name) return name;
  const z = Number(REV_TURN[name] || (GU_BY_NAME[name] || {}).转数 || E.guRankOf(name) || 0);
  const pz = Number(p && p.zhuan) || 1;
  if (!z || z <= pz) return name;
  const ser = GU_SERIES_OF[name];
  if (!ser) return name;
  const cand = (GU_SERIES_TURNS[ser] || []).filter(x => x.转数 <= pz).sort((a, b) => b.转数 - a.转数)[0];
  return cand ? cand.名称 : name;
}
function grantGu(p, name, source) {
  if (!name) return;
  if (!p.codexSeen.includes(name)) p.codexSeen.push(name);
  const gr = E.guRankOf(name) || (GU_BY_NAME[name] || {}).转数 || 1;
  // 六转及以上为仙蛊（仙蛊唯一）：玩法未定，当前版本不开放任何获取途径（2026-12-16）
  if (Number(gr) >= 6) { log(p, '【' + name + '】乃六转仙蛊——仙蛊唯一，当前版本不开放获得'); return; }
  if (gr > p.zhuan) {
    p.guEggs = p.guEggs || []; p.guEggs.push(name);
    log(p, '获得【' + name + '】· ' + gr + ' 转高于当前境界，暂存未炼化蛊卵');
    return;
  }
  p.bag = p.bag || []; p.bag.push(name);
  p.refinedGu = p.refinedGu || [];
  // 同名蛊可有多只：只要有一只未炼化，背包里就还能再炼化
  log(p, '获得未炼化蛊【' + name + '】（' + source + '）· 在背包点开它选「炼化」');
}
/** 阶段3a：手动炼化到期 → 记为已炼化并退回背包；第一只炼化完成的蛊自动成为本命蛊。
 *  本命蛊只作标记，不提供任何战斗加成；不可随意替换。 */
function settleRefining(p) {
  const g = p.guRefine;
  if (!g || WORLD.days < (g.untilDays || 0)) return;
  const name = g.name;
  p.bag = p.bag || []; p.bag.push(name);
  p.refinedGu = p.refinedGu || [];
  // 已炼化名单按「名字」去重；同名多只只需炼化一只即可全部使用
  const existed = p.refinedGu.indexOf(name) >= 0;
  if (!existed) p.refinedGu.push(name);
  if (!p.benming) {
    p.benming = name;
    log(p, '【' + name + '】成为你的本命蛊（本命不可随意替换，对战斗无影响）');
  }
  log(p, '炼化完成【' + name + '】· 已可装入空窍');
  p.guRefine = null;
}
/** 阶段2t/2u：合炼到期结算（成功率 + 炼蛊加成已在发起时算好；失败按 30/60/10 判蛊状态） */
function settleRefineJobs(p) {
  if (!p.refineJobs || !p.refineJobs.length) return;
  const left = [];
  const cap = E.qiaoSlots(p.zhuan, p.xiao);
  for (const j of p.refineJobs) {
    if (WORLD.days < (j.untilDays || 0)) { left.push(j); continue; }
    if (rng() < (j.率 || 0)) {
      if (j.本命投入 && j.本命名称) {
        if (p.benming === j.本命名称) p.benming = null;
        log(p, '本命蛊【' + j.本命名称 + '】已炼入【' + j.输出 + '】，本命蛊位空出（可再炼化一只蛊成为本命蛊）');
      }
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 → 合炼变异率；变异产物额外属性加成 */
      const _mr = Math.max(0, Number(j.变异率) || 0);
      if (_mr > 0 && rng() < _mr) {
        grantGu(p, j.输出, '变异');
        p.mutantGu = p.mutantGu || {};
        const _q = Math.max(1, 1 + Math.round((Number(j.变异品质) || 0) * 10));
        p.mutantGu[j.输出] = Math.max(Number(p.mutantGu[j.输出]) || 0, _q);
        log(p, '合炼变异！【' + j.名称 + '】→ 获得变异【' + j.输出 + '】（额外 +' + _q + ' 档，战斗蛊伤每档 +3%）');
        continue;
      }
      grantGu(p, j.输出, '自炼');
      log(p, '合炼成功【' + j.名称 + '】→ 获得【' + j.输出 + '】');
      continue;
    }
    /* v0.5.59：本命蛊合炼失败绝不损失 —— 整只完好归还（不损伤、不死亡）并恢复本命蛊身份；
       其余参与蛊沿用 2u 的 30% 死亡 / 60% 损伤 / 10% 完好；材料一律不返还。
       新系统·魂魄是成长属性：合炼失败不扣魂魄（2026-12-16 口径） */
    const outcome = E.refineFailure(rng);
    const inputs = (j.投入蛊 || []).slice();
    const bm = (j.本命投入 && j.本命名称) ? j.本命名称 : null;
    const giveBack = n => {
      p.bag = p.bag || [];
      if (p.bag.length < cap) p.bag.push(n);
      else { p.guStock = p.guStock || {}; p.guStock[n] = (p.guStock[n] || 0) + 1; }
    };
    if (bm) {
      const bi = inputs.indexOf(bm);
      if (bi >= 0) inputs.splice(bi, 1);          // 其中 1 只是本命蛊 → 单独完好归还
      giveBack(bm);
      if (!p.benming) p.benming = bm;
      log(p, '合炼失败【' + j.名称 + '】· 本命蛊【' + bm + '】完好无损归还（不损失、不损伤）' + (p.benming === bm ? '，仍为本命蛊' : ''));
    }
    if (outcome === 'intact') {
      inputs.forEach(giveBack);
      log(p, '合炼失败【' + j.名称 + '】· 10% 蛊完好无损，参与蛊已返还；材料不返还');
    } else if (outcome === 'damaged') {
      p.damagedGu = p.damagedGu || {};
      const until = WORLD.days + E.U2.FAIL.damageDays;
      inputs.forEach(n => {
        if (bm && n === bm) { giveBack(n); return; }   // 同名普通副本不连带标记损伤（damagedGu 按名字记，会误伤已归还的本命蛊）
        giveBack(n); p.damagedGu[n] = until;
        (p.equipped = p.equipped || []).length && (p.equipped = p.equipped.filter(x => x !== n));
      });
      log(p, '合炼失败【' + j.名称 + '】· 60% 参与蛊损伤（' + E.U2.FAIL.damageDays +
        ' 游戏天内效果不生效 / 不可使用 / 不可继续合炼）；材料不返还');
    } else {
      log(p, '合炼失败【' + j.名称 + '】· 30% 参与蛊死亡，不返还；材料不返还');
    }
  }
  p.refineJobs = left;
}

/** ==================== 阶段3i：杀招推演 / 数值 / 存档 / 释放 ==================== */
function kmSlotsOf(p) {
  const k = p.killmove || {}, aux = Array.isArray(k.aux) ? k.aux.slice(0, 9) : [];
  while (aux.length < 9) aux.push(null);
  return [k.core || null].concat(aux.map(x => x || null));
}
/** 蛊虫基础数值：优先战斗表；未收录蛊按转数档位兜底，保证杀招永远能算出来 */
function kmGuVal(n) {
  const s = E.GU_SKILLS[n];
  const rank = E.guRankOf(n) || (GU_BY_NAME[n] && GU_BY_NAME[n].转数) || (s && s.转数) || 1;
  let dmg = 0;
  if (s) {
    dmg = Number(s.伤害) || 0;
    if (!dmg) for (const q of (s.effects || []))
      if (['damage', 'shield', 'heal', 'heal_pct'].includes(q.type))
        dmg += (Number(q.value) || 0) * (Number(q.count) || 1);
  }
  if (!dmg) dmg = 50 * Math.max(1, rank);
  const zy = s ? Math.max(0, Number(s.真元) || 0) : 50 * Math.max(1, rank);
  const cd = s ? Math.max(0, Number(s.冷却) || 0) : 1;
  const traits = (s && Array.isArray(s.词条)) ? s.词条.slice() : [];
  const moon = !!(s && s.带月相词条);
  if (moon && !traits.includes('月相')) traits.push('月相');
  return { dmg, zy, cd, traits, moon, rank };
}
/** 数值口径：核心×1.4 + Σ辅助×1.2 向上取整；真元=Σ×0.8；冷却=平均向上取整且≥1；词条聚合 */
function kmStats(slots, p) {
  const all = slots.filter(Boolean), core = slots[0], aux = slots.slice(1).filter(Boolean);
  const v = n => kmGuVal(n);
  const value = Math.ceil((core ? v(core).dmg * 1.4 : 0) +
    aux.reduce((a, n) => a + v(n).dmg * 1.2, 0));
  const zy = Math.ceil(all.reduce((a, n) => a + v(n).zy, 0) * 0.8);
  const cd = Math.max(1, Math.ceil(all.reduce((a, n) => a + v(n).cd, 0) / Math.max(1, all.length)));
  const cnt = {}, traits = [];
  all.forEach(n => v(n).traits.forEach(t => {
    cnt[t] = (cnt[t] || 0) + 1;
    if (!traits.includes(t)) traits.push(t);
  }));
  const moon = all.some(n => v(n).moon);
  const statusLayers = [], effects = [];
  const DOT = ['灼烧', '中毒', '冻伤', '潮湿', '禁疗'];
  traits.forEach(t => {
    const c = cnt[t] || 1;
    if (DOT.includes(t)) statusLayers.push({ name: t, layers: Math.max(2, c) });
    if (t === '吸血') effects.push({ type: 'lifesteal', value: Math.min(0.6, 0.2 * c) });
    if (t === '护盾') effects.push({ type: 'shield', target: 'self', value: 80 * c });
    if (['闪避', '必中', '穿透', '标记'].includes(t)) effects.push({ type: 'pierce', value: 0, true_hit: true });
  });
  const rank = Math.max(1, ...all.map(n => v(n).rank));
  /* 新系统·魂魄赋能：核心位为魂道蛊 → 该杀招按魂伤结算（吃双方魂档差加伤/减伤） */
  const _coreN = slots[0] || null;
  const _coreSk = _coreN ? (E.GU_SKILLS[_coreN] || (E.GU_BATTLE && E.GU_BATTLE.gu && E.GU_BATTLE.gu[_coreN]) || null) : null;
  const soulCore = !!(_coreSk && /魂道/.test(String(_coreSk.流派 || '')));
  return { value, zy, cd, traits, moon, statusLayers, effects, rank, gu: all,
    core: _coreN, soulCore,
    zhuan: p.zhuan, xiao: p.xiao };
}
/** 可用判定：二转 / 组成蛊全在空窍 / 未损伤 / 无冷却 / 真元够 */
function killmoveUsable(p, km, cds, zy) {
  if ((p.zhuan || 1) < 2) return { ok: false, reason: '至少二转才能释放杀招' };
  const eq = p.equipped || [];
  const miss = km.gu.find(n => !eq.includes(n));
  if (miss) return { ok: false, reason: '【' + miss + '】不在空窍中' };
  const dm = km.gu.find(n => E.guDamaged({ damagedGu: p.damagedGu, worldDays: WORLD.days }, n));
  if (dm) return { ok: false, reason: '【' + dm + '】处于损伤期' };
  const cooling = km.gu.find(n => Number(cds && cds[n]) > 0);
  if (cooling) return { ok: false, reason: '【' + cooling + '】冷却中（剩 ' + cds[cooling] + ' 回合）' };
  const mfx = km.moon ? E.moonEffectFor(WORLD.days) : null;
  const cost = Math.max(0, Math.round(km.zy * (mfx ? mfx.costMul : 1)));
  if (zy < cost) return { ok: false, reason: '真元不足（需 ' + cost + '）' };
  return { ok: true, cost };
}
function killmovesMeta(p) {
  const sid = p.fight && p.fight.sparId, sp = sid && sparFights.get(sid);
  const you = sp ? (sp.a === p.accountId ? 'a' : 'b') : null;
  const cds = sp ? sp.cd[you] : (p.cooldowns || {});
  const zy = sp ? sp.zy[you] : p.zhenyuan;
  return (p.killmoves || []).map(k => {
    const u = killmoveUsable(p, k, cds, zy);
    return { id: k.id, usable: u.ok, reason: u.reason || '', cost: u.cost || 0 };
  });
}
/** 推演到期：圆全部清空 + 待命名（不做全局唯一限制，一只蛊可编入不同杀招） */
function settleKillmoveDeduce(p) {
  const g = p.killmoveDeduce;
  if (!g || WORLD.days < (g.untilDays || 0)) return;
  const slots = Array.isArray(g.slots) ? g.slots.slice(0, 10) : [];
  while (slots.length < 10) slots.push(null);
  p.killmovePending = { slots, stats: kmStats(slots, p),
    fromDays: g.fromDays, untilDays: g.untilDays };
  p.killmove = { core: null, aux: new Array(9).fill(null) };
  p.killmoveDeduce = null;
  log(p, '杀招推演完成 · 圆已自动清空 · 请为杀招取名（最多 16 字）');
}
/** 战斗中释放杀招：借引擎同源结算（月相/伤害/护盾/状态），再补「所有敌人」与组成蛊自身冷却 */
function castKillmove(ctx, km, p) {
  const logs = [];
  const key = '__KM3I_' + km.id + '_' + crypto.randomBytes(3).toString('hex');
  const mfx = km.moon ? E.moonEffectFor(ctx.worldDays) : null;
  /* 新系统·魂魄赋能（2026-12-16）：杀招核心位为魂道蛊 → 主伤害按魂伤结算——
     引擎 hitOne 走 soulMul(攻方魂档−守方魂档)×soulReduce，无视护甲/流派减伤；非魂道核心的杀招不受影响 */
  const _coreN = km.core || (km.gu && km.gu[0]) || '';
  const _coreSk = _coreN ? (E.GU_SKILLS[_coreN] || (E.GU_BATTLE && E.GU_BATTLE.gu && E.GU_BATTLE.gu[_coreN]) || null) : null;
  const _soulCore = km.soulCore != null ? !!km.soulCore : !!(_coreSk && /魂道/.test(String(_coreSk.流派 || '')));
  /* r8：魂形态加成也会作用于杀招——核心位流派决定吃哪一道的流派加成（如核心位为冰道蛊 → 冰魂铭刻的冰道加伤生效）；
     核心位蛊名带「龙」→ 吃龙魂；杀招打在狼/虎类野兽身上 → 吃狼/虎人魂。取流派第一段（「冰道」→「冰」；「魂道」→「魂」）。 */
  const _coreSchool = _soulCore ? '魂' : String((_coreSk && _coreSk.流派) || '').split(/[／\/、,，\s]+/)[0].replace(/道$/, '');
  const _wordMul = (typeof E.soulFormWordMul === 'function') ? E.soulFormWordMul(p, _coreN) : 1;
  const fx = [{ type: 'damage', target: 'enemy_all', value: km.value, count: 1,
    school: _coreSchool || undefined, word: _coreN || undefined,
    raw: '造成 ' + km.value + ' 点杀招伤害' + (_soulCore ? '（魂伤·按双方魂档差结算）' : '') + (_wordMul > 1 ? '（龙魂 +' + (Math.round((_wordMul - 1) * 1000) / 10) + '%）' : '') }];
  (km.effects || []).forEach(e => fx.push(Object.assign({}, e)));
  E.GU_SKILLS[key] = { 转数: km.rank || 1, 真元: km.zy, 冷却: 0, 持续: 2,
    词条: km.traits || [], 带月相词条: !!km.moon, effects: fx };
  let res;
  /* r8：引擎 v0.4.14 起要求「装入空窍」才肯施放——杀招临时蛊不是真的装在空窍里，这里临时借出空窍位，结算完立刻归还 */
  const _eqKm = (ctx && ctx.player && Array.isArray(ctx.player.equipped)) ? ctx.player.equipped : (Array.isArray(p && p.equipped) ? p.equipped : null);
  if (_eqKm) _eqKm.push(key);
  try { res = E.resolvePlayerAction(ctx, [key], false, false); }
  finally {
    delete E.GU_SKILLS[key];
    if (_eqKm) { const _ki = _eqKm.indexOf(key); if (_ki >= 0) _eqKm.splice(_ki, 1); }
  }
  res.logs.forEach(x => logs.push(String(x).split('【' + key + '】').join('【' + km.name + '】')));
  logs.unshift('释放杀招【' + km.name + '】· 数值 ' + km.value + ' · 真元 ' + km.zy +
    ' · 冷却参考 ' + km.cd + ' 回合 · 组成：' + km.gu.join('、') +
    (_soulCore ? ' · 〔魂道核心·' + _coreN + '：按双方魂档差加伤/减伤〕' : ''));
  const enemies = ctx.units.filter(u => !u.me);
  // 「所有受到伤害的敌人」：多敌时补刀（引擎默认结算首个敌人）
  if (enemies.length > 1) {
    const mul = E.damageMul((p.wineUntilDays || 0) > ctx.worldDays) * (mfx ? mfx.valueMul : 1);
    const _aT = E.soulTier(p && p.soul != null ? p.soul : 1);
    for (const e of enemies.slice(1)) {
      let d, _tag = ' 伤害';
      if (_soulCore) {   // 魂道核心杀招：补刀同口径（魂档差 + 无视护甲/流派减伤）
        const _dT = E.soulTier(E.soulOfUnit(e));
        const _sm = E.soulMul(_aT, _dT), _sr = E.soulReduce(_aT, _dT);
        const _sch = (typeof E.schoolMulOf === 'function') ? E.schoolMulOf(p, '魂') : 1;
        const _bmS = (typeof E.soulFormBeastMul === 'function') ? E.soulFormBeastMul(p, e.name) : 1;
        d = Math.max(1, Math.round(km.value * mul * (p && p.dmgMul || 1) * _sch * _bmS * _sm * _sr));
        _tag = ' 魂伤〔' + E.soulTierName(_aT) + '→' + E.soulTierName(_dT) + '：魂伤×' + _sm.toFixed(2) + '，守方减伤' + Math.round((1 - _sr) * 100) + '%〕';
      } else {
        // r8：非魂道核心杀招 → 同口径吃「核心流派」魂形态加成 + 龙魂（核心位带龙）+ 狼/虎人魂（目标为狼/虎类）+ 全蛊伤（英魂等）
        const _ks = (_coreSchool && typeof E.schoolMulOf === 'function') ? E.schoolMulOf(p, _coreSchool) : 1;
        const _wmk = (typeof E.soulFormWordMul === 'function') ? E.soulFormWordMul(p, _coreN) : 1;
        const _bmk = (typeof E.soulFormBeastMul === 'function') ? E.soulFormBeastMul(p, e.name) : 1;
        const _dm = (p && p.dmgMul) || 1;
        const _formAll = _ks * _wmk * _bmk;
        d = Math.max(1, Math.round(km.value * mul * _dm * _formAll * (1 - (e.减伤 || 0))));
        if (_formAll > 1.0001) _tag = ' 伤害〔魂形态加成 ×' + (Math.round(_formAll * 1000) / 1000) + '〕';
      }
      if ((e.shield || 0) > 0) { const ab = Math.min(e.shield, d); e.shield -= ab; d -= ab; }
      e.hp = Math.max(0, e.hp - d);
      logs.push('【' + km.name + '】→ ' + e.name + ' ' + d + _tag + '，剩 ' + Math.round(e.hp));
    }
  }
  // 词条：灼烧 / 中毒 / 冻伤 / 潮湿 / 禁疗 对所有受伤敌人附加多层
  (km.statusLayers || []).forEach(st => {
    enemies.forEach(e => E.addStatus(e, st.name, st.layers, 2));
    logs.push('〔' + st.name + '〕对所有受伤敌人附加 ' + st.layers + ' 层');
  });
  // 组成蛊进入自身冷却，不受杀招冷却影响；无冷却者不进入
  const cds = ctx.player.cooldowns || {}, cdNames = [];
  for (const n of km.gu) {
    const sk = E.GU_SKILLS[n];
    let cd = sk ? Math.max(0, Number(sk.冷却) || 0) : 1;
    if (cd > 0) { cds[n] = cd; cdNames.push(n + '(' + cd + ')'); }
  }
  logs.push(cdNames.length ? ('组成蛊进入自身冷却（不受杀招冷却影响）：' + cdNames.join('、'))
    : '组成蛊均无冷却，不进入冷却');
  return { logs, win: E.battleOver(ctx.units).win };
}


/** ==================== 阶段3j：玉盘合炼（GuCreate 3c-3 同源） ====================
 *  规则只取「自创蛊想法.txt」与「自创算法与相关材料/」：蛊与材料各有 6 维向量，
 *  加权合成材料池 → 元素成分闸门 / 跨转闸 / 加权距离匹配 → 数值与变异。
 *  随机全部由服务端 rng 提供；客户端只做确定性推演展示。 */
const CRAFT_MATS = CRAFT.材料 || {}, CRAFT_GUS = CRAFT.投料视图 || {};
const CRAFT_MIN_QTY = 3;   // v1.4：玉盘投料份数下限
const CRAFT_BAN = CRAFT.禁投视图 || {};
/* v0.5.42：舍利系只走野外／秘境掉落，任何炼制路径都不许产出。
   此前只拦了 REFINE_RECIPES（固定配方），自由合炼拿全部 634 条原型当候选，
   实测「金人骨×3」就能炼出白银舍利蛊 —— 这里把原型候选池一并掐掉。 */
const CRAFT_PROTOS = Object.values(CRAFT.原型 || {})
  .filter(x => x && x['可产出'] !== false && SARI_NO_OUT.indexOf(x['名称']) < 0);
const CRAFT_RECIPES = CRAFT.配方 || {}, CRAFT_TARGETS = CRAFT.配方目标 || {};
let craftInjected = false;
function craftPool(p) {
  const out = {};
  Object.assign(out, CRAFT_MATS, CRAFT_GUS);
  for (const n of Object.keys(CRAFT_BAN)) out[n] = Object.assign({}, CRAFT_BAN[n], { 可作材料: false });
  for (const [n, c] of Object.entries(p.customGu || {}))
    out[n] = { 名称: n, E: c.E || { '通用': 3 }, F: c.F || 1, M: c.M || 1,
      T: c.T || 1, R: c.R || 1, S: c.S || 2, 主元素: c.主元素 || '通用',
      __kind: '蛊', 回炉系数: 0.4, 计入升转闸: false, 可作材料: true };
  out['废蛊'] = { 名称: '废蛊', E: { '通用': 3 }, F: 1, M: 1, T: 1, R: 1, S: 2,
    __kind: '材料', 可作材料: true };
  // 配方材料串：零权重，不贡献向量；仅让固定配方路径能按名称核对
  for (const n of Object.keys(CRAFT_EXTRA))
    if (!out[n]) out[n] = { 名称: n, E: {}, F: 0, M: 0, T: 0, R: 0, S: 0,
      __kind: '材料', 可作材料: true, 仅名称: true, 主元素: '—' };
  // v0.5.59：本命蛊可以作合炼主/副材料（不再标 可作材料:false）；投入本命蛊成功率 +10%，失败完好归还
  return out;
}
function craftSplit(p) {
  const p0 = craftPool(p), mats = {}, gus = {};
  for (const n in p0) { if (p0[n].__kind === '蛊') gus[n] = p0[n]; else mats[n] = p0[n]; }
  return { mats, gus };
}
function craftCheckItems(p, items) {
  const pool = craftPool(p), used = [], seen = {}; let total = 0;
  const need = {};   // v0.5.59：同名条目合计校验（普通副本 + 本命蛊 各算各的份数）
  for (const it of (Array.isArray(items) ? items : [])) {
    const n = String((it && (it.名称 || it.name)) || '').slice(0, 40);
    const isBm = !!(it && it.本命);
    let q = Math.max(1, Math.min(8, parseInt((it && (it.数量 || it.qty)) || 1, 10) || 1));
    if (isBm) q = 1;   // 本命蛊全场只有一只，固定 1 份
    const key = isBm ? (n + '\u0001本命') : n;
    if (!n || seen[key]) return { ok: false, reason: '投料重复或名称为空' };
    seen[key] = 1; total += q;
    if (total > 10) return { ok: false, reason: '玉盘一次最多投 10 份' };
    const m = pool[n];
    if (!m) return { ok: false, reason: '【' + n + '】未登记 6 维向量，不能投入' };
    if (m['可作材料'] === false) return { ok: false, reason: '【' + n + '】禁投（不可使用向）' };
    if (isBm && p.benming !== n) return { ok: false, reason: '【' + n + '】不是本命蛊，不能按本命蛊投料' };
    if (m.__kind === '蛊' && n !== '废蛊' && E.GU_SKILLS[n] &&
        !(p.refinedGu || []).includes(n) && !(p.customGu || {})[n])
      return { ok: false, reason: '【' + n + '】尚未炼化，不能参与合炼' };
    need[n] = (need[n] || 0) + q;
    used.push(isBm ? { 名称: n, 数量: 1, 本命: true } : { 名称: n, 数量: q });
  }
  if (!used.length) return { ok: false, reason: '玉盘是空的' };
  // v1.4：投料份数下限（按份数算，同一种投多份也计份）
  if (total < CRAFT_MIN_QTY)
    return { ok: false, reason: '玉盘至少要投 ' + CRAFT_MIN_QTY + ' 份材料（当前 ' + total + ' 份）' };
  for (const n of Object.keys(need)) {
    const own = Number((p.inventory || {})[n] || 0) +
      (p.bag || []).filter(x => x === n).length +
      (p.equipped || []).filter(x => x === n).length +
      Number((p.guStock || {})[n] || 0);
    if (own < need[n]) return { ok: false, reason: '【' + n + '】持有 ' + own + '，不足 ' + need[n] };
  }
  return { ok: true, used };
}
function craftDeduct(p, used) {
  const pool = craftPool(p);
  for (const it of used) {
    let left = it.数量; const m = pool[it.名称] || {};
    if (m.__kind === '蛊' && it.名称 !== '废蛊') {
      p.bag = (p.bag || []).filter(n => { if (n === it.名称 && left > 0) { left--; return false; } return true; });
      if (left > 0) {
        const before = (p.equipped || []).length;
        p.equipped = (p.equipped || []).filter(n => { if (n === it.名称 && left > 0) { left--; return false; } return true; });
        if (p.equipped.length !== before && p.killmove) {
          if (p.killmove.core === it.名称) p.killmove.core = null;
          p.killmove.aux = (p.killmove.aux || []).map(x => x === it.名称 ? null : x);
        }
      }
      const gs = p.guStock || {};
      if (left > 0 && gs[it.名称]) {
        const take = Math.min(gs[it.名称], left); gs[it.名称] -= take; left -= take;
        if (!gs[it.名称]) delete gs[it.名称];
      }
    } else {
      p.inventory = p.inventory || {};
      p.inventory[it.名称] = Math.max(0, Number(p.inventory[it.名称] || 0) - it.数量);
    }
  }
}
/** 自创蛊（库内没有的名字）注入运行时：空窍 / 战斗 / 图鉴都能正常用 */
function customSkillOf(c) {
  const v = c.数值 || {}, d = Math.max(1, Math.round(Number(v.伤害 || v.护盾 || v.治疗 || 50) || 50));
  return { 转数: c.T || 1, 真元: Math.round(c.消耗 || 50), 冷却: Math.round(c.冷却 || 0),
    伤害: d, 词条: c.词条 ? [String(c.词条)] : [], 带月相词条: /月相/.test(c.词条 || ''),
    effects: [{ type: 'damage', target: 'enemy', value: d, count: 1, raw: '造成' + d + '点伤害' }],
    持续: null, 消耗自身: false, 机制陈述: '自创蛊 · 原型【' + (c.原型 || '—') + '】' };
}
function injectCustomGu(name, c) {
  if (!name || !c || c.沿用库内 || E.GU_SKILLS[name]) return;
  E.GU_SKILLS[name] = customSkillOf(c);
  if (E.GU_BATTLE && E.GU_BATTLE.gu) E.GU_BATTLE.gu[name] = { 转数: c.T || 1 };
}
function ensureCraftInjected() {
  if (craftInjected) return; craftInjected = true;
  try {
    for (const r of store.allPlayers()) {
      const p = playerOf(r.account_id); if (!p) continue;
      for (const [n, c] of Object.entries(p.customGu || {})) injectCustomGu(n, c);
    }
  } catch (e) { /* 存档读取失败不阻断启动 */ }
}
function craftUniqueName(p, base) {
  if (E.GU_SKILLS[base]) return base;                 // 库内同名 → 沿用库内数值
  if (!(p.customGu || {})[base]) return base;
  let i = 2; while ((p.customGu || {})[base + '·' + i]) i++;
  return base + '·' + i;                              // 同名不同数值 → 加序号，避免串蛊
}
function registerCraftGu(p, name, res, recipe) {
  const T = Number(res.产物转数 || (recipe && recipe.输出转数) || 1);
  const nums = res.数值 || (res.计算 && res.计算.数值) || {};
  const proto = CRAFT.原型[name];
  const cg = { 名称: name, T, 来源: '自创', 原型: res.原型 || (recipe && recipe.输出蛊虫) || name,
    变体: res.变体类型 || 'none', 数值: nums, 消耗: Math.round(nums.消耗 || 50),
    冷却: Math.round(nums.冷却 || 0), 词条: (proto && proto.词条) || '',
    非战斗效果: (proto && proto.非战斗效果) || res.非战斗效果 || null,
    E: (proto && proto.E) || { '通用': 3 }, F: (proto && proto.F) || 1,
    M: (proto && proto.M) || 1, R: (proto && proto.R) || 1, S: (proto && proto.S) || 2,
    主元素: (proto && proto.主元素) || '通用', 沿用库内: !!E.GU_SKILLS[name],
    __kind: '蛊', 可作材料: true };
  p.customGu = p.customGu || {}; p.customGu[name] = cg;
  injectCustomGu(name, cg);
  p.refinedGu = p.refinedGu || []; if (!p.refinedGu.includes(name)) p.refinedGu.push(name);
  p.bag = p.bag || []; p.bag.push(name);
  return cg;
}
// ===== v0.4.4：养蛊（喂养） + 真元软限制 =====
// 真元曲线 45 × 4^(T-1)：一转 45 / 二转 180 / 三转 720 / 四转 2880 / 五转 11520。
// 一转初期真元约 600：一转蛊约 13 次、二转蛊约 3 次、三转蛊一次都放不出 ——
// 高转蛊不再硬禁，只是「放不起」。
const CARE = {
  ZY: TUNING.真元.曲线,
  DECAY_HOUR: TUNING.养蛊.饱食衰减每小时,
  FED_CAP_DAY: TUNING.养蛊.同材料日上限,
  GROW_CAP: TUNING.养蛊.成长上限,
  LIKE_N: TUNING.养蛊.喜食.排名, LIKE_MIN: TUNING.养蛊.喜食.最低匹配,
  OK_N: TUNING.养蛊.能吃.排名, OK_MIN: TUNING.养蛊.能吃.最低匹配,
  喜食饱食: TUNING.养蛊.喜食.饱食, 喜食成长: TUNING.养蛊.喜食.成长,
  能吃饱食: TUNING.养蛊.能吃.饱食, 能吃成长: TUNING.养蛊.能吃.成长,
  权重: TUNING.养蛊.六维权重
};
function guTurnOf(n) {
  const s = E.GU_SKILLS[n];
  return Math.min(5, Math.max(1, Math.round(Number((s && s.转数) || E.guRankOf(n) || 1))));
}
/**
 * v0.4.13：真元成本统一走「蛊表自己的真元字段」。
 * 之前这里按转数曲线 45/180/720/2880/11520 折算，而引擎实际扣的是蛊表 真元（50~150），
 * 两套数字差一个数量级 → 玩家真元 600 放一只四转蛊，引擎允许，日志却写「需 2880，放不出」，
 * 看起来像被硬拦。软限制的正确口径是：成本就是这只蛊自己的真元，够就放、不够就跳过。
 * 曲线仅作为字段缺失时的兜底。
 */
function guZyCost(n, pRank) {
  const s = E.GU_SKILLS[n];
  const raw = s && s.真元;
  if (raw != null && Number.isFinite(Number(raw))) return Math.max(0, Math.round(Number(raw)));
  return CARE.ZY[guTurnOf(n)] || 36;
}
/* v0.4.13：真元「够不够」只看这只蛊自己的真元。
   注意：真元本来就有恢复通道 —— 引擎 ageDaily 每天回 15% 上限（一天约 40 现实秒），
   加上战斗内调息 / 洞府打坐 / 客栈，不需要另加回元逻辑。 */
function guDimsOf(p, n) {
  const c = (p.customGu || {})[n] || (CRAFT.原型 || {})[n] || null;
  if (c && c.F != null)
    return { T: Math.max(1, Number(c.T || 1)), F: Number(c.F), M: Number(c.M), R: Number(c.R),
      S: Number(c.S), 主元素: c.主元素 || '通用' };
  return { T: guTurnOf(n), F: 3, M: 2, R: 3, S: 2, 主元素: '通用' };
}
function matDimsOf(n) {
  const m = (CRAFT.材料 || {})[n];
  if (!m || m.F == null) return null;
  return { T: Math.max(1, Number(m.T || 1)), F: Number(m.F), M: Number(m.M), R: Number(m.R),
    S: Number(m.S), 主元素: m.主元素 || '通用' };
}
/** 蛊与材料的六维匹配：1 - 归一化欧氏距离；主元素相同再加权 */
function careMatch(g, m) {
  const w = CARE.权重;
  const d = Math.abs(g.F - m.F) / w.F + Math.abs(g.M - m.M) / w.M +
    Math.abs(g.R - m.R) / w.R + Math.abs(g.S - m.S) / w.S;
  let v = 1 - d / w.归一化分母;
  if (g.主元素 && m.主元素 && g.主元素 === m.主元素) v += w.同元素加成;
  return Math.max(0, Math.min(1, Math.round(v * 100) / 100));
}
/** 取（并按现实时间惰性衰减）某只蛊的饱食 / 成长 */
function careOf(p, n) {
  p.guCare = p.guCare || {};
  let c = p.guCare[n];
  const now = Date.now();
  if (!c || typeof c !== 'object') c = p.guCare[n] = { 饱食: 100, 成长: 0, ts: now, day: 0, 计数: {} };
  const h = (now - Number(c.ts || now)) / 3600000;
  if (h > 0.01) {
    c.饱食 = Math.max(0, Math.round((Number(c.饱食) - h * CARE.DECAY_HOUR) * 10) / 10);
    c.ts = now;
  }
  if (!(c.饱食 >= 0)) c.饱食 = 100;
  c.成长 = Math.max(0, Number(c.成长) || 0);
  return c;
}
function careCapOf(p, n) { return CARE.GROW_CAP[Math.min(5, Math.max(1, guDimsOf(p, n).T))]; }
function ownedGuOf(p) {
  const out = [];
  for (const n of (p.refinedGu || []).concat(p.bag || []))
    if (n && n !== '废蛊' && !out.includes(n) && (E.GU_SKILLS[n] || (p.customGu || {})[n])) out.push(n);
  return out;
}
/** 食谱排序：按六维匹配从高到低排（材料档位低于「蛊转数−1」的不入谱） */
function foodRank(p, n) {
  const g = guDimsOf(p, n), rows = [];
  for (const mn of Object.keys(CRAFT.材料 || {})) {
    const d = matDimsOf(mn); if (!d) continue;
    if (d.T < g.T - 1) continue;                  // 档位差太远：没营养，直接不入谱
    rows.push({ 材料: mn, 匹配: careMatch(g, d), 档位: d.T, 主元素: d.主元素,
      持有: Number((p.inventory || {})[mn] || 0) });
  }
  rows.sort((a, b) => b.匹配 - a.匹配 || a.档位 - b.档位);
  return rows;
}
/** 排名决定食性：前 8 名且匹配 ≥喜食阈值为喜食，前 30 名且 ≥能吃阈值为能吃，其余拒食 */
function foodTier(rank, score) {
  if (rank < CARE.LIKE_N && score >= CARE.LIKE_MIN) return '喜食';
  if (rank < CARE.OK_N && score >= CARE.OK_MIN) return '能吃';
  return '拒食';
}
function foodOf(p, n, topN) {
  const rows = foodRank(p, n).filter((r, i) => foodTier(i, r.匹配) !== '拒食');
  return rows.slice(0, topN || 5);
}
function careView(p) {
  const out = {};
  const list = ownedGuOf(p);
  for (const n of list.slice(0, 40)) {
    const c = careOf(p, n), cap = careCapOf(p, n);
    out[n] = { 饱食: Math.round(c.饱食 * 10) / 10, 成长: Math.round(c.成长), 上限: cap,
      转数: guTurnOf(n), 真元: guZyCost(n),
      虚弱: c.饱食 < TUNING.战斗.虚弱.阈值饱食, 喜食: foodOf(p, n, 3) };
  }
  return out;
}
/** 释放前把「转数真元曲线 + 饱食不足 -15% 伤害」临时套到技能表，返回还原函数
 *  resolvePlayerAction 是同步调用，套用→还原在同一个 tick 内完成，不会串到别人 */
function careCastPatch(p, seq) {
  const bak = [];
  const weakThr = TUNING.战斗.虚弱.阈值饱食, weakMul = TUNING.战斗.虚弱.伤害系数;
  for (const n of seq) {
    const s = E.GU_SKILLS[n]; if (!s) continue;
    const cost = guZyCost(n);
    const weak = (careOf(p, n).饱食 || 0) < weakThr;
    if (Number(s.真元) === cost && !weak) continue;
    const cp = Object.assign({}, s, { 真元: cost });
    if (weak) {
      if (cp.伤害) cp.伤害 = Math.max(1, Math.round(cp.伤害 * weakMul));
      if (Array.isArray(cp.effects)) cp.effects = cp.effects.map(q => (q && q.type === 'damage')
        ? Object.assign({}, q, { value: Math.max(1, Math.round((Number(q.value) || 0) * weakMul)) }) : q);
    }
    E.GU_SKILLS[n] = cp; bak.push([n, s]);
  }
  return function () { for (const [n, s] of bak) E.GU_SKILLS[n] = s; };
}
/** 喂一次：消耗 1 份材料，回饱食 / 成长 */
function feedGu(p, guName, matName) {
  const n = String(guName || ''), mn = String(matName || '');
  if (!ownedGuOf(p).includes(n)) return { ok: false, msg: '你身上没有【' + n + '】这只蛊' };
  const m = matDimsOf(mn);
  if (!m) return { ok: false, msg: '【' + mn + '】不是能当蛊食的材料' };
  if (Number((p.inventory || {})[mn] || 0) < 1) return { ok: false, msg: '背包里没有【' + mn + '】' };
  const g = guDimsOf(p, n), c = careOf(p, n), cap = careCapOf(p, n);
  if (c.饱食 >= 100 && c.成长 >= cap)
    return { ok: false, msg: '【' + n + '】已经吃饱（饱食 100 · 成长已满），不必再喂' };
  if (m.T < g.T - 1)
    return { ok: false, msg: '【' + mn + '】比【' + n + '】低太多档，它连闻都不闻（拒食）' };
  const rows = foodRank(p, n);
  const idx = rows.findIndex(r => r.材料 === mn);
  const score = idx >= 0 ? rows[idx].匹配 : 0;
  const tier = foodTier(idx < 0 ? 999 : idx, score);
  if (tier === '拒食')
    return { ok: false, msg: '【' + n + '】闻到【' + mn + '】就别过头 —— 拒食（匹配 ' +
      Math.round(score * 100) + '%）' };
  const day = Math.floor(Date.now() / 86400000);
  if (c.day !== day) { c.day = day; c.计数 = {}; }
  const used = Number((c.计数 || {})[mn] || 0);
  if (used >= CARE.FED_CAP_DAY)
    return { ok: false, msg: '【' + mn + '】今天已经喂了 ' + used + ' 次，这只蛊吃腻了（明天再说）' };
  const growFull = c.成长 >= cap;
  const sat = tier === '喜食' ? CARE.喜食饱食 : CARE.能吃饱食;
  const grow = growFull ? 0 : (tier === '喜食' ? CARE.喜食成长 : CARE.能吃成长);
  p.inventory[mn] = Math.max(0, Number(p.inventory[mn] || 0) - 1);
  if (!p.inventory[mn]) delete p.inventory[mn];
  c.饱食 = Math.min(100, Math.round((c.饱食 + sat) * 10) / 10);
  c.成长 = Math.min(cap, c.成长 + grow);
  c.计数 = c.计数 || {}; c.计数[mn] = used + 1;
  c.ts = Date.now();
  log(p, '喂【' + n + '】吃【' + mn + '】（' + tier + ' · 匹配 ' + Math.round(score * 100) + '%）' +
    ' → 饱食 ' + c.饱食 + ' · 成长 ' + c.成长 + '/' + cap + (growFull ? '（成长已满）' : ''));
  return { ok: true, 饱食: c.饱食, 成长: c.成长, 上限: cap, 食性: tier };
}
// ===== v0.5.0：洞府（选址 / 灵田 / 拜访 / 打坐）=====
// 存储：world 表键 'estates'。世界数据层（L5），单线程命令队列内读写，无需额外锁。
// 数值全部读 TUNING.洞府（runtime/调参.json），代码里不再写字面量。
let ESTATE_CACHE = null;
function estatesMap() {
  if (!ESTATE_CACHE) {
    const m = store.worldGet('estates', {});
    ESTATE_CACHE = (m && typeof m === 'object') ? m : {};
  }
  return ESTATE_CACHE;
}
function saveEstates(m) { ESTATE_CACHE = m; store.worldSet('estates', m); }
function estateOfId(id) { return estatesMap()[id] || null; }
function estateAtTile(r, c) {
  const m = estatesMap();
  for (const id in m) if (Number(m[id].r) === r && Number(m[id].c) === c) return { id: id, e: m[id] };
  return null;
}
/** v0.5.2：一格可多府 —— 同格的全部洞府（不再互相占位）
 *  v0.5.3：固定排序 = 建府时间先后（先建的在前），同一时刻再按 id 字典序，保证每次下发顺序一致 */
function estatesAtTile(r, c) {
  const m = estatesMap(), out = [];
  for (const id in m) if (Number(m[id].r) === Number(r) && Number(m[id].c) === Number(c))
    out.push({ id: id, e: m[id] });
  out.sort(function (a, b) {
    const ca = Number(a.e.created || 0), cb = Number(b.e.created || 0);
    if (ca !== cb) return ca - cb;
    return String(a.id) < String(b.id) ? -1 : (String(a.id) > String(b.id) ? 1 : 0);
  });
  return out;
}
/** v0.5.2：洞府默认隐藏 —— 只有主人本人与「被邀请做客」的人看得见 */
function estateVisibleTo(id, e, p) {
  if (!e) return false;
  if (String(id) === String(p.accountId)) return true;
  return (e.guests || []).indexOf(p.accountId) >= 0;
}
function estateGuestCap() { return Math.max(1, Math.floor(Number(TUNING.洞府.邀请上限) || 8)); }
function estatePlots() { return Math.max(1, Math.floor(Number(TUNING.洞府.灵田格) || 2)); }
function estateGrowMs(tier) {
  const g = TUNING.洞府.生长分钟 || {};
  return Math.max(1, Math.floor(Number(tier >= 3 ? g.进阶 : g.基础) || 30)) * 60000;
}
function estateDayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function estatePlotView(e, now) {
  const out = [], n = estatePlots();
  for (let i = 0; i < n; i++) {
    const pl = (e.plots || [])[i] || null;
    if (!pl) { out.push({ i: i, 空: true }); continue; }
    const need = estateGrowMs(Number(pl.tier) || 1);
    const left = Math.max(0, need - (now - Number(pl.at || 0)));
    out.push({ i: i, 空: false, 材料: pl.mat, 档位: pl.tier,
      剩余分钟: Math.ceil(left / 60000), 成熟: left <= 0 });
  }
  return out;
}
function estateView(p) {
  const e = estateOfId(p.accountId);
  if (!e) return null;
  const now = Date.now();
  const cap = Math.max(0, Math.floor(Number(TUNING.洞府.每日收获上限) || 2));
  const day = estateDayKey();
  const got = (e.harvest && e.harvest.day === day) ? Number(e.harvest.n || 0) : 0;
  const cdDays = Math.max(0, Number(TUNING.洞府.搬迁冷却天) || 0);
  const movedAt = Number(e.movedAt || 0), created = Number(e.created || 0);
  const since = movedAt || created;
  return { r: e.r, c: e.c, name: e.name, 主人: e.nick, 我的: true,
    地块: tileName(E.tileWorld(e.r, e.c)),
    灵田: estatePlotView(e, now), 今日已收: got, 每日上限: cap,
    已邀: (e.guests || []).length, 访客上限: estateGuestCap(),
    /* v0.5.3：客人名单（自己的府才下发）—— 面板据此逐个「收回邀请」 */
    客人: (e.guests || []).map(function (g) {
      const q = playerOf(g);
      return { aid: g, id8: String(g).slice(0, 8), nick: q ? q.nick : ('#' + String(g).slice(0, 8)),
        在线: !!online.get(g) };
    }),
    搬迁冷却天: cdDays, 可搬家: (now - since) >= cdDays * 86400000,
    搬家剩余小时: Math.max(0, Math.ceil((cdDays * 86400000 - (now - since)) / 3600000)) };
}
/** v0.5.2：只下发「自己的府 + 我被邀请的府」，别人的府默认隐形（既不给标记也不给提示）
 *  v0.5.3：自己的府排最前，其余按建府时间先后，顺序固定不随府表键序变化 */
function estatesInView(p) {
  const rad = (E.WORLD && E.WORLD.VIEW_RADIUS) || 7;
  const m = estatesMap(), out = [];
  for (const id in m) {
    const e = m[id];
    if (Math.abs(Number(e.r) - p.mapR) > rad || Math.abs(Number(e.c) - p.mapC) > rad) continue;
    if (!estateVisibleTo(id, e, p)) continue;
    out.push({ r: e.r, c: e.c, name: e.name, nick: e.nick, created: Number(e.created || 0),
      id8: String(id).slice(0, 8), 我的: String(id) === String(p.accountId),
      受邀: String(id) !== String(p.accountId) });
  }
  out.sort(function (a, b) {
    if (a['我的'] !== b['我的']) return a['我的'] ? -1 : 1;
    if (a.created !== b.created) return a.created - b.created;
    return String(a.id8) < String(b.id8) ? -1 : 1;
  });
  return out;
}
/** v0.5.2：本格地形提示（自己脚下 / 受邀的府）
 *  v0.5.3：自己的府恒在最前，其余沿用「先建的在前」 */
function estateHereOf(p) {
  const list = estatesAtTile(p.mapR, p.mapC)
    .filter(function (x) { return estateVisibleTo(x.id, x.e, p); });
  list.sort(function (a, b) {
    const ma = String(a.id) === String(p.accountId) ? 0 : 1;
    const mb = String(b.id) === String(p.accountId) ? 0 : 1;
    return ma - mb;
  });
  return list.map(function (x) {
    return { name: x.e.name, nick: x.e.nick, id8: String(x.id).slice(0, 8),
      我的: String(x.id) === String(p.accountId),
      受邀: String(x.id) !== String(p.accountId) };
  });
}
/** 建府 / 搬家共用：校验地块、归属（不再校验占用：一格可容纳多座洞府） */
function estateSiteCheck(p, r, c) {
  const bd = E.estateBuildableAt(r, c);
  if (!bd.ok) return bd.why || '此地不能建府';
  if (!E.passableWorld(r, c, false)) return '该地块无法站立，不能建府';
  return '';
}
/** 灵田 / 打坐等府内操作的前置：必须站在自己府格 */
function atOwnEstate(p) {
  const e = estateOfId(p.accountId);
  if (!e) return { err: '你还没有洞府' };
  if (Number(p.mapR) !== Number(e.r) || Number(p.mapC) !== Number(e.c))
    return { err: '需站在自己洞府所在地块（府在 r' + e.r + 'c' + e.c + '）', e: e };
  return { e: e };
}
// ===== v0.5.1：秘境（大型 · 花酒传承）=====
// 次数 / 首通存 world 表键 'secrets'：{ [accountId]: { day, used, firstClear:{gateId:true} } }
// 进行中的秘境层数存玩家档 p.secretRun（重启后仍可「继续深入」，战斗本身不保留）
let SECRET_CACHE = null;
function secretsMap() {
  if (!SECRET_CACHE) {
    const m = store.worldGet('secrets', {});
    SECRET_CACHE = (m && typeof m === 'object') ? m : {};
  }
  return SECRET_CACHE;
}
function saveSecrets(m) { SECRET_CACHE = m; store.worldSet('secrets', m); }
function secretDayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function secretState(p) {
  const m = secretsMap(), day = secretDayKey();
  let s = m[p.accountId];
  if (!s) { s = { day: day, used: 0, firstClear: {} }; m[p.accountId] = s; saveSecrets(m); }
  else if (s.day !== day) { s.day = day; s.used = 0; saveSecrets(m); }
  if (!s.firstClear) s.firstClear = {};
  return s;
}
function secretCap() {
  const N = TUNING.秘境 && TUNING.秘境.次数;
  return Math.max(0, Math.floor(Number((N && N['大型每人每日']) || 2)));
}
/* ===== v0.5.2：本轮秘境累计战利品（弹窗「本次秘境已获得的总奖励」） ===== */
function secretLoot() { return { stones: 0, mats: {}, gus: [] }; }
function secretLootAdd(p, o) {
  const run = p && p.secretRun;
  if (!run) return;
  const L = run.loot || (run.loot = secretLoot());
  if (o && o.stones) L.stones = Number(L.stones || 0) + Number(o.stones);
  if (o && o.mats) for (const k in o.mats) L.mats[k] = (Number(L.mats[k]) || 0) + Number(o.mats[k] || 0);
  if (o && o.gus) o.gus.forEach(function (g) { if (g) L.gus.push(g); });
}
function secretLootView(L) {
  L = L || {};
  const mats = Object.keys(L.mats || {})
    .filter(function (k) { return Number(L.mats[k]) > 0; })
    .map(function (k) { return { 名称: k, 数量: Number(L.mats[k]) }; });
  const gus = (L.gus || []).slice();
  return { 元石: Number(L.stones || 0), 材料: mats, 蛊: gus,
    材料份数: mats.reduce(function (s, x) { return s + x.数量; }, 0), 蛊数: gus.length };
}
function secretView(p) {
  const s = secretsMap()[p.accountId] || {};
  const day = secretDayKey();
  const gate = E.secretGateAt(p.mapR, p.mapC);
  const C = E.secretCfg('花酒传承') || {};
  const run = p.secretRun || null;
  return {
    今日已进: s.day === day ? Number(s.used || 0) : 0, 每日上限: secretCap(),
    首通: !!(s.firstClear && s.firstClear['花酒传承']),
    入口: !!gate, 入口名: gate ? gate.name : '',
    层数: Math.max(1, Number(C.层数) || 3),
    进行中: run ? { 秘境: run.gate, 当前层: Number(run.floor) || 1,
      已过层: Number(run.cleared) || 0, 已得: secretLootView(run.loot) } : null,
    // 通关结算（客户端弹一次即记住 stamp，不重复弹）
    结算: p.secretLast ? { 秘境: p.secretLast.gate, 层数: p.secretLast.total,
      已得: secretLootView(p.secretLast.loot), stamp: p.secretLast.stamp } : null
  };
}
/** 起第 floor 层秘境战斗（open / next 共用）；只建状态，不落库不推送 */
function startSecretFight(p, gate, floor) {
  const C = E.secretCfg(gate.id) || {};
  const total = Math.max(1, Number(C.层数) || 3);
  const f = Math.max(1, Math.min(total, Number(floor) || 1));
  const profile = E.makeSecretProfile(gate.id, f, p.hpMax);
  if (!profile) return false;
  // 非首领层的“普通敌怪掉落 3~5 材料”沿用 finishBattle 的口径，池子限定为本秘境同转材料
  if (!(profile.掉落 || []).length) {
    const tier = Math.max(1, Math.min(5, Number(C.转数档) || 1));
    const pool = Object.keys(CRAFT.材料 || {}).filter(k => Number(CRAFT.材料[k].T || 1) === tier);
    profile.掉落 = pool.length ? pool : [];
  }
  // v0.4.12：秘境普通层 1~3 只、首领层固定 1 只
  const pack = makeFoePack(p, { tier: f >= total ? 'boss' : 'normal', pool: [profile], count: f >= total ? 1 : null });
  const fu = buildFightUnits(p, pack.enemies);
  const enemy = pack.enemies[0];
  // v0.5.2：「继续深入」保留本轮已得；新开一轮重新计数
  const prev = (p.secretRun && String(p.secretRun.gate) === String(gate.id)) ? p.secretRun : null;
  p.secretRun = { gate: gate.id, floor: f, cleared: Math.max(0, f - 1), total: total,
    loot: (prev && prev.loot) ? prev.loot : secretLoot() };
  p.fight = {
    kind: 'secret', secret: gate.id, secretFloor: f, secretTotal: total, profile: profile,
    tier: f >= total ? 'boss' : 'normal', running: true,
    units: fu.units, progress: fu.progress, target: fu.target,
    petBind: petBindOf(p), logs: []
  };
  p.cooldowns = {}; p.buffs = {}; p.wet = 0;
  log(p, '【' + gate.name + '】第 ' + f + '/' + total + ' 层：' +
    pack.enemies.map(x => x.name).join('、') +
    '（气血 ' + enemy.hp + ' · 攻 ' + enemy.atk + ' · 速 ' + enemy.speed + '）');
  return true;
}
/** 通关结算：元石 + 材料 + 蛊（首通必出同转蛊；之后按 秘境.掉落 掷） */
function secretClearReward(p, gateId) {
  const C = E.secretCfg(gateId) || {};
  const st = secretState(p);
  const first = !st.firstClear[gateId];
  const stones = Math.max(0, Math.floor(Number(C.元石) || 0));
  if (stones) {
    p.stones += stones; log(p, '秘境通关：元石 +' + stones);
    secretLootAdd(p, { stones: stones });
  }
  const tier = Math.max(1, Math.min(5, Number(C.转数档) || 1));
  const n = Math.max(0, Math.floor(Number(C.材料份数) || 3));
  const pool = (function () {
    const all = Object.keys(CRAFT.材料 || {});
    const same = all.filter(k => Number(CRAFT.材料[k].T || 1) === tier);
    return same.length ? same : all;
  })();
  if (n && pool.length) {
    p.inventory = p.inventory || {};
    const got = {};
    for (let i = 0; i < n; i++) { const m = pool[randInt(pool.length)]; got[m] = (got[m] || 0) + 1; }
    for (const m in got) p.inventory[m] = (p.inventory[m] || 0) + got[m];
    secretLootAdd(p, { mats: got });
    log(p, '秘境产出材料：' + Object.keys(got).map(k => k + '×' + got[k]).join('、'));
  }
  const drop = TUNING.秘境 && TUNING.秘境.掉落 || {};
  const pSame = Number(drop.同转 != null ? drop.同转 : 0.2);
  const pUp = Number(drop.越一转 != null ? drop.越一转 : 0.1);
  const samePool = GU_BY_Z[Math.min(3, tier)] || [];
  const upPool = GU_BY_Z[Math.min(3, tier + 1)] || [];
  const pick = pool2 => pool2.length ? pool2[randInt(pool2.length)].名称 : '';
  if (first) {
    const g = pick(samePool);
    if (g) { grantGu(p, g, '秘境首通'); secretLootAdd(p, { gus: [g] }); log(p, '秘境首通：必得蛊虫【' + g + '】'); }
    st.firstClear[gateId] = true;
    saveSecrets(secretsMap());
  } else {
    if (samePool.length && rng() < pSame) {
      const g = pick(samePool);
      if (g) { grantGu(p, g, '秘境'); secretLootAdd(p, { gus: [g] }); log(p, '秘境掉落蛊虫【' + g + '】（同转 ' + Math.round(pSame * 100) + '%）'); }
    }
    if (upPool.length && rng() < pUp) {
      const g = pick(upPool);
      if (g) { grantGu(p, g, '秘境'); secretLootAdd(p, { gus: [g] }); log(p, '秘境掉落越一转蛊虫【' + g + '】（' + Math.round(pUp * 100) + '%）'); }
    }
  }
  /* v0.4.14：舍利蛊 —— 秘境专属掉落（同转档 10%，不通关首通也算） */
  const _sz = Math.min(5, tier);
  const _sari = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'][_sz - 1];
  const _ps = Number((TUNING.秘境 && TUNING.秘境.舍利) || 0.10);
  if (_sari && E.GU_EQUIP[_sari] && rng() < _ps) {
    grantGu(p, _sari, '秘境');
    secretLootAdd(p, { gus: [_sari] });
    log(p, '秘境掉落【' + _sari + '】（' + Math.round(_ps * 100) + '%）：使用后提升 ' + _sz + ' 转一个小阶，不升转');
  }
}
/** 打赢一层后的推进（由 finishBattle 调用） */
function secretFloorWin(p, f) {
  const run = p.secretRun;
  if (!run || run.gate !== f.secret) return;
  run.cleared = Math.max(Number(run.cleared) || 0, Number(f.secretFloor) || 1);
  const total = Math.max(1, Number(f.secretTotal) || Number(run.total) || 1);
  if (run.cleared >= total) {
    log(p, '【秘境】' + total + ' 层全破，通关结算');
    // 先结算（内部往 run.loot 累计），再收尾并留一份给客户端弹「通关」窗
    secretClearReward(p, f.secret);
    const loot = run.loot || secretLoot();
    p.secretLast = { gate: f.secret, total: total, loot: loot, stamp: Date.now() };
    p.secretRun = null;
  } else {
    run.floor = run.cleared + 1;
    log(p, '第 ' + run.cleared + '/' + total + ' 层已破 · 可「继续深入」第 ' + run.floor + ' 层，或「离开秘境」');
  }
}
/** v0.5.59：本命蛊合炼未成 → 整只完好归还（不损失、不损伤，也不参与 50% 返还） */
function returnBenmingGu(p, j) {
  if (!j || !j.本命投入 || !j.本命名称) return false;
  const nm = j.本命名称;
  const cap = E.qiaoSlots(p.zhuan, p.xiao);
  p.bag = p.bag || [];
  if (p.bag.length < cap) p.bag.push(nm);
  else { p.guStock = p.guStock || {}; p.guStock[nm] = (p.guStock[nm] || 0) + 1; }
  if (!p.benming) p.benming = nm;
  log(p, '本命蛊【' + nm + '】完好归还，不损失不损伤' + (p.benming === nm ? '（仍为本命蛊）' : ''));
  return true;
}
function settleCraftJobs(p) {
  if (!p.craftJobs || !p.craftJobs.length) return;
  const left = [];
  for (const j of p.craftJobs) {
    if (WORLD.days < (j.untilDays || 0)) { left.push(j); continue; }
    const r = j.result || {}, V = r.材料池 || { S: 0 };
    const ok = ['完美匹配', '变异产出', '隐藏原型', '成功'].includes(r.结果) && !!r.产物;
    if (ok) {
      const name = craftUniqueName(p, String(r.产物));
      registerCraftGu(p, name, r, j.recipe);
      /* v0.5.33 书虫：记下这次成功合炼的投入与产物，供书虫抄录（只记最近一次） */
      p.lastCraft = {
        名称: j.名称 || name, 产物: name, 原产物: r.产物, 模式: j.mode || 'refine',
        投入: (j.items || []).map(x => ({ 名称: String(x.名称 || x.name || ''), 数量: Number(x.数量 || 1) || 1 })),
        结果: r.结果 || '', 匹配度: r.匹配度 != null ? r.匹配度 : null,
        日: Math.max(1, (j.untilDays || 0) - (j.fromDays || 0)), 记于第: WORLD.days
      };
      log(p, '玉盘炼制成功【' + name + '】· ' + r.结果 + ' · 已收入蛊虫袋（可装空窍 / 战斗 / 回炉）' +
        (j.本命投入 && j.本命名称 ? '；本命蛊【' + j.本命名称 + '】已炼入产物，本命蛊位空出（可再炼化一只蛊成为本命蛊）' : ''));
    } else if (r.结果 === '炸蛊') {
      const dmg = Math.max(1, Math.round(p.hpMax * 0.15));
      p.hp = Math.max(1, p.hp - dmg);
      returnBenmingGu(p, j);
      log(p, '炸蛊！反噬 ' + dmg + ' 气血 · 材料全损');
    } else if (r.结果 === '废蛊' || Number(V.S || 0) >= 3) {
      p.inventory = p.inventory || {};
      p.inventory['废蛊'] = Number(p.inventory['废蛊'] || 0) + 1;
      returnBenmingGu(p, j);
      log(p, '炼蛊失败 → 得到【废蛊】×1（低质材料，可再投入玉盘）· 材料全损');
    } else {
      const pool = craftPool(p);
      returnBenmingGu(p, j);
      for (const it of (j.items || [])) {
        if (it.本命) continue;   // v0.5.59：本命蛊已整只完好归还，不再参与 50% 返还
        const back = Math.max(1, Math.ceil(Number(it.数量 || 1) / 2));
        const m = pool[it.名称] || {};
        if (m.__kind === '蛊' && it.名称 !== '废蛊') {
          for (let k = 0; k < back; k++) (p.bag = p.bag || []).push(it.名称);
        } else {
          p.inventory = p.inventory || {};
          p.inventory[it.名称] = Number(p.inventory[it.名称] || 0) + back;
        }
      }
      log(p, '炼蛊失败 · 按自创蛊想法 §7.1 返还 50% 投入（无产物）');
    }
    p.lastCraftResult = Object.assign({ id: j.id }, r);
  }
  p.craftJobs = left;
}

const teamInvites = new Map();   // 阶段2u：组队邀请（accountId -> 邀请人）
/** 2u / F02：组队助战单位 —— 与玩家同级（同速 / 我方 / 可承伤），不单独行动、不写队友存档 */
function partyAllies(p) {
  const out = [];
  const sm = TUNING.战斗.召唤位;
  for (const id of (p.party || [])) {
    if (id === p.accountId) continue;
    const q = playerOf(id);
    if (!q || !online.has(id) || q.dead) continue;
    if (q.mapR !== p.mapR || q.mapC !== p.mapC) continue;
    out.push({ id: 'ally_' + String(id).slice(0, 8), name: q.nick + '（助战）',
      speed: p.speed, hp: Math.round((q.hpMax || 100) * sm.血系数), max: Math.round((q.hpMax || 100) * sm.血系数),
      atk: Math.round((q.power || 10) * sm.攻系数), me: true, noAct: true, ally: true });
  }
  return out.slice(0, sm.上限);
}
/** v0.4.12：被奴役野兽上阵 —— 一只蛊绑一只，键就是蛊名，id 统一为「p_蛊名」 */
function petsOf(p) {
  const out = [], pets = p.pets || {};
  for (const gu in pets) {
    const q = pets[gu];
    if (!q || q.dead || !q.怪) continue;
    const mx = Math.max(1, Math.round(q.max || 100));
    out.push({ id: 'p_' + gu, name: q.怪, petGu: gu,
      speed: Math.max(1, Math.round(q.speed || 8)), hp: mx, max: mx,
      atk: Math.max(1, Math.round(q.atk || 10)), me: true, pet: true, noAct: true,
      boss: !!q.boss, tameBy: gu });
  }
  return out;
}
/** 绑定表：{ 蛊名: 'p_蛊名' }，供 engine.tryTame 判「这只蛊已绑谁」 */
function petBindOf(p) {
  const out = {};
  for (const gu in (p.pets || {})) {
    const q = p.pets[gu];
    if (q && !q.dead && q.怪) out[gu] = 'p_' + gu;
  }
  return out;
}
/** 奴役入账：写进 p.pets（存档），并按蛊名唯一 */
function petViewOf(p) {
  const out = [];
  const pets = p.pets || {};
  for (const gu in pets) {
    const q = pets[gu] || {};
    out.push({ 蛊: gu, 怪: q.怪 || '野兽', hp: Math.max(1, Math.round(q.max || 100)),
      max: Math.max(1, Math.round(q.max || 100)), atk: Math.max(1, Math.round(q.atk || 10)),
      speed: Math.max(1, Math.round(q.speed || 8)), boss: !!q.boss, king: !!q.king, beastTier: q.beastTier || '' });
  }
  return out;
}
function syncTame(p, outs) {
  if (!outs || !outs.length) return;
  p.pets = p.pets || {};
  for (const o of outs) {
    p.pets[o.蛊] = { 怪: o.怪, max: o.max, atk: o.atk, speed: o.speed, boss: !!o.boss,
      king: !!o.king, beastTier: o.beastTier || '' };
    if (o.king) { p.beastGroups = (p.beastGroups || 0) + 1; log(p, '兽王归顺，其兽群一并听令（当前带群 ' + p.beastGroups + '/' + Math.max(1, Math.floor(soulOf(p) / 10000)) + '）'); }
    log(p, '【' + o.蛊 + '】奴役成功：' + o.怪 + ' 已收入麾下（' +
      Math.round(o.hp) + '/' + o.max + ' 血 · 攻 ' + o.atk + '），下次战斗自动上场');
  }
}
/** v0.4.12：编队。玩家居中(units[0])，敌方最多 5 只，我方共 5 格（野兽优先于助战） */
function buildFightUnits(p, enemies) {
  const spd = Math.max(1, p.speed + (p.wineUntilDays > WORLD.days ? CFG.WINE.speedDelta : 0));
  const me = { id: 'me', name: p.nick, speed: spd, hp: p.hp, max: p.hpMax, atk: p.power, me: true };
  const foes = (enemies || []).filter(Boolean).slice(0, E.CFG.ENEMY_SLOTS);
  if (foes.length > 1) for (const e of foes) E.scaleForCount(e, foes.length);
  const pets = petsOf(p).slice(0, Math.max(0, E.CFG.ALLY_SLOTS - 1));
  const allies = partyAllies(p).slice(0, Math.max(0, E.CFG.ALLY_SLOTS - 1 - pets.length));
  const units = [me].concat(foes).concat(pets).concat(allies);
  const progress = {};
  units.forEach(u => { progress[u.id] = 0; });
  return { units, progress, target: foes.length ? foes[0].id : null, foes };
}
/** v0.4.12：生成一队野怪。普通层 1~3 只、首领层固定 1 只；同队不重名优先 */
function makeFoePack(p, opt) {
  opt = opt || {};
  const tier = opt.tier || 'normal';
  const cnt = opt.count || (tier === 'boss' ? 1 : (1 + randInt(3)));
  const enemies = [], profiles = [];
  const used = {};
  for (let i = 0; i < cnt; i++) {
    const id = 'e' + (i + 1);
    let e = null, pr = null;
    if (opt.pool && opt.pool.length) {
      const fresh = opt.pool.filter(x => !used[x.名称]);
      pr = (fresh.length ? fresh : opt.pool)[randInt((fresh.length ? fresh : opt.pool).length)];
      if (pr) used[pr.名称] = 1;
      e = E.makeEnemy('profile', p.hpMax, pr, id);
      decorateEnemy(e);
    } else {
      e = E.makeEnemy(opt.kind || 'boar', p.hpMax, null, id);
    }
    enemies.push(e); profiles.push(pr);
  }
  if (opt.group) beastBuff(opt.group, enemies);
  return { enemies, profile: profiles[0] || null, profiles, count: cnt };
}
/** 新系统·兽群：同场小怪吃兽群光环（攻/防 +15%/22%/30%/40%，随阶递增）；王按阶放大 */
function beastBuff(group, enemies) {
  if (!group) return;
  const info = BEAST_TIER[group.阶] || {}; const hb = info.光环 || { 攻: 0, 防: 0 };
  for (const e of enemies || []) {
    if (!e) continue;
    if (e.name === group.王名 || e.king) {
      e.king = true; e.beastTier = group.阶; e.soul = group.魂魄 || info.魂魄 || 100;
      e.max = Math.round((e.max || 1) * (info.血系数 || 1)); e.hp = e.max;
      e.atk = Math.round((e.atk || 1) * (info.攻系数 || 1));
      e.wildGu = info.野蛊数 || 0;
    } else {
      e.atk = Math.round((e.atk || 1) * (1 + (hb.攻 || 0)));
      e.减伤 = Math.min(0.85, (e.减伤 || 0) + (hb.防 || 0));
      e.groupBuff = true;
    }
  }
}
/** 新系统·兽群点首领战：王 + 2~3 只从属小怪同场 */
function beastGroupPack(p, ptB, group) {
  const profiles = [];
  if (ptB && ptB.首领) profiles.push(ptB.首领);
  const sm = (ptB && ptB.普通怪) || [];
  const nS = 2 + randInt(2);
  for (let i = 0; i < nS && sm.length; i++) profiles.push(sm[randInt(sm.length)]);
  const enemies = profiles.map((pr, i) => decorateEnemy(E.makeEnemy('profile', p.hpMax, pr, 'e' + (i + 1))));
  beastBuff(group, enemies);
  return { enemies, profile: profiles[0] || null, profiles, count: enemies.length };
}
/** 新系统·兽群战斗态（挂 p.fight.beast） */
function beastStateOf(group) {
  if (!group) return null;
  const info = BEAST_TIER[group.阶] || {}; const ru = BEAST_ROUT || {};
  return { 王名: group.王名, 阶: group.阶, 阶号: info.阶号 || 0, 溃散: false, 回合: 0,
    溃散回合: info.溃散回合 || ru.回合 || 3, 溃散攻系数: ru.攻系数 || 0.6, 溃散防系数: ru.防系数 || 0.6,
    逃跑概率: ru.每回合逃跑概率 || 0.35 };
}
/** 按战斗所在地点补掉落（无怪表 profile 的野猪 / 闯关 / 委托事件用） */
function dropByTile(p) {
  /* v0.4.14：舍利蛊 —— 只在野外掉落（按玩家转数对应档，越高的档越稀有），不可合炼 */
  const _sz = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
  const _sari = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'][_sz - 1];
  const _ps = _sz <= 3 ? 0.03 : (_sz === 4 ? 0.012 : 0.006);
  if (_sari && E.GU_EQUIP[_sari] && rng() < _ps) {
    grantGu(p, _sari, '野外');
    log(p, '野外掉落【' + _sari + '】（' + (_ps * 100).toFixed(1) + '%，使用后提升 ' + _sz + ' 转一个小阶，不升转）');
  }
  const t = tileOf(p);
  const pt = D2.地点映射[t];
  const pool = pt && D2.点位掉落池[pt];
  if (!pool || !pool.length) return;
  const g = pool[randInt(pool.length)];
  const mats = matTierFilter(p, g.掉落 || []);
  if (!mats.length) return;
  p.inventory = p.inventory || {};
  mats.forEach(m => { p.inventory[m] = (p.inventory[m] || 0) + 1; });
  log(p, '【' + t + '】掉落材料（' + g.名称 + '）：' + mats.join('、'));
  return g.名称;
}

// ---------- 快照（客户端只收，不自己算） ----------
function tilePlayers(p) {
  const out = [];
  for (const [id, c] of online) {
    if (id === p.accountId) continue;
    const q = playerOf(id);
    if (!q || q.dead || q.phase !== 'world') continue;   // 阶段1：跨寨同格互见，只看坐标
    if (q.mapR === p.mapR && q.mapC === p.mapC) {
      out.push({ accountId: id, nick: q.nick, realm: E.realmName(q.zhuan, q.xiao),
        tile: E.tileWorld(q.mapR, q.mapC), isFriend: (p.friends || []).includes(id) });
    }
  }
  return out;
}
// v0.1.0：悬赏榜改为【每个玩家独立】。
//   · seed = accountId + 游戏月 + 寨 + 转数 → 不同玩家互不干扰；
//   · 只刷「符合该玩家转数」的任务：第二辑按 转数档===z，第一辑按「适合」解析出的最低转数===z；
//   · 同一张榜允许任务重复出现（用户定版：内容可重复），凑满 6 张，永不空榜；
//   · 接取仍走 TASK_BY_ID，重复卡片用 slot 区分，服务端仍按 id 裁定。
// v0.4：分档口径改为「数据说了算」——第一辑任务的 转数档 由怪表点位真实档位写死，
// 不再按「适合」文案里有没有「二转 / 三转」二字猜；猜错的后果是一转号揭到三转猎场必死。
const TURN_CN = ['', '一', '二', '三', '四', '五'];
function taskRank1(x) {
  if (x && x.转数档) return Math.max(1, Math.min(5, Number(x.转数档) || 1));
  const t = String((x && x.适合) || '');
  for (let z = 5; z >= 2; z--) if (t.indexOf(TURN_CN[z] + '转') >= 0) return z;
  return 1;   // 「一转…以上 / 一转初阶即可」等一律归入 1 转档
}
function boardItem(x, seed, key, slot) {
  const is2 = x.辑 === '第二辑';
  const o = {
    slot: slot || 0,
    id: x.id, 委托名: x.委托名, 发布人: x.发布人, 地点: x.地点,
    目标: x.目标, 适合: x.适合, 委托文本: x.委托文本, 完成文本: x.完成文本,
    合理化: x.合理化, 战斗档: x.战斗档, 战斗怪: x.战斗怪,
    辑: is2 ? '第二辑' : '第一辑',
    转数档: taskRank1(x),
    难度档: x.难度档 || null,
    可轮换: x.可轮换 || '', 完成条件: x.完成条件 || '',
    难度依据: x.难度依据 || '', 备注: x.备注 || '',
    目标明细: x.目标明细 || null, 提交物: x.提交物 || null,
    奖励元石: x.奖励元石 != null ? Number(x.奖励元石) : null,
    奖励材料: is2 ? (x.奖励材料 || []) : [],
    发榜寨: x.发榜寨, 联署: !!x.联署,
    奖励配方: null, 配方轮换: []
  };
  if (is2 && x.奖励配方) {
    const all = [x.奖励配方].concat((x.配方轮换 || []).filter(r => r !== x.奖励配方));
    o.奖励配方 = all[Math.abs(E.hashStr(key + '|' + x.id + '|' + slot)) % all.length];
    o.配方轮换 = all;
  }
  return o;
}
function boardFor(p) {
  const f = factionKey(p);
  const z = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
  const monthKey = E.dateParts(WORLD.days).key;
  const key = monthKey + '|' + f + '|z' + z;
  // 玩家独立种子：同一月份/寨/转数下，不同账号抽到的榜不同；彼此不共享任何状态。
  const seed = E.hashStr(String(p.accountId || '') + '|' + key);
  // 只保留符合该玩家转数的任务（三寨联署任务任何寨都可挂）
  const newPool = TASK_POOL_2.接入.filter(x => Number(x.转数档) === z);
  const oldPool = TASK_POOL.接入.filter(x => taskRank1(x) === z &&
    (x.发榜寨 === f || x.联署));
  // v0.4：同档任务去重后按 seed 洗牌，凑满 6 张；不足 6 条时才循环重复
  const uniq = [], used = new Set();
  newPool.concat(oldPool).forEach(x => { if (x && !used.has(x.id)) { used.add(x.id); uniq.push(x); } });
  const sorted = uniq.slice().sort((a, b) =>
    (Math.abs(E.hashStr(seed + '|' + a.id)) % 100003) -
    (Math.abs(E.hashStr(seed + '|' + b.id)) % 100003));
  const items = [];
  for (let slot = 0; slot < TASK_BOARD_SIZE && sorted.length; slot++) {
    items.push(boardItem(sorted[slot % sorted.length], seed, key, slot));
  }
  const refresh = items.length
    ? (TASK_BOARD_TEXT.board_2nd_refresh || TASK_BOARD_TEXT.board_refresh_01)
    : (TASK_BOARD_TEXT.board_refresh_empty || '榜上换了新纸，浆糊还没干。');
  return { key, faction: f, 转数档: z, refresh, items,
    owner: String(p.accountId || ''),   // 前端展示「本榜专属」用
    total: uniq.length, 第二辑数: newPool.length, 第一辑数: oldPool.length,
    元石阶梯: TASK_POOL_2.元石阶梯 };
}

// ===== v0.4：多人悬赏榜 =====
// 全服同一张榜（同转同月同内容）：每转 6 条，其中 1 条极难（D4）；
// 先提交者拿奖并把该条标记「已被领取」，其他在身的同名委托自动失败；
// 个人榜仍是「每人一张」，两者互不影响。
const SHARED_SIZE = 6;
const SHARED_CAP = 2;          // 同时在身最多 2 条多人委托
const SHARED_MUL = 1.5;        // 多人榜奖励系数（抢单补偿）
function sharedBank() { if (!WORLD.shared) WORLD.shared = {}; return WORLD.shared; }
function sharedKeyOf(z) { return E.dateParts(WORLD.days).key + '|z' + z; }
function sharedBoard(z) {
  const key = sharedKeyOf(z), bank = sharedBank();
  let b = bank[key];
  if (!b || !Array.isArray(b.slots) || b.slots.length !== SHARED_SIZE) {
    const pool = TASK_POOL_2.接入.filter(x => Number(x.转数档) === z);
    const plan = ['D1', 'D1', 'D2', 'D2', 'D3', 'D4'];   // 最后一条固定极难
    const used = new Set(), slots = [];
    plan.forEach((d, i) => {
      let cand = pool.filter(x => x.难度档 === d && !used.has(x.id));
      if (!cand.length) cand = pool.filter(x => !used.has(x.id));
      if (!cand.length) cand = pool.slice();
      const t = cand[0];
      used.add(t.id);
      slots.push({ idx: i, id: t.id, 难度档: t.难度档 || null, 极难: (t.难度档 === 'D4'),
        state: 'open', winner: null, winnerNick: null, at: null, takers: [] });
    });
    b = { key, 转数档: z, monthKey: E.dateParts(WORLD.days).key, slots, born: WORLD.days };
    bank[key] = b;
    persistWorld();
  }
  return b;
}
function sharedItemView(b, s) {
  const t = TASK_BY_ID[s.id] || {};
  return {
    slot: s.idx, id: s.id, 委托名: t.委托名 || '', 发布人: t.发布人 || '',
    地点: t.地点 || '', 目标: t.目标 || '', 委托文本: t.委托文本 || '',
    完成条件: t.完成条件 || '', 战斗怪: t.战斗怪 || '',
    提交物: t.提交物 || [],
    难度档: s.难度档, 极难: !!s.极难, 转数档: b.转数档,
    奖励元石: Math.round((Number(t.奖励元石) || 0) * SHARED_MUL),
    奖励材料: t.奖励材料 || [],
    state: s.state, winner: s.winnerNick || null,
    参与: (s.takers || []).length
  };
}
function sharedPayload(p) {
  const z = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
  const b = sharedBoard(z);
  return {
    type: 'shared_board', key: b.key, 转数档: z, cap: SHARED_CAP,
    奖励系数: SHARED_MUL, 天数: CFG.TASK_DAYS,
    items: b.slots.map(s => sharedItemView(b, s)),
    mine: taskList(p).filter(x => x.多人)
  };
}
/** 结算多人榜：先提交者拿奖，其他在身的同名委托立即失败 */
function sharedSettle(p, tsk) {
  const z = Math.max(1, Math.min(5, Number(tsk.转数档) || Number(p.zhuan) || 1));
  const b = sharedBoard(z);
  const s = b.slots[Number(tsk.slot)];
  if (!s || s.state !== 'open') {
    log(p, '【' + tsk.name + '】已被 ' + ((s && s.winnerNick) || '他人') + ' 抢先完成，这份委托自动失败');
    const L = taskList(p), i = L.indexOf(tsk);
    if (i >= 0) L.splice(i, 1);
    syncTask(p); savePlayer(p); push(p);
    client.send({ type: 'toast', msg: '这条多人悬赏已被抢下', warn: true, ms: 2400 });
    return false;
  }
  const rw = tsk.reward || {};
  const stones = Number(rw.元石 || 0);
  p.stones += stones;
  const f = tsk.faction || p.village;
  p.merit[f] = (p.merit[f] || 0) + CFG.TASK_MERIT;
  log(p, '抢下多人悬赏【' + tsk.name + '】：+' + stones + ' 元石、+' + CFG.TASK_MERIT + ' ' + f + ' 功绩');
  if ((rw.材料 || []).length) {
    for (const x of rw.材料) p.inventory[x.名称] = (p.inventory[x.名称] || 0) + Number(x.数量 || 0);
    log(p, '奖励材料：' + rw.材料.map(x => x.名称 + '×' + x.数量).join('、'));
  }
  if (tsk.完成文本) log(p, '【' + tsk.name + '】' + tsk.完成文本);
  s.state = 'claimed'; s.winner = p.accountId; s.winnerNick = p.nick; s.at = WORLD.days;
  persistWorld();
  // 其他在身玩家：同名委托直接作废
  for (const [id, c] of online) {
    if (id === p.accountId) continue;
    const q = playerOf(id); if (!q) continue;
    const L = taskList(q); let hit = false;
    for (let i = L.length - 1; i >= 0; i--)
      if (L[i].多人 && Number(L[i].slot) === Number(tsk.slot) && String(L[i].key||'') === String(tsk.key||'')) {
        L.splice(i, 1); hit = true;
      }
    if (hit) {
      log(q, '多人悬赏【' + tsk.name + '】已被 ' + p.nick + ' 抢先完成，你这份自动失败');
      syncTask(q); savePlayer(q); push(q);
      c.send({ type: 'toast', msg: '「' + tsk.name + '」被 ' + p.nick + ' 抢先完成', warn: true, ms: 2600 });
    }
  }
  const L = taskList(p), i = L.indexOf(tsk);
  if (i >= 0) L.splice(i, 1);
  syncTask(p); savePlayer(p); push(p);
  return true;
}

function snapshot(p) {
  return {
    type: 'snapshot',
    serverTime: Date.now(),
    world: {
      days: WORLD.days, date: E.gameDate(WORLD.days),
      moon: E.moonPhase(new Date()), moonBonus: E.moonBonus(),
      moonCycle: E.moonPhaseOfDays(WORLD.days),   // 阶段2e：冒险层 8 相，进入战斗锁定当日
      moonCycleBonus: E.moonBonusFor(['月相'], WORLD.days),
      refreshKey: WORLD.refreshKey, nextRefreshDay: CFG.REFRESH_DAY,
      shops: WORLD.shops[factionKey(p)] || [],
      // v0.5.36：脚下若是行商 / 本寨蛊铺 / 赌石场，把可买清单直接下发
      peddler: peddlerViewFor(p),
      villageGuShop: (tileOf(p) === '商铺') ? villageGuShopOf(p) : null,
      gambleHere: gambleHere(p),
      // v0.5.42：脚下若是建筑格，把掌柜 / 台词 / 功能 / 进货清单一起下发
      bld: BLD.viewFor(p, tileOf(p), p.mapR, p.mapC),
      bldStock: bldStockBrief(p),
      currentFaction: currentFaction(p), regionId: E.regionAt(p.mapR, p.mapC),
      currentMerit: p.merit[factionKey(p)] || 0,
      villageMerit: p.merit[p.village] || 0,
      onlineCount: online.size
    },
    viewport: E.viewportOf(p.mapR, p.mapC),
    tile: { r: p.mapR, c: p.mapC, name: tileName(tileOf(p)), players: tilePlayers(p),
      // v0.5.0：视野内洞府（地图标记 / 拜访入口），主人与府名对所有人可见
      estates: estatesInView(p),
      // v0.5.2：脚下这一格看得见的洞府（本格地形显示「某某的洞府」）
      estateHere: estateHereOf(p),
      buildable: E.estateBuildableAt(p.mapR, p.mapC),
      // v0.5.1：脚下若是秘境入口，带上入口信息（客户端显示「开启秘境」）
      secretGate: (function () { const g = E.secretGateAt(p.mapR, p.mapC);
        return g ? { id: g.id, name: g.name } : null; })(),
      boarCd: p.boarCd, boarMiss: p.boarMiss,
      gatePlace: E.gatePlaceOf(p.mapR, p.mapC),
      gateLayer: E.gatePlaceOf(p.mapR, p.mapC)
        ? E.gateLayerAt(E.gatePlaceOf(p.mapR, p.mapC), p.mapR, p.mapC) : -1 },
    player: {
      accountId: p.accountId, nick: p.nick, gender: p.gender, birth: p.birth,
      village: p.village, regionFaction: currentFaction(p), lp: E.VILLAGE_LP[p.village], phase: p.phase,
      aptitude: p.aptitude, seaRatio: p.seaRatio, talentRate: p.talentRate,
      kai: { step: p.kai.step, round: p.kai.round, results: (p.kai.results || []).slice(),
        picked: p.kai.picked, done: p.kai.done, settled: p.kai.settled, holding: p.kai.holding }, zhuan: p.zhuan, xiao: p.xiao, realm: E.realmName(p.zhuan, p.xiao),
      exp: p.exp, expNeed: p.expNeed, hp: p.hp, hpMax: p.hpMax,
      zhenyuan: p.zhenyuan, zhenyuanMax: p.zhenyuanMax, qiaoCap: p.qiaoCap,
      speed: p.speed, power: p.power,
      soul: soulView(p), ascend: ascendView(p), aperture: apertureView(p),
      xianyuan: p.xianyuan || 0, xianyuanMax: p.xianyuanMax || 0, xianyuanStone: p.xianyuanStone || 0,
      stones: p.stones, merit: p.merit[p.village], inventory: p.inventory,
      // v0.2.2 修差量丢帧：bag / equipped / codexSeen / refinedGu / guEggs 都是原地 push|splice 的数组，
      // 若把同一个数组引用塞进快照，diffSnapshots 的 `av === bv` 会直接跳过，
      // 客户端就得等下一次全量才看得到新蛊（礼盒开出来的蛊「看不见」正是这个原因）。这里一律给副本。
      bag: (p.bag || []).slice(), equipped: (p.equipped || []).slice(),
      codexSeen: (p.codexSeen || []).slice(), expBuffDays: p.expBuffDays,
      guStock: p.guStock || {}, refining: p.refining || [],
      // 阶段3a：本命 / 炼化态（权威）
      refinedGu: (p.refinedGu || []).slice(), benming: p.benming || null,
      killmove: p.killmove || null, killmoves: p.killmoves || [],
      killmovePending: p.killmovePending || null, killmoveDeduce: p.killmoveDeduce || null,
      customGu: p.customGu || {}, craftJobs: p.craftJobs || [],
      guCare: careView(p),   // v0.4.4：饱食 / 成长 / 喜食谱（蛊详情卡直接读）
      lastCraftResult: p.lastCraftResult || null, craftVersion: '3j',
      killmovesMeta: killmovesMeta(p),
      killmovePreview: (p.zhuan || 1) >= 2 ? kmStats(kmSlotsOf(p), p) : null,
      cooldowns: p.cooldowns || {}, killmoveEnabled: (p.killmoves || []).length > 0,
      pets: petViewOf(p),   // v0.4.12：被奴役野兽（我方阵位 / 放生入口）
      guRefine: p.guRefine || null, refineDays: E.U2.REFINE_DAYS || 1,
      friends: p.friends || [], chatInbox: p.chatInbox || [],
      // 阶段3b：好友请求 / 世界聊天历史 / 空窍可用传送蛊
      friendRequests: p.friendRequests || [], worldChat: WORLD.worldChat || [],
      teleportGu: teleportGuOf(p),
      lifeBonusDays: lifeBonusOf(p), adventure: adventureOfP(p),
      canLevel: E.canLevel(p), levelManual: CFG.LEVEL_MANUAL,
      wineActive: p.wineUntilDays > WORLD.days, winExp: E.winExpOf(p.zhuan, p.xiao),
      burnedDays: p.burnedDays, leftYears: E.leftYears(p.burnedDays, lifeBonusOf(p)), dead: p.dead,
      task: syncTask(p)[0] || null, tasks: taskList(p), taskCap: TASK_CAP,
      board: boardFor(p), unlockedRecipes: p.unlockedRecipes || [],
      giftItem: GIFT_ITEM, giftPool: GIFT_POOL,
      // v0.2.2 主线·升转：礼盒清单 / 境界上限
      giftBoxes: (p.bag || []).filter(x => giftRankOf(x) > 0),
      maxZhuan: MAX_ZHUAN, maxXiao: MAX_XIAO, maxRealm: MAX_REALM_CN, realmCap: isAtRealmCap(p),
      // v0.3 第一章 + 猎场热度（客户端追踪条直接读这里，不自己推进度）
      ch1: (function () {
        const c = ch1Of(p), st = CH1_STEPS[Math.max(0, Math.min(7, c.step - 1))];
        return { step: c.step, done: c.done, total: CH1_STEPS.length,
          title: st.t, desc: st.d, win: c.win, sell: c.sell, spar: c.spar,
          refine: c.refine, craft: c.craft, out: c.out };
      })(),
      hunt: { n: huntAt(p), max: V03.HUNT_MAX, decayDays: V03.HUNT_DECAY_DAYS },
      koPending: p.koPending, koLeftDays: p.koPending ? Math.max(0, p.koUntilDays - WORLD.days) : 0,
      idle: p.idle, idleMode: CFG.IDLE_MODE, qiaoSlots: E.qiaoSlots(p.zhuan, p.xiao),
      waitingAction: p.waitingAction, fight: p.fight, spar: sparViewFor(p),
      codexSchools: E.codexSchools(REV_CODEX), clanKey: p.clanKey || '',
      refineJobs: p.refineJobs || [], logs: p.logs || [],
      // 2u：损伤蛊 / 蛊卵 / 队伍 / 摊位 / 昵称状态
      damagedGu: p.damagedGu || {}, guEggs: (p.guEggs || []).slice(), party: p.party || [],
      nickAudit: p.nickAudit || '无需审核',
      stalls: WORLD.stalls || [],
      // 阶段2n：进入门槛玩家态（规则配置由同源 engine.GATE_RULES 提供，不随快照下发）
      permits: p.permits || [], gatePass: p.gatePass || {}, gateRules: p.gateRules || [],
      wanted: !!p.wanted, vassalOf: p.vassalOf || '', dao: p.dao || '正道',
      aptitudeTag: p.aptitudeTag || '', invited: !!p.invited,
      // 阶段2c：探索位图 / 地图标记（小地图迷雾与标记的数据源，服务端权威）
      explored: ensureExplored(p), marks: p.marks || [],
      moonFx: E.moonEffectFor(WORLD.days),
      // v0.5.0：自己的洞府（灵田 / 今日收获 / 搬迁冷却），没有则为 null
      estate: estateView(p),
      // v0.5.0：视野内其他洞府（拜访列表）+ 当前地块能否建府（建府按钮）
      nearEstates: estatesInView(p),
      estateSite: (function () { const bd = E.estateBuildableAt(p.mapR, p.mapC);
        return { ok: !!bd.ok, why: bd.why || '', 地块: tileName(tileOf(p)),
          r: p.mapR, c: p.mapC }; })(),
      // v0.5.1：秘境（今日次数 / 首通 / 是否站在入口 / 进行中的层）
      secret: secretView(p)
    },
    cfg: {
      // 阶段2r：施工单配置（商铺常驻表 / 标记分类 / 月相八相）同源下发，客户端不自己造口径
      shopItems: ITEM_ALL, markKinds: CFG.MARK_KINDS,
      markColors: CFG.MARK_COLORS, moonPhaseFx: CFG.MOON_PHASE_FX,
      columns: CFG.CODEX_COLUMNS, koDays: CFG.KO_DAYS, columnsGuSell: CFG.GU_SELL,
      meritRate: CFG.MERIT_RATE, wine: CFG.WINE, innHeal: CFG.INN_HEAL,
      rebirthConfirm: CFG.REBIRTH_CONFIRM, kaiRebrush: CFG.KAI_REBRUSH,
      hangTiles: E.HANG_TILES, codexKinds: CFG.CODEX_KINDS.concat(['机制']),
      places: E.WORLD.PLACES,   // 阶段2a：地点元数据随快照下发，客户端不自己造口径
      // 阶段2b：刷怪概率 / 地点档位 / 蛊虫加强档位
      encounterRates: { normal: CFG.ENC_NORMAL, boss: CFG.ENC_BOSS, bamboo: CFG.ENCOUNTER },
      mobPlaces: MOB_PLACES_SNAP, guTiers: CFG.GU_TIERS,
      // v0.4.5：调参单一来源随快照下发，客户端不自己造数值口径
      tuning: TUNING,
      // v0.5.36：行商 / 蛊铺 / 赌石口径（只读服务端私有表，客户端不自造）
      shopGuPrice: SHOP35.SHOP_GU_PRICE, gambleTiers: SHOP35.GAMBLE_TIERS,
      gambleGuP: SHOP35.GAMBLE_GU_P, gambleMatP: SHOP35.GAMBLE_MAT_P,
      gamblePity: SHOP35.GAMBLE_PITY,   // v0.5.39：几档必出（客户端显示"再开 N 次必出"）
      peddlerSites: SHOP35.PEDDLER_SITES,
      // v0.5.2：灵田可种清单（内容表在 engine，随快照下发，客户端不另造口径）
      estatePlantable: E.estatePlantableList(),
      mobTableStat: MOB_TABLE.meta.统计, guBoostCount: GU_BOOST.meta.解析条目,
      guSkills: [...new Set(Object.keys(E.GU_SKILLS).concat(Object.keys(p.customGu || {})))],
      kaiDotSize: CFG.KAI_DOT_SIZE, kaiVisionRange: CFG.KAI_VISION_RANGE,
      kaiVisionAngle: CFG.KAI_VISION_ANGLE,
      kaiDotAdvancePerStep: CFG.KAI_DOT_ADVANCE_PER_STEP,
      kaiDotAdvanceMax: CFG.KAI_DOT_ADVANCE_MAX,
      startDate: CFG.START_DATE, winExpSmall: CFG.WIN_EXP_SMALL, winExpBig: CFG.WIN_EXP_BIG,
      // v0.3：时间尺度与节奏随快照下发，客户端文案（约 N 分钟）不再自己猜
      realSecPerDay: CFG.REAL_SEC_PER_DAY, taskDays: CFG.TASK_DAYS,
      winExpBase: CFG.WIN_EXP, koDays: CFG.KO_DAYS, refineDays: CFG.REFINE_DAYS,
      qiaoSlotsBase: CFG.QIAO_SLOTS_BASE, dangerCost: CFG.DANGER_COST,
       matCats: E.materialCats(MAT_LIST), matTotal: MAT_LIST.length,
       clanStipend: CFG.CLAN_STIPEND,
       viewRadius: E.WORLD.VIEW_RADIUS, pathMaxSteps: E.WORLD.PATH_MAX_STEPS,
       worldRows: E.WORLD.rows, worldCols: E.WORLD.cols,
       u2: { fail: E.U2.FAIL, stallFee: E.U2.STALL_FEE, teamDrop: E.U2.TEAM_DROP,
             teleport: E.U2.TELEPORT, audit: E.buffDebuffAudit() },
       coreArea: E.WORLD.CORE_AREA, worldRev: WORLD_REV, gateMeta: E.GATE_META,
       castLimit: E.CFG.CAST_LIMIT, killmoveEnabled: E.CFG.KILLMOVE_ENABLED,
       regions: E.WORLD.REGIONS,
       // 阶段2c：地点区域 / 地形归属 / 深处集合，供小地图画边界与高危色
       placeAreas: E.WORLD.PLACE_AREAS, placeTileMap: E.WORLD.PLACE_TILE_MAP,
       deepTiles: E.WORLD.DEEP_TILES, deepRatio: 0.52,
       exploreWords: EXPL_WORDS
    }
  };
}
// 步骤 6：统一走 NET.pushFrame —— 老包原样全量，声明 caps.patch 的客户端收差量
function push(p) {
  const c = online.get(p.accountId); if (c) NET.pushFrame(c, NET.decorate(snapshot(p), c));
}
function pushAll() { for (const [id] of online) { const p = playerOf(id); if (p) push(p); } }

// ---------- 命令队列（单线程串行） ----------
const queue = [];
let draining = false;
function enqueue(client, msg) {
  queue.push({ client, msg });
  if (!draining) { draining = true; setImmediate(drain); }
}
function drain() {
  const job = queue.shift();
  if (!job) { draining = false; return; }
  try { handle(job.client, job.msg); }
  catch (e) {
    job.client.send({ type: 'error', msg: '裁决异常：' + e.message });
    console.error('[handle]', e);
  }
  setImmediate(drain);
}

// ---------- 意图校验 ----------
const INTENTS = new Set([
  'hello', 'kaiqiao_hold', 'kaiqiao_pick', 'move_path', 'shop_trade', 'drink',
  'inn_rest', 'inn_news', 'use_stone', 'gu_use', 'battle_start', 'battle_action', 'battle_leave',
  'accept_task', 'submit_task', 'redeem_merit', 'codex_query', 'refine_start', 'trade_offer', 'trade_confirm',
  'rebirth', 'leave_village', 'clan_stipend', 'trade_update', 'trade_lock',
  'trade_cancel', 'level_up', 'equip_set', 'spar_offer', 'spar_accept', 'spar_decline',
  'spar_action', 'spar_surrender', 'player_info', 'ping',
  'gate_enter', // 阶段2n：申请进入某势力层级（服务端权威扣费 / 验令牌）
  'map_mark'   // 阶段2c：放大地图的标记（服务端权威存档）
  , 'task_event_start',  // 阶段2p：走到委托事件空地后触发那一场战斗
  // 阶段2r：施工单新意图
  'gu_claim', 'friend_add', 'chat', 'chat_read', 'travel_mark'
]);
// 阶段3a：补齐 switch 里已有分支、但漏登记白名单的意图
// （摆摊 / 组队 / 杀招 / 手动炼化）。缺了它，点「摆摊」会被「未知意图」直接拒绝。
for (const _t of ['stall_list', 'stall_add', 'stall_buy', 'stall_cancel',
                  'team_invite', 'team_accept', 'team_leave',
                  'killmove_query', 'killmove_set', 'killmove_deduce_start',
                  'killmove_name', 'killmove_delete', 'gu_refine', 'gu_craft',
                  // v0.4：多人悬赏榜（拉榜 / 接单），漏登记会被「未知意图」直接拒绝
                  'shared_board', 'accept_shared']) INTENTS.add(_t);
// 阶段3b：世界频道 / 好友请求同意
for (const _t of ['world_chat', 'friend_accept', 'friend_reject']) INTENTS.add(_t);
// v0.1.0：开窍礼盒 / 热更新查询
for (const _t of ['gift_open', 'hotfix_query', 'net_full_sync', 'tap_login']) INTENTS.add(_t);
// v0.4.12：多单位战斗 / 奴役野兽（查看已奴役名单、放生解除绑定）
for (const _t of ['pet_list', 'pet_release', 'battle_target', 'soul_swallow',
  'ascend_step', 'aperture_enter', 'aperture_action', 'aperture_leave']) INTENTS.add(_t);
// r8：魂形态蛊（一次性使用 → 魂魄铭刻，上限 9）
INTENTS.add('soul_form_use');
// 第 11 批：渡口乘船过江（两岸成对，直接到对岸渡口）
INTENTS.add('ferry_cross');
// v0.4.16：信件（收件箱 / 标记已读 / 领取附件）
for (const _t of ['mail_list', 'mail_read', 'mail_claim']) INTENTS.add(_t);
// v0.4.4：养蛊喂养（六维匹配食物）
for (const _t of ['gu_feed']) INTENTS.add(_t);
// v0.5.0：洞府（选址 / 灵田 / 拜访 / 搬家 / 打坐）
for (const _t of ['estate_claim', 'estate_enter', 'estate_plant', 'estate_harvest',
  'estate_meditate', 'estate_move', 'estate_visit',
  'estate_invite', 'estate_uninvite']) INTENTS.add(_t);
// v0.5.1：秘境（大型 · 花酒传承）
for (const _t of ['secret_status', 'secret_open', 'secret_next', 'secret_leave']) INTENTS.add(_t);
// v0.5.39：商铺线（本寨蛊铺 / 行商 / 赌石）—— 只加 switch 分支不登记白名单的话，
// 客户端点下去会被下面那句 `未知意图` 直接回绝（v0.5.38 实测踩到：点「解石」报未知意图）。
for (const _t of ['gu_shop_buy', 'peddler_buy', 'gamble_open']) INTENTS.add(_t);
// v0.5.42：建筑与掌柜（对话 / 建筑功能 / 建筑进货）—— 同样必须登记白名单，
// 否则客户端点「聊两句」「歇息」会被「未知意图」直接回绝（本轮首次部署实测踩到）。
for (const _t of ['npc_talk', 'building', 'bld_buy']) INTENTS.add(_t);
// v0.5.43：货单按需拉取（材料铺常驻 370 条，不能每帧跟着快照下发）
INTENTS.add('bld_stock');

// ===== 阶段3c：启动即自检，缺任何一个关键意图都在日志里点名 =====
const MISSING_INTENTS = (BUILD_DOC.required_intents || []).filter(t => !INTENTS.has(t));
console.log('[蛊仙传] BUILD_ID=' + BUILD_ID + ' (base=' + BUILD_BASE + ') · 已登记意图=' + INTENTS.size +
  ' · 白名单自检=' + (MISSING_INTENTS.length ? '缺 ' + MISSING_INTENTS.join(',') : '通过'));
if (!BUILD_FROM_FILE) console.warn('[蛊仙传][警告] 版本戳来自内置兜底，不是 BUILD_ID.json —— 请整包覆盖');
if (MISSING_INTENTS.length)
  console.error('[蛊仙传][版本自检] 白名单缺意图：' + MISSING_INTENTS.join(', ') +
    ' —— 摆摊/炼化/好友会回「未知意图」，请确认 node server/index.js 已重启到 ' + BUILD_ID);

function need(c, cond, msg) { if (!cond) { c.send({ type: 'error', msg }); return false; } return true; }

// ---------- 第十二轮：面对面交易会话（左右双面板 / 各自锁定 / 双方锁定成交） ----------
function tradeView(tid, t, whoId) {
  const p = t.payload;
  const a = playerOf(t.from_id), b = playerOf(t.to_id);
  return { type: 'trade_state', trade_id: tid, you: whoId === t.from_id ? 'a' : 'b',
    a: { nick: (a && a.nick) || p.a_nick || '对方', give: p.a.give, locked: p.a.locked },
    b: { nick: (b && b.nick) || p.b_nick || '对方', give: p.b.give, locked: p.b.locked } };
}
function tradeBroadcast(tid, t) {
  for (const id of [t.from_id, t.to_id]) {
    const c = online.get(id);
    if (c) c.send(tradeView(tid, t, id));
  }
}
function tradeProblem(who, pack) {
  if (!who || (who.stones || 0) < (pack.stones || 0)) return '元石不足';
  for (const [n, k] of Object.entries(pack.items || {})) {
    // Q103：已放入空窍的蛊虫不能交易（也不自动卸下），必须先卸下
    if ((who.equipped || []).includes(n)) return '【' + n + '】已放入空窍，不能交易，请先卸下';
    if ((who.inventory[n] || 0) < k && !(k === 1 && who.bag.includes(n))) return '你没有足够的 ' + n;
  }
  return null;
}
function tradeEnough(who, pack) { return !tradeProblem(who, pack); }
function tradeMove(from, to, pack) {
  from.stones -= (pack.stones || 0); to.stones += (pack.stones || 0);
  for (const [n, k] of Object.entries(pack.items || {})) {
    if ((from.inventory[n] || 0) >= k) { from.inventory[n] -= k; to.inventory[n] = (to.inventory[n] || 0) + k; }
    else { const idx = from.bag.indexOf(n); if (idx >= 0) { from.bag.splice(idx, 1); dropEquipped(from, n); grantGu(to, n, '交易'); } }
  }
}
/** 双方都锁定 → 服务端原子换手；任何一步不足则整单作废，不部分成交 */
function tradeSettle(tid, t, client) {
  const a = playerOf(t.from_id), b = playerOf(t.to_id), p = t.payload;
  if (!tradeEnough(a, p.a.give) || !tradeEnough(b, p.b.give)) {
    store.tradeState(tid, 'invalid');
    tradeBroadcast(tid, { ...t, state: 'invalid' });
    if (client) client.send({ type: 'trade_done', ok: false, msg: '一方物品/元石已不足，交易取消' });
    return false;
  }
  tradeMove(a, b, p.a.give); tradeMove(b, a, p.b.give);
  store.tradeState(tid, 'done');
  savePlayer(a); savePlayer(b);
  log(a, '交易 ' + tid + ' 双方锁定，成立'); log(b, '交易 ' + tid + ' 双方锁定，成立');
  store.audit(t.from_id, 'trade_lock', { trade_id: tid }, 'done');
  for (const id of [t.from_id, t.to_id]) {
    const c = online.get(id);
    if (c) c.send({ type: 'trade_done', ok: true, msg: '双方已锁定 · 交易成立' });
  }
  push(a); push(b);
  return true;
}

// ---------- 第十三轮：空窍卸下 / 玩家切磋 ----------
/** 蛊被出售 / 交易走时，自动从空窍卸下，避免出现「已装备但不在背包」 */
function dropEquipped(p, name) {
  if (!p.equipped) return;
  const i = p.equipped.indexOf(name);
  if (i >= 0) p.equipped.splice(i, 1);
}
const sparPending = new Map();   // spar_id -> { from, to, ts }
const sparFights = new Map();    // spar_id -> 切磋战斗会话（服务端权威，双方真打一场）
/** Q100：切磋不再一次性裁定，进战斗以实际结果为准；以下为会话与视图 */
function sparView(p) {
  const sid = p.fight && p.fight.sparId, s = sid && sparFights.get(sid);
  if (!s) return null;
  const you = s.a === p.accountId ? 'a' : 'b', opp = you === 'a' ? 'b' : 'a';
  const mi = you === 'a' ? s.units[0] : s.units[1], oi = you === 'a' ? s.units[1] : s.units[0];
  return { spar_id: sid, you, waiting: s.waiting, running: s.running,
    nickA: s.nickA, nickB: s.nickB, logs: s.logs.slice(-8),
    zhenyuan: s.zy[you], zhenyuanMax: s.zyMax[you], cooldowns: Object.assign({}, s.cd[you]),
    units: [
      { id: 'me', name: mi.name, speed: mi.speed, hp: mi.hp, max: mi.max, atk: mi.atk },
      { id: 'e1', name: oi.name, speed: oi.speed, hp: oi.hp, max: oi.max, atk: oi.atk }
    ],
    progress: { me: s.progress[you], e1: s.progress[opp] } };
}
function sparViewFor(p) { return sparView(p); }
function sparPush(s) {
  for (const id of [s.a, s.b]) { const pp = playerOf(id); if (pp) push(pp); }
}
function endSpar(s, winner, reason) {
  const a = playerOf(s.a), b = playerOf(s.b);
  const wname = winner === 'a' ? s.nickA : s.nickB;
  for (const [id, hp, zy] of [[s.a, s.start.a.hp, s.start.a.zy], [s.b, s.start.b.hp, s.start.b.zy]]) {
    const pp = playerOf(id);
    if (pp) { pp.hp = hp; pp.zhenyuan = zy; pp.fight = null; pp.waitingAction = false; }
  }
  sparFights.delete(s.sid);
  const out = { type: 'spar_result', spar_id: s.sid,
    winner: winner === 'a' ? s.a : s.b, noDamage: true,
    msg: reason === 'leave'
      ? '切磋结束 · 对方离开战斗，双方已退出 · 不扣血 / 元石，不给经验'
      : ('切磋结束 · 胜者 ' + wname +
        (reason === 'surrender' ? '（对方认输）' : '（以实际战斗结果为准）') +
        '，不扣血 / 元石，不给经验') };
  for (const id of [s.a, s.b]) { const c = online.get(id); if (c) c.send(out); }
  if (a) { ch1Of(a).spar++; log(a, out.msg); savePlayer(a); push(a); }
  if (b) { ch1Of(b).spar++; log(b, out.msg); savePlayer(b); push(b); }
  store.audit(s.a, 'spar_action', { spar_id: s.sid, winner: out.winner }, 'done');
}
/** 50ms 推进：双方都是真人，走满 100 只给该玩家弹行动面板，敌方不自动出手 */
function advanceSparFights() {
  for (const s of sparFights.values()) {
    if (!s.running || s.waiting) continue;
    const ready = E.battleTick(s.units, s.progress);
    if (!ready.length) continue;
    const actor = ready[0];
    s.progress[actor] -= CFG.TRACK_MAX;
    s.waiting = actor; s.running = false;
    sparPush(s);
  }
}

// ---------- 意图裁决 ----------
// ===== Tap 登录接入 · 官方 v4 闭环（替换 pending_official_doc 占位）=====
// 客户端送 Access Token **整包**（kid / token_type / mac_key / mac_algorithm / scopes）；
// 服务端用 kid + mac_key 签 MAC 头向 open.tapapis.cn 换 openid，绝不采信 msg.openid。
// 查到映射 → 沿用旧 accountId；查不到 → 确定性派生 accountId、建号再绑。
// 成功后**直接建立会话**（approved + online + build + push），不要求客户端再发 hello，
// 否则「未登录态 → tap_login 走队列 → 等不到 snapshot」会形成死锁。
// 任何一步失败都 fallback:true 回自建账号入口，玩家不卡死。
function tapFail(client, internal, reason) {
  // 只写内部错误分类与原因，绝不写 token / mac_key / 响应体
  TAPMAP.logInternal(String(internal || 'OPENAPI_UNKNOWN'), String(reason || '校验失败'));
  return client.send({ type: 'tap_login_ack', ok: false,
    reason: String(internal || 'OPENAPI_FAILED'), fallback: true });
}

/** 未映射身份：确定性建号（复用 hello 的建号口径，不碰 qingmao.db 结构） */
function tapCreatePlayer(openid, unionid, scope) {
  const id = TAPMAP.deriveAccountId(openid);
  let p = playerOf(id);
  let created = false;
  if (!p) {
    const code = (codes()[0] || '');
    // 无密码：Tap 身份由平台 token 证明；重连走 hello 时 acc0.pass 为空，无需密码。
    store.ensureAccount(id, code, '');
    let nick = TAPMAP.deriveNick(id, 0), seq = 0;
    while (store.nickOwner(nick) && store.nickOwner(nick) !== id && seq < 20) {
      nick = TAPMAP.deriveNick(id, ++seq);
    }
    if (store.nickOwner(nick) && store.nickOwner(nick) !== id) return null;
    if (!store.nickOwner(nick) && !store.nickClaim(nick, id)) return null;
    p = newPlayer(id, { nick });
    const bm = E.BENMING[p.birth];
    if (bm) { p.bag.push(bm); p.codexSeen.push(bm); }
    for (let i = 0; i < 10; i++) p.bag.push(GIFT_ITEM);   // v0.1.0 开窍礼盒
    if (NEW_PLAYER_STONES > 0) {                        // v0.4.18：福利改走信件，玩家手动领取
      sendMail(p, { tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利',
        body: '欢迎来到蛊仙传测试服。\n这是测试服的新人福利，点下方「领 取」即可把元石收进账。',
        stones: NEW_PLAYER_STONES });
      log(p, '收到【测试服福利】信件 · 内含元石 ' + NEW_PLAYER_STONES + '，请在信件里领取');
    }
    savePlayer(p);
    log(p, 'TapTap 身份建号成功，进入开窍大典');
    created = true;
  }
  const bound = TAPMAP.bind(openid, id, unionid, scope);
  if (!bound || !bound.ok) {
    TAPMAP.logInternal('MAP_BIND_FAIL', 'openid 映射写入失败：' + (bound && bound.reason));
    return null;
  }
  return { id, p, nick: p.nick, code: (codes()[0] || ''), created, bound: true };
}

function handleTapLogin(client, msg) {
  // 兼容：客户端可附带 client_id（公开值）；带了但与本应用不一致 → 拒绝，防跨应用混用
  const claimed = String(msg.client_id || '').trim();
  if (claimed && claimed !== TAP_CONF.clientId) {
    return tapFail(client, 'CLIENT_ID_MISMATCH', 'client_id 与本应用不一致');
  }
  // 整包字段；旧版只发 access_token 字符串 → TAPAPI.verify 内部明确降级
  const token = (msg.token && typeof msg.token === 'object') ? msg.token : {
    kid: msg.kid, token_type: msg.token_type, mac_key: msg.mac_key,
    mac_algorithm: msg.mac_algorithm, scopes: msg.scopes
  };
  const scope = String(msg.scopes || (token.scopes && token.scopes.join && token.scopes.join(',')) || '');

  TAPAPI.verify(token, res => {
    if (!res || !res.ok || res.fallback) {
      return tapFail(client, (res && res.internal) || 'OPENAPI_FAILED',
        (res && res.reason) || '校验失败，降级自建账号入口');
    }
    const openid = String(res.openid || '');
    if (!openid) return tapFail(client, 'BAD_RESPONSE', '换回的 openid 为空');
    // msg.openid / msg.unionid 一律忽略：openid 只能来自平台响应

    const acc = TAPMAP.lookup(openid);
    let id, p, nick, code, created = false;
    if (acc) {
      id = acc;
      p = playerOf(id);
      if (!p) return tapFail(client, 'PLAYER_MISSING', '映射账号档不存在，降级自建入口');
      nick = p.nick; code = (codes()[0] || '');
      TAPMAP.bind(openid, id, res.unionid, scope);   // 刷新 lastLoginAt / unionid
    } else {
      const made = tapCreatePlayer(openid, res.unionid, scope);
      if (!made) return tapFail(client, 'CREATE_FAILED', '建号或绑定失败，降级自建入口');
      id = made.id; p = made.p; nick = made.nick; code = made.code; created = made.created;
    }

    // ===== 建立会话：与 hello 成功段同口径，但不校验密码 / 邀请码（身份已由平台证明）=====
    client.accountId = id;
    client.state = 'approved';
    client.patchCap = !!(msg.caps && msg.caps.patch);
    const old = online.get(id);
    const reconnecting = !!(old && old !== client && old.closed) || grace.has(id);
    if (old && old !== client) {
      if (!old.closed) old.send({ type: 'notice', msg: '账号在其他位置登录' });
      try { old.socket.end(); } catch (e) {}
    }
    grace.delete(id);
    if (reconnecting) NET.onRejoin(id);
    online.set(id, client);

    client.send({ type: 'build', build_id: BUILD_ID, base: BUILD_BASE,
      patch: BUILD_PATCH, app: BUILD_DOC.app,
      intents_ok: MISSING_INTENTS.length === 0, missing: MISSING_INTENTS,
      intents: INTENTS.size });
    client.send({ type: 'tap_login_ack', ok: true, accountId: id, nick, code,
      scopes: scope || res.scopes || '', bound: !!acc, created, fallback: false });
    log(p, 'TapTap 登录成功 · openid=' + openid);       // 只记 openid，不记 mac_key / token
    TAPMAP.logInternal('TAP_LOGIN_OK', 'openid=' + openid + ' accountId=' + id +
      (created ? ' created' : ' bound'));
    console.log('[tap] login ok openid=' + openid + ' accountId=' + id +
      (created ? ' created' : ' bound'));
    savePlayer(p);
    push(p);
    store.audit(id, 'tap_login', { openid }, 'approved');
  });
}

function handle(client, msg) {
  if (!msg || typeof msg !== 'object') return;
  const type = String(msg.type || '');
  // ===== C-1 / L1：双协议分流 ===== 老帧（无 net_seq）原路径一寸不动
  {
    if (type === 'telemetry') return NET.telemetry(client, msg);
    // Tap 登录不进 NET.pre：避免把登录意图混进 gate.py 的意图/RTT 口径
    // （补充条款第 7 节「接登录不污染正在收的埋点数据」）。
    if (type === 'tap_login') return handleTapLogin(client, msg);
    if (type === 'net_events_since') return NET.eventsSince(client, msg);
    const _n = NET.pre(client, msg);
    if (_n && _n.reject) return;
  }
  if (!INTENTS.has(type)) return client.send({ type: 'error', msg: '未知意图：' + type });
  if (type === 'ping') { client.send({ type: 'pong', t: Date.now() }); return; }
  // 阶段3a：炼化期间什么都不能做（世界时钟 tick 仍推进，到期自动完成）
  const _lockP = playerOf(client.accountId);
  if (_lockP && _lockP.guRefine && !['hello', 'ping', 'chat_read', 'player_info'].includes(type))
    return client.send({ type: 'error', msg: '炼化期间不能进行任何操作（剩 ' +
      Math.max(0, _lockP.guRefine.untilDays - WORLD.days).toFixed(1) + ' 游戏天）' });
  // 3i：推演杀招期间与炼化同锁（世界时钟仍推进，到期自动完成）
  if (_lockP && _lockP.killmoveDeduce &&
      !['hello', 'ping', 'chat_read', 'player_info', 'killmove_query'].includes(type))
    return client.send({ type: 'error', msg: '推演杀招期间不能进行任何操作（剩 ' +
      Math.max(0, _lockP.killmoveDeduce.untilDays - WORLD.days).toFixed(1) + ' 游戏天）' });

  // event_id 幂等（hello/ping 除外，允许重连重放）
  if (type !== 'hello' && !store.once(String(msg.event_id || ''), client.accountId, type)) {
    return client.send({ type: 'error', msg: '重复 event_id，已忽略' });
  }

  // ===== 步骤 6：差量基线丢失时客户端主动请求整份快照 =====
  if (type === 'net_full_sync') {
    NET.resetPatch(client);
    push(p);
    return;
  }

  // ===== 3m：登录与注册（审核机制暂时移除） =====
  if (type === 'hello') {
    const id = String(msg.account_id || '').trim().slice(0, 40);
    const code = String(msg.code || '').trim();
    const pass = String(msg.password || msg.pass || '');
    if (!need(client, id, '缺少账号')) return;
    if (!need(client, /^[\w\u4e00-\u9fa5.-]{2,20}$/.test(id), '账号需 2~20 字（中英文 / 数字 / _ . -）')) return;
    if (!need(client, codes().includes(code), '邀请码无效')) return;
    const passHash = pass ? crypto.createHash('sha256')
      .update('qm3m|' + id + '|' + pass, 'utf8').digest('hex') : '';
    const acc0 = store.account(id);
    if (!acc0) {
      // 首次注册：必须设置密码（账号唯一由主键保证）
      if (!need(client, pass.length >= 4, '首次注册请设置至少 4 位密码')) return;
      if (!need(client, pass.length <= 64, '密码过长（最多 64 位）')) return;
    } else if (acc0.pass) {
      // 老账号：必须密码匹配（防止别人冒用你的账号 / 重复注册同名账号）
      if (!pass) return client.send({ type: 'error', msg: '该账号已存在，请输入密码登录（账号不可重复）' });
      if (!need(client, passHash === acc0.pass, '密码错误')) return;
    } else if (pass) {
      // 3l 及更早的老档没有密码：本次登录顺手补上
      store.setPass(id, passHash);
    }
    const acc = store.ensureAccount(id, code, passHash);
    client.accountId = id;
    client.state = 'approved';       // 3m：无需审核，注册即进
    // 步骤 6：能力协商。只有显式声明 caps.patch=1 的客户端才收差量；
    // 老包 / 浏览器老页不带该字段 → 永远原样全量，零新增下发字段。
    client.patchCap = !!(msg.caps && msg.caps.patch);
    // v0.1.2：同账号接管。旧连接已断开（重连）→ 静默接管、取消宽限；
    // 旧连接仍活跃（真·多端登录）→ 才提示「其他位置登录」并踢掉，避免两端互踢。
    const old = online.get(id);
    const reconnecting = !!(old && old !== client && old.closed) || grace.has(id);
    if (old && old !== client) {
      if (!old.closed) old.send({ type: 'notice', msg: '账号在其他位置登录' });
      try { old.socket.end(); } catch (e) {}
    }
    grace.delete(id);
    if (reconnecting) NET.onRejoin(id);   // 步骤 3：重连路径只落一条观测，不改下发
    let p = playerOf(id);

    // ===== 阶段1e：昵称唯一（服务端权威，客户端说了不算）=====
    const wantNick = E.normNick(!p ? msg.nick : p.nick);
    if (!need(client, wantNick.length > 0, '昵称不能为空（请填 1~16 个字）')) return;
    const owner = store.nickOwner(wantNick);
    if (owner && owner !== id) {
      client.send({ type: 'error', msg: (!p
        ? '昵称「' + wantNick + '」已被占用，请换一个'
        : '昵称「' + p.nick + '」与其他账号重复，请联系管理员改名：node server/admin.js rename ' + id + ' 新昵称') });
      store.audit(id, 'hello', { nick: wantNick }, 'nick_taken');
      return;
    }
    if (!owner && !store.nickClaim(wantNick, id)) {
      return client.send({ type: 'error', msg: '昵称登记失败，请稍后重试' });
    }

    online.set(id, client);
    // 阶段3c：登录成功立刻上报版本，前端据此判定「两端是否同一份包」
    client.send({ type: 'build', build_id: BUILD_ID, base: BUILD_BASE,
      patch: BUILD_PATCH, app: BUILD_DOC.app,
      intents_ok: MISSING_INTENTS.length === 0, missing: MISSING_INTENTS,
      intents: INTENTS.size });
    if (!p) {
      p = newPlayer(id, Object.assign({}, msg, { nick: wantNick }));
      // 本命蛊
      const bm = E.BENMING[p.birth];
      p.bag.push(bm); p.codexSeen.push(bm);
      log(p, '开窍后获得初始蛊【' + bm + '】· 未炼化状态，需在背包里点「炼化」');
      // v0.1.0：10 个开窍礼盒，每个可任选一只一转可用蛊
      for (let _i = 0; _i < 10; _i++) p.bag.push(GIFT_ITEM);
      log(p, '获得【' + GIFT_ITEM + '】×10 · 在背包点开可任选一转蛊');
      if (NEW_PLAYER_STONES > 0) {                      // v0.4.18：福利改走信件，玩家手动领取
        sendMail(p, { tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利',
          body: '欢迎来到蛊仙传测试服。\n这是测试服的新人福利，点下方「领 取」即可把元石收进账。',
          stones: NEW_PLAYER_STONES });
        log(p, '收到【测试服福利】信件 · 内含元石 ' + NEW_PLAYER_STONES + '，请在信件里领取');
      }
      savePlayer(p);
      log(p, '账号注册成功，进入开窍大典');
    } else if (p.nick !== wantNick) {
      p.nick = wantNick;
      savePlayer(p);
    }
    log(p, (reconnecting ? '重新连接：' : '上线：') + E.gameDate(WORLD.days));
    savePlayer(p);
    push(p);
    store.audit(id, 'hello', { code }, 'approved');
    return;
  }

  // 以下意图必须已审核在线
  if (!need(client, client.accountId && client.state === 'approved' && online.get(client.accountId) === client,
    '请先登录')) return;
  const p = playerOf(client.accountId);
  if (!need(client, p, '玩家档不存在')) return;
  p.lastAct = Date.now(); p.idle = false;

  switch (type) {
    // ===== 开窍：按住由服务端按 0.2 秒推进 =====
    case 'kaiqiao_hold': {
      if (!need(client, p.phase === 'kaiqiao' && !p.kai.done, '当前不在开窍阶段')) break;
      p.kai.holding = !!msg.on;
      if (p.kai.holding && p.kai.settled) { p.kai.step = 0; p.kai.settled = false; }
      push(p); break;
    }
    case 'kaiqiao_pick': {
      if (!need(client, p.kai.done && p.kai.picked < 0, '三次未走完或已选择')) break;
      const i = Number(msg.index);
      if (!need(client, Number.isInteger(i) && p.kai.results[i], '无效天赋序号')) break;
      // 三次后只能选一个，不能重刷（CFG.KAI_REBRUSH=false）
      const r = p.kai.results[i];
      p.kai.picked = i;
      p.aptitude = r.name; p.seaRatio = r.sea;
      p.talentRate = CFG.TALENT_DAILY[r.name] || 0;
      p.phase = 'world';
      recalcStats(p); p.hp = p.hpMax; p.zhenyuan = p.zhenyuanMax;
      log(p, '开窍完毕：天赋【' + r.name + '】，元海 ' + E.seaText(r.sea) +
        '，每日 +' + (p.talentRate * 100).toFixed(1) + '% 所需经验');
      savePlayer(p); push(p); break;
    }

    // ===== 移动：服务端 BFS 寻路 + 逐格推进 =====
    case 'move_path': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.koPending && !p.moving && !p.fight, '当前不能移动')) break;
      const r = Number(msg.r), c = Number(msg.c);
      const wade = !!(E.canWade && E.canWade(p, r, c));   // 阶段2l：特殊涉水资格
      if (!E.passableWorld(r, c, wade)) {
        const tt = E.tileWorld(r, c);
        const why = E.WORLD.RIVER_NAMES.indexOf(tt) >= 0
          ? '大江不可移动、不可涉水：走桥，或到两岸渡口乘船过江'
          : tt === E.WORLD.WADE ? '浅滩需特殊条件才能涉水'
          : '寨墙 / 山岩 / 空白地格不可选择';
        client.send({ type: 'toast', msg: why, warn: true, ms: 1000 }); break;
      }
      // 阶段2n：身份 / 令牌硬拦层（经济与武力不拦通行，站上去再申请进入）
      const gp = E.gatePlaceOf(r, c);
      if (gp && !E.passableWorldFor(p, r, c, wade)) {
        const gl = E.gateLayerAt(gp, r, c);
        const g = E.gateCheck(gp, gl, p);
        const L = (g.rule && g.rule.层 && g.rule.层[Math.min(gl, g.rule.层.length - 1)]) || {};
        const why = (g.miss && g.miss.length ? g.miss[0] : ('「' + gp + '·' + (L.名 || '核心') + '」不对外开放'));
        client.send({ type: 'toast', msg: why, warn: true, ms: 1800 }); break;
      }
      /* v0.5.16：视野内都能走。客户端渲染的是 viewportOf() 的 17×17（半径 = VIEW_RADIUS+1），
         原来按 VIEW_RADIUS(7) 卡，最外一圈看得见却点不动、还弹「超出视野范围」。
         改成与渲染半径一致，整块视口内所有可见格都能寻路。 */
      const VIEW_R = E.WORLD.VIEW_RADIUS + 1;
      if (Math.abs(r - p.mapR) > VIEW_R || Math.abs(c - p.mapC) > VIEW_R) {
        client.send({ type: 'toast', msg: '超出视野范围', warn: true, ms: 1000 }); break;
      }
      if (r === p.mapR && c === p.mapC) { client.send({ type: 'toast', msg: '已经在该地块' }); break; }
      // 阶段2r / B31：赶路类冒险蛊取最高值扩大步数，不叠乘（G13）
      const q = E.findPathWorld(p.mapR, p.mapC, r, c, wade,
        E.WORLD.PATH_MAX_STEPS + adventureOfP(p).moveBonus);
      if (!q || !q.length) {
        client.send({ type: 'toast', msg: '有障碍挡路，无法到达该地块', warn: true, ms: 1000 }); break;
      }
      p.pathQueue = q; p.moving = true;
      log(p, '自动寻路 → r' + r + 'c' + c + '（' + q.length + ' 格）');
      push(p); break;
    }

    // ===== 第 11 批：渡口乘船 —— 两岸成对，直接到对岸渡口，江面仍不可走 =====
    case 'ferry_cross': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.koPending && !p.moving && !p.fight,
        '当前不能乘船')) break;
      const f = E.ferryOf(p.mapR, p.mapC);
      if (!need(client, !!f, '需站在渡口才能乘船')) break;
      const now = Date.now();
      if (p.ferryAt && now - p.ferryAt < (E.WORLD.FERRY_CD || 1200)) {
        client.send({ type: 'toast', msg: '船还没靠岸，稍等片刻', warn: true, ms: 800 }); break;
      }
      const tr = f.to[0], tc = f.to[1];
      if (!need(client, E.passableWorld(tr, tc), '对岸渡口暂时无法靠岸')) break;
      const fee = E.WORLD.FERRY_FEE || 0;
      if (fee > 0 && (p.stones || 0) < fee) {
        client.send({ type: 'toast', msg: '船资不足：需 ' + fee + ' 枚元石', warn: true, ms: 1200 }); break;
      }
      if (fee > 0) p.stones -= fee;
      p.ferryAt = now;
      p.mapR = tr; p.mapC = tc; p.pathQueue = []; p.moving = false;
      exploreAround(p, tr, tc);
      log(p, '乘船过江【' + (f.pair.name || '渡口') + '】→ r' + tr + 'c' + tc +
        (fee > 0 ? '（船资 ' + fee + ' 元石）' : ''));
      savePlayer(p); push(p); break;
    }

    // ===== 阶段2n：申请进入势力层级（权威扣费 / 验令牌 / 落规矩标记） =====
    case 'gate_enter': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能申请进入')) break;
      const place = String(msg.place || E.gatePlaceOf(p.mapR, p.mapC) || '');
      if (!place || !E.gateRuleOf(place)) {
        client.send({ type: 'toast', msg: '此处没有进入门槛', warn: true }); break;
      }
      const layer = (msg.layer === undefined || msg.layer === null)
        ? E.gateLayerAt(place, p.mapR, p.mapC) : Math.max(0, Math.min(3, Number(msg.layer) || 0));
      // 只允许申请「当前所在格」或相邻可达层，拒绝远程越级申请
      const here = E.gatePlaceOf(p.mapR, p.mapC);
      if (place !== here) {
        client.send({ type: 'toast', msg: '请先走到该地点再申请进入', warn: true }); break;
      }
      const g = E.gateCheck(place, layer, p);
      if (g.passed) { client.send({ type: 'toast', msg: '已验过 ' + g.层名 + '，无需重复缴纳' }); break; }
      if (!g.ok) {
        client.send({ type: 'toast', msg: '未能进入「' + place + '·' + g.层名 + '」：' + g.miss.join('；'), warn: true, ms: 2200 });
        log(p, '申请进入 ' + place + '·' + g.层名 + ' 被拒：' + g.miss.join('；'));
        break;
      }
      if (g.cost > 0) {
        p.stones = Math.max(0, (p.stones || 0) - g.cost);
        log(p, '入 ' + place + '·' + g.层名 + '，缴纳 ' + g.cost + ' 枚元石');
      } else {
        log(p, '通过 ' + place + '·' + g.层名 + ' 的身份 / 令牌核验');
      }
      p.gatePass[place + '#' + layer] = true;
      const L = (g.rule && g.rule.层 && g.rule.层[Math.min(layer, g.rule.层.length - 1)]) || {};
      (L.规则 || []).forEach(x => { if (p.gateRules.indexOf(x) < 0) p.gateRules.push(x); });
      savePlayer(p); push(p);
      client.send({ type: 'toast', msg: '已进入 ' + place + ' · ' + g.层名
        + (g.cost ? '（-' + g.cost + ' 元石）' : '') + (g.hints.length ? '｜' + g.hints[0] : '') });
      break;
    }

    // ===== v0.1.0：开窍礼盒（任选一只一转可用蛊） · v0.2.2：转数礼盒 =====
    case 'gift_open': {
      const name = String(msg.gu || '');
      const askBox = String(msg.box || '');
      if (!need(client, !p.dead, '当前不能开礼盒')) break;
      p.bag = p.bag || [];
      let box = '', z = 0;
      if (askBox) {
        // 新客户端：明确指定要开哪个礼盒
        z = giftRankOf(askBox);
        if (!need(client, z > 0, '未知礼盒：' + askBox)) break;
        if (!need(client, p.bag.indexOf(askBox) >= 0, '背包里没有【' + askBox + '】')) break;
        box = askBox;
      } else {
        // 老客户端只发 gu：按这只蛊的转数找对应礼盒
        const gz = E.guRankOf(name) || 1;
        const cand = gz === 1 ? [GIFT_ITEM] : [rankGiftItem(gz)];
        const hit = cand.find(it => p.bag.indexOf(it) >= 0);
        if (!need(client, !!hit, '没有可开该蛊的礼盒')) break;
        box = hit; z = gz;
      }
      if (!need(client, (p.zhuan || 1) >= z, '境界不足：' + RANK_CN[z] + '转礼盒需 ' + z + ' 转以上')) break;
      if (!need(client, (GIFT_POOLS[z] || []).includes(name), '该蛊不在' + RANK_CN[z] + '转可用列表')) break;
      p.bag.splice(p.bag.indexOf(box), 1);
      grantGu(p, name, box);
      savePlayer(p); push(p);
      client.send({ type: 'toast', ms: 4000, msg: '【' + box + '】开启：获得未炼化蛊【' + name
        + '】· 剩余同类礼盒 ' + p.bag.filter(x => x === box).length + ' 个' });
      break;
    }
    case 'hotfix_query': {
      // 页面询问当前热更基线（native 层另有更精确的版本注入）
      let mf = null;
      try { mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'hotfix', 'manifest.json'), 'utf8')); }
      catch (e) {}
      // manifest 是 {payload, sig} 签名结构，版本在 payload 内；兼容早期扁平格式
      let hv = BUILD_ID;
      try {
        if (mf && mf.payload) hv = (JSON.parse(mf.payload).version) || hv;
        else if (mf && mf.version) hv = mf.version;
      } catch (e) {}
      client.send({ type: 'hotfix', version: hv,
        base: BUILD_BASE, endpoint: '/hotfix/manifest.json',
        min_native: (BUILD_DOC.hotfix || {}).min_native || 16 });
      break;
    }

    // ===== 阶段2u：用户批注裁定新增协议（组队 / 摆摊 / 传送 / 隐藏悬赏 / 杀招 / 审核） =====
    case 'team_invite': {
      if (!need(client, p.phase === 'world' && !p.dead, '当前不能组队')) break;
      const to = String(msg.to || ''), q = playerOf(to);
      if (!need(client, q && online.has(to), '对方不在线')) break;
      if (!need(client, q.mapR === p.mapR && q.mapC === p.mapC, '对方不在同一格')) break;
      teamInvites.set(to, p.accountId);
      const c = online.get(to);
      if (c) c.send({ type: 'team_invite', from: p.accountId, nick: p.nick });
      log(p, '向 ' + q.nick + ' 发起组队邀请'); push(p); break;
    }
    case 'team_accept': {
      const from = teamInvites.get(p.accountId);
      if (!need(client, !!from, '没有待处理的组队邀请')) break;
      teamInvites.delete(p.accountId);
      const q = playerOf(from);
      if (!need(client, !!q, '邀请人已离线')) break;
      const members = [...new Set([from, p.accountId, ...(q.party || []), ...(p.party || [])])].slice(0, 4);
      for (const id of members) {
        const m = playerOf(id); if (!m) continue;
        m.party = members.filter(x => x !== id); savePlayer(m); push(m);
        log(m, '组队成功：队伍 ' + members.length + ' 人（助战单位与玩家同级）');
      }
      break;
    }
    case 'team_leave': {
      const old = p.party || [];
      p.party = []; savePlayer(p); push(p);
      for (const id of old) { const m = playerOf(id); if (m) { m.party = (m.party || []).filter(x => x !== p.accountId); savePlayer(m); push(m); } }
      log(p, '已离开队伍'); break;
    }
    case 'stall_list': {
      sendStall(client, p); break;
    }
    case 'stall_add': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能摆摊')) break;
      // 阶段3d：客户端历史版本未传 kind，导致物品也一律被「尚未炼化」拒绝。
      // 这里以服务端权威物品表兜底：固定物品永远可上架，蛊虫才要求已炼化。
      const _name0 = String(msg.name || '');
      const _isItem = !!ITEM_ALL[_name0] || String(msg.kind || '') === '物品' || /^手抄配方·/.test(_name0);
      if (!need(client, _isItem || (p.refinedGu || []).includes(_name0),
                '这只蛊尚未炼化，请先在背包里点「炼化」完成后再上架')) break;
      const name = _name0, qty = E.clamp(parseInt(msg.qty, 10) || 1, 1, 99);
      const price = Math.max(1, parseInt(msg.price, 10) || 1);
      if (!need(client, !(p.equipped || []).includes(name), '【' + name + '】在空窍中，不能上架')) break;
      const fixed = !!ITEM_ALL[name];
      let ok = false;
      if (fixed || (p.inventory && p.inventory[name] >= qty)) { p.inventory[name] -= qty; ok = true; }
      else if ((p.bag || []).filter(n => n === name).length >= qty) {
        let left = qty; p.bag = p.bag.filter(n => { if (n === name && left > 0) { left--; return false; } return true; }); ok = true;
      } else if ((p.guStock || {})[name] >= qty) { p.guStock[name] -= qty; ok = true; }
      if (!need(client, ok, '背包数量不足或物品不可上架')) break;
      const it = { id: 'S' + crypto.randomBytes(5).toString('hex'), seller: p.accountId,
        sellerNick: p.nick, name, qty, price, kind: fixed ? '物品' : '蛊虫', 元石: false };
      WORLD.stalls = WORLD.stalls || []; WORLD.stalls.push(it); persistWorld();
      log(p, '摆摊上架【' + name + '】×' + qty + '，单价 ' + price + ' 元石（成交收 1% 手续费）');
      savePlayer(p); push(p); sendStall(client, p);
      break;
    }
    case 'stall_buy': {
      const id = String(msg.id || ''), list = WORLD.stalls || [];
      const i = list.findIndex(x => x.id === id);
      if (!need(client, i >= 0, '摊位不存在')) break;
      const it = list[i];
      if (!need(client, it.seller !== p.accountId, '不能买自己的摊位')) break;
      const qty = E.clamp(parseInt(msg.qty, 10) || 1, 1, it.qty);
      const total = it.price * qty, fee = E.stallFee(total);
      if (!need(client, p.stones >= total, '元石不足（需 ' + total + '）')) break;
      p.stones -= total;
      if (it.kind === '物品') p.inventory[it.name] = (p.inventory[it.name] || 0) + qty;
      else for (let k = 0; k < qty; k++) grantGu(p, it.name, '摆摊');
      const seller = playerOf(it.seller);
      if (seller) { seller.stones += total - fee; log(seller, '摊位成交【' + it.name + '】×' + qty +
        '：+' + (total - fee) + ' 元石（已扣 1% 手续费 ' + fee + '）'); savePlayer(seller); push(seller); }
      it.qty -= qty; if (it.qty <= 0) list.splice(i, 1);
      persistWorld(); log(p, '买下【' + it.name + '】×' + qty + '，付 ' + total + ' 元石');
      savePlayer(p); push(p); sendStall(client, p);
      break;
    }
    case 'stall_cancel': {
      const id = String(msg.id || ''), list = WORLD.stalls || [];
      const i = list.findIndex(x => x.id === id && x.seller === p.accountId);
      if (!need(client, i >= 0, '摊位不存在或不是你的')) break;
      const it = list[i];
      if (it.kind === '物品') p.inventory[it.name] = (p.inventory[it.name] || 0) + it.qty;
      else { p.guStock = p.guStock || {}; p.guStock[it.name] = (p.guStock[it.name] || 0) + it.qty; }
      list.splice(i, 1); persistWorld();
      log(p, '撤摊【' + it.name + '】×' + it.qty + '，已退回'); savePlayer(p); push(p);
      sendStall(client, p);
      break;
    }
    case 'teleport': {
      if (!need(client, !p.fight && !p.koPending && !p.dead, '战斗 / 昏迷中不能传送')) break;
      const rad = E.teleportRadiusOf(p.equipped || []);
      if (!need(client, rad > 0, '需先装备洞地蛊 / 星门蛊（冒险层）')) break;
      const r = Number(msg.r), c = Number(msg.c);
      if (!need(client, Number.isInteger(r) && Number.isInteger(c), '坐标非法')) break;
      const tile = E.tileWorld(r, c);
      if (!need(client, !!tile && isExplored(p, r, c) &&
        Math.abs(r - p.mapR) <= rad && Math.abs(c - p.mapC) <= rad,
        '目标需已探索（无迷雾）、在传送半径 ' + rad + ' 格内且可通行')) break;
      p.mapR = r; p.mapC = c; p.pathQueue = []; p.moving = false;
      exploreAround(p, r, c);
      log(p, '冒险层传送【' + (p.equipped || []).find(n => E.U2.TELEPORT[n]) + '】→ r' +
        r + 'c' + c + '（' + tile + '）'); savePlayer(p); push(p); break;
    }
    case 'hidden_task': {
      if (!need(client, isB(p, 'tavern'), '不在酒肆')) break;
      syncTask(p);
      if (!need(client, taskList(p).length < TASK_CAP, '在身任务已满（最多 ' + TASK_CAP + ' 条）')) break;
      const fk = factionKey(p), id = 'hidden_' + E.hashStr(p.accountId + '|' + E.dateParts(WORLD.days).key);
      const spot = E.taskEventSpot(fk, ['路', '草地'], [{ r: p.mapR, c: p.mapC }], E.hashStr(id));
      if (!need(client, !!spot, '寨内暂无可用空地')) break;
      const _ht = { id, name: '酒肆·隐藏悬赏', remain: CFG.TASK_DAYS, faction: fk, done: false,
        完成文本: '这单子不入榜，酒钱照付。', hidden: true,
        event: { r: spot.r, c: spot.c, tile: spot.tile, 委托名: '酒肆·隐藏悬赏',
          战斗怪: '野猪', done: false } };
      taskList(p).push(_ht); syncTask(p);
      log(p, '酒肆接下隐藏悬赏（不入悬赏榜）· ' + CFG.TASK_DAYS + ' 游戏天，打赢寨内空地那场即可提交');
      savePlayer(p); push(p); break;
    }
    case 'killmove_query': {
      client.send({ type: 'killmoves', 未开放: false, 推演: (p.zhuan || 1) >= 2,
        killmove: p.killmove || null, killmoves: p.killmoves || [],
        killmovePending: p.killmovePending || null, killmoveDeduce: p.killmoveDeduce || null,
        zhuan: p.zhuan || 1,
        说明: '阶段3i：二转解锁推演；核心位 1 只 + 至少 2 只辅助蛊可推演（1 游戏天）；完成命名后收录，战斗中可释放' });
      break;
    }
    case 'killmove_set': {
      // 3i：推演装配。至少二转；只允许已解锁圆、空窍已有蛊、不重复。
      if (!need(client, (p.zhuan || 1) >= 2, '杀招推演需至少二转实力')) break;
      if (!need(client, !p.killmoveDeduce && !p.killmovePending, '推演中 / 待命名时不能改圆')) break;
      const raw = Array.isArray(msg.slots) ? msg.slots.slice(0, 10) : [];
      const slots = new Array(10).fill(null);
      for (let i = 0; i < 10; i++) { const x = raw[i]; slots[i] = (x == null || x === '') ? null : String(x); }
      const auxMax = Math.min(9, p.zhuan || 1);
      for (let i = auxMax + 1; i <= 9; i++) slots[i] = null;
      const used = slots.filter(Boolean);
      if (!need(client, new Set(used).size === used.length, '同一只蛊不能重复放入杀招')) break;
      const bad = used.find(n => !(p.equipped || []).includes(n));
      if (!need(client, !bad, '杀招只能放入空窍里已有的蛊虫：' + (bad || ''))) break;
      if (!need(client, used.length <= auxMax + 1, '超出已解锁圆数量（' + (auxMax + 1) + ' 个）')) break;
      p.killmove = { core: slots[0], aux: slots.slice(1, 10) };
      log(p, '杀招推演：已装配 ' + used.length + ' 只蛊');
      savePlayer(p); push(p);
      client.send({ type: 'killmoves', 推演: true, killmove: p.killmove,
        说明: '已保存杀招推演装配' });
      break;
    }
    case 'killmove_deduce_start': {
      if (!need(client, (p.zhuan || 1) >= 2, '杀招推演需至少二转实力')) break;
      if (!need(client, !p.killmoveDeduce, '已有杀招在推演中')) break;
      if (!need(client, !p.killmovePending, '请先为已推演完成的杀招取名')) break;
      const slots = kmSlotsOf(p), aux = slots.slice(1).filter(Boolean);
      if (!need(client, slots[0] && aux.length >= 2, '需在核心位放入 1 只蛊 + 至少 2 只辅助蛊才能推演')) break;
      const used = slots.filter(Boolean);
      const bad = used.find(n => !(p.equipped || []).includes(n));
      if (!need(client, !bad, '组成蛊需全部在空窍中：' + (bad || ''))) break;
      const dm = used.find(n => E.guDamaged({ damagedGu: p.damagedGu, worldDays: WORLD.days }, n));
      if (!need(client, !dm, '【' + (dm || '') + '】损伤期不可推演')) break;
      p.killmoveDeduce = { slots: slots.slice(), fromDays: WORLD.days, untilDays: WORLD.days + 1 };
      log(p, '开始推演杀招（' + used.length + ' 只蛊）· 需 1 游戏天，期间不能进行任何操作');
      savePlayer(p); push(p);
      client.send({ type: 'killmoves', 说明: '推演已开始 · 需 1 游戏天' });
      break;
    }
    case 'killmove_name': {
      if (!need(client, p.killmovePending, '没有待命名的杀招')) break;
      const name = String(msg.name == null ? '' : msg.name).trim().slice(0, 16);
      if (!need(client, name, '杀招名不能为空')) break;
      if (!need(client, !(p.killmoves || []).some(k => k.name === name), '已有同名杀招')) break;
      const st = p.killmovePending.stats || kmStats(p.killmovePending.slots || [], p);
      const id = 'K' + crypto.randomBytes(6).toString('hex');
      const km = { id, name, zhuan: p.zhuan, xiao: p.xiao,
        slots: (p.killmovePending.slots || []).slice(), gu: st.gu,
        value: st.value, zy: st.zy, cd: st.cd, traits: st.traits, moon: st.moon,
        statusLayers: st.statusLayers, effects: st.effects, rank: st.rank,
        createdDays: WORLD.days };
      (p.killmoves = p.killmoves || []).push(km);
      p.killmovePending = null;
      log(p, '杀招推演完成并命名【' + name + '】· 数值 ' + st.value + ' / 真元 ' + st.zy +
        ' / 冷却参考 ' + st.cd + ' 回合');
      savePlayer(p); push(p);
      client.send({ type: 'killmoves', 说明: '杀招【' + name + '】已收录到「已有杀招」', killmoves: p.killmoves });
      break;
    }
    case 'killmove_delete': {
      const id = String(msg.id || '');
      const before = (p.killmoves || []).length;
      p.killmoves = (p.killmoves || []).filter(k => k.id !== id && k.name !== id);
      if (!need(client, p.killmoves.length < before, '没有这个杀招')) break;
      log(p, '删除杀招 ' + id);
      savePlayer(p); push(p);
      client.send({ type: 'killmoves', 说明: '杀招已删除', killmoves: p.killmoves });
      break;
    }
    case 'nick_audit': {
      client.send({ type: 'nick_audit', state: p.nickAudit || '无需审核',
        说明: '3m：注册即放行，无需人工审核；昵称仅做全服唯一校验' });
      break;
    }

    case 'gu_craft': {
      // 3j：玉盘投料。服务端权威校验 + 服务端 rng 一次性裁定，到期入库。
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能炼制')) break;
      if (!need(client, !p.guRefine && !p.killmoveDeduce, '炼化 / 推演杀招期间不能炼制')) break;
      ensureCraftInjected();
      /* ===== v0.5.33 幡然蛊 / 浪子蛊：拆解通道 =====
         玉盘里放「一只待拆的蛊 + 一只幡然/浪子」共两只即可，不受三种材料门槛限制。
         幡然：返还低一转的蛊 + 一半材料；浪子：返还低一转的蛊 + 全部材料。
         配料来自该蛊在 REFINE_RECIPES 的炼制记录——没有记录就拆不开，不凭空生成。 */
      const _itN = (Array.isArray(msg.items) ? msg.items : [])
        .map(x => String((x && (x.名称 || x.name)) || ''));
      const _disName = _itN.find(n => n === '幡然蛊' || n === '浪子蛊');
      if (_disName) {
        const _tgt = _itN.find(n => n && n !== '幡然蛊' && n !== '浪子蛊');
        if (!need(client, !!_tgt, '拆解要两只蛊：一只待拆的蛊 + 一只【' + _disName + '】')) break;
        const _own = (n) => Number((p.inventory || {})[n] || 0)
          + (p.bag || []).filter(x => x === n).length
          + (p.equipped || []).filter(x => x === n).length
          + Number((p.guStock || {})[n] || 0);
        if (!need(client, _own(_tgt) >= 1, '背包里没有【' + _tgt + '】')) break;
        if (!need(client, _own(_disName) >= 1, '背包里没有【' + _disName + '】')) break;
        if (!need(client, !(p.equipped || []).includes(_tgt), '【' + _tgt + '】装在空窍里，先卸下来再拆')) break;
        let _rec = null;
        const _all = (E.REFINE_RECIPES || {});
        for (const _id in _all) if (_all[_id] && _all[_id].输出 === _tgt) { _rec = _all[_id]; break; }
        if (!need(client, !!_rec, '【' + _tgt + '】没有可考的炼制记录，拆不开（只拆得出有配方的蛊）')) break;
        const _back = (_rec.输入 || []).filter(x => x && x.n && !x.g);
        if (!need(client, _back.length > 0, '【' + _tgt + '】的配方里没有可返还的蛊，拆了也只剩材料')) break;
        const _isLang = _disName === '浪子蛊';
        const _allMats = (_rec.材料 || []).slice();
        const _giveMats = _isLang ? _allMats : _allMats.slice(0, Math.floor(_allMats.length / 2));   /* 幡然只退一半，向下取整：1 种退 0、2 种退 1 */
        for (const _nm of [_tgt, _disName]) {
          let _need = 1;
          const _bags = (p.bag || []).filter(x => x === _nm).length;
          if (_bags >= _need) {
            p.bag = (p.bag || []).filter(n => { if (n === _nm && _need > 0) { _need--; return false; } return true; });
          } else if (Number((p.inventory || {})[_nm] || 0) >= _need) {
            p.inventory[_nm] = Number(p.inventory[_nm]) - _need;
          } else if (Number((p.guStock || {})[_nm] || 0) >= _need) {
            p.guStock[_nm] = Number(p.guStock[_nm]) - _need;
          }
        }
        const _outGu = [];
        for (const _x of _back) {
          const _q = Math.max(1, Number(_x.q) || 1);
          for (let _i = 0; _i < _q; _i++) { grantGu(p, _x.n, '拆解'); _outGu.push(_x.n); }
        }
        p.inventory = p.inventory || {};
        for (const _m of _giveMats) p.inventory[_m] = (Number(p.inventory[_m]) || 0) + 1;
        const _say = '拆解【' + _tgt + '】→ ' + _outGu.join('、')
          + (_giveMats.length ? '；材料返还 ' + _giveMats.length + '/' + _allMats.length + ' 种' : '；无材料返还');
        log(p, _say);
        client.send({ type: 'toast', ms: 5800, msg: _say });
        savePlayer(p); push(p); break;
      }
      const mode = msg.mode === 'refine' ? 'refine' : 'create';
      const rid = String(msg.recipe_id || '');
      const rec = mode === 'refine' ? CRAFT_RECIPES[rid] : null;
      if (mode === 'refine' && !need(client, !!rec, '请先选择合炼目标配方')) break;
      /* v0.5.42：定向合炼同样不许指向舍利系（HL032「紫晶舍利蛊」这类残留配方也在此拦死） */
      if (mode === 'refine' && rec && SARI_NO_OUT.indexOf(String(rec['输出'] || rec['输出蛊虫'] || '')) >= 0) {
        need(client, false, '舍利蛊只能野外／秘境掉落，不能合炼'); break;
      }
      const chk = craftCheckItems(p, Array.isArray(msg.items) ? msg.items : []);
      if (!need(client, chk.ok, chk.reason)) break;
      const used = chk.used, pool = craftPool(p);
      const _bmItem = used.find(x => x.本命) || null;   // v0.5.59：本命蛊投料
      const _bmUsed = _bmItem ? _bmItem.名称 : null;
      let res = null, days = 1, costZy = 80, costStone = 20, jobName = '自创蛊';
      if (mode === 'create') {
        res = GuCreate.createGu(used, pool, CRAFT_PROTOS, null, { random: rng }, true);
      } else {
        const { mats, gus } = craftSplit(p);
        const tp = CRAFT.原型[rec.输出蛊虫] ||
                   CRAFT.原型[(CRAFT_TARGETS[rid] || {})['输出蛊']] || null;
        const d = GuCreate.refineDecision(rec, used, mats, gus, tp, null, { random: rng });
        if (!need(client, d.路径 !== '不可合炼', '不可合炼：' + d.说明)) break;
        const vec = d.自由路径 || {};
        const V = vec.材料池 || GuCreate.calcPoolVector(used, pool) || { S: 0 };
        const eff = Number(vec.有效匹配度 || 0);
        const L = Number((vec.转数闸 || {}).L || 1);
        const success = rng() < Number(d.成功率 || 0);
        if (success) {
          const fv = tp ? GuCreate.calcFinalValues(tp, V, eff, L, null, 'none') : { 数值: {} };
          res = { 结果: '成功', 产物: rec.输出蛊虫, 产物转数: rec.输出转数 || L,
            产物类别: tp ? tp.产物类别 : '战斗蛊', 变体类型: 'none',
            数值: fv.数值 || {}, 非战斗效果: fv['非战斗效果'] || null,
            原型: tp ? tp.名称 : rec.输出蛊虫, 匹配度: Number(vec.匹配度 || 0),
            材料池: V, 路径: d.路径 };
        } else {
          const sv = Number(V.S || 0);
          res = { 结果: sv > 4.5 ? '炸蛊' : (sv >= 3 ? '废蛊' : '失败'), 材料池: V,
            失败原因: '炼制未成（' + d.路径 + ' 路径 · 成功率 ' +
              Math.round(Number(d.成功率 || 0) * 100) + '%）',
            材料损失: sv > 2 ? '全损' : '50%' };
        }
        days = Math.max(1, Number(rec.游戏日 || 1));
        costZy = Number(rec.真元成本 || 0); costStone = Number(rec.元石成本 || 0);
        jobName = rec.配方名 || '合炼';
      }
      if (!need(client, p.zhenyuan >= costZy, '真元不足（需 ' + costZy + '）')) break;
      if (!need(client, p.stones >= costStone, '元石不足（需 ' + costStone + '）')) break;
      // createGu 把数值放在 计算.数值；统一回写，产物 / 结果弹窗 / 战斗注入共用
      if (res && res.计算 && res.计算.数值 && !Object.keys(res.数值 || {}).length)
        res.数值 = res.计算.数值;
      if (res && res.计算 && !res.非战斗效果 && res.计算['非战斗效果'])
        res.非战斗效果 = res.计算['非战斗效果'];
      if (!need(client, (p.craftJobs || []).length < 3, '同时最多 3 个炼制任务')) break;
      p.zhenyuan -= costZy; p.stones -= costStone;
      craftDeduct(p, used);
      if (_bmUsed && p.benming === _bmUsed) p.benming = null;   // 本命蛊已入炉：成功炼入产物，失败由 settleCraftJobs 完好归还并复名
      p.craftJobs = p.craftJobs || [];
      const jid = 'C' + crypto.randomBytes(6).toString('hex');
      p.craftJobs.push({ id: jid, 名称: jobName, mode, items: used,
        recipe: rec ? { 输出蛊虫: rec.输出蛊虫, 输出转数: rec.输出转数 } : null,
        本命投入: !!_bmUsed, 本命名称: _bmUsed,
        result: res, fromDays: WORLD.days, untilDays: WORLD.days + days });
      log(p, '玉盘投入 ' + used.length + ' 种 · ' + jobName + ' · 需 ' + days +
        ' 游戏天（结果已由服务端裁定，到期入库）' +
        (_bmUsed ? ' · 含本命蛊【' + _bmUsed + '】：成功率 +10%，失败时本命蛊完好归还' : ''));
      savePlayer(p); push(p); break;
    }

    // ===== 商铺：蛊可以出售 =====
    case 'shop_trade': {
      const mode = msg.mode === 'sell' ? 'sell' : 'buy';
      const name = String(msg.item || ''), qty = E.clamp(parseInt(msg.qty, 10) || 1, 1, CFG.QTY_MAX_BUY);
      const fixed = ITEM_ALL[name];
      const bagIdx = p.bag.indexOf(name);
      const own = fixed ? (p.inventory[name] || 0) : (bagIdx >= 0 ? 1 : 0);
      const price = fixed ? (mode === 'buy' ? fixed.买价 : fixed.卖价)
        : (E.CFG.GU_SELL[(GU_BY_NAME[name] || {}).转数 || 1]);
      if (mode === 'buy') {
        if (!need(client, fixed, '该物品不可购买')) break;
        if (fixed.仅酒肆 && !isB(p, 'tavern')) {
          client.send({ type: 'toast', msg: name + ' 只在酒肆出售', warn: true }); break;
        }
        if (!need(client, p.stones >= price * qty, '元石不足')) break;
        p.stones -= price * qty; p.inventory[name] = (p.inventory[name] || 0) + qty;
        log(p, '买入 ' + name + ' ×' + qty + '，付 ' + price * qty + ' 元石');
      } else {
        if (!need(client, !(p.equipped || []).includes(name),
          '【' + name + '】已放入空窍，不能出售，请先卸下')) break;
        if (!need(client, own >= qty, '背包数量不足')) break;
        if (fixed) p.inventory[name] -= qty;
        else { p.bag.splice(bagIdx, 1); dropEquipped(p, name); }   // 蛊可以出售，已装备的自动卸下
        p.stones += price * qty;
        ch1Of(p).sell++;
        log(p, '卖出 ' + name + ' ×' + qty + '，得 ' + price * qty + ' 元石');
      }
      savePlayer(p); push(p); break;
    }

    // ===== v0.5.36 山寨蛊铺：1~3 转按本寨流派，全上架 =====
    case 'gu_shop_buy': {
      if (!need(client, isB(p, 'village_shop') || isB(p, 'gu_shop'), '不在蛊铺')) break;
      const shop = villageGuShopOf(p);
      const gname = String(msg.gu || '');
      const row = shop.list.find(x => x.名称 === gname);
      if (!need(client, row, '本寨蛊铺没有这只蛊')) break;
      if (!need(client, p.stones >= row.价, '元石不足')) break;
      p.stones -= row.价;
      grantGu(p, gname, '商铺');
      log(p, '在本寨蛊铺买入【' + gname + '】' + row.转数 + '转，付 ' + row.价 + ' 元石');
      savePlayer(p); push(p); break;
    }

    // ===== v0.5.36 行商：每年换一批货，蛊每样每年限一只，材料不限量 =====
    case 'peddler_buy': {
      const site = peddlerSiteOf(p);
      if (!need(client, site, '这里没有行商')) break;
      const pd = ensurePeddlers();
      const st = pd.stock[site.id] || { mats: [], gus: [] };
      const kind = msg.kind === 'gu' ? 'gu' : 'mat';
      const nm = String(msg.item || '');
      if (kind === 'gu') {
        const it = st.gus.find(x => x.名称 === nm);
        if (!need(client, it, '行商没有这只蛊')) break;
        if (!need(client, !it.售罄, '【' + nm + '】今年已被买走')) break;
        if (!need(client, p.stones >= it.价, '元石不足')) break;
        p.stones -= it.价; it.售罄 = true;
        grantGu(p, nm, '行商');
        persistWorld();
        log(p, '从' + site.名称 + '手里买下【' + nm + '】，付 ' + it.价 + ' 元石');
      } else {
        const it = st.mats.find(x => x.名称 === nm);
        if (!need(client, it, '行商没有这件材料')) break;
        const qty = E.clamp(parseInt(msg.qty, 10) || 1, 1, CFG.QTY_MAX_BUY);
        if (!need(client, p.stones >= it.价 * qty, '元石不足')) break;
        p.stones -= it.价 * qty;
        p.inventory[nm] = (p.inventory[nm] || 0) + qty * (it.数量 || 1);
        log(p, '向' + site.名称 + '买 ' + nm + ' ×' + qty + ' 份（每份 ' + (it.数量 || 1) + ' 个），付 ' + it.价 * qty + ' 元石');
      }
      savePlayer(p); push(p); break;
    }

    // ===== v0.5.38 赌石：城内五档 / 寨摊前三档，5% 出对应转数蛊 =====
    case 'gamble_open': {
      const here = gambleHere(p);
      if (!need(client, here, '这里没有赌石场')) break;
      const tier = SHOP35.GAMBLE_TIERS.find(x => x.key === String(msg.tier || ''));
      if (!need(client, tier, '没有这一档赌石')) break;
      if (!need(client, (here.档位 || []).indexOf(tier.key) >= 0, '这里不接「' + tier.key + '」这一档')) break;
      const price = (here.寨内 && tier.寨价) ? tier.寨价 : tier.价;
      if (!need(client, price, '这里不接这一档')) break;
      if (!need(client, p.stones >= price, '元石不足')) break;
      p.stones -= price;
      /* v0.5.39 保底：同档连开未出蛊达到 GAMBLE_PITY-1 次，这一次强制出蛊 */
      p.gamblePity = p.gamblePity || {};
      const miss = Math.max(0, Number(p.gamblePity[tier.key]) || 0);
      const forceGu = miss >= (SHOP35.GAMBLE_PITY - 1);
      const gr = gambleRoll(Object.assign({}, tier, { 价: price }), forceGu);
      if (gr.kind === 'gu') {
        p.gamblePity[tier.key] = 0;
        if (forceGu) gr.保底 = true;
        grantGu(p, gr.gu.名称, forceGu ? '赌石·保底' : '赌石');
        client.send({ type: 'gamble_result', tier: tier.key, 转: tier.转, result: gr,
          text: (forceGu ? '保底开石 · ' : '') + '开出【' + gr.gu.名称 + '】' + tier.转 + '转蛊！' });
        log(p, '赌' + tier.key + '石' + (forceGu ? '（保底）' : '') +
          '，开出【' + gr.gu.名称 + '】' + tier.转 + '转');
      } else if (gr.kind === 'mat') {
        p.gamblePity[tier.key] = miss + 1;
        gr.mats.forEach(m => { p.inventory[m.名称] = (p.inventory[m.名称] || 0) + m.数量; });
        const txt = gr.mats.map(m => m.名称 + '×' + m.数量).join('、');
        client.send({ type: 'gamble_result', tier: tier.key, 转: tier.转, result: gr, text: '开出材料 ' + txt });
        log(p, '赌' + tier.key + '石，开出材料 ' + txt);
      } else {
        p.gamblePity[tier.key] = miss + 1;
        p.stones += gr.stones;
        client.send({ type: 'gamble_result', tier: tier.key, 转: tier.转, result: gr,
          text: '切垮了，只回本 ' + gr.stones + ' 元石' });
        log(p, '赌' + tier.key + '石，切垮，回本 ' + gr.stones + ' 元石');
      }
      savePlayer(p); push(p); break;
    }
    // ===== 酒肆：买酒在商铺弹窗里走 shop_trade('青竹酒')；这里只管饮用 =====
    case 'drink': {
      if (!need(client, (p.inventory['青竹酒'] || 0) > 0, '背包里没有青竹酒')) break;
      p.inventory['青竹酒']--;
      p.wineUntilDays = WORLD.days + CFG.WINE.days;
      log(p, '饮用青竹酒：伤害 +' + ((CFG.WINE.damageMul - 1) * 100) + '%、战斗速度 ' +
        CFG.WINE.speedDelta + ' 点，持续 ' + CFG.WINE.days + ' 游戏天');
      savePlayer(p); push(p); break;
    }
    case 'inn_rest': {
      if (!need(client, isB(p, 'inn'), '不在客栈')) break;
      p.hp = Math.round(p.hpMax * CFG.INN_HEAL);
      log(p, '客栈休息：气血回满 ' + p.hp + '/' + p.hpMax);
      savePlayer(p); push(p); break;
    }
    case 'inn_news': {
      if (!need(client, isB(p, 'inn'), '不在客栈')) break;
      client.send({ type: 'toast', msg: '〔' + bldRumor(p) + '〕', ms: 6200 });
      log(p, '客栈打听消息：' + bldRumor(p)); push(p); break;
    }

    /* ==================== v0.5.42：建筑与掌柜 ==================== */
    // 交谈：+2 好感（上限 100），好感 ≥20 才肯说情报
    case 'npc_talk': {
      const t0 = tileOf(p), b0 = BLD.find(t0);
      if (!need(client, b0, '这里没有可说话的人')) break;
      const r0 = BLD.talk(p, t0, p.mapR, p.mapC);
      if (!need(client, r0, '这里没有可说话的人')) break;
      client.send({ type: 'npc_line', npc: r0.npc, line: r0.line, info: r0.info,
        fv: r0.fv, 标签: r0.标签, 新档: r0.新档 });
      savePlayer(p); push(p); break;
    }
    // 建筑功能：休息 / 打听 / 吃食 / 疗伤 / 缴税 / 铸器 / 缴罚金 / 取蜜 / 取鳞 / 胜场榜
    case 'building': {
      const t1 = tileOf(p), b1 = BLD.find(t1);
      if (!need(client, b1, '这里没有建筑')) break;
      const act = String(msg.act || '');
      // v0.5.42：只允许这处建筑「功能」表里登记过的动作，避免在蛊室住店、在税卡疗伤
      const _acts = (b1['功能'] || []).map(f => f.id);
      if (!need(client, act && _acts.indexOf(act) >= 0,
        '这里不做这件事（' + b1['标签'] + '可做：' + _acts.join(' / ') + '）')) break;
      const fv = BLD.favorOf(p, b1['键']);
      const disc = fv >= 60 ? 0.8 : (fv >= 20 ? 0.9 : 1);   // 好感折扣：熟 8 折 / 常 9 折
      const rup = (n) => Math.max(1, Math.round(n * disc));
      if (act === 'rest') {
        if (!need(client, p.hp < p.hpMax, '气血已满，不必住店')) break;
        const cost = rup(20);
        if (!need(client, p.stones >= cost, '元石不足（住店 ' + cost + ' 元石）')) break;
        p.stones -= cost; p.hp = p.hpMax;
        const say = '在' + b1['标签'] + '歇了一晚，气血回到 ' + p.hp + '/' + p.hpMax + '，付 ' + cost + ' 元石';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'news') {
        const rumor = bldRumor(p);
        log(p, '打听消息：' + rumor);
        client.send({ type: 'toast', msg: '〔' + rumor + '〕', ms: 6200 }); push(p); break;
      }
      if (act === 'drink') {
        // v0.5.42：酒肆打酒 —— 付元石把「青竹酒」装进背包（再用「饮酒」喝掉）
        const cost = rup(20);
        if (!need(client, p.stones >= cost, '元石不足（一壶 ' + cost + ' 元石）')) break;
        p.stones -= cost;
        p.inventory['青竹酒'] = (p.inventory['青竹酒'] || 0) + 1;
        const say = '打了一壶青竹酒（背包 +1），付 ' + cost + ' 元石';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'eat') {
        const cost = rup(15);
        if (!need(client, p.stones >= cost, '元石不足（一份 ' + cost + ' 元石）')) break;
        if (!need(client, p.hp < p.hpMax, '你气色好得很，吃不下')) break;
        p.stones -= cost;
        const heal = Math.round(p.hpMax * 0.25);
        p.hp = Math.min(p.hpMax, p.hp + heal);
        const say = '吃了一碗热的，气血 +' + heal + '（' + p.hp + '/' + p.hpMax + '），付 ' + cost + ' 元石';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'heal') {
        const miss = Math.max(0, p.hpMax - p.hp);
        if (!need(client, miss > 0, '你没伤，回去歇着吧')) break;
        const cost = rup(Math.max(10, Math.ceil(miss / 4) * 3));
        if (!need(client, p.stones >= cost, '元石不足（疗伤 ' + cost + ' 元石）')) break;
        p.stones -= cost; p.hp = p.hpMax;
        const say = '蛊师替你续了血气，气血回满 ' + p.hp + '/' + p.hpMax + '，付 ' + cost + ' 元石';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'tax') {
        const cost = rup(20);
        if (!need(client, p.stones >= cost, '元石不足（税 ' + cost + ' 元石）')) break;
        p.stones -= cost;
        p.taxStamp = { day: WORLD.days };
        const say = '缴税 ' + cost + ' 元石，税引盖上了 —— 今日在本城材料铺买料九折';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'fine') {
        if (!need(client, p.wanted, '你身上没有案子')) break;
        const cost = rup(500);
        if (!need(client, p.stones >= cost, '元石不足（罚金 ' + cost + ' 元石）')) break;
        p.stones -= cost; p.wanted = false;
        const say = '缴清罚金 ' + cost + ' 元石，案子销了，通缉解除';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'forge') {
        const nm = String(msg.mat || '');
        const mm = BLD.matOf(nm);
        if (!need(client, mm, '没有这种料')) break;
        if (!need(client, (p.inventory[nm] || 0) >= 3, '要三份同样的料才能熔（现有 ' + (p.inventory[nm] || 0) + '）')) break;
        const turn = Number(mm['转数']) || 1;
        const pool = BLD.materialsOfTurn(turn, false).filter(x => x['名称'] !== nm);
        if (!need(client, pool.length, '这一转的料凑不出别的花样')) break;
        p.inventory[nm] -= 3;
        const pick = pool[Math.floor(rng() * pool.length)];
        p.inventory[pick['名称']] = (p.inventory[pick['名称']] || 0) + 1;
        const say = '熔了 3 份【' + nm + '】，出【' + pick['名称'] + '】1 份（' + turn + '转）';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'honey') {
        p.honeyDay = Number(p.honeyDay) || -99;
        if (!need(client, WORLD.days - p.honeyDay >= 3, '蜂还没把蜜酿回来（每 3 天取一次）')) break;
        p.honeyDay = WORLD.days;
        p.inventory['蜂蜜'] = (p.inventory['蜂蜜'] || 0) + 2;
        const say = '取蜜 2 份（每 3 天一次）';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'scale') {
        p.scaleDay = Number(p.scaleDay) || -99;
        if (!need(client, WORLD.days - p.scaleDay >= 3, '鱼还没换鳞（每 3 天取一次）')) break;
        p.scaleDay = WORLD.days;
        p.inventory['鱼胶'] = (p.inventory['鱼胶'] || 0) + 1;
        const say = '刮下鱼胶 1 份（每 3 天一次）';
        log(p, say); client.send({ type: 'toast', msg: say }); savePlayer(p); push(p); break;
      }
      if (act === 'rank') {
        const rows = [];
        for (const r of store.allPlayers()) {
          const c = r && r.ch1 ? r.ch1 : null;
          if (!c) continue;
          const win = Number(c.win) || 0, spar = Number(c.spar) || 0;
          if (win + spar <= 0) continue;
          rows.push({ n: String(r.nick || '无名'), w: win, s: spar, p: win * 2 + spar });
        }
        rows.sort((a, b) => b.p - a.p);
        const top = rows.slice(0, 5);
        const self = ch1Of(p);
        const txt = top.length
          ? top.map((x, i) => (i + 1) + '. ' + x.n + ' 胜' + x.w + ' / 切磋' + x.s).join('　')
          : '榜上还空着，第一个赢一场的就是头名';
        client.send({ type: 'toast', msg: '胜场榜：' + txt + '　（你：胜' + self.win + ' / 切磋' + self.spar + '）', ms: 8000 });
        log(p, '看胜场榜：' + txt); push(p); break;
      }
      client.send({ type: 'toast', msg: '这处建筑没有这个功能', warn: true }); break;
    }
    // v0.5.43：按需拉取完整货单（寨铺 ≤3 转全量 / 城内材料铺 1~5 转全量）
    case 'bld_stock': {
      const st0 = bldStockOf(p);
      if (!need(client, st0, '这里没有铺子')) break;
      client.send({ type: 'bld_stock', stock: st0 });
      break;
    }
    // 建筑进货：蛊铺按城档卖蛊，材料铺按转数卖料；舍利系一律不卖
    case 'bld_buy': {
      const t2 = tileOf(p), b2 = BLD.find(t2);
      if (!need(client, b2, '这里没有铺子')) break;
      const k2 = b2['键'];
      if (!need(client, k2 === 'gu_shop' || k2 === 'mat_shop' || k2 === 'village_shop' || k2 === 'cai_fang', '这里不卖东西')) break;
      const stock = bldStockOf(p);
      if (!need(client, stock, '铺子还没上货')) break;
      const nm2 = String(msg.item || '');
      const qty = E.clamp(parseInt(msg.qty, 10) || 1, 1, CFG.QTY_MAX_BUY);
      // v0.5.42：本寨商铺同时卖蛊与料，按「货单里到底是蛊还是料」分支，
      // 不能只看建筑类型（否则在寨铺买蛊一律回「这一档没有这种料」）。
      const guRow2 = (stock.gu || []).find(x => x['名称'] === nm2);
      if (guRow2) {
        if (!need(client, p.stones >= guRow2['价'] * qty, '元石不足（' + guRow2['名称'] + ' ' + guRow2['价'] + ' 元石/只）')) break;
        p.stones -= guRow2['价'] * qty;
        for (let i = 0; i < qty; i++) grantGu(p, nm2, '商铺');
        log(p, '在' + b2['标签'] + '买入【' + nm2 + '】×' + qty + '（' + guRow2['转数'] + '转），付 ' + guRow2['价'] * qty + ' 元石');
      } else {
        const row = (stock.mat || []).find(x => x['名称'] === nm2);
        if (!need(client, row, '这一档没有这种料')) break;
        let unit = Number(row['价']) || 0;
        if (!need(client, unit > 0, '这种料不卖')) break;
        const stamped = p.taxStamp && Number(p.taxStamp.day) === Number(WORLD.days);
        if (stamped) unit = Math.max(1, Math.round(unit * 0.9));
        if (!need(client, p.stones >= unit * qty, '元石不足（' + nm2 + ' ' + unit + ' 元石/份）')) break;
        p.stones -= unit * qty;
        p.inventory[nm2] = (p.inventory[nm2] || 0) + qty;
        log(p, '在' + b2['标签'] + '买入 ' + nm2 + ' ×' + qty + '（' + row['转数'] + '转），付 ' + unit * qty + ' 元石' + (stamped ? '（税引九折）' : ''));
      }
      savePlayer(p); push(p); break;
    }

    // ===== v0.5.1：秘境（大型 · 花酒传承）=====
    case 'secret_status': { push(p); break; }
    case 'secret_open': {
      const gate = E.secretGateAt(p.mapR, p.mapC);
      if (!need(client, !!gate, '需站在「花酒传承」地块才能开启秘境')) break;
      if (!need(client, !p.fight && !p.koPending && !p.dead, '当前不能进入秘境')) break;
      if (!need(client, !p.secretRun, '你已在秘境中：先「继续深入」或「离开秘境」')) break;
      const st = secretState(p), cap = secretCap();
      if (!need(client, Number(st.used || 0) < cap,
        '今日秘境已进 ' + Number(st.used || 0) + '/' + cap + ' 次，明天再来')) break;
      st.used = Number(st.used || 0) + 1;
      saveSecrets(secretsMap());
      p.secretLast = null;   // v0.5.2：新开一轮，清掉上次的通关结算弹窗
      if (!need(client, startSecretFight(p, gate, 1), '秘境配置缺失，请联系管理员')) {
        st.used = Math.max(0, Number(st.used || 0) - 1); saveSecrets(secretsMap()); break;
      }
      log(p, '开启【' + gate.name + '】· 今日第 ' + st.used + '/' + cap + ' 次（进入即扣次数）');
      savePlayer(p); push(p); break;
    }
    case 'secret_next': {
      if (!need(client, !p.fight, '战斗未结束，先打完这一场')) break;
      const run = p.secretRun;
      if (!need(client, !!run, '你不在秘境中')) break;
      const gate = (E.SECRET_GATES || []).find(g => g.id === run.gate);
      if (!need(client, !!gate, '秘境入口已失效')) break;
      if (!need(client, !p.koPending && !p.dead, '当前不能继续深入')) break;
      if (!need(client, startSecretFight(p, gate, Number(run.floor) || 1), '进层失败')) break;
      savePlayer(p); push(p); break;
    }
    case 'secret_leave': {
      if (!need(client, !p.fight, '战斗中不能离开秘境')) break;
      if (!need(client, p.secretRun, '你不在秘境中')) break;
      const _loot = secretLootView(p.secretRun.loot);
      log(p, '本次秘境共得：元石 ' + _loot.元石 + ' · 材料 ' + _loot.材料份数 + ' 份' +
        (_loot.蛊数 ? ' · 蛊虫 ' + _loot.蛊.join('、') : ''));
      p.secretRun = null;
      log(p, '离开秘境（今日次数已扣，不退还；下次从第 1 层重开）');
      savePlayer(p); push(p); break;
    }

    // ===== v0.5.0：洞府（选址 / 灵田 / 拜访 / 搬家 / 打坐）=====
    case 'estate_claim': {
      if (!need(client, !p.fight && !p.dead, '战斗中不能建府')) break;
      if (!need(client, !estateOfId(p.accountId), '你已有洞府，想换地方请用「搬家」')) break;
      const bad = estateSiteCheck(p, p.mapR, p.mapC);
      if (!need(client, !bad, bad)) break;
      const nm = String(msg.name || '').trim().slice(0, 12) || (p.nick + '的洞府');
      const m = estatesMap(), now = Date.now();
      m[p.accountId] = { nick: p.nick, r: p.mapR, c: p.mapC, name: nm,
        created: now, movedAt: 0, plots: [], guests: [],
        harvest: { day: estateDayKey(), n: 0 } };
      saveEstates(m);
      log(p, '在【' + tileName(tileOf(p)) + '】建府「' + nm + '」· 灵田 ' + estatePlots() + ' 格（站在府格可种植 / 收获 / 打坐）');
      savePlayer(p); push(p); break;
    }
    case 'estate_enter': {
      const v = estateView(p);
      if (!v) log(p, '你还没有洞府：站在野外地块（非建筑 / 非势力 / 非城池）可建府。');
      push(p); break;
    }
    case 'estate_plant': {
      const a = atOwnEstate(p);
      if (!need(client, !a.err, a.err)) break;
      const e = a.e, slot = Number(msg.slot), mat = String(msg.mat || '');
      if (!need(client, Number.isInteger(slot) && slot >= 0 && slot < estatePlots(), '没有这块灵田')) break;
      const md = matDimsOf(mat);
      if (!need(client, !!md, '【' + mat + '】不能作种子')) break;
      if (!need(client, E.estatePlantable(mat), '【' + mat + '】不是灵植，种不进灵田（兽皮兽肉·矿料酒水都不能种）')) break;
      const maxT = Math.max(1, Number(TUNING.洞府.种子最高档) || 2);
      if (!need(client, Number(md.T || 1) <= maxT, '【' + mat + '】档次太高（限 ' + maxT + ' 档），灵田种不活')) break;
      if (!need(client, Number((p.inventory || {})[mat] || 0) >= 1, '背包里没有【' + mat + '】')) break;
      e.plots = e.plots || [];
      if (!need(client, !e.plots[slot], '这块灵田已经种了东西')) break;
      p.inventory[mat] = Math.max(0, Number(p.inventory[mat] || 0) - 1);
      if (!p.inventory[mat]) delete p.inventory[mat];
      e.plots[slot] = { mat: mat, tier: Number(md.T || 1), at: Date.now() };
      saveEstates(estatesMap());
      const mins = Math.round(estateGrowMs(Number(md.T || 1)) / 60000);
      log(p, '灵田第 ' + (slot + 1) + ' 格播下【' + mat + '】· 约 ' + mins + ' 分钟成熟');
      savePlayer(p); push(p); break;
    }
    case 'estate_harvest': {
      const a = atOwnEstate(p);
      if (!need(client, !a.err, a.err)) break;
      const e = a.e, slot = Number(msg.slot), now = Date.now();
      if (!need(client, Number.isInteger(slot) && slot >= 0 && slot < estatePlots(), '没有这块灵田')) break;
      const pl = (e.plots || [])[slot];
      if (!need(client, !!pl, '这块灵田是空的')) break;
      if (!need(client, now - Number(pl.at || 0) >= estateGrowMs(Number(pl.tier) || 1),
        '还没成熟（约剩 ' + Math.ceil((estateGrowMs(Number(pl.tier) || 1) - (now - Number(pl.at || 0))) / 60000) + ' 分钟）')) break;
      const cap = Math.max(0, Math.floor(Number(TUNING.洞府.每日收获上限) || 2));
      const day = estateDayKey();
      if (!e.harvest || e.harvest.day !== day) e.harvest = { day: day, n: 0 };
      if (!need(client, Number(e.harvest.n || 0) < cap, '今日已收 ' + e.harvest.n + ' 茬（每日上限 ' + cap + ' 茬），明天再来')) break;
      const got = Math.max(1, Math.floor(Number(TUNING.洞府.收获份数) || 2));
      p.inventory = p.inventory || {};
      p.inventory[pl.mat] = Number(p.inventory[pl.mat] || 0) + got;
      e.harvest.n = Number(e.harvest.n || 0) + 1;
      e.plots[slot] = null;
      saveEstates(estatesMap());
      log(p, '灵田第 ' + (slot + 1) + ' 格收获【' + pl.mat + '】×' + got + '（今日 ' + e.harvest.n + '/' + cap + ' 茬）');
      savePlayer(p); push(p); break;
    }
    case 'estate_meditate': {
      const a = atOwnEstate(p);
      if (!need(client, !a.err, a.err)) break;
      if (!need(client, !p.fight && !p.dead, '当前不能打坐')) break;
      const mul = Math.max(0, Number(TUNING.洞府.打坐倍率 != null ? TUNING.洞府.打坐倍率 : 0.5));
      const hpGain = Math.round(p.hpMax * CFG.INN_HEAL * mul);
      const zyGain = Math.round(p.zhenyuanMax * CFG.INN_HEAL * mul);
      const hp0 = p.hp, zy0 = p.zhenyuan;
      p.hp = Math.min(p.hpMax, p.hp + hpGain);
      p.zhenyuan = Math.min(p.zhenyuanMax, p.zhenyuan + zyGain);
      log(p, '府中打坐：气血 ' + hp0 + ' → ' + p.hp + ' · 真元 ' + Math.round(zy0) + ' → ' + Math.round(p.zhenyuan));
      savePlayer(p); push(p); break;
    }
    case 'estate_move': {
      const e = estateOfId(p.accountId);
      if (!need(client, !!e, '你还没有洞府')) break;
      if (!need(client, !p.fight && !p.dead, '战斗中不能搬家')) break;
      const cdDays = Math.max(0, Number(TUNING.洞府.搬迁冷却天) || 0);
      const since = Number(e.movedAt || 0) || Number(e.created || 0);
      const left = cdDays * 86400000 - (Date.now() - since);
      if (!need(client, left <= 0, '搬迁冷却未到（还需 ' + Math.ceil(left / 3600000) + ' 小时）')) break;
      const bad = estateSiteCheck(p, p.mapR, p.mapC);
      if (!need(client, !bad, bad)) break;
      const nm = String(msg.name || '').trim().slice(0, 12);
      const m = estatesMap();
      if (nm) e.name = nm;
      e.r = p.mapR; e.c = p.mapC; e.movedAt = Date.now();
      e.plots = []; e.harvest = { day: estateDayKey(), n: 0 };
      saveEstates(m);
      log(p, '洞府搬至【' + tileName(tileOf(p)) + '】· 灵田清空，' + cdDays + ' 天后可再搬');
      savePlayer(p); push(p); break;
    }
    case 'estate_visit': {
      const m = estatesMap();
      let id = String(msg.account_id || msg.id || '');
      let tgt = null, tid = '';
      if (id) {
        for (const k in m) if (String(k).slice(0, 8) === id.slice(0, 8)) { tgt = m[k]; tid = k; break; }
      } else if (msg.r != null && msg.c != null) {
        const vis = estatesAtTile(Number(msg.r), Number(msg.c))
          .filter(function (x) { return estateVisibleTo(x.id, x.e, p); })[0];
        if (vis) { tgt = vis.e; tid = vis.id; }
      }
      /* v0.5.2：别人的府默认隐形，未受邀者一律当作「这里没有洞府」——不提示、不影响移动 */
      if (!need(client, !!(tgt && estateVisibleTo(tid, tgt, p)), '这里没有洞府')) break;
      const now = Date.now();
      const pv = estatePlotView(tgt, now);
      const grown = pv.filter(function (x) { return !x['空'] && x['成熟']; }).length;
      const planted = pv.filter(function (x) { return !x['空']; }).length;
      log(p, '拜访「' + tgt.name + '」（' + tgt.nick + '）@ ' + tileName(E.tileWorld(tgt.r, tgt.c)) +
        ' r' + tgt.r + 'c' + tgt.c + ' · 灵田 ' + planted + '/' + estatePlots() + ' 格在种、' +
        grown + ' 格成熟 · 留言：' + String(tgt.note || '（暂无）') + ' · 只能看，不能拿东西');
      push(p); break;
    }
    /* v0.5.2：邀请做客 —— 被邀者才看得见我的府（默认隐藏），走到该格「本格地形」显示「某某的洞府」 */
    case 'estate_invite': {
      const e = estateOfId(p.accountId);
      if (!need(client, !!e, '你还没有洞府')) break;
      const to = String(msg.to || msg.account_id || ''), q = playerOf(to);
      if (!need(client, to !== p.accountId && q, '对方不存在')) break;
      e.guests = e.guests || [];
      const cap = estateGuestCap();
      if (e.guests.indexOf(to) >= 0) {
        client.send({ type: 'toast', msg: '【' + q.nick + '】早就是你的客人了' });
        push(p); break;
      }
      if (!need(client, e.guests.length < cap, '客人已满（上限 ' + cap + ' 位），先收回一些邀请')) break;
      e.guests.push(to);
      saveEstates(estatesMap());
      log(p, '邀请「' + q.nick + '」来洞府做客 · 客人 ' + e.guests.length + '/' + cap);
      const oc = online.get(to);
      if (oc) oc.send({ type: 'toast', msg: '「' + p.nick + '」邀请你去他的洞府做客（r' + e.r + 'c' + e.c + '）' });
      push(p); if (q !== p) push(q); break;
    }
    /* v0.5.2：撤销邀请（客人列表管理）· v0.5.3：立即同步被撤销方 + 支持 id8 */
    case 'estate_uninvite': {
      const e = estateOfId(p.accountId);
      if (!need(client, !!e, '你还没有洞府')) break;
      let to = String(msg.to || msg.account_id || '');
      const gs = e.guests || [];
      if (gs.indexOf(to) < 0 && to.length >= 8) {
        for (let i = 0; i < gs.length; i++) if (String(gs[i]).slice(0, 8) === to.slice(0, 8)) { to = gs[i]; break; }
      }
      if (!need(client, gs.indexOf(to) >= 0, '他不在你的访客名单里')) break;
      e.guests = gs.filter(function (x) { return x !== to; });
      saveEstates(estatesMap());
      const q = playerOf(to);
      log(p, '已收回对「' + ((q || {}).nick || ('#' + to.slice(0, 8))) + '」的邀请 · 客人 ' +
        e.guests.length + '/' + estateGuestCap());
      const oc = online.get(to);
      /* 关键：撤销后对方的快照必须立刻刷新，否则他的地图上还能看到这座府 */
      if (oc) {
        oc.send({ type: 'toast', msg: '「' + p.nick + '」收回了洞府邀请（r' + e.r + 'c' + e.c + '）' });
        if (q && q !== p) push(q);
      }
      push(p); break;
    }

    // ===== 元石 buff =====
    case 'use_stone': {
      if (!need(client, p.expBuffDays < CFG.STONE_BUFF_LOCK, '元石加成已有 97~99 天，不可再使用')) break;
      if (!need(client, p.stones >= 1, '元石不足')) break;
      p.stones--; p.expBuffDays = Math.min(CFG.STONE_BUFF_MAX, p.expBuffDays + CFG.STONE_BUFF_DAYS);
      log(p, '使用 1 元石：每日 +2% 经验，剩余 ' + p.expBuffDays.toFixed(1) + ' 天');
      savePlayer(p); push(p); break;
    }

    // ===== 战斗 =====
    case 'battle_start': {
      if (!need(client, !p.fight && !p.koPending && !p.dead, '当前不能开战')) break;
      const kind = msg.kind === 'boarKing' ? 'boarKing'
        : msg.kind === 'boar' ? 'boar' : 'arena';
      // v0.4.12：野猪 / 闯关也按 1~3 只成群（野猪王按首领算 1 只）
      const pack = makeFoePack(p, { kind, tier: kind === 'boarKing' ? 'boss' : 'normal' });
      const fu = buildFightUnits(p, pack.enemies);
      // 青竹酒：战斗速度 -5（只影响战斗，不影响地图移动）
      const spd = fu.units[0].speed;
      p.fight = {
        kind, running: true,
        units: fu.units, progress: fu.progress, target: fu.target,
        petBind: petBindOf(p), logs: []
      };
      p.cooldowns = {}; p.buffs = {}; p.wet = 0; p.hots = {};
      log(p, (kind === 'boar' ? '遭遇野猪' : '进入闯关') + '：' + pack.enemies.length + ' 只 · 战斗速度 ' + spd);
      push(p); break;
    }
    // 阶段2p：委托事件战斗——必须站在服务端刷出的那格空地才能触发
    case 'task_event_start': {
      syncTask(p);
      let _te = null;
      if (msg.task_slot != null)
        _te = taskList(p).find(x => Number(x.slot) === Number(msg.task_slot) && !x.done &&
          (!msg.task_id || String(x.id) === String(msg.task_id))) || null;
      if (!_te) _te = pickTask(p, msg.task_id ? String(msg.task_id) : null, false);
      if (!need(client, !!_te && !_te.done && _te.event && !_te.event.done,
        '没有待处理的委托事件')) break;
      const ev = _te.event;
      if (!need(client, p.mapR === ev.r && p.mapC === ev.c, '需走到委托事件所在空地')) break;
      if (!need(client, !p.fight && !p.koPending && !p.dead, '当前不能开战')) break;
      const t = TASK_BY_ID[_te.id];
      let enemy = null, profile = null;
      if (t && t.战斗种类 === 'profile' && MOB_BY_POINT[t.怪表点位]) {
        const pt = MOB_BY_POINT[t.怪表点位];
        profile = (t.战斗档 === 'boss' ? pt.首领 : (pt.普通怪 || [])[0]) || pt.首领 || null;
      }
      // v0.4：委托转数高于点位档位时按阶差放大野怪（五转榜借用四转点也不至于白给）
      if (profile) {
        const zTask = Math.max(1, Math.min(5, Number(t && t.转数档) || Number(p.zhuan) || 1));
        const zPoint = POINT_TIER[t && t.怪表点位] || zTask;
        profile = scaleProfile(profile, zTask - zPoint);
      }
      if (profile) enemy = E.makeEnemy('profile', p.hpMax, profile);
      else enemy = E.makeEnemy(t && t.战斗种类 === 'boarKing' ? 'boarKing' : 'boar', p.hpMax);
      decorateEnemy(enemy);
      // v0.4.12：委托战斗也走 1~3 只（首领档固定 1 只）
      const _isBoss = (t && t.战斗档 === 'boss') || (t && t.战斗种类 === 'boarKing');
      const pack = makeFoePack(p, { tier: _isBoss ? 'boss' : 'normal',
        pool: profile ? [profile] : null,
        kind: (t && t.战斗种类 === 'boarKing') ? 'boarKing' : 'boar' });
      const fu = buildFightUnits(p, pack.enemies);
      enemy = pack.enemies[0];
      p.fight = {
        kind: 'task', taskEvent: true, taskId: _te.id, running: true, profile,
        taskShared: !!_te.多人, taskSlot: (_te.多人 ? _te.slot : null),
        units: fu.units, progress: fu.progress, target: fu.target,
        petBind: petBindOf(p), logs: []
      };
      p.cooldowns = {}; p.buffs = {}; p.wet = 0; p.hots = {};
      log(p, '委托事件【' + _te.name + '】触发：' + pack.enemies.map(x => x.name).join('、') +
        '（' + pack.enemies.length + ' 只 · 事件点 r' + ev.r + 'c' + ev.c + '）· 打赢即算完成');
      savePlayer(p); push(p); break;
    }
    case 'battle_action': {
      if (!need(client, p.waitingAction && p.fight, '未轮到你行动')) break;
      // 3i：杀招释放（与蛊虫 / 普攻 / 调息互斥，单次 1 项）
      const kmId = String(msg.killmove || '');
      if (kmId) {
        const km = (p.killmoves || []).find(k => k.id === kmId || k.name === kmId);
        if (!need(client, km, '杀招不存在')) break;
        const u = killmoveUsable(p, km, p.cooldowns || {}, p.zhenyuan);
        if (!need(client, u.ok, u.reason)) break;
        const res = castKillmove({ units: p.fight.units, player: p, worldDays: WORLD.days }, km, p);
        res.logs.forEach(x => log(p, x));
        E.beastTick({ units: p.fight.units, beast: p.fight.beast }, rng).forEach(x => log(p, x));
        p.hp = p.fight.units[0].hp;
        p.waitingAction = false;
        // v0.4.12：多敌 → 看敌方是否全灭
        const _boKm = E.battleOver(p.fight.units);
        if (res.win || _boKm.over) finishBattle(p, res.win || _boKm.win);
        else p.fight.running = true;
        savePlayer(p); push(p); break;
      }
      // 阶段2o：一次行动只可释放 1 只蛊虫（杀招走上面分支）
      const allSeq = Array.isArray(msg.seq) ? msg.seq : [];
      /* v0.4.14：一心两用蛊 → 空窍内有则可一次施放两只蛊 */
      const _castCap = (E.castLimitOf ? E.castLimitOf(p) : E.CFG.CAST_LIMIT);
      const seq = allSeq.slice(0, _castCap);
      const equipped = p.equipped || [];
      const raw = [...new Set(seq)];        // 只有这 1 项参与裁决
      const rawAll = [...new Set(allSeq)];  // 全部提交项只用于给出提示，不参与结算
      if (allSeq.length > seq.length)
        log(p, '一次行动只能释放 ' + _castCap + ' 个施放项（蛊虫 / 杀招）' +
          (_castCap > 1 ? '（一心两用蛊 ENABLED）' : '') + '，多余 ' +
          (allSeq.length - seq.length) + ' 项已忽略');
      // v0.4.4：取消「4~5 转蛊需达对应转数」的硬闸，改为真元软限制
      // （高转蛊可以放进空窍、可以放，但一转真元放不出三转蛊；二转蛊只够 2~4 次）
      const uniq = raw.filter(n => E.GU_SKILLS[n] &&
        p.bag.includes(n) && equipped.includes(n) &&
        !E.guDamaged({ damagedGu: p.damagedGu, worldDays: WORLD.days }, n));
      raw.filter(n => E.guDamaged({ damagedGu: p.damagedGu, worldDays: WORLD.days }, n))
        .forEach(n => log(p, '【' + n + '】处于损伤期，效果不生效、不可使用'));
      rawAll.filter(n => E.GU_SKILLS[n] && (p.zhenyuan < guZyCost(n, p.zhuan)))
        .forEach(n => log(p, '【' + n + '】需 ' + guZyCost(n, p.zhuan) + ' 点真元，当前真元 ' +
          Math.round(p.zhenyuan) + '，这次放不出（真元不足会跳过，调息或打坐可回真元）'));
      rawAll.filter(n => E.GU_SKILLS[n] &&
        p.bag.includes(n) && !equipped.includes(n))
        .forEach(n => log(p, '【' + n + '】未放入空窍，不能释放，效果不生效'));
      // 3k：蛊虫 + 普攻组合，resolvePlayerAction 本身就是「先 seq 后 doAttack」
      if (uniq.length && msg.attack)
        log(p, '组合行动：先释放【' + uniq.join('、') + '】，再普攻');
      // v0.4.12：多敌时点卡选目标；没选 / 已死则回落到最左活敌
      if (msg.targetId != null && p.fight.units.some(u => u.id === msg.targetId && !u.me && u.hp > 0))
        p.fight.target = msg.targetId;
      const _careRestore = careCastPatch(p, uniq);
      let res;
      const _ctx = { units: p.fight.units, player: p, worldDays: WORLD.days,
        target: p.fight.target, progress: p.fight.progress,
        petBind: p.fight.petBind || (p.fight.petBind = petBindOf(p)) };
      try {
        res = E.resolvePlayerAction(_ctx, uniq, !!msg.attack, !!msg.rest);
      } finally { _careRestore(); }
      // 奴役成功 → 落进存档，并把目标切到下一只
      if (_ctx.tameOut && _ctx.tameOut.length) {
        syncTame(p, _ctx.tameOut);
        const nx = E.pickTarget(_ctx);
        p.fight.target = nx ? nx.id : null;
      }
      res.logs.forEach(s => log(p, s));
      E.beastTick({ units: p.fight.units, beast: p.fight.beast }, rng).forEach(x => log(p, x));
      p.hp = p.fight.units[0].hp;
      const _meU = p.fight.units[0];
      /* v0.4.14：装备进空窍的「战斗每回合」被动 —— 归元引蛊回真元 / 生生不息蛊回血 */
      if (_meU && _meU.hp > 0) {
        for (const _n of (p.equipped || [])) {
          const _q = E.GU_EQUIP[_n];
          if (!_q || _q.状态 !== 'landed' || _q.通道 !== 'battle_turn') continue;
          const _v = _q.数值 || {};
          if (Number(_v.真元) > 0) {
            const _g = Math.round((p.zhenyuanMax || 0) * Number(_v.真元));
            p.zhenyuan = Math.min(p.zhenyuanMax || 0, (p.zhenyuan || 0) + _g);
            log(p, '【' + _n + '】被动生效：每回合恢复真元 +' + _g + '（当前 ' + Math.round(p.zhenyuan) + '）');
          }
          if (Number(_v.气血) > 0) {
            const _g = Math.round((_meU.max || 0) * Number(_v.气血));
            _meU.hp = Math.min(_meU.max || 0, _meU.hp + _g);
            p.hp = _meU.hp;
            log(p, '【' + _n + '】被动生效：每回合恢复气血 +' + _g + '（当前 ' + Math.round(_meU.hp) + '）');
          }
        }
      }
      // v0.4.12：多敌判定改成「敌方全灭」才结束
      const _bo = E.battleOver(p.fight.units);
      const _over = res.win || _bo.over;
      // v0.4.11：extra_action（额外行动）落地——本回合还能再行动一次才收手
      if (!_over && (_meU.extraActions || 0) > 0) {
        _meU.extraActions--;
        p.waitingAction = true; p.fight.running = false;
        log(p, '额外行动 → 本回合可再行动 1 次（剩 ' + _meU.extraActions + '）');
      } else {
        p.waitingAction = false;
        if (_over) finishBattle(p, res.win); else p.fight.running = true;
      }
      savePlayer(p); push(p); break;
    }
    case 'battle_leave': {
      // 3h：切磋中任一方离开 → 双方战斗面板一起退出（服务端权威清场）
      const sid = p.fight && p.fight.sparId;
      if (sid) {
        const sp = sparFights.get(sid);
        if (sp) endSpar(sp, sp.a === p.accountId ? 'b' : 'a', 'leave');
        else { p.fight = null; p.waitingAction = false; log(p, '离开战斗'); push(p); }
      } else {
        if (p.fight) { p.fight = null; p.waitingAction = false; log(p, '离开战斗'); }
        push(p);
      }
      break;
    }
    // v0.4.12：奴役野兽的管理（查看名单 / 放生 / 战斗中锁目标）
    case 'pet_list': {
      const list = petViewOf(p);
      log(p, '奴役名单（' + list.length + '）：' +
        (list.map(x => x.怪 + '·【' + x.蛊 + '】').join(' / ') || '空'));
      if (client) client.send({ type: 'toast', ms: 2600, msg: list.length
        ? '已奴役 ' + list.length + ' 只野兽：' + list.map(x => x.怪 + '（' + x.蛊 + '）').join('、')
        : '还没有奴役任何野兽：对野怪用奴役类蛊，目标血量越低越容易成功' });
      push(p); break;
    }
    case 'pet_release': {
      const gu = String(msg.gu || msg.guName || msg.pet || '');
      if (!need(client, !!gu && !!(p.pets && p.pets[gu]), '没有绑在这只蛊上的野兽')) break;
      const nm = (p.pets[gu] || {}).怪 || '野兽';
      delete p.pets[gu];
      log(p, '放生「' + nm + '」：与【' + gu + '】的绑定解除，之后可以重新奴役');
      if (client) client.send({ type: 'toast', ms: 2200,
        msg: '已放生「' + nm + '」，【' + gu + '】可以重新奴役' });
      savePlayer(p); push(p); break;
    }
    /* ===== 新系统·魂魄：吞魂材（魂魄是成长属性，无消耗；荡魂山 / 落魄谷 / 独立魂道杀招均不实装，魂道杀招由组合杀招承载） ===== */
    case 'soul_swallow': {
      const item = String(msg.item || msg.name || '');
      const v = Number(SOUL_SWALLOW[item]) || 0;
      if (!need(client, !!v, '这不是可吞服的魂材：' + item)) break;
      if (!need(client, (p.inventory[item] || 0) >= 1, '背包里没有【' + item + '】')) break;
      if (!need(client, soulOf(p) < SOUL_GATE, '你已到百人魂（常人极限 999）；更高境界（荡魂山 / 落魄谷等）暂未实装，升仙按 999 计')) break;
      p.inventory[item] = (p.inventory[item] || 0) - 1;
      soulAdd(p, v, '吞服' + item);
      savePlayer(p); push(p); break;
    }
    /* ===== 新系统·魂形态（r8）：魂形态蛊一次性使用 → 从背包消耗一只 → 铭刻到魂魄（最多记录 9 条） ===== */
    case 'soul_form_use': {
      const gn = String(msg.gu || msg.name || '');
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能使用魂形态蛊')) break;
      const sh = (E.SOUL_SHAPES && E.SOUL_SHAPES[gn]) || null;
      if (!need(client, sh, '【' + gn + '】不是魂形态蛊')) break;
      if (!need(client, (p.bag || []).includes(gn), '背包里没有【' + gn + '】')) break;
      if (!need(client, !(p.equipped || []).includes(gn), '【' + gn + '】正装在空窍里：请先卸下再使用（魂形态蛊是一次性消耗）')) break;
      /* r9：魂形态铭刻可以被【顶替】但绝不【撤回】——没有任何移除铭刻的入口；满 9 条后只能用新魂形蛊顶替旧的一条 */
      p.soulForms = Array.isArray(p.soulForms) ? p.soulForms.slice(0, 9) : [];
      const _full = p.soulForms.length >= 9;
      let _repIdx = -1, _oldGu = '';
      if (_full) {
        const rp = msg.replace;
        if (!need(client, rp != null && Number.isInteger(Number(rp)) && Number(rp) >= 0 && Number(rp) < 9, '魂魄已铭刻 9 条（上限 9）：不可撤回，只能用新魂形蛊顶替——请选择要顶替的一条（replace=0~8）')) break;
        _repIdx = Number(rp); _oldGu = p.soulForms[_repIdx];
        if (!need(client, _oldGu !== gn, '第 ' + (_repIdx + 1) + ' 条本来就是【' + gn + '】，顶替无意义（换一条顶替，或换一只魂形蛊）')) break;
      }
      // 一次性：从背包移除一只；若曾炼化也一并移除（图鉴收录不动）
      const bi = p.bag.indexOf(gn); if (bi >= 0) p.bag.splice(bi, 1);
      if (Array.isArray(p.refinedGu)) { const ri = p.refinedGu.indexOf(gn); if (ri >= 0) p.refinedGu.splice(ri, 1); }
      if (_full) p.soulForms[_repIdx] = gn; else p.soulForms.push(gn);
      const st = E.soulFormState(p);
      const rec = (st.记录.find(x => x.蛊 === gn)) || { 文本: '', 加成: 0.015, 次数: 1, 满额: false };
      const _oldSh = (E.SOUL_SHAPES && E.SOUL_SHAPES[_oldGu] && E.SOUL_SHAPES[_oldGu].形) || _oldGu;
      log(p, _full
        ? ('用【' + gn + '】（一次性）顶替第 ' + (_repIdx + 1) + ' 条铭刻【' + _oldSh + '】→ 现为魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : ''))
        : ('使用【' + gn + '】（一次性）→ 魂魄铭刻魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : '')));
      client.send({ type: 'toast', ms: 4600, msg: _full
        ? ('【' + gn + '】已顶替第 ' + (_repIdx + 1) + ' 条【' + _oldSh + '】：魂形态 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : ''))
        : ('【' + gn + '】已使用：魂形态【' + sh.形 + '】铭刻 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : '')) });
      savePlayer(p); push(p); break;
    }
    /* ===== 新系统·升仙：碎窍 → 纳气 → 放蛊 → 师法自然 ===== */
    case 'ascend_step': {
      const op = String(msg.op || '');
      if (op === '碎窍') {
        if (!need(client, !p.ascend && (p.zhuan || 1) < 6, '你已升仙或正在升仙途中')) break;
        const pre = ascendPrecheck(p);
        if (!need(client, pre.ok, '升仙前置未满：' + pre.miss.join('；'))) break;
        const A = ASCEND_DOC.前置; p.inventory = p.inventory || {};
        for (const m of Object.keys(A.材料 || {})) p.inventory[m] = Math.max(0, (p.inventory[m] || 0) - A.材料[m]);
        // 碎窍不可逆：真元清零、空窍槽位清空（蛊退回背包），再入无退路
        p.equipped = [];
        p.zhenyuan = 0; p.zhenyuanMax = 0; p.qiaoCap = 0;
        p.ascend = { 步: 2, 开始: Math.floor(WORLD.days || 0), 纳气: { 天气: 0, 地气: 0, 人气: 0 }, 带宽: 5 + Math.floor(pre.人气 / 40), 品级: '', 师法: '' };
        log(p, '【碎窍】空窍已碎——真元清零、蛊退回背包，从此再无退路（人气 ' + pre.人气 + '，纳气宽容带 ±' + p.ascend.带宽 + '）');
        client.send({ type: 'toast', ms: 5200, msg: '碎窍已成，无退路。下一步：纳天地人三气（各落在 ' + (45 - p.ascend.带宽) + '~' + (55 + p.ascend.带宽) + '）' });
        savePlayer(p); push(p); break;
      }
      if (op === '纳气') {
        if (!need(client, p.ascend && p.ascend.步 === 2, '当前不在纳气一步')) break;
        const gas = String(msg.gas || '');
        if (!need(client, ['天气', '地气', '人气'].includes(gas), '三气只有：天气 / 地气 / 人气')) break;
        const a = p.ascend; const add = 1 + randInt(3);
        a.纳气[gas] = Math.min(100, a.纳气[gas] + add);
        const bw = a.带宽 || ascendBandOf(renqiOf(p));
        const g3 = ['天气', '地气', '人气'].map(k => k + ' ' + a.纳气[k]).join(' / ');
        log(p, '纳气·' + gas + ' +' + add + ' → ' + g3);
        // r9 照原著：失衡三类——人气稍重→自爆；天气稍多→消融成空；地气稍浓→化石窒息
        const vs = ['天气', '地气', '人气'].map(k => a.纳气[k]);
        const mx = Math.max.apply(null, vs), mn = Math.min.apply(null, vs);
        if (mx >= 100 || (mx - mn) > 42) {
          const dom = ['人气', '天气', '地气'].find(k => a.纳气[k] === mx) || '人气';
          const kind = dom === '人气' ? '人气过重 → 自爆' : dom === '天气' ? '天气过多 → 消融成空' : '地气过浓 → 化石窒息';
          p.hp = 0; p.koPending = true; p.koUntilDays = (WORLD.days || 0) + (CFG.KO_DAYS || 1); p.fight = null; p.waitingAction = false;
          let died = false;
          if (rng() < 0.35) { died = true; p.deadPardon = true; p.stones = Math.max(0, Math.round((p.stones || 0) * 0.9)); }
          a.纳气 = { 天气: 0, 地气: 0, 人气: 0 };
          log(p, '💥 三气失衡·' + kind + '！（重伤' + (died ? '，地府走了一遭，掉 10% 元石后醒来' : '') + '），三气清零，纳气重来');
        } else if (ascendBalancedOf(a, bw)) {
          a.步 = 3;
          log(p, '✅ 三气平衡（三气均 ≥ 50 且极差 ≤ 带宽 ' + bw + '）！可以【放蛊】凝仙窍了（当前预估：' + ascendGradeOf(p, ascendAvgOf(a)).品级 + '福地）');
        }
        savePlayer(p); push(p); break;
      }
      if (op === '放蛊') {
        if (!need(client, p.ascend && p.ascend.步 === 3, '当前不在放蛊一步')) break;
        const a = p.ascend;
        if (!need(client, !!p.benming, '放蛊须有本命蛊')) break;
        /* 放蛊 = 本命蛊投入混元三色气团凝仙窍（只投本命蛊，不再往窍里另放蛊；旧客户端若仍发来 msg.cores 一律忽略，不扣背包） */
        // 品级判定 v2：0.30×人气/阈值 + 0.15×魂魄档/4 + 0.15×资质 + 0.40×纳气均量/100；十绝体直判特等
        const rq = renqiOf(p), st = E.soulTier(soulOf(p));
        const avg = ascendAvgOf(a);
        const gr = ascendGradeOf(p, avg); const 品级 = gr.品级; const score = gr.分;
        p.zhuan = 6; p.xiao = 0; p.exp = 0; p.expNeed = E.nextExpNeed(6, 0);
        apertureInit(p, 品级);
        a.步 = 4; a.品级 = 品级;
        recalcStats(p);
        const _g = ((APERTURE_DOC.品级 || {})[品级] || {});
        log(p, '🌌【放蛊】本命蛊【' + p.benming + '】投入混元三色气团 → 凡窍已碎、仙窍生成！' + '判定：' + (_g.名 || 品级) + '（评分 ' + score + '，人气 ' + rq + ' / 魂魄档 ' + st + ' / 纳气均量 ' + Math.round(avg) + '）');
        log(p, '仙窍扩张到' + (_g.亩 || '') + '，引动' + (_g.光阴支流 || '光阴支流') + '，时光流速 1:' + (_g.时光流速 || '—') + '；产' + (_g.仙元名 || '青提仙元') + '（原著年产 ' + (_g.原著年产 || '—') + '，本作月结 ' + p.aperture.月产仙元.join('~') + ' 颗/月）。你已踏入 六转·初阶：真元化作青提仙元（上限 ' + p.xianyuanMax + '），六转以下蛊免真元，六转蛊每次耗 1 仙元');
        client.send({ type: 'toast', ms: 6000, msg: '升仙成功！六转·初阶 · ' + (((APERTURE_DOC.品级 || {})[品级] || {}).名 || 品级) });
        savePlayer(p); push(p); break;
      }
      if (op === '师法') {
        if (!need(client, p.ascend && p.ascend.步 === 4 && !p.ascend.师法, '当前没有可选「师法自然」')) break;
        const ch = String(msg.choice || '');
        if (!need(client, ['感悟', '配方', '秘境'].includes(ch), '师法自然三选一：感悟 / 配方 / 秘境')) break;
        p.ascend.师法 = ch; p.ascendChoice = ch;
        if (ch === '感悟') { p.soulBlessDmg = (Number(p.soulBlessDmg) || 0) + 0.05; log(p, '【师法自然·流派感悟】天地合鸣，全蛊伤害永久 +5%'); }
        else if (ch === '配方') {
          const ks = Object.keys(E.REFINE_RECIPES || {}); let got = '';
          for (let k = 0; k < 12 && ks.length; k++) { const r = E.REFINE_RECIPES[ks[randInt(ks.length)]]; if (r && r.输出 && !(p.bag || []).includes(r.输出)) { grantGu(p, r.输出, '师法自然'); got = r.输出; break; } }
          if (!got) { p.stones = (p.stones || 0) + 300; log(p, '【师法自然·失传配方】配方已尽通，改赐元石 300'); } else log(p, '【师法自然·失传配方】悟得失传配方 → 直接获得【' + got + '】×1');
        } else { p.stones = (p.stones || 0) + 200; log(p, '【师法自然·秘境坐标】得秘境坐标一枚：元石 +200（秘境玩法二期接入）'); }
        p.ascend.步 = 5;
        savePlayer(p); push(p); break;
      }
      if (!need(client, false, '未知升仙步骤：' + op)) break;
    }
    /* ===== 新系统·仙窍：进入 / 走动 / 挖矿·立建筑·种灵植·放兽群 / 猎荒兽 ===== */
    case 'aperture_enter': {
      const why = apertureEnter(p);
      if (!need(client, !why, why)) break;
      log(p, '一步踏入仙窍——' + p.aperture.行 + '×' + p.aperture.列 + ' 的体内小世界（本地地图按 seed 生成）');
      savePlayer(p); push(p); break;
    }
    case 'aperture_leave': {
      p.inAperture = false; savePlayer(p); push(p); break;
    }
    case 'aperture_action': {
      if (!need(client, !!p.aperture, '你还没有仙窍')) break;
      const a = p.aperture; const op = String(msg.op || '');
      if (op === 'move') { apertureMove(p, msg.dr, msg.dc); savePlayer(p); push(p); break; }
      if (op === 'mine') {
        if (!need(client, !!p.inAperture, '须先入仙窍')) break;
        const pos = p.aperturePos || a.位置; const key = pos.行 + ',' + pos.列;
        const mineList = apexLayout(a.seed, a.行, a.列).矿;
        if (!need(client, mineList.some(x => x.行 === pos.行 && x.列 === pos.列), '这里不是仙元矿脉（要站到矿脉格上才能挖）')) break;
        if (!need(client, !(a.已挖 || []).includes(key), '这格矿脉已采尽（矿脉每格一次性，不再生）')) break;
        a.已挖 = (a.已挖 || []).concat(key).slice(-400);
        p.xianyuan = Math.min(xyCapOf(p), (p.xianyuan || 0) + 1);
        log(p, '采仙元矿脉：仙元 +1（' + (p.xianyuan || 0) + '/' + xyCapOf(p) + '）');
        savePlayer(p); push(p); break;
      }
      if (op === 'condense') {
        // count = 消耗的本转仙元颗数（默认 1）→ 得 count×ratio 颗仙元石（六转 1 仙元 → 1 石；七转 1 仙元 → 2 石）
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        const grant = n * ratio;
        if (!need(client, (p.xianyuan || 0) >= n, '仙元不足：凝结需 ' + n + ' 颗本转仙元（当前 ' + (p.xianyuan || 0) + '）')) break;
        p.xianyuan -= n; p.xianyuanStone = (p.xianyuanStone || 0) + grant;
        log(p, '仙元凝结：-' + n + ' 仙元 → 仙元石 +' + grant + '（' + (p.zhuan || 6) + ' 转比例 1 颗本转仙元 = ' + ratio + ' 颗仙元石）');
        savePlayer(p); push(p); break;
      }
      if (op === 'absorb') {
        // count = 换回的本转仙元颗数（默认 1）← 耗 count×ratio 颗仙元石（六转 1 石 → 1 仙元；七转 2 石 → 1 仙元）
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        const cost = n * ratio;
        if (!need(client, (p.xianyuanStone || 0) >= cost, '仙元石不足（有 ' + (p.xianyuanStone || 0) + '，吸收 ' + n + ' 颗本转仙元需 ' + cost + ' 颗仙元石）')) break;
        p.xianyuanMax = xyCapOf(p);
        if (!need(client, (p.xianyuan || 0) + n <= p.xianyuanMax, '仙元池放不下：吸收 ' + n + ' 颗需 ' + n + ' 空间（当前 ' + (p.xianyuan || 0) + '/' + p.xianyuanMax + '）')) break;
        p.xianyuanStone -= cost; p.xianyuan = (p.xianyuan || 0) + n;
        log(p, '吸收仙元石：-' + cost + ' 石 → 仙元 +' + n + '（' + (p.zhuan || 6) + ' 转比例 ' + ratio + ' 颗仙元石 = 1 颗本转仙元）');
        savePlayer(p); push(p); break;
      }
      if (op === 'build') {
        if (!need(client, !!p.inAperture, '须先入仙窍')) break;
        const pos = p.aperturePos || a.位置; const 键 = String(msg.键 || '');
        const def = (APERTURE_DOC.建筑 || []).find(b => b.键 === 键);
        if (!need(client, !!def, '没有这种仙窍建筑：' + 键)) break;
        if (!need(client, (p.xianyuan || 0) >= (def.耗仙元 || 0), '仙元不足（需 ' + (def.耗仙元 || 0) + '）')) break;
        const dy = (def.占地 || [1, 1])[0], dx = (def.占地 || [1, 1])[1];
        if (!need(client, pos.行 + dy <= a.行 && pos.列 + dx <= a.列, '此处放不下（越出仙窍边界）')) break;
        const full = (a.建筑 || []).some(b => !(pos.行 + dy <= b.行 || pos.行 >= b.行 + (b.高 || 1) || pos.列 + dx <= b.列 || pos.列 >= b.列 + (b.宽 || 1)));
        if (!need(client, !full, '这里已有建筑占位')) break;
        p.xianyuan -= (def.耗仙元 || 0);
        a.建筑 = (a.建筑 || []).concat([{ 键, 行: pos.行, 列: pos.列, 高: dy, 宽: dx, 日: Math.floor(WORLD.days || 0) }]);
        log(p, '仙窍立【' + def.名 + '】（' + pos.行 + ',' + pos.列 + '），耗仙元 ' + (def.耗仙元 || 0));
        savePlayer(p); push(p); break;
      }
      if (op === 'plant') {
        if (!need(client, !!p.inAperture, '须先入仙窍')) break;
        const 种 = String(msg.灵植 || ''); const 灵 = (APERTURE_DOC.灵植 || []);
        if (!need(client, 灵.includes(种), '仙窍里不能种这种灵植：' + 种)) break;
        if (!need(client, (a.建筑 || []).some(b => b.键 === '灵田'), '须先立一块【灵田】')) break;
        if (!need(client, (p.xianyuan || 0) >= 1, '仙元不足（播种需 1）')) break;
        p.xianyuan -= 1;
        const day = Math.floor(WORLD.days || 0);
        a.灵田 = (a.灵田 || []).concat([{ 种, 播: day, 熟: day + 5, 收: false }]);
        log(p, '仙窍灵田播下【' + 种 + '】，5 游戏日后成熟');
        savePlayer(p); push(p); break;
      }
      if (op === 'gather') {
        const day = Math.floor(WORLD.days || 0); const got = [];
        for (const f of (a.灵田 || [])) if (!f.收 && day >= f.熟) { f.收 = true; p.inventory[f.种] = (p.inventory[f.种] || 0) + 1; got.push(f.种); }
        if (!need(client, got.length > 0, '灵田里没有成熟可收的灵植')) break;
        log(p, '仙窍收灵田：' + got.join('、'));
        savePlayer(p); push(p); break;
      }
      if (op === 'release') {
        const gu = String(msg.蛊 || ''); const pet = (p.pets || {})[gu];
        if (!need(client, !!pet, '没有这只已奴役的兽')) break;
        if (!need(client, (a.建筑 || []).some(b => b.键 === '兽栏'), '须先立【兽栏】才能放养兽群')) break;
        delete p.pets[gu]; if (pet.king) p.beastGroups = Math.max(0, (p.beastGroups || 0) - 1);
        a.兽栏 = (a.兽栏 || []).concat([{ 怪: pet.怪, 蛊: gu, 王: !!pet.king, 日: Math.floor(WORLD.days || 0) }]);
        log(p, '把【' + pet.怪 + '】放入仙窍兽栏放养');
        savePlayer(p); push(p); break;
      }
      if (op === 'hunt') {
        if (!need(client, !!p.inAperture && !p.fight, '须在仙窍内且不在战斗中')) break;
        const hs = ASCEND_DOC.荒兽 || []; if (!need(client, hs.length > 0, '荒兽表为空')) break;
        const h = hs[randInt(hs.length)]; const pr = huangProfile(h);
        const en = decorateEnemy(E.makeEnemy('profile', p.hpMax, pr, 'e1'));
        en.king = false; en.soul = h.魂魄 || 1000000; en.huang = h.名称; en.name = h.名称;
        const fu = buildFightUnits(p, [en]);
        p.fight = { kind: 'huang', tier: 'huang', mobPoint: '仙窍', profile: pr, running: true, huang: h.名称,
          units: fu.units, progress: fu.progress, target: fu.target || 'e1',
          petBind: petBindOf(p), logs: [], beast: null };
        log(p, '仙窍深处撞见荒兽【' + h.名称 + '】——' + (h.特点 || ''));
        savePlayer(p); push(p); break;
      }
      if (!need(client, false, '未知仙窍动作：' + op)) break;
    }
    case 'battle_target': {
      if (!need(client, !!(p.fight && p.fight.units), '当前没有战斗')) break;
      const tid = String(msg.targetId || msg.id || '');
      if (!need(client, p.fight.units.some(u => u.id === tid && !u.me && u.hp > 0),
        '目标不存在或已倒下')) break;
      p.fight.target = tid;
      log(p, '锁定目标：' + (p.fight.units.find(u => u.id === tid) || {}).name);
      push(p); break;
    }
    case 'map_mark': {
      // r13：标点改为「浮层 + 颜色 + ≤5字 + 最多10处」；text 为空 = 删除该格标记（兼容旧客户端）
      const r = Number(msg.r), c = Number(msg.c);
      if (!Number.isInteger(r) || !Number.isInteger(c) ||
          r < 0 || r >= EXPL_ROWS || c < 0 || c >= EXPL_COLS) break;
      if (!Array.isArray(p.marks)) p.marks = [];
      const nextMarks = p.marks.slice();   // 必须换成新数组，差量快照才能感知到 marks 变更
      const rawText = String(msg.text == null ? '' : msg.text).trim();
      const existingIdx = p.marks.findIndex(m => m.r === r && m.c === c);
      if (!rawText) {
        if (existingIdx >= 0) {
          nextMarks.splice(existingIdx, 1);
          p.marks = nextMarks;
          log(p, '移除地图标记 r' + r + 'c' + c);
          savePlayer(p); push(p);
        }
        break;
      }
      const chars = Array.from(rawText);
      if (chars.length > 5) {
        client.send({ type: 'toast', msg: '标点文字最多 5 个字', warn: true, ms: 1800 });
        break;
      }
      const text = chars.join('');
      const color = /^#[0-9a-fA-F]{6}$/.test(String(msg.color || ''))
        ? String(msg.color).toLowerCase() : '#ffffff';
      const kind = E.markKindOf(msg.kind);
      if (existingIdx < 0 && p.marks.length >= 10) {
        client.send({ type: 'toast', msg: '最多标记 10 处点位', warn: true, ms: 1800 });
        break;
      }
      if (existingIdx >= 0) nextMarks.splice(existingIdx, 1);
      nextMarks.push({ r, c, text, color, kind });
      p.marks = nextMarks.slice(-10);
      log(p, '地图标记 r' + r + 'c' + c + '：' + text);
      savePlayer(p); push(p); break;
    }

    // ===== 悬赏 / 功绩商店 =====
    case 'accept_task': {
      syncTask(p);
      if (!need(client, isB(p, 'bounty') && taskList(p).filter(x => !x.多人).length < TASK_CAP,
        '不在悬赏榜或在身任务已满（最多 ' + TASK_CAP + ' 条）')) break;
      const fk = factionKey(p), b = boardFor(p), z = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
      const tid = String(msg.task_id || '');
      // v0.4.1：这里原先有一句「不满足条件就 t = 榜首」的兜底，会把玩家点的那张
      // 悄悄换成榜上第一张（一转号接什么都变成「渡口守夜」正是它）。现在改为：
      //   · 带 task_id：必须命中本次榜，命不中就明确报错，绝不替换；
      //   · 不带 task_id（旧客户端）：才按榜首接取，并留日志；
      //   · 第二辑委托事件刷在玩家当前寨、也回当前寨交，所以允许跨寨接；
      //     第一辑仍要求「本寨发榜 / 三寨联署」。
      const joint = !!(TASK2_BY_ID[tid] && TASK2_BY_ID[tid].联署);
      const firstT = b.items[0] ? TASK_BY_ID[b.items[0].id] : null;
      let t = tid ? TASK_BY_ID[tid] : firstT;
      if (!tid) {
        if (t) log(p, '旧客户端未带 task_id，按榜首接取：' + t.委托名);
      } else if (!t || !b.items.some(x => x.id === tid)) {
        client.send({ type: 'toast', msg: '这张委托不在你的榜上，刷新后再揭', warn: true, ms: 2200 });
        log(p, '接取失败：' + tid + ' 不在本榜（榜单可能已刷新）');
        break;
      } else if (!TASK2_BY_ID[tid] && t.发榜寨 && t.发榜寨 !== fk && !joint) {
        client.send({ type: 'toast', msg: '「' + t.发榜寨 + '」的委托不在本寨榜上', warn: true, ms: 2200 });
        log(p, '接取失败：' + t.委托名 + ' 发榜寨为 ' + t.发榜寨 + '，与当前寨 ' + fk + ' 不符');
        break;
      }
      if (!need(client, !!t, '榜上没有这张委托')) break;
      const bi = b.items.find(x => x.id === t.id) || {};
      // v0.1.8：只接「与玩家当前转数相等」的榜单任务（boardFor 已按 z 过滤，这里再兜一道）
      if (!need(client, !bi.转数档 || Number(bi.转数档) === z, '该委托不是你当前转数的榜单')) break;
      // 阶段2p：守夜 / 守护 / 巡查 / 采集统一合理化为「刷一个战斗事件」，不做夜晚判定
      // v0.3：25% 概率把事件刷到寨门外最近的怪点，让悬赏把玩家推到大世界
      const _out = rng() < 0.25 ? outdoorSpot(p) : null;
      const spot = _out || E.taskEventSpot(fk, t.偏好格, [{ r: p.mapR, c: p.mapC }],
        E.hashStr(p.accountId + '|' + t.id));
      if (!need(client, !!spot, '寨内暂无可用空地')) break;
      const _nt = {
        id: t.id, name: t.委托名, remain: CFG.TASK_DAYS, faction: fk, done: false,
        完成文本: t.完成文本,
        辑: t.辑 || '第一辑', 难度档: t.难度档 || null, 转数档: t.转数档 || null,
        联署: !!joint || !!t.联署,
        // 3l：第二辑奖励随任务存档，提交时按数值发；第一辑仍走 CFG.TASK_STONE
        reward: (t.奖励元石 != null) ? {
          元石: t.奖励元石, 材料: t.奖励材料 || [],
          配方: bi.奖励配方 || t.奖励配方 || null
        } : null,
        提交物: (t.目标明细 ? (t.目标明细.mat || []).concat(t.目标明细.gu || []) : (t.提交物 || [])),
        event: { r: spot.r, c: spot.c, tile: spot.tile, 委托名: t.委托名,
          战斗怪: t.战斗怪, done: false }
      };
      taskList(p).push(_nt); syncTask(p);
      log(p, '接取悬赏【' + t.委托名 + '】· 发榜寨 ' + fk + '，' + CFG.TASK_DAYS + ' 游戏天；在身 ' +
        taskList(p).length + '/' + TASK_CAP + '；' + TASK_BOARD_TEXT.board_accept);
      log(p, (spot.outdoor ? '委托事件已刷在寨外怪点' : '委托事件已刷在寨内空地') +
        ' r' + spot.r + 'c' + spot.c + '（' + spot.tile +
        '）：走过去触发一场战斗，打赢就算完成，回来交差' +
        (spot.outdoor ? '（寨外需先出寨门）' : ''));
      if (t.辑 === '第二辑') {
        log(p, '委托【' + t.委托名 + '】· ' + (t.难度档 || '') + ' ' + z + ' 转榜 · 奖励 元石 ' +
          t.奖励元石 + (_nt.提交物.length ? ' · 提交物 ' + _nt.提交物.map(x => x.名称 + '×' + x.数量).join('、') : ''));
        if (t.难度档 === 'D4') log(p, TASK_BOARD_TEXT.board_2nd_high_turn);
        if (_nt.联署) log(p, TASK_BOARD_TEXT.board_2nd_joint);
      }
      push(p); break;
    }
    // ===== v0.4：多人悬赏榜（全服共享，先完成者得奖，其余自动失败）=====
    case 'shared_board': {
      client.send(sharedPayload(p)); break;
    }
    case 'accept_shared': {
      if (!need(client, isB(p, 'bounty'), '不在悬赏榜')) break;
      syncTask(p);
      const z = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
      const b = sharedBoard(z);
      const idx = Number(msg.slot);
      const s = b.slots[idx];
      if (!need(client, !!s, '这张委托不在榜上')) break;
      if (!need(client, s.state === 'open', '这条多人委托已经被抢下了')) break;
      const mine = taskList(p).filter(x => x.多人);
      if (!need(client, mine.length < SHARED_CAP, '在身多人委托已满（最多 ' + SHARED_CAP + ' 条）')) break;
      if (!need(client, !mine.some(x => Number(x.slot) === idx && String(x.key || '') === b.key),
        '这条你已经在身')) break;
      const _st = TASK_BY_ID[s.id];
      if (!need(client, !!_st, '委托数据缺失')) break;
      const fk2 = currentFaction(p) || p.village;
      const spot2 = E.taskEventSpot(fk2, _st.偏好格, [{ r: p.mapR, c: p.mapC }],
        E.hashStr(p.accountId + '|S' + b.key + '|' + s.id));
      if (!need(client, !!spot2, '寨内暂无可用空地')) break;
      const nt2 = {
        id: _st.id, slot: idx, key: b.key, 多人: true, name: _st.委托名,
        remain: CFG.TASK_DAYS, faction: fk2, done: false, 完成文本: _st.完成文本,
        辑: '第二辑', 难度档: _st.难度档 || null, 转数档: z, 联署: false,
        reward: { 元石: Math.round((Number(_st.奖励元石) || 0) * SHARED_MUL),
                  材料: _st.奖励材料 || [], 配方: null },
        提交物: Array.isArray(_st.提交物) ? _st.提交物.slice() : [],
        event: { r: spot2.r, c: spot2.c, tile: spot2.tile, 委托名: _st.委托名,
                 战斗怪: _st.战斗怪, done: false }
      };
      taskList(p).push(nt2); syncTask(p);
      if (s.takers.indexOf(p.accountId) < 0) s.takers.push(p.accountId);
      persistWorld();
      log(p, '接下多人悬赏【' + _st.委托名 + '】· ' + (_st.难度档 || '') +
        (s.极难 ? ' · 极难' : '') + ' · ' + CFG.TASK_DAYS + ' 游戏天（抢单：谁先提交谁拿奖）');
      log(p, (spot2.outdoor ? '委托事件已刷在寨外怪点' : '委托事件已刷在寨内空地') +
        ' r' + spot2.r + 'c' + spot2.c + '（' + spot2.tile + '）：打赢即算完成，回榜提交');
      client.send(sharedPayload(p));
      push(p); break;
    }
    // ===== v0.4.4：养蛊 · 喂食（食物 = 现有材料，按六维匹配判定） =====
    case 'gu_feed': {
      if (!need(client, !p.dead, '已经死了，喂不了')) break;
      const r = feedGu(p, msg.gu, msg.mat);
      if (!need(client, r.ok, r.msg)) break;
      savePlayer(p); push(p); break;
    }
    // ===== 阶段2r：施工单新意图 =====
    case 'gu_refine': {   // 阶段3a：手动炼化一只未炼化蛊，一游戏日
      const name = String(msg.name || '');
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能炼化')) break;
      if (!need(client, !p.guRefine, '已有蛊在炼化中')) break;
      const bagIdx = (p.bag || []).indexOf(name);
      if (!need(client, bagIdx >= 0, '背包里没有这只未炼化蛊')) break;
      // 已炼化的同名蛊可直接使用；这里只允许炼化尚未炼化的那一只
      p.bag.splice(bagIdx, 1);
      // v0.3：一转阶段炼化即时（时间已放慢 4 倍，别再让新手干等）；二转起 1 游戏天
      const days = (p.zhuan || 1) <= 1 ? 0 : (E.U2.REFINE_DAYS || 1);
      p.guRefine = { name, fromDays: WORLD.days, untilDays: WORLD.days + days };
      ch1Of(p).refineTry = true;
      log(p, '开始炼化【' + name + '】· 需 ' + days + ' 游戏天' + (days ? '；炼化期间不能进行任何操作' : '（一转即时炼化）'));
      push(p); break;
    }
    case 'gu_claim': {   // A13：把背包里待收入的蛊放进空窍
      if (!need(client, (p.refinedGu || []).includes(String(msg.name || '')), '这只蛊尚未炼化')) break;
      const n = String(msg.name || '');
      if (!need(client, (p.guStock || {})[n] > 0, '背包里没有这只蛊')) break;
      if (!need(client, p.bag.length < E.qiaoSlots(p.zhuan, p.xiao), '空窍槽位已满')) break;
      p.guStock[n]--; if (!p.guStock[n]) delete p.guStock[n];
      p.bag.push(n);
      log(p, '把【' + n + '】从背包收入空窍');
      push(p); break;
    }
    case 'friend_add': {   // 阶段3b：发送请求，对方同意后才互为好友
      const to = String(msg.to || ''), q = playerOf(to);
      if (!need(client, to !== p.accountId && q, '对方不存在')) break;
      p.friends = p.friends || [];
      if (p.friends.includes(to)) { client.send({ type: 'toast', msg: '已经是好友了' }); break; }
      q.friendRequests = q.friendRequests || [];
      if (!q.friendRequests.some(x => x.from === p.accountId))
        q.friendRequests.push({ from: p.accountId, from_nick: p.nick, days: WORLD.days });
      savePlayer(q);
      const oc = online.get(to);
      if (oc) oc.send({ type: 'friend_request', from: p.accountId, from_nick: p.nick });
      client.send({ type: 'toast', msg: '好友请求已发送，等待对方同意' });
      log(p, '向 ' + q.nick + ' 发送好友请求');
      push(p); break;
    }
    case 'friend_accept': {   // 同意 → 双方互为好友
      const from = String(msg.from || ''), q = playerOf(from);
      if (!need(client, q && from !== p.accountId, '请求不存在')) break;
      p.friendRequests = (p.friendRequests || []).filter(x => x.from !== from);
      p.friends = p.friends || []; q.friends = q.friends || [];
      if (!p.friends.includes(from)) p.friends.push(from);
      if (!q.friends.includes(p.accountId)) q.friends.push(p.accountId);
      savePlayer(q); push(q);
      const oc = online.get(from);
      if (oc) oc.send({ type: 'friend_result', ok: true, msg: p.nick + ' 同意了你的好友请求' });
      client.send({ type: 'toast', msg: '已与 ' + q.nick + ' 互为好友' });
      log(p, '同意了 ' + q.nick + ' 的好友请求');
      push(p); break;
    }
    case 'friend_reject': {
      const from = String(msg.from || ''), q = playerOf(from);
      p.friendRequests = (p.friendRequests || []).filter(x => x.from !== from);
      const oc = online.get(from);
      if (oc) oc.send({ type: 'friend_result', ok: false, msg: p.nick + ' 婉拒了你的好友请求' });
      client.send({ type: 'toast', msg: '已拒绝好友请求' });
      if (q) log(p, '婉拒了 ' + q.nick + ' 的好友请求');
      push(p); break;
    }
    case 'world_chat': {   // 阶段3b：大世界频道（服务端权威广播 + 留历史）
      const text = String(msg.text == null ? '' : msg.text).trim().slice(0, 120);
      if (!need(client, text, '消息不能为空')) break;
      /* v0.5.33 纸鹤蛊：世界频道每人免费 50 条，之后每发一条耗一只纸鹤蛊 */
      if (p.freeChat == null) p.freeChat = 50;
      if (Number(p.freeChat) > 0) {
        p.freeChat = Number(p.freeChat) - 1;
      } else {
        const _yh = (p.bag || []).filter(x => x === '纸鹤蛊').length;
        if (!need(client, _yh > 0, '世界频道免费发言 50 条已用完，需要消耗一只【纸鹤蛊】才能继续发言')) break;
        let _l = 1;
        p.bag = (p.bag || []).filter(n => { if (n === '纸鹤蛊' && _l > 0) { _l--; return false; } return true; });
        log(p, '世界频道发言消耗一只【纸鹤蛊】');
      }
      const item = { from: p.accountId, nick: p.nick, text, days: WORLD.days };
      WORLD.worldChat = (WORLD.worldChat || []).concat(item).slice(-120);
      persistWorld();
      for (const [id, c] of online) c.send(Object.assign({ type: 'world_chat' }, item));
      log(p, '世界频道：' + text);
      push(p); break;
    }
    case 'chat': {   // 3h：好友私聊不限距离；陌生人私聊需同格
      const to = String(msg.to || '');
      const q = playerOf(to);
      if (!need(client, q, '对方不存在')) break;
      const text = String(msg.text == null ? '' : msg.text).trim().slice(0, 120);
      if (!need(client, text, '消息不能为空')) break;
      const isFriend = (p.friends || []).includes(to);
      const near = q.mapR === p.mapR && q.mapC === p.mapC;
      if (!need(client, isFriend || near,
        '陌生人私聊需与对方在同一地块；加好友后不限距离')) break;
      const c = online.get(to);
      if (c) c.send({ type: 'chat', from: p.accountId, from_nick: p.nick, text, days: WORLD.days });
      else {
        q.chatInbox = (q.chatInbox || []).concat({ from: p.accountId, from_nick: p.nick,
          text, days: WORLD.days }).slice(-50);
        savePlayer(q);
      }
      // 3m：私聊内容只进聊天面板「私聊」页 / 离线留言，不再混进系统日志
      store.audit(p.accountId, 'chat', { to }, 'ok');
      push(p); break;
    }
    case 'chat_read': {
      p.chatInbox = []; push(p); break;
    }
    case 'travel_mark': {   // B31 直达：已探索 / 已标记目的地，不推进途经格
      const r = Number(msg.r), c = Number(msg.c);
      if (!need(client, adventureOfP(p).canDirect, '空窍里没有直达类冒险蛊')) break;
      if (!need(client, E.passableWorld(r, c, false), '目的地不可通行')) break;
      const marked = (p.marks || []).some(m => m.r === r && m.c === c);
      if (!need(client, marked || isExplored(p, r, c), '目的地需已探索或已标记')) break;
      p.mapR = r; p.mapC = c; p.pathQueue = []; p.moving = false;
      exploreAround(p, r, c);
      log(p, '冒险层直达 → r' + r + 'c' + c + '（' + E.tileWorld(r, c) + '）· 不推进途经格');
      push(p); break;
    }
    case 'submit_task': {
      // P3：必须回发榜寨的悬赏榜手动提交才发奖
      syncTask(p);
      let tsk = null;
      if (msg.task_slot != null)
        tsk = taskList(p).find(x => Number(x.slot) === Number(msg.task_slot) && x.done &&
          (!msg.task_id || String(x.id) === String(msg.task_id))) || null;
      if (!tsk) tsk = pickTask(p, msg.task_id ? String(msg.task_id) : null, true);
      if (!need(client, !!tsk, '没有已完成可提交的悬赏')) break;
      if (!need(client, isB(p, 'bounty'), '需站在悬赏榜才能提交')) break;
      // v0.4：多人榜走「先提交者得奖」的独立结算，不校验发榜寨
      if (tsk.多人) {
        if (!need(client, !!(tsk.done), '这场多人委托还没打赢')) break;
        // v0.4：多人委托同样校验提交物（材料看背包 / 蛊须已炼化），免得「打赢就白拿」
        const mreq = tsk.提交物 || [], mlack = [];
        for (const x of mreq) {
          if (x.需已炼化) {
            const have = ((p.guStock || {})[x.名称] || 0) +
              (p.bag || []).filter(n => n === x.名称).length;
            const refined = (p.refinedGu || []).includes(x.名称);
            if (have < x.数量 || !refined)
              mlack.push(x.名称 + '×' + x.数量 + (refined ? '（数量不足）' : '（未炼化不收）'));
          } else {
            const have = (p.inventory || {})[x.名称] || 0;
            if (have < x.数量) mlack.push(x.名称 + '×' + x.数量 + '（还差 ' + (x.数量 - have) + '）');
          }
        }
        if (mlack.length) {
          client.send({ type: 'toast', msg: '提交物不齐：' + mlack.join('、'), warn: true, ms: 2600 });
          log(p, '多人委托【' + tsk.name + '】提交物不齐，还不能抢交：' + mlack.join('、'));
          break;
        }
        sharedSettle(p, tsk);
        client.send(sharedPayload(p));
        break;
      }
      const f = tsk.faction, cur = currentFaction(p);
      // 3l：三寨联署（T5-06）按设计稿 Q-C 当前口径「任一联署寨均收」
      const jointOk = tsk.联署 && ['古月寨', '熊家寨', '白家寨'].includes(cur);
      if (!jointOk && cur !== f) {
        client.send({ type: 'toast', msg: '必须回发榜寨（' + f + '）提交', warn: true, ms: 2200 });
        log(p, TASK_BOARD_TEXT.board_wrong_clan + '（' + f + ' 领的，去 ' + f +
          ' 交；这儿是 ' + (cur || '野外') + '）');
      }
      if (!need(client, jointOk || cur === f, '必须回发榜寨（' + f + '）提交')) break;
      // 3l：提交物校验（材料按 inventory；蛊须已炼化，沿用 3b 口径）
      const req = tsk.提交物 || [];
      const lack = [];
      for (const x of req) {
        if (x.需已炼化) {
          const have = ((p.guStock || {})[x.名称] || 0) +
            (p.bag || []).filter(n => n === x.名称).length;
          const refined = (p.refinedGu || []).includes(x.名称);
          if (have < x.数量 || !refined)
            lack.push(x.名称 + '×' + x.数量 + (refined ? '（数量不足）' : '（未炼化不收）'));
        } else {
          const have = (p.inventory || {})[x.名称] || 0;
          if (have < x.数量) lack.push(x.名称 + '×' + x.数量 + '（还差 ' + (x.数量 - have) + '）');
        }
      }
      if (lack.length) {
        log(p, TASK_BOARD_TEXT.board_2nd_fail_keep + ' 还差：' + lack.join('、'));
        client.send({ type: 'toast', msg: '提交物不齐：' + lack.join('、'), warn: true, ms: 2600 });
        break;
      }
      // 扣提交物
      for (const x of req) {
        if (x.需已炼化) {
          let left = x.数量;
          const st = (p.guStock || {})[x.名称] || 0, take = Math.min(st, left);
          if (take) { p.guStock[x.名称] = st - take; if (!p.guStock[x.名称]) delete p.guStock[x.名称]; left -= take; }
          for (let i = 0; i < left; i++) {
            const k = (p.bag || []).indexOf(x.名称);
            if (k >= 0) p.bag.splice(k, 1);
          }
        } else {
          p.inventory[x.名称] = (p.inventory[x.名称] || 0) - x.数量;
          if (p.inventory[x.名称] <= 0) delete p.inventory[x.名称];
        }
      }
      if (req.some(x => !x.需已炼化)) log(p, TASK_BOARD_TEXT.board_2nd_mat_submit);
      if (req.some(x => x.需已炼化)) log(p, TASK_BOARD_TEXT.board_2nd_gu_submit);
      // 发奖：第二辑按任务数值；第一辑保持旧口径
      const rw = tsk.reward;
      const stones = rw ? Number(rw.元石 || 0) : CFG.TASK_STONE;
      p.stones += stones;
      p.merit[f] = (p.merit[f] || 0) + CFG.TASK_MERIT;
      log(p, '提交悬赏【' + tsk.name + '】：+' + stones + ' 元石、+' + CFG.TASK_MERIT + ' ' + f + ' 功绩');
      if (rw && (rw.材料 || []).length) {
        for (const x of rw.材料) p.inventory[x.名称] = (p.inventory[x.名称] || 0) + Number(x.数量 || 0);
        log(p, '奖励材料：' + rw.材料.map(x => x.名称 + '×' + x.数量).join('、'));
      }
      // 配方只解锁登记，不直接发产物蛊（产物仍走 未炼化 → 1 游戏日炼化 → 空窍）
      if (rw && rw.配方) {
        p.unlockedRecipes = p.unlockedRecipes || [];
        if (!p.unlockedRecipes.includes(rw.配方)) p.unlockedRecipes.push(rw.配方);
        log(p, '解锁合炼配方【' + rw.配方 + '】· ' + TASK_BOARD_TEXT.board_2nd_recipe);
      }
      log(p, TASK_BOARD_TEXT.board_submit);
      if (tsk.完成文本) log(p, '【' + tsk.name + '】' + tsk.完成文本);
      const _si = taskList(p).indexOf(tsk); if (_si >= 0) taskList(p).splice(_si, 1);
      syncTask(p); savePlayer(p); push(p); break;
    }
    case 'redeem_merit': {
      if (!need(client, isB(p, 'bounty'), '不在悬赏榜')) break;
      const fk = factionKey(p);   // P1：可用其他寨的功绩商店，功绩仍按各寨独立
      const i = Number(msg.index), it = (WORLD.shops[fk] || [])[i];
      if (!need(client, it && !it.售罄, '该条目已兑或不存在')) break;
      const price = E.meritPriceOfGu(it.转数);
      if (!need(client, (p.merit[fk] || 0) >= price, fk + ' 功绩不足（需 ' + price + '）')) break;
      p.merit[fk] = (p.merit[fk] || 0) - price; it.售罄 = true;
      grantGu(p, it.名称, '兑换');   // A13/B17：外来蛊先炼化，空窍满放背包
      WORLD.shops[fk][i] = it; persistWorld();
      log(p, '功绩兑换【' + it.名称 + '】−' + price + ' 本寨功绩');
      savePlayer(p); pushAll(); break;   // 商店是 world scope，广播给全服
    }

    // ===== 图鉴：蛊虫 / 材料 / 机制，全部由服务端筛选排序后下发 =====
    // ===== 阶段2t：合炼（配方核验 → 扣投入 → 按游戏日到期结算） =====
    case 'refine_start': {
      const id = String(msg.id || '');
      const gu = {};
      (p.bag || []).forEach(n => { gu[n] = (gu[n] || 0) + 1; });
      // 2u：损伤期蛊不可继续合炼（同源 engine.refineCheck 判定）
      const mats = Object.assign({}, p.inventory || {});
      const adv = adventureOfP(p);
      const chk = E.refineCheck({ gu, mats, stones: p.stones, zhenyuan: p.zhenyuan,
        zhuan: p.zhuan, refineBonus: adv.refineBonus + soulRefineBonus(p),
        damagedGu: p.damagedGu, worldDays: WORLD.days }, id);
      if (!need(client, chk.ok, chk.reason)) break;
      // 阶段3a：未炼化的蛊不能参与合炼
      const r0 = chk.recipe;
      const unr = (r0.输入 || []).find(x => !(p.refinedGu || []).includes(x.n));
      if (!need(client, !unr, '【' + (unr ? unr.n : '') + '】尚未炼化，不能参与合炼')) break;
      // 扣蛊（从空窍袋里按数量移除）/ 扣材料 / 扣元石与真元
      const r = chk.recipe;
      /* v0.5.59：本命蛊投料 —— 普通副本先抵；普通不够、必须动用本命蛊时记为本命投入：
         成功率 +10 个百分点；成功则炼入产物（本命蛊位空出），失败本命蛊完好归还（不损不伤） */
      const _bm = p.benming || null;
      let _bmUsed = null;
      if (_bm && (r.输入 || []).some(x => x.n === _bm)) {
        const _needQ = (r.输入 || []).filter(x => x.n === _bm).reduce((a, x) => a + (Number(x.q) || 1), 0);
        const _ownAll = (p.bag || []).filter(n => n === _bm).length + (p.equipped || []).filter(n => n === _bm).length +
          Number((p.guStock || {})[_bm] || 0) + Number((p.inventory || {})[_bm] || 0);
        if (_ownAll >= 1 && (_ownAll - 1) < _needQ) _bmUsed = _bm;
      }
      const _rate = Math.min(1, Number(chk.rate || 0) + (_bmUsed ? 0.10 : 0));
      for (const x of (r.输入 || [])) {
        let left = x.q;
        p.bag = (p.bag || []).filter(n => {
          if (n === x.n && left > 0) { left--; return false; }
          return true;
        });
      }
      for (const m of (r.材料 || [])) p.inventory[m] = Math.max(0, (p.inventory[m] || 0) - 1);
      p.stones -= chk.costStone;
      p.zhenyuan = Math.max(0, p.zhenyuan - chk.costZy);
      if (_bmUsed && p.benming === _bmUsed) p.benming = null;   // 本命蛊已入炉（失败由 settleRefineJobs 原样归还并复名）
      p.refineJobs = p.refineJobs || [];
      const inputs = [];
      for (const x of (r.输入 || [])) for (let i = 0; i < (x.q || 1); i++) inputs.push(x.n);
      p.refineJobs.push({ id, 名称: r.配方名, 输出: r.输出, 率: _rate,
        变异率: adv.mutateBonus || 0, 变异品质: adv.mutateQuality || 0,
        失败: r.失败, 投入蛊: inputs, 本命投入: !!_bmUsed, 本命名称: _bmUsed,
        untilDays: WORLD.days + (chk.days || 1) });
      ch1Of(p).craftTry = true;
      log(p, '开始合炼【' + r.配方名 + '】· 成功率 ' + Math.round(_rate * 100) +
        '%（含炼蛊加成' + (_bmUsed ? '；含本命蛊【' + _bmUsed + '】+10%，失败不损失' : '') + '）· 需 ' + (chk.days || 1) + ' 游戏天');
      push(p);
      break;
    }

    case 'codex_query': {
      const kind = E.CFG.CODEX_KINDS.includes(msg.kind) ? msg.kind : (msg.kind === '机制' ? '机制' : '蛊虫');
      const cols = CFG.CODEX_COLUMNS;
      if (kind === '材料') {
        const cats = (Array.isArray(msg.cats) ? msg.cats : []).map(String);
        const q = String(msg.q || '');
        const list = E.materialFilter(MAT_LIST, cats, q);
        client.send({ type: 'codex', kind, columns: cols, total: MAT_LIST.length,
          count: list.length, cats: E.materialCats(MAT_LIST), 新增材料: NEW_MAT,
          items: list.map(x => ({ 名称: x.名称, 分类: x.分类, 出现次数: x.出现次数,
            求证: x.求证, 仙材: !!x.仙材, 作用说明: x.作用说明,
            获取方式: (E.MAT_SOURCES && E.MAT_SOURCES[x.名称]) || '未知' })) });
        break;
      }
      if (kind === '机制') {
        client.send({ type: 'codex', kind, columns: cols, total: 0, count: 0,
          mech: MECH ? Object.assign({}, MECH, MECH_LAND) : MECH_LAND });
        break;
      }
      const zs = (Array.isArray(msg.zhuan) ? msg.zhuan : []).map(Number).filter(n => [1, 2, 3, 4, 5, 6, 7, 8].includes(n));
      const ss = (Array.isArray(msg.schools) ? msg.schools : []).map(String);
      // 阶段2t / q2：暂按新表来 —— 图鉴主列表统一用修订收录索引（640 条），
      // 旧 275 / 318 保留为历史数据源与富字段来源，不再作为展示口径
      const pool = REV_CODEX;
      // 3k：蛊虫栏检索（名称 / 流派 / 机制陈述 / 形态考据），材料栏沿用 materialFilter
      const q = String(msg.q || '').trim().toLowerCase();
      let list = E.codexFilter(pool, zs, ss).filter(g =>
        !q || (String(g.名称 || '') + ' ' + String(g.流派 || '') + ' ' +
               String(g.机制陈述 || '') + ' ' + String(g.外观描述 || '') + ' ' +
               [].concat(g.形态考据 || []).join(' '))
               .toLowerCase().indexOf(q) >= 0);
      // 名称命中排前面（稳定排序，同组内仍按原转数顺序）
      if (q) list.sort((a, b) =>
        (String(b.名称 || '').toLowerCase().indexOf(q) >= 0 ? 1 : 0) -
        (String(a.名称 || '').toLowerCase().indexOf(q) >= 0 ? 1 : 0));
      client.send({ type: 'codex', kind, columns: cols, total: pool.length,
        count: list.length, schools: E.codexSchools(pool),
        items: list.map(g => ({ 名称: g.名称, 转数: g.转数, 流派: g.流派 || null,
          转数范围: g.转数范围 || null, 系列: g.系列 || null,
          // v0.5.30：真元与实际次数（标准见《设定_蛊虫数值与图鉴标准.md》）
          真元: (g.真元 != null ? g.真元 : null),
          真元说明: g.真元说明 || null,
          转数原文: g.转数范围
            ? ((g.转数原文 || (g.转数 + '转')) + '（本系列 ' + g.转数范围 + ' 转）')
            : (g.转数原文 || null), 仙蛊: !!g.仙蛊, 不可获得: !!g.不可获得,
          外观描述: g.外观描述 || '',
          描述: g.机制陈述 || '作用原文未给出 · 待校订',   // 阶段2g：已按战斗表效果原文补全
          已获得: p.codexSeen.includes(g.名称),
          机制来源: g.机制来源 || '',
          形态考据: (g.外观描述 ? [g.外观描述] : [])
            .concat((g.形态考据 || []).filter(t => String(t).trim() !== String(g.机制陈述 || '').trim())),
          机制分句: g.机制分句 || [], 冒险层: g.冒险层 || [],
          修订状态: REV_IDX[g.名称] || null })) });
      break;
    }

    // ===== 家主阁：最小机制钩子，每游戏月一次族俸（纯判定走引擎） =====
    case 'clan_stipend': {
      if (!need(client, p.phase === 'world' && !p.dead, '当前不能领取族俸')) break;
      if (!need(client, isB(p, 'clan'), '不在家主阁')) break;
      if (!need(client, currentFaction(p) === p.village, '族俸只有本寨玩家才能领取')) break;
      const r = E.clanStipend({ clanKey: p.clanKey || '' }, WORLD.days);
      if (!r.ok) { client.send({ type: 'toast', msg: r.reason + '：每游戏月仅一次', warn: true }); break; }
      p.clanKey = r.key; p.stones += r.stone;
      p.merit[p.village] = (p.merit[p.village] || 0) + r.merit;
      log(p, '家主阁：领取族俸 +' + r.stone + ' 元石 / +' + r.merit + ' ' + p.village + ' 功绩（最小钩子）');
      client.send({ type: 'toast', msg: '族俸已领：+' + r.stone + ' 元石 / +' + r.merit + ' 功绩' });
      break;
    }

    // ===== 自由交易 v2：左右双面板 / 背包放入 / 各自锁定 / 双方锁定成交 =====
    case 'trade_offer': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能交易')) break;
      const to = String(msg.to || '');
      const q = playerOf(to);
      if (!need(client, q && online.has(to), '对方不在线')) break;
      if (!need(client, q.mapR === p.mapR && q.mapC === p.mapC, '对方不在同一格')) break;
      const give = msg.give || { stones: 0, items: {} }, want = msg.want || { stones: 0, items: {} };
      if (!need(client, (give.stones || 0) >= 0 && (want.stones || 0) >= 0, '元石数量非法')) break;
      const probA = tradeProblem(p, give), probB = tradeProblem(q, want);
      if (!need(client, !probA, probA || '')) break;
      if (!need(client, !probB, probB || '')) break;
      const tid = 'T' + crypto.randomBytes(6).toString('hex');
      const payload = {
        a: { give, locked: false }, b: { give: want, locked: false },
        a_nick: p.nick, b_nick: q.nick
      };
      store.tradeNew(tid, p.accountId, to, payload);
      const t = { from_id: p.accountId, to_id: to, payload, state: 'pending' };
      tradeBroadcast(tid, t);
      log(p, '向 ' + q.nick + ' 发起交易 ' + tid + '（等待双方锁定）');
      push(p); break;
    }
    // 未锁定时，从背包把自己这一侧的交易物改好（点「背包」放入物品）
    case 'trade_update': {
      const tid = String(msg.trade_id || ''), t = store.tradeGet(tid);
      if (!need(client, t && t.state === 'pending' &&
        (t.from_id === p.accountId || t.to_id === p.accountId), '交易单无效')) break;
      const side = t.from_id === p.accountId ? 'a' : 'b';
      if (!need(client, !t.payload[side].locked, '已锁定，不能再改交易物')) break;
      const give = msg.give || { stones: 0, items: {} };
      if (!need(client, (give.stones || 0) >= 0, '元石数量非法')) break;
      const probU = tradeProblem(p, give);
      if (!need(client, !probU, probU || '')) break;
      t.payload[side].give = give;
      store.tradeSave(tid, t.payload);
      tradeBroadcast(tid, t); break;
    }
    // Q94：锁定后再次点击同一个按钮 = 取消锁定，取消后可继续改交易物
    case 'trade_lock': {
      const tid = String(msg.trade_id || ''), t = store.tradeGet(tid);
      if (!need(client, t && t.state === 'pending' &&
        (t.from_id === p.accountId || t.to_id === p.accountId), '交易单无效')) break;
      const side = t.from_id === p.accountId ? 'a' : 'b';
      t.payload[side].locked = !t.payload[side].locked;
      store.tradeSave(tid, t.payload);
      if (t.payload.a.locked && t.payload.b.locked) tradeSettle(tid, t, client);
      else tradeBroadcast(tid, t);
      break;
    }
    case 'trade_cancel': {
      const tid = String(msg.trade_id || ''), t = store.tradeGet(tid);
      if (!need(client, t && t.state === 'pending' &&
        (t.from_id === p.accountId || t.to_id === p.accountId), '交易单无效')) break;
      store.tradeState(tid, 'cancelled');
      for (const id of [t.from_id, t.to_id]) {
        const c = online.get(id);
        if (c) c.send({ type: 'trade_done', ok: false, msg: '交易已取消' });
      }
      break;
    }
    // 兼容旧客户端：accept=true 视为双方直接锁定成交，accept=false 取消
    case 'trade_confirm': {
      const tid = String(msg.trade_id || ''), t = store.tradeGet(tid);
      if (!need(client, t && t.to_id === p.accountId && t.state === 'pending', '交易单无效')) break;
      if (!msg.accept) {
        store.tradeState(tid, 'declined');
        for (const id of [t.from_id, t.to_id]) {
          const c = online.get(id); if (c) c.send({ type: 'trade_done', ok: false, msg: '对方拒绝了交易' });
        }
        break;
      }
      t.payload.a.locked = true; t.payload.b.locked = true;
      store.tradeSave(tid, t.payload);
      tradeSettle(tid, t, client); break;
    }

    // ===== 第十三轮：手动进阶（不论大小阶，一次点一阶） =====
    case 'level_up': {
      if (!need(client, p.phase === 'world' && !p.dead, '当前不能进阶')) break;
      // v0.2.2：主线封顶 —— 五转巅峰之后不再涨转数
      if (!need(client, !isAtRealmCap(p), '已至 ' + MAX_REALM_CN + '（此界顶点），无法再进阶')) break;
      if (!need(client, E.canLevel(p), '经验未满，需手动进阶')) break;
      const n = E.applyLevel(p);
      // 双保险：未升仙不越过五转；已升仙封顶六转·巅峰
      const _capZ = (p.zhuan >= 6) ? 6 : MAX_ZHUAN;
      if (n.zhuan > _capZ) { n.zhuan = _capZ; n.xiao = MAX_XIAO; n.big = true; }
      p.zhuan = n.zhuan; p.xiao = n.xiao; p.exp = n.exp; p.expNeed = n.expNeed;
      recalcStats(p);
      if (n.big && p.zhuan > 1) {
        // 主线奖励：破境到 N 转 → 一个「N 转礼盒」（任选一只 N 转可用蛊）
        const box = rankGiftItem(p.zhuan);
        p.bag = p.bag || []; p.bag.push(box);
        log(p, '手动破境！晋升 ' + E.realmName(p.zhuan, p.xiao)
          + '，获得【' + box + '】×1（背包开启，任选一只' + RANK_CN[p.zhuan] + '转可用蛊）');
        client.send({ type: 'toast', ms: 5600,
          msg: '晋升 ' + E.realmName(p.zhuan, p.xiao) + ' · 获得【' + box + '】——背包里开启，可任选一只'
            + RANK_CN[p.zhuan] + '转可用蛊' });
      } else {
        log(p, '手动进阶 · 升小境界：' + E.realmName(p.zhuan, p.xiao));
      }
      if (isAtRealmCap(p)) log(p, (p.zhuan >= 6) ? '已抵达 六转·巅峰（六转封顶）' : '已抵达 ' + MAX_REALM_CN + '：此界顶点，转数不再提升（可走升仙）');
      savePlayer(p); push(p); break;
    }
    // ===== 第十三轮：空窍装备（只有这里的蛊虫才在战斗生效） =====
    case 'equip_set': {
      const arr = Array.isArray(msg.equipped) ? msg.equipped.map(String) : [];
      const cap = E.qiaoSlots(p.zhuan, p.xiao);
      if (!need(client, arr.length <= cap, '空窍槽位上限 ' + cap + ' 只')) break;
      if (!need(client, new Set(arr).size === arr.length, '空窍里不能重复放入同一只蛊')) break;
      const bad = arr.find(n => !p.bag.includes(n));
      if (!need(client, !bad, '空窍只能放入背包已有的蛊虫：' + (bad || ''))) break;
      // 阶段3a：未炼化的蛊不能装入空窍
      const unr = arr.find(n => !(p.refinedGu || []).includes(n));
      if (!need(client, !unr, '【' + (unr || '') + '】尚未炼化，不能装入空窍')) break;
      // 本命蛊不能随意替换：一旦设定，必须一直留在空窍里
      if (p.benming && !arr.includes(p.benming) && (p.equipped || []).includes(p.benming))
        if (!need(client, false, '本命蛊【' + p.benming + '】不可卸下 / 替换')) break;
      const dmg = arr.find(n => E.guDamaged({ damagedGu: p.damagedGu, worldDays: WORLD.days }, n));
      if (!need(client, !dmg, '【' + (dmg || '') + '】处于损伤期，不可使用')) break;
      const _prevEq = (p.equipped || []).slice();
      p.equipped = arr.slice(0, cap);
      /* v0.4.14：记录每只蛊装入空窍的起始游戏天（白豕 / 黑豕 按天成长） */
      p.equipSince = p.equipSince || {};
      for (const _n of p.equipped) if (!_prevEq.includes(_n) || p.equipSince[_n] == null) p.equipSince[_n] = WORLD.days;
      for (const _k of Object.keys(p.equipSince)) if (!p.equipped.includes(_k)) delete p.equipSince[_k];
      // 3h：卸下的蛊若还在杀招圆里，一并清掉，保持空窍与杀招一致
      try {
        if (p.killmove && Array.isArray(p.killmove.aux)) {
          const keep = n => p.equipped.includes(n);
          if (p.killmove.core && !keep(p.killmove.core)) p.killmove.core = null;
          p.killmove.aux = p.killmove.aux.map(n => (n && keep(n)) ? n : null);
        }
      } catch (e) {}
      log(p, '空窍装备更新：' + (p.equipped.length ? p.equipped.join('、') : '（空）'));
      savePlayer(p); push(p); break;
    }
    // ===== v0.4.14：消耗型蛊虫使用（血瑰蛊 / 舍利蛊五档） =====
    // ===== v0.4.16：信件 =====
    case 'mail_list': {
      ensureMail(p); mailCleanup(p);
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      break;
    }
    case 'mail_read': {
      ensureMail(p);
      const m = p.mail.find(x => x.id === String(msg.id || ''));
      if (m && !m.read) { m.read = true; savePlayer(p); }
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      break;
    }
    case 'mail_claim': {
      ensureMail(p);
      const m = p.mail.find(x => x.id === String(msg.id || ''));
      if (!m) { need(client, false, '信件不存在'); break; }
      if (m.claimed) { need(client, false, '这封信的附件已经领过了'); break; }
      m.claimed = true; m.read = true;
      const got = [];
      if (Number(m.stones) > 0) { p.stones = Number(p.stones || 0) + Number(m.stones); got.push('元石 ' + m.stones); }
      for (const x of (m.items || [])) {
        p.inventory[x.n] = Number(p.inventory[x.n] || 0) + Number(x.k || 1);
        got.push(x.n + ' ×' + x.k);
      }
      log(p, '领取信件【' + m.title + '】：' + (got.join('、') || '无附件'));
      client.send({ type: 'toast', ms: 4000, msg: '已领取：' + (got.join('、') || '无附件') });
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      savePlayer(p); push(p);
      break;
    }
    case 'gu_use': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能使用蛊虫')) break;
      const gn = String(msg.name || '');
      const gq = E.GU_EQUIP[gn];
      if (!need(client, gq && gq.状态 === 'landed' && gq.通道 === 'use_once', '【' + gn + '】不是可使用型蛊虫')) break;
      if (!need(client, (p.bag || []).includes(gn), '背包里没有【' + gn + '】')) break;
      const gv = gq.数值 || {};
      let done = false;
      // ① 血瑰蛊：每位玩家限一次，永久 +10% 最大生命（基数为初始最大生命，随其提升而提升）
      if (Number(gv.最大生命比例) > 0) {
        if (!need(client, !p.bloodRose, '【血瑰蛊】每位玩家只能使用一次')) break;
        p.bloodRose = 1; done = true;
        recalcStats(p); p.hp = p.hpMax;
        log(p, '使用【血瑰蛊】→ 永久提升最大生命 10%，当前上限 ' + p.hpMax);
        client.send({ type: 'toast', ms: 4200,
          msg: '【血瑰蛊】生效：最大生命永久 +10%（现 ' + p.hpMax + '）' });
      }
      // ② 舍利蛊：同转可连续使用至该转巅峰（原著「连用3只青铜舍利蛊即入一转巅峰」），只升小阶、不升转
      if (Number(gv.限转) > 0) {
        const z = Number(gv.限转);
        if (!need(client, p.zhuan === z, '【' + gn + '】只对 ' + z + ' 转蛊师有效（当前 ' + p.zhuan + ' 转）')) break;
        p.sariUsed = p.sariUsed || {};
        if (!need(client, (Number(p.xiao) || 0) < MAX_XIAO, '已是 ' + z + ' 转巅峰：舍利蛊只升小阶、不能升转')) break;
        p.sariUsed[z] = (Number(p.sariUsed[z]) || 0) + 1; done = true;
        p.xiao = (Number(p.xiao) || 0) + 1;
        p.exp = 0; p.expNeed = E.winExpOf(p.zhuan, p.xiao);
        recalcStats(p);
        log(p, '使用【' + gn + '】→ 修为提升一个小境界：' + E.realmName(p.zhuan, p.xiao) + '（不升转）');
        client.send({ type: 'toast', ms: 4600,
          msg: '【' + gn + '】生效：' + E.realmName(p.zhuan, p.xiao) + '（舍利蛊不升转）' });
      }
      // ③b 书虫：抄录最近一次成功合炼 → 手抄配方（可交易）
      if (Number(gv.记录配方) > 0) {
        const lc = p.lastCraft;
        if (!need(client, lc && lc.产物, '没有可抄的合炼：先用玉盘合炼成功一次，再来喂书虫')) break;
        const nm = '手抄配方·' + String(lc.产物).replace(/^变异·/, '');
        p.recipeScrolls = p.recipeScrolls || {};
        if (!need(client, !p.recipeScrolls[nm], '【' + nm + '】已经抄过了，同一份配方只抄一份')) break;
        p.recipeScrolls[nm] = { 产物: lc.原产物 || lc.产物, 投入: lc.投入 || [],
          结果: lc.结果 || '', 日: lc.日 || 1, 抄录者: p.nick, 抄录日: WORLD.days };
        p.inventory = p.inventory || {};
        p.inventory[nm] = (Number(p.inventory[nm]) || 0) + 1;
        done = true;
        log(p, '书虫抄成【' + nm + '】· 可交易、可挂摊');
        client.send({ type: 'toast', ms: 5200,
          msg: '书虫记下了这次合炼：【' + nm + '】已放进背包，可交易给别的蛊师' });
      }
      // ③ 永久力量型（棕熊本力 / 十斤·一钧·十钧之力）：一次性吞服，力量永久 +N，不占战斗回合
      if (Number(gv.永久力量) > 0) {
        const add = Number(gv.永久力量) || 0;
        const cap = Number(gv.力量上限) || 0;
        p.powerBonusBy = p.powerBonusBy || {};
        const cur = Number(p.powerBonusBy[gn]) || 0;
        if (cap > 0 && cur >= cap) { need(client, false, '【' + gn + '】这类蛊的力量成长已到上限 +' + cap + '，再吞也不会涨了'); break; }
        const real = cap > 0 ? Math.min(add, cap - cur) : add;
        p.powerBonusBy[gn] = cur + real;
        p.powerBonus = (Number(p.powerBonus) || 0) + real;
        done = true;
        recalcStats(p);
        const capTxt = cap > 0 ? '（此类累计 ' + p.powerBonusBy[gn] + '/' + cap + '）' : '';
        log(p, '使用【' + gn + '】→ 力量永久 +' + real + '，总计 +' + p.powerBonus + capTxt + '，现 ' + p.power + '）');
        client.send({ type: 'toast', ms: 4400,
          msg: '【' + gn + '】生效：力量永久 +' + real + capTxt + '，当前力量 ' + p.power });
      }
      if (!need(client, done, '【' + gn + '】没有可结算的效果')) break;
      p.bag = (p.bag || []).filter(x => x !== gn);
      p.equipped = (p.equipped || []).filter(x => x !== gn);
      if (p.equipSince) delete p.equipSince[gn];
      savePlayer(p); push(p); break;
    }
    // ===== 第十三轮：玩家切磋（同格 / 双方确认 / 服务端一次性裁定） =====
    case 'spar_offer': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight && !p.koPending, '当前不能切磋')) break;
      const to = String(msg.to || ''), q = playerOf(to);
      if (!need(client, q && online.has(to), '对方不在线')) break;
      if (!need(client, q.mapR === p.mapR && q.mapC === p.mapC, '对方不在同一格')) break;
      if (!need(client, !q.dead && !q.fight && !q.koPending, '对方当前不能切磋')) break;
      const sid = 'S' + crypto.randomBytes(6).toString('hex');
      sparPending.set(sid, { from: p.accountId, to, ts: Date.now() });
      const oc = online.get(to);
      if (oc) oc.send({ type: 'spar_offer', spar_id: sid, from: p.accountId, from_nick: p.nick });
      client.send({ type: 'toast', msg: '切磋请求已发给 ' + q.nick });
      log(p, '向 ' + q.nick + ' 发起切磋 ' + sid);
      break;
    }
    case 'spar_accept': {
      const sid = String(msg.spar_id || ''), req = sparPending.get(sid);
      if (!need(client, req && req.to === p.accountId, '切磋请求无效')) break;
      sparPending.delete(sid);
      const a = playerOf(req.from);
      if (!need(client, a && online.has(req.from), '发起方不在线')) break;
      if (!need(client, !a.fight && !p.fight, '一方已在战斗中')) break;
      const ua = { id: 'a', name: a.nick, speed: a.speed, hp: a.hp, max: a.hpMax, atk: a.power };
      const ub = { id: 'b', name: p.nick, speed: p.speed, hp: p.hp, max: p.hpMax, atk: p.power };
      const s = { sid, a: req.from, b: p.accountId, nickA: a.nick, nickB: p.nick,
        units: [ua, ub], progress: { a: 0, b: 0 }, running: true, waiting: null,
        zy: { a: a.zhenyuan, b: p.zhenyuan }, zyMax: { a: a.zhenyuanMax, b: p.zhenyuanMax },
        cd: { a: {}, b: {} }, buffs: { a: {}, b: {} }, wet: { a: 0, b: 0 }, hots: { a: {}, b: {} },
        power: { a: a.power, b: p.power }, logs: [], acts: 0,
        start: { a: { hp: a.hp, zy: a.zhenyuan }, b: { hp: p.hp, zy: p.zhenyuan } } };
      sparFights.set(sid, s);
      a.fight = { sparId: sid, kind: 'spar', running: false, units: [], progress: {} };
      p.fight = { sparId: sid, kind: 'spar', running: false, units: [], progress: {} };
      a.waitingAction = false; p.waitingAction = false;
      for (const id of [s.a, s.b]) {
        const c = online.get(id);
        if (c) c.send({ type: 'toast', msg: '切磋开始 · 以实际战斗结果为准（无奖励）' });
      }
      log(a, '与 ' + p.nick + ' 进入切磋战斗 ' + sid);
      log(p, '与 ' + a.nick + ' 进入切磋战斗 ' + sid);
      savePlayer(a); savePlayer(p); sparPush(s); break;
    }
    case 'spar_action': {
      const sid = String(msg.spar_id || ''), s = sparFights.get(sid);
      if (!need(client, s, '切磋战斗无效')) break;
      const you = s.a === p.accountId ? 'a' : 'b';
      if (!need(client, s.waiting === you, '未轮到你行动')) break;
      const opp = you === 'a' ? 'b' : 'a', mi = you === 'a' ? 0 : 1, oi = 1 - mi;
      const us = s.units;
      us[mi].me = true; us[oi].me = false;   // resolvePlayerAction 靠 u.me 找敌我
      // 3i：切磋同口径，杀招释放
      const kmId = String(msg.killmove || '');
      if (kmId) {
        const km = (p.killmoves || []).find(k => k.id === kmId || k.name === kmId);
        if (!need(client, km, '杀招不存在')) break;
        const u = killmoveUsable(p, km, s.cd[you], s.zy[you]);
        if (!need(client, u.ok, u.reason)) break;
        const stk = { zhenyuan: s.zy[you], zhenyuanMax: s.zyMax[you], cooldowns: s.cd[you],
          buffs: s.buffs[you], wet: s.wet[you], hots: s.hots[you],
          power: s.power[you], wineUntilDays: 0, zhuan: p.zhuan,
          equipped: p.equipped || [], soul: p.soul != null ? p.soul : 1, soulForms: (p.soulForms || []).slice(), dmgMul: 1, schoolMul: {} };
        const res = castKillmove({ units: [us[mi], us[oi]], player: stk, worldDays: WORLD.days }, km, p);
        s.zy[you] = stk.zhenyuan;
        res.logs.forEach(x => s.logs.push('> ' + x));
        s.acts++;
        let end = null;
        if (res.win || us[oi].hp <= 0) end = you;
        else if (s.acts >= CFG.SPAR_MAX_ACTIONS) {
          end = us[mi].hp / Math.max(1, us[mi].max) >= us[oi].hp / Math.max(1, us[oi].max) ? you : opp;
          s.logs.push('> 达到行动上限，按剩余血量比例裁定');
        }
        if (end) endSpar(s, end);
        else { s.waiting = null; s.running = true; sparPush(s); }
        break;
      }
      // 阶段2o：切磋同口径，单次 1 个施放项
      const allSeq = Array.isArray(msg.seq) ? msg.seq : [];
      const seq = [...new Set(allSeq)].slice(0, E.CFG.CAST_LIMIT);
      if (allSeq.length > seq.length)
        s.logs.push('> 一次行动只能释放 ' + E.CFG.CAST_LIMIT + ' 个施放项，多余项已忽略');
      const allowed = seq.filter(n => E.GU_SKILLS[n] && (p.equipped || []).includes(n));
      seq.filter(n => E.GU_SKILLS[n] && !allowed.includes(n))
        .forEach(n => { s.logs.push('> 【' + n + '】未放入空窍，不能释放'); });
      const st = { zhenyuan: s.zy[you], zhenyuanMax: s.zyMax[you], cooldowns: s.cd[you],
        buffs: s.buffs[you], wet: s.wet[you], hots: s.hots[you],
        power: s.power[you], wineUntilDays: 0, zhuan: p.zhuan,
        equipped: p.equipped || [], soul: p.soul != null ? p.soul : 1, soulForms: (p.soulForms || []).slice(), worldDays: WORLD.days };   // v0.4.11：切磋同口径吃空窍被动；r8 带魂形态记录
      // 3k：切磋同口径，先蛊后普攻
      if (allowed.length && msg.attack)
        s.logs.push('> 组合行动：先释放【' + allowed.join('、') + '】，再普攻');
      const res = (function () {
        const restore = careCastPatch(p, allowed);   // v0.4.4：切磋同口径（转数真元 + 饱食不足）
        try {
          return E.resolvePlayerAction({ units: [us[mi], us[oi]], player: st, worldDays: WORLD.days },
            allowed, !!msg.attack, !!msg.rest);
        } finally { restore(); }
      })();
      s.zy[you] = st.zhenyuan;
      res.logs.forEach(x => s.logs.push('> ' + x));
      s.acts++;
      let end = null;
      if (res.win || us[oi].hp <= 0) end = you;
      else if (s.acts >= CFG.SPAR_MAX_ACTIONS) {
        end = us[mi].hp / Math.max(1, us[mi].max) >= us[oi].hp / Math.max(1, us[oi].max) ? you : opp;
        s.logs.push('> 达到行动上限，按剩余血量比例裁定');
      }
      if (end) endSpar(s, end);
      else { s.waiting = null; s.running = true; sparPush(s); }
      break;
    }
    case 'player_info': {
      // Q109：不列蛊名、不显示具体数值，只回传转数与阶数
      const to = String(msg.to || ''), q = playerOf(to);
      if (!need(client, q && online.has(to), '对方不在线')) break;
      if (!need(client, q.mapR === p.mapR && q.mapC === p.mapC, '对方不在同一格')) break;
      client.send({ type: 'player_info', accountId: to, nick: q.nick, gender: q.gender,
        village: q.village, realm: E.realmName(q.zhuan, q.xiao), zhuan: q.zhuan, xiao: q.xiao,
        tile: E.tileWorld(q.mapR, q.mapC), isFriend: (p.friends || []).includes(to) });
      break;
    }
    case 'spar_surrender': {
      // Q111：切磋中任一方随时可以认输，对方获胜
      const sid = String(msg.spar_id || (p.fight && p.fight.sparId) || '');
      const s = sparFights.get(sid);
      if (!need(client, s && (s.a === p.accountId || s.b === p.accountId), '当前没有可认输的切磋')) break;
      const loser = s.a === p.accountId ? 'a' : 'b', winner = loser === 'a' ? 'b' : 'a';
      s.logs.push('> ' + p.nick + ' 认输');
      endSpar(s, winner, 'surrender');
      break;
    }
    case 'spar_decline': {
      const sid = String(msg.spar_id || ''), req = sparPending.get(sid);
      if (!need(client, req && (req.to === p.accountId || req.from === p.accountId), '切磋请求无效')) break;
      sparPending.delete(sid);
      const out = { type: 'spar_result', spar_id: sid, cancelled: true, msg: '切磋已取消' };
      for (const id of [req.from, req.to]) { const c = online.get(id); if (c) c.send(out); }
      break;
    }

    // ===== 出寨 / 转世（需要确认） =====
    case 'leave_village': {
      // 阶段1：连续大地图，不再切 village 瞬移
      // v0.3：一转即可出寨（用户拍板）—— 不再用二转硬闸门，改用危险度提示
      if (!need(client, p.zhuan >= 1, '需要先完成开窍')) break;
      const g = E.WORLD.REGIONS[p.village].gateOuter;
      const q = E.findPathWorld(p.mapR, p.mapC, g.r, g.c);
      if (!q || !q.length) { client.send({ type: 'toast', msg: '请先走到本寨寨门', warn: true }); break; }
      p.pathQueue = q; p.moving = true;
      ch1Of(p).out = 1;
      log(p, '出寨门 → 沿路走出（连续大地图，不切换阵营）');
      if (p.zhuan < 2) log(p, '提示：寨外怪点按危险度分级，深处格建议二转后再闯；战败会昏倒并扣 10% 元石');
      savePlayer(p); push(p); break;
    }
    case 'rebirth': {
      if (!need(client, p.dead || msg.confirm === true, '转世需要确认')) break;
      // 主动转世也要求二次确认
      if (!p.dead && !CFG.REBIRTH_CONFIRM) { /* 口径要求确认，恒要求 */ }
      const fresh = newPlayer(p.accountId, { nick: p.nick, gender: p.gender, birth: p.birth });
      const bm = E.BENMING[fresh.birth];
      fresh.bag.push(bm); fresh.codexSeen.push(bm);
      Object.assign(p, fresh);
      log(p, '转世：全部清空，重走开窍大典');
      savePlayer(p); push(p); break;
    }
  }
  // 统一持久化：任何分支的改动都落到同一份权威对象 + SQLite / 快照，
  // 避免「命令队列改了内存、世界时钟又从库里读回旧值」互相覆盖。
  ch1Tick(p);   // v0.3：第一章进度按事实判定，任何命令结束时都推一把
  savePlayer(p);
  push(p);
}

// ===== v0.3 第一章·杂役入门（8 环）=====
// 固定链，不进随机榜、不占悬赏 3 条上限、不会超时；进度按「事实」判定（赢过几场/卖过没有），
// 因此老档、断线、脚本改库都能自愈，不需要额外的完成回调。
const CH1_STEPS = [
  { n: 1, t: '开窍完成', d: '完成开窍大典，选定本命蛊' },
  { n: 2, t: '第一次猎杀', d: '在竹林或任意怪点打赢一场战斗' },
  { n: 3, t: '炼化第一只蛊', d: '背包里点开未炼化蛊，选「炼化」' },
  { n: 4, t: '第一次合炼', d: '去蛊室，用玉盘合炼一只新蛊' },
  { n: 5, t: '卖出第一件', d: '在商铺卖掉任意一件材料' },
  { n: 6, t: '比试一场', d: '与同格玩家切磋，或到演武广场' },
  { n: 7, t: '升到一转·中阶', d: '经验满后点「进阶」' },
  { n: 8, t: '走出寨门', d: '从寨门走出，看一眼南疆野外' }
];

function ch1Of(p) {
  if (!p.ch1 || typeof p.ch1 !== 'object') p.ch1 = { step: 1, done: false };
  const c = p.ch1;
  if (!Number.isInteger(c.step) || c.step < 1) c.step = 1;
  if (c.step > 8) c.step = 8;
  if (typeof c.done !== 'boolean') c.done = false;
  ['win', 'sell', 'spar', 'refine', 'craft', 'out'].forEach(k => { c[k] = Number(c[k]) || 0; });
  c.refineTry = !!c.refineTry; c.craftTry = !!c.craftTry;
  return c;
}
function ch1Reward(p, step) {
  p.inventory = p.inventory || {};
  const matPool = Object.keys(E.refineShopA() || {});
  const giveMats = n => {
    const got = [];
    for (let i = 0; i < n && matPool.length; i++) {
      const m = matPool[randInt(matPool.length)];
      p.inventory[m] = (p.inventory[m] || 0) + 1; got.push(m);
    }
    return got;
  };
  if (step === 1) { p.stones += 10; log(p, '【第一章·第1环】元石 +10'); }
  else if (step === 2) {
    p.stones += 15; E.addExp(p, 30);
    log(p, '【第一章·第2环】元石 +15、经验 +30');
  } else if (step === 3) {
    p.stones += 20;
    const pool = GU_BY_Z[1] || [];
    if (pool.length) { const g = pool[randInt(pool.length)]; grantGu(p, g.名称, '第一章奖励'); }
    log(p, '【第一章·第3环】元石 +20、赠送一只一转蛊（未炼化，背包里见）');
  } else if (step === 4) {
    p.stones += 30;
    const got = giveMats(3);
    log(p, '【第一章·第4环】元石 +30' + (got.length ? '、材料 ' + got.join('、') : ''));
  } else if (step === 5) {
    p.stones += 20; log(p, '【第一章·第5环】元石 +20');
  } else if (step === 6) {
    p.stones += 20; p.merit[p.village] = (p.merit[p.village] || 0) + 3;
    log(p, '【第一章·第6环】元石 +20、功绩 +3');
  } else if (step === 7) {
    p.stones += 50; E.addExp(p, 60);
    log(p, '【第一章·第7环】元石 +50、经验 +60');
  } else if (step === 8) {
    p.stones += 80; E.addExp(p, 100);
    const got = giveMats(3);
    log(p, '【第一章·第8环】元石 +80、经验 +100' + (got.length ? '、材料 ' + got.join('、') : '') +
      '——杂役入门完成，接下来随你自己闯');
  }
}
/** 推进一步或连续几步；返回是否发生变化 */
function ch1Tick(p) {
  const c = ch1Of(p);
  if (c.done || p.dead) return false;
  // 事件型进度：炼化/合炼靠「起手过 且 已结算」判定，避免依赖 engine 内部回调
  if (c.step === 3 && c.refineTry && !p.guRefine) c.refine = 1;
  if (c.step === 4 && c.craftTry && (p.refineJobs || []).length === 0) c.craft = 1;
  let changed = false;
  for (let guard = 0; guard < 9; guard++) {
    const s = c.step;
    let ok = false;
    if (s === 1) ok = p.phase === 'world' || !!(p.kai && p.kai.done);
    else if (s === 2) ok = c.win >= 1;
    else if (s === 3) ok = c.refine >= 1;
    else if (s === 4) ok = c.craft >= 1;
    else if (s === 5) ok = c.sell >= 1;
    else if (s === 6) ok = c.spar >= 1;
    else if (s === 7) ok = (p.zhuan > 1) || ((p.zhuan === 1) && (p.xiao >= 1));
    else if (s === 8) ok = c.out >= 1;
    if (!ok) break;
    ch1Reward(p, s);
    changed = true;
    if (s >= 8) { c.done = true; c.step = 8; break; }
    c.step = s + 1;
    const nx = CH1_STEPS[c.step - 1];
    log(p, '【第一章】第 ' + c.step + ' 环 · ' + nx.t + '：' + nx.d);
  }
  return changed;
}

// ===== v0.3 猎场热度：同一格连杀，3/6/9 触发兽群 / 精英 / 兽王 =====
function huntOf(p) {
  if (!p.hunt || typeof p.hunt !== 'object') p.hunt = { r: -1, c: -1, n: 0, day: 0 };
  const h = p.hunt;
  h.r = Number(h.r); h.c = Number(h.c); h.n = Number(h.n) || 0; h.day = Number(h.day) || 0;
  return h;
}
function huntAt(p) {
  const h = huntOf(p);
  if (h.r === p.mapR && h.c === p.mapC && (WORLD.days - h.day) <= V03.HUNT_DECAY_DAYS) return h.n;
  return 0;
}
function huntBump(p) {
  const h = huntOf(p);
  if (h.r !== p.mapR || h.c !== p.mapC || (WORLD.days - h.day) > V03.HUNT_DECAY_DAYS) {
    h.r = p.mapR; h.c = p.mapC; h.n = 0;
  }
  h.n = Math.min(V03.HUNT_MAX, h.n + 1);
  h.day = WORLD.days;
  return h.n;
}
function huntClear(p) { const h = huntOf(p); h.n = 0; h.day = WORLD.days; }

// v0.3 悬赏：把委托事件刷到寨门外最近的怪点（让悬赏把玩家往外推）
function outdoorSpot(p) {
  const R = E.WORLD.REGIONS[p.village];
  if (!R || !R.gateOuter) return null;
  const g = R.gateOuter, cand = [];
  for (let r = Math.max(0, g.r - 10); r <= g.r + 10; r++) {
    for (let c = Math.max(0, g.c - 10); c <= g.c + 10; c++) {
      if (r === p.mapR && c === p.mapC) continue;
      const t = E.tileWorld(r, c);
      if (!t || !MOB_TILES[t]) continue;
      if (E.regionAt(r, c)) continue;                 // 只要寨外
      cand.push({ r, c, tile: t, d: Math.abs(r - g.r) + Math.abs(c - g.c) });
    }
  }
  cand.sort((a, b) => a.d - b.d);
  for (const x of cand.slice(0, 6)) {
    const path = E.findPathWorld(g.r, g.c, x.r, x.c);
    if (path && path.length) return { r: x.r, c: x.c, tile: x.tile, outdoor: true };
  }
  return null;
}

// ---------- 战斗结算 ----------
function finishBattle(p, win) {
  const f = p.fight;
  if (!f) return;
  // v0.4.12：战死的被奴役野兽从存档里删掉（之后可以重新奴役）；本场绑定表随战斗丢弃
  if (f.units) for (const u of f.units) {
    if (u && u.pet && u.petGu && u.hp <= 0 && p.pets && p.pets[u.petGu]) {
      delete p.pets[u.petGu];
      log(p, '野兽「' + u.name + '」战死，与此蛊的绑定解除，可重新奴役');
    }
  }
  p.fight = null; p.waitingAction = false;
  // v0.4.11：战斗内被「生命上限」被动抬高过 max，出场后按存档上限收口
  if (typeof p.hpMax === 'number' && p.hp > p.hpMax) p.hp = p.hpMax;
  if (win) {
    const wx = E.winExpOf(p.zhuan, p.xiao);   // Q4：胜利经验随境界放大
    const gained = E.addExp(p, wx);            // Q99：经验满后不再增加，不保留溢出
    p.stones += CFG.WIN_STONE;
    const winWord = f.kind === 'boarKing' ? '击退野猪王'
      : f.kind === 'boar' ? '击退野猪'
      : f.profile ? '击败【' + f.profile.名称 + '】' : '闯关胜';
    log(p, winWord + '：经验 +' + gained +
      (gained < wx ? '（已达当前需求上限，不再累积）' : '') + '、元石 +' + CFG.WIN_STONE);
    // v0.3 第一章：首战计数；猎场热度：本场计入当前格
    ch1Of(p).win++;
    // v0.5.1：秘境战不计猎场热度，也不参与悬赏任务收尾（秘境是独立玩法）
    const isSecret = f.kind === 'secret';
    // v0.5.2：秘境本轮累计（弹窗展示「本次秘境已获得」）—— 先记本场胜利的基础元石
    if (isSecret) secretLootAdd(p, { stones: CFG.WIN_STONE });
    /* 新系统·兽王：斩首掉落 + 高阶全服播报 */
    const _kingK = (f.units || []).find(u => u && u.king && u.hp <= 0 && !u.pet);
    if (_kingK) {
      const _bi = BEAST_TIER[_kingK.beastTier] || {}; const _dr = _bi.掉落 || [];
      if (_dr.length) {
        const _got = [];
        _dr.forEach((m, i) => { if (i === 0 || rng() < 0.5) { p.inventory[m] = (p.inventory[m] || 0) + 1; _got.push(m); } });
        log(p, '斩杀兽王【' + _kingK.name + '】（' + _kingK.beastTier + '）！掉落：' + _got.join('、'));
        if ((_bi.阶号 || 0) >= 2) {
          const _wm = '【' + _kingK.beastTier + '】' + _kingK.name + ' 被 ' + p.nick + ' 斩杀于「' + (f.mobPoint || '野外') + '」！';
          WORLD.worldChat = (WORLD.worldChat || []).concat({ from: 'system', from_nick: '天机', text: _wm, days: WORLD.days }).slice(-120);
          if (online.size <= 40) for (const [, _c] of online) _c.send({ type: 'toast', ms: 4200, msg: _wm });
        }
      }
    }
    const heat = isSecret ? 0 : huntBump(p);
    const heatMul = heat >= 3 ? 1.5 : 1;
    if (heat === 3) log(p, '猎场热度 3/9 · 兽群：本场掉落 ×1.5');
    else if (heat === 6) log(p, '猎场热度 6/9 · 精英现身：额外稀有掉落');
    else if (heat >= V03.HUNT_MAX) log(p, '猎场热度 9/9 · 兽王现身！');
    // 阶段2b：怪表掉落（材料 + 蛊虫挂靠，首领必掉元石）
    let lastDropMob = '';
    if (!f.profile) lastDropMob = dropByTile(p) || '';   // 阶段2r / A08：按所在地点的怪表点位结算材料
    // 阶段2t：新增材料 89 条挂点按怪名独立掷概率（不影响原 20% 掉落）
    const mobName = f.profile ? (f.profile.名称 || '') : lastDropMob;
    const newDrops = E.refineRollDrops(mobName, rng).filter(x => matTierOk(p, x.name));
    if (newDrops.length) {
      p.inventory = p.inventory || {};
      newDrops.forEach(x => { p.inventory[x.name] = (p.inventory[x.name] || 0) + x.q; });
      if (isSecret) {
        const _o = {}; newDrops.forEach(x => { _o[x.name] = (_o[x.name] || 0) + Number(x.q || 0); });
        secretLootAdd(p, { mats: _o });
      }
      log(p, '新增材料掉落：' + newDrops.map(x => x.name + '×' + x.q).join('、'));
    }
    // 2u / F02：每只普通敌怪随机掉落 3~5 个相关材料（可重复、不设 CD）
    if (f.tier !== 'boss' && f.kind !== 'boarKing') {
      const rel = matTierFilter(p, (f.profile && (f.profile.掉落 || []).filter(x => x !== '元石')));
      const pool = rel.length ? rel : Object.keys(E.refineShopA());
      if (pool.length) {
        const n = Math.max(1, Math.round(E.partyDropCount(rng) * heatMul)), got = {};
        for (let i = 0; i < n; i++) { const m = pool[randInt(pool.length)]; got[m] = (got[m] || 0) + 1; }
        p.inventory = p.inventory || {};
        for (const m in got) p.inventory[m] = (p.inventory[m] || 0) + got[m];
        if (isSecret) secretLootAdd(p, { mats: got });
        log(p, '普通敌怪掉落 ' + n + ' 个相关材料：' +
          Object.keys(got).map(k => k + '×' + got[k]).join('、'));
      }
    }
    // v0.4.12：多敌 → 每只野怪各结算一次材料 / 蛊虫掉落（被奴役过来的那只也算它原本的档案）
    const profs = (f.units || []).filter(u => u && (u.pet ? u._wasFoe : !u.me) && u.profile)
      .map(u => u.profile);
    if (!profs.length && f.profile) profs.push(f.profile);
    for (const pr of profs) {
      const mats = matTierFilter(p, (pr.掉落 || []).filter(x => x !== '元石'));
      p.inventory = p.inventory || {};
      mats.forEach(m => { p.inventory[m] = (p.inventory[m] || 0) + 1; });
      if (isSecret && mats.length) {
        const _m = {}; mats.forEach(m => { _m[m] = (_m[m] || 0) + 1; });
        secretLootAdd(p, { mats: _m });
      }
      if (mats.length) log(p, '掉落材料（' + (pr.名称 || '') + '）：' + mats.join('、'));
      if ((pr.掉落 || []).includes('元石')) {
        p.stones += 1; log(p, '首领必掉：元石 +1');
        if (isSecret) secretLootAdd(p, { stones: 1 });
      }
      const gd = pr.蛊虫掉落;
      if (gd && rng() < gd.概率) {
        // v0.5.27：先按玩家转数落档——多转系列（驭兽蛊/奴隶蛊 1~5）取不超玩家的最高档，
        // 保证战斗掉落拿到的蛊玩家当转就能用，不会掉出高转用不了的东西
        const gName = turnFitName(p, gd.蛊名);
        const known = !!(GU_BY_NAME[gName] || E.guRankOf(gName) != null);
        if (known) {
          grantGu(p, gName, '掉落');   // A13/B17：外来蛊先炼化，空窍满放背包
          if (isSecret) secretLootAdd(p, { gus: [gName] });
          log(p, '掉落蛊虫【' + gName + '】（' + Math.round(gd.概率 * 100) + '%）');
        } else {
          // 跨转掉落：按「未炼化的蛊卵／合炼材料」入库，达到对应转数后启用
          p.guEggs = p.guEggs || [];
          p.guEggs.push(gName);
          log(p, '获得未炼化的蛊卵【' + gName + '】（' + Math.round(gd.概率 * 100) +
            '%）· 达对应转数后启用');
        }
      }
    }
    /* v0.5.40：五转玩家在四转点·深处额外掉五转材料（12 种补档料）；
       低转玩家进不来（强度劝退），掉落侧也由 matTierOk 兜底。 */
    if (!isSecret && (Number(p.zhuan) || 1) >= 5 && p._deep5) {
      const _five = Object.keys(MAT_GRADE).filter(n => {
        const m = MAT_GRADE[n];
        return m && Number(m.转数) === 5 && (m.来源 || []).some(s => s && s.类型 === '五转深处');
      });
      if (_five.length && rng() < 0.35) {
        const _m5 = _five[randInt(_five.length)];
        p.inventory = p.inventory || {};
        p.inventory[_m5] = (p.inventory[_m5] || 0) + 1;
        if (isSecret) secretLootAdd(p, { mats: { [_m5]: 1 } });
        log(p, '五转深处所得：' + _m5 + '×1');
      }
    }
    if (!isSecret && rng() < CFG.DROP_RATE) {
      const pool = GU_BY_Z[1] || [];
      if (pool.length) {
        const g = pool[randInt(pool.length)];
        grantGu(p, g.名称, '掉落');
        log(p, '掉落一转蛊【' + g.名称 + '】（20%）');
      }
    }
    // 阶段2p：新任务必须打赢「委托事件」那一场；老档没有 event 时仍按旧口径「赢一场即完成」
    // v0.1.8：多任务并发 —— 按 fight.taskId 精确定位，老档降级到「第一条未完成」
    const _TL = isSecret ? [] : syncTask(p);
    const _fin = (f.taskId ? _TL.find(x => String(x.id) === String(f.taskId) && !x.done &&
        (f.taskSlot == null || Number(x.slot) === Number(f.taskSlot))) : null)
      || _TL.find(x => !x.done && (f.taskEvent || !x.event)) || null;
    if (_fin) {
      _fin.done = true;   // P3：打赢只标记完成，奖励要回发榜寨悬赏榜提交才发
      if (_fin.event) _fin.event.done = true;
      const tt = TASK_BY_ID[_fin.id];
      if (_fin.多人) {
        log(p, '多人悬赏【' + _fin.name + '】已打赢：回悬赏榜提交，谁先提交谁拿奖');
      } else {
        log(p, '悬赏【' + _fin.name + '】已完成：请回 ' + (_fin.faction || p.village) +
          ' 悬赏榜提交后领取奖励');
      }
      if (tt) log(p, '【' + tt.委托名 + '】' + tt.完成文本);
    } else if (!f.taskEvent && _TL.some(x => !x.done)) {
      const _w = _TL.find(x => !x.done);
      log(p, '（本场非委托事件，悬赏【' + _w.name + '】仍需去事件点打完委托那一场）');
    }
    // v0.3 猎场里程碑：6 杀精英必掉稀有材料，9 杀兽王全服播报并清零
    if (heat === 6) {
      const rel = matTierFilter(p, (f.profile && (f.profile.掉落 || []).filter(x => x !== '元石')));
      const pool = rel.length ? rel : Object.keys(E.refineShopA());
      p.inventory = p.inventory || {};
      if (pool.length) {
        const m = pool[randInt(pool.length)];
        p.inventory[m] = (p.inventory[m] || 0) + 2;
        log(p, '精英掉落：' + m + '×2');
      }
      p.stones += 2;
      log(p, '精英奖励：元石 +2');
    } else if (heat >= V03.HUNT_MAX) {
      p.stones += 5;
      const bonus = E.addExp(p, Math.round(wx * 0.5));
      log(p, '兽王奖励：元石 +5、经验 +' + bonus + '；本格热度清零');
      const msg = '「' + p.nick + '」在' + tileName(tileOf(p)) + '连斩 9 只，兽王现身并被斩于刀下';
      WORLD.worldChat = WORLD.worldChat || [];
      WORLD.worldChat.push({ from: 'system', from_nick: '天机', text: msg, days: WORLD.days });
      if (WORLD.worldChat.length > 80) WORLD.worldChat.splice(0, WORLD.worldChat.length - 80);
      for (const [, oc] of online) { try { oc.send({ type: 'toast', msg: msg, ms: 5200 }); } catch (e) {} }
      huntClear(p);
    }
    // v0.3 兽群：热度刚满 3 且气血过半时立即再战一场（连战，不打断节奏）
    if (heat === 3 && f.kind !== 'task' && f.kind !== 'secret' && !p.dead && p.hp > p.hpMax * 0.5) {
      // v0.4.12：连战也要走统一编队（旧写法 [me,enemy].concat(partyAllies) 在多敌版本里会退回 1v1，
      // 且丢掉 target / petBind，被奴役的野兽上不了场）
      const pack = makeFoePack(p, { kind: f.kind === 'boarKing' ? 'boarKing' : 'boar',
        tier: f.tier, pool: f.pool });
      const bu = buildFightUnits(p, pack.enemies);
      p.fight = { kind: f.kind, tier: f.tier, mobPoint: f.mobPoint, profile: pack.profile,
        profiles: pack.profiles, running: true,
        units: bu.units, progress: bu.progress, target: bu.target, petBind: petBindOf(p), logs: [] };
      p.cooldowns = {}; p.buffs = {}; p.wet = 0; p.hots = {};
      log(p, '🔥 兽群涌出：又 ' + bu.foes.length + ' 只扑了上来（' +
        bu.foes.map(u => u.name).join('、') + ' · 连战 · 热度 3/9）');
    }
    // 进阶改为手动：胜利经验只累计，等玩家点「进阶」，不论大小阶都不自动升
    // v0.5.1：秘境层数推进 / 通关结算（放在最后，避免打乱既有奖励与连战判定）
    if (f.kind === 'secret' && f.secret) secretFloorWin(p, f);
  } else {
    const loss = Math.floor(p.stones * CFG.KO_STONE);
    p.stones -= loss;
    p.koPending = true; p.koUntilDays = E.koUntil(WORLD.days);
    p.pathQueue = []; p.moving = false;
    if (f.kind === 'secret') p.secretRun = null;   // v0.5.1：秘境战败即终止（次数不退）
    log(p, '战败：昏倒 ' + CFG.KO_DAYS.toFixed(2) + ' 游戏天（约 ' + V03.KO_SEC +
      ' 秒），损失 10% 元石 = ' + loss);
  }
  savePlayer(p);
}

// ---------- 权威时钟（1 秒 tick） ----------
function worldTick() {
  ensureCraftInjected();   // 3j：重启后把存档里的自创蛊注回运行时

  // v0.1.2：宽限期到期才真正离线；期间若已被新连接接管（online.get 换了 client）直接跳过。
  for (const [id, c] of grace) {
    if (online.get(id) !== c) { grace.delete(id); continue; }
    if (Date.now() < c.graceUntil) continue;
    grace.delete(id);
    online.delete(id);
    try {
      const pp = playerOf(id);
      const sid = pp && pp.fight && pp.fight.sparId;
      if (sid) { const sp = sparFights.get(sid); if (sp) endSpar(sp, sp.a === id ? 'b' : 'a', 'leave'); }
    } catch (e) {}
  }

  const t = E.tickDays(1, false);
  WORLD.days += t.worldDays;

  // Q：挂机 = 服务端检测到玩家离线（无连接），不再看无操作时长；离线玩家仍按挂机推进世界时钟
  const ids = new Set([...online.keys(), ...store.allPlayers().map(r => r.account_id)]);
  for (const id of ids) {
    const p = playerOf(id); if (!p) continue;
    p.idle = !online.has(id);
    const tick = E.tickDays(1, p.idle);
    const burn = tick.burnedDays, taskD = tick.taskDays;

    // 2u：损伤到期恢复 / 蛊卵达到可炼化转数后进入炼化队列
    if (p.damagedGu) for (const n of Object.keys(p.damagedGu))
      if (p.damagedGu[n] <= WORLD.days) { delete p.damagedGu[n]; log(p, '【' + n + '】损伤恢复'); }
    if (p.guEggs && p.guEggs.length) {
      const keep = [];
      for (const n of p.guEggs) {
        const gr = E.guRankOf(n) || (GU_BY_NAME[n] || {}).转数 || 1;
        if (gr <= p.zhuan) {
          p.bag = p.bag || []; p.bag.push(n);
          log(p, '【' + n + '】已达 ' + p.zhuan + ' 转，成为未炼化蛊，可在背包里炼化');
        } else keep.push(n);
      }
      p.guEggs = keep;
    }
    settleRefining(p);   // 阶段2r / B17：炼化到期自动收入空窍（满则放背包）
    settleKillmoveDeduce(p); // 3i：推演到期 → 清空圆 + 待命名
    settleCraftJobs(p);      // 3j：玉盘到期 → 产物入库 / 失败损耗
    settleRefineJobs(p); // 阶段2t：合炼到期结算（成功产出 / 失败损耗）
    if (!p.dead) {
      p.burnedDays += burn;
      if (!p.koPending) E.dailyRecover(p, t.worldDays);   // Q51：每日回血 + 回真元
      apertureDaily(p);   // 新系统·仙窍：月结产仙元（每 30 游戏天，服务端复算；r10 改为月结 1~5 颗）
      // v0.1.8：逐条扣减，超时各自失效，不互相牵连
      const _TL2 = syncTask(p);
      for (let _i = _TL2.length - 1; _i >= 0; _i--) {
        const _t = _TL2[_i];
        _t.remain -= taskD;
        // v0.4：多人委托 —— 换月 / 被抢 / 超时一律直接作废，不扣奖励
        if (_t.多人) {
          const _z2 = Math.max(1, Math.min(5, Number(_t.转数档) || 1));
          const _sec = sharedBoard(_z2).slots[Number(_t.slot)];
          if (String(_t.key || '') !== sharedKeyOf(_z2)) {
            log(p, '多人悬赏【' + _t.name + '】本期已结束（榜单换月），自动作废');
            _TL2.splice(_i, 1); continue;
          }
          if (_sec && _sec.state !== 'open') {
            log(p, '多人悬赏【' + _t.name + '】已被 ' + (_sec.winnerNick || '他人') + ' 抢先完成，自动失败');
            _TL2.splice(_i, 1); continue;
          }
          if (_t.remain <= 0) {
            log(p, '多人悬赏【' + _t.name + '】超时未交，自动作废（多人榜不扣奖励）');
            _TL2.splice(_i, 1); continue;
          }
          continue;
        }
        if (_t.remain <= 0) {
          // v0.3：超时惩罚 10% → 5%，且「第一次超时」不扣（新手保护）
          if (!p.taskTimeoutUsed) {
            p.taskTimeoutUsed = 1;
            log(p, '悬赏【' + _t.name + '】超时失效（首次超时不扣奖励）');
            log(p, TASK_BOARD_TEXT.board_timeout);
            _TL2.splice(_i, 1);
            continue;
          }
          const pen = E.taskPenalty(p, _t.faction || p.village);
          log(p, '悬赏【' + _t.name + '】超时失效，扣奖励 5%：-' + pen.stones + ' 元石 / -' + pen.merit + ' 功绩');
          log(p, TASK_BOARD_TEXT.board_timeout);
          _TL2.splice(_i, 1);
        }
      }
      syncTask(p);
      if (p.talentRate > 0 || p.expBuffDays > 0) {
        /* v0.5.51：酒虫一系「修炼速度」被动按转数封顶折算进日经验 */
        const _cpass = E.equipPassiveOf(p.equipped || [], p.worldDays, p.equipSince || {}, { zhuan: p.zhuan });
        const _cultMul = 1 + (Number(_cpass.cultivateAdd) || 0) / 100;
        E.addExp(p, E.dailyExpGain(p.expNeed, p.talentRate, p.expBuffDays > 0) * _cultMul * t.worldDays);
        // 进阶改为手动：每日经验只累计、满了封顶，不触发自动升级
      }
      if (p.expBuffDays > 0) p.expBuffDays = Math.max(0, p.expBuffDays - t.worldDays);

      // Q11：寿元到期 —— 冻结实体 / 强制结束战斗 / 踢入转世（只能选转世）
      if (p.burnedDays >= CFG.maxAge * CFG.DAYS_PER_YEAR + lifeBonusOf(p)) {
        p.burnedDays = CFG.maxAge * CFG.DAYS_PER_YEAR + lifeBonusOf(p);
        p.dead = true;
        if (CFG.DEATH_FREEZE) {   // Q11：口径由 engine.js 统一供给
          p.fight = null; p.waitingAction = false;
          p.pathQueue = []; p.moving = false; p.koPending = false; p.kai.holding = false;
        }
        log(p, '寿元已尽：冻结实体、强制结束战斗，只能选择转世');
      }
    }
    // 昏迷按游戏天醒（v0.3：约现实 5 秒）
    if (p.koPending && WORLD.days >= p.koUntilDays) {
      p.koPending = false; p.koUntilDays = null;
      p.hp = Math.round(p.hpMax * CFG.KO_HP);
      log(p, '昏迷结束，醒来气血 ' + p.hp);
    }
    // 开窍按住：服务端 0.2 秒推进（1 秒 = 5 步）
    if (p.phase === 'kaiqiao' && p.kai.holding && !p.kai.done && !p.dead) {
      for (let i = 0; i < 5 && !p.kai.done; i++) {
        if (p.kai.settled) { p.kai.step = 0; p.kai.settled = false; }
        const r = E.kaiStep({ step: p.kai.step }, rng);
        p.kai.step = r.step;
        if (r.failed || r.capped) {
          const res = E.kaiSettle(p.kai.step, r.capped ? '50 步封顶' : '失败 · 按已走到 ' + r.step + ' 步结算');
          p.kai.results[p.kai.round] = res;
          p.kai.round++; p.kai.settled = true;
          p.kai.step = 0;            // v0.4.15：结算即归 0，下一轮从第 1 步重新计
          p.kai.done = p.kai.round >= 3;
          p.kai.holding = false;
          log(p, '第 ' + p.kai.round + ' 次结算：' + res.name + ' / ' + res.steps + ' 步 / 元海 ' + E.seaText(res.sea));
          break;
        }
      }
    }
    ch1Tick(p);   // v0.3：开窍完成 / 炼化完成 / 合炼到期等「时间型」进度在这里补齐
    savePlayer(p);
  }

  // v0.5.36：行商按游戏年整批换货（365 天一换，与功绩商店的月度刷新互不干扰）
  try {
    const yNow = peddlerYearOf(WORLD.days);
    if (!WORLD.peddlers || WORLD.peddlers.year !== yNow) ensurePeddlers();
  } catch (e) { console.warn('[world] 行商刷新失败', e && e.message); }
  // 功绩商店：每游戏月 5 号整月刷新一次（world scope）
  const dp = E.dateParts(WORLD.days);
  if (dp.d === CFG.REFRESH_DAY && dp.key !== WORLD.refreshKey) {
    WORLD.refreshKey = dp.key;
    E.VILLAGES.forEach(v => { WORLD.shops[v] = E.refreshShop(GU_BY_Z, v, rng); });
    persistWorld();
    console.log('[world] 功绩商店刷新', dp.key);
  }
  persistWorld();
  pushAll();
}

// ---------- 战斗推进（50ms tick，服务端裁决；走满 100 弹行动面板） ----------
function advanceFights() {
  for (const [id] of online) {
    const p = playerOf(id);
    if (!p || !p.fight || !p.fight.running || p.waitingAction || p.dead) continue;
    // v0.4.11：开战快照 + 空窍被动（生命上限/速度/减伤/伤害）在第一次推进前就位
    if (p.fight.units && p.fight.units[0] && p.fight.units[0].me)
      E.prepareBattleUnit(p.fight.units[0], p);
    const ready = E.battleTick(p.fight.units, p.fight.progress);
    if (!ready.length) continue;
    const actor = ready[0];
    p.fight.progress[actor] -= CFG.TRACK_MAX;   // 溢出继承
    if (actor === 'me') {
      p.waitingAction = true; p.fight.running = false;
      log(p, '走满 100 → 轮到你行动');
    } else {
      // 阶段2e：野怪「特点 / 首领特性 / 附带」由同源 engine.enemyTurn 逐条结算
      // v0.4.12：多敌时按 id 找到出手的那一只，不再取「第一个非我单位」
      const enemy = (p.fight.units || []).find(u => u && u.id === actor && !u.me);
      const r = E.enemyTurn({ units: p.fight.units, player: p, worldDays: WORLD.days,
        progress: p.fight.progress, petBind: p.fight.petBind || {} }, enemy, rng);
      r.logs.forEach(x => log(p, x));
      E.beastTick({ units: p.fight.units, beast: p.fight.beast }, rng).forEach(x => log(p, x));
      const me = p.fight.units.find(u => u.me);
      p.hp = me.hp;
      if (r.over.over) finishBattle(p, r.over.win);
    }
    savePlayer(p); push(p);
  }
}
setInterval(() => { advanceFights(); advanceSparFights(); }, 50);

// ---------- 移动逐格推进（0.2 秒 / 格，服务端裁决） ----------
setInterval(() => {
  for (const [id] of online) {
    const p = playerOf(id); if (!p || !p.moving || !p.pathQueue.length || p.dead || p.koPending || p.fight) continue;
    const [r, c] = p.pathQueue.shift();
    // 阶段2n：逐格复核身份硬拦层，防止绕过 UI 直接发坐标
    if (!E.passableWorldFor(p, r, c, !!(E.canWade && E.canWade(p, r, c)))) {
      p.pathQueue = []; p.moving = false;
      const gp = E.gatePlaceOf(r, c);
      const cc = online.get(id);
      if (cc) cc.send({ type: 'toast', msg: (gp ? '「' + gp + '」核心区' : '前方') + '需身份 / 令牌，已止步', warn: true, ms: 1800 });
      log(p, '止步于势力核心区（身份门槛）');
      savePlayer(p); push(p); continue;
    }
    if (E.gateNeedsTwo(p.zhuan, p.mapR, p.mapC, r, c)) {
      // v0.3：一转即可出寨（用户拍板）——这里不再拦路，只给一次危险提示
      if (!p.outHint) {
        p.outHint = 1;
        const cc0 = online.get(id);
        if (cc0) cc0.send({ type: 'toast', msg: '已出寨：寨外按危险度分级，深处格慎入', ms: 2600 });
        log(p, '出寨：寨外按危险度分级，深处格战败会昏倒并扣 10% 元石');
      }
      ch1Of(p).out = 1;
    }
    const from = tileOf(p);
    p.mapR = r; p.mapC = c; p.lastAct = Date.now();
    /* v0.4.14 三步芳草蛊：每移动 N 步恢复 5% 生命与真元 */
    p.moveSteps = (p.moveSteps || 0) + 1;
    for (let _ei = 0; _ei < (p.equipped || []).length; _ei++) {
      const _n = p.equipped[_ei], _q = E.GU_EQUIP[_n];
      if (!_q || _q.状态 !== 'landed' || _q.通道 !== 'move_regen') continue;
      const _v = _q.数值 || {}, _every = Math.max(1, Number(_v.步) || 3);
      if (p.moveSteps % _every) continue;
      const _hp = Math.round((p.hpMax || 0) * (Number(_v.生命) || 0));
      const _zy = Math.round((p.zhenyuanMax || 0) * (Number(_v.真元) || 0));
      if (_hp) p.hp = Math.min(p.hpMax || 0, (p.hp || 0) + _hp);
      if (_zy) p.zhenyuan = Math.min(p.zhenyuanMax || 0, (p.zhenyuan || 0) + _zy);
      log(p, '【' + _n + '】移动 ' + _every + ' 步 → 恢复气血 +' + _hp + '、真元 +' + _zy);
    }
    exploreAround(p, r, c);          // 阶段2c：每走一格揭开当前视口的迷雾
    const tile = E.tileWorld(r, c);
    // 阶段2c：Q136 分段遇怪（普通 40% / 首领 15%，同一次 roll）；首领只在深处高危格
    // v0.5.57：江滩这类平铺地块由 FLAT_BOSS_TILES 单独放开首领段
    const enc = E.encounter(from, tile, { cd: p.boarCd, miss: p.boarMiss },
      rng, MOB_TILES, MOB_DEEP_TILES, FLAT_BOSS_TILES);
    p.boarCd = enc.cd; p.boarMiss = enc.miss;
    if (enc.hit) {
      let kind, profile = null, mobPoint = enc.mobPoint, pool = null, foekind = 'boar';
      if (tile === '竹林深处' && enc.tier === 'boss') {
        kind = 'boarKing'; foekind = 'boarKing';
      } else if (enc.tier === 'normal' && (tile === '竹林' || tile === '竹林深处')) {
        kind = 'boar'; foekind = 'boar';
      } else if (mobPoint && MOB_BY_POINT[mobPoint]) {
        const pt = MOB_BY_POINT[mobPoint];
        pool = enc.tier === 'boss' ? [pt.首领].filter(Boolean) : pt.普通怪;
        /* v0.5.40：四转历练点的「·深处」承接五转档 —— 不新增地图点位、不动坐标，
           只把该点怪按 1 阶放大（HP×2.4 / 攻×2.6，与委托跨转放大同口径）。 */
        if (enc.deep && (POINT_TIER[mobPoint] || 1) === 4 && (Number(p.zhuan) || 1) >= 5 && pool && pool.length) {
          pool = pool.map(x => scaleProfile(x, 1));
          p._deep5 = 1;
        } else p._deep5 = 0;
        kind = enc.tier === 'boss' ? 'boss' : 'normal';
      }
      // v0.4.12：野外普通层随机 1~3 只；首领层固定 1 只
      const _bp = MOB_POINTS[mobPoint] || {};
      const _grp = (_bp.兽群 && MOB_BY_POINT[mobPoint]) ? _bp.兽群 : null;
      let pack;
      if (_grp && enc.tier === 'boss' && !enc.deep) pack = beastGroupPack(p, MOB_BY_POINT[mobPoint], _grp);
      else pack = makeFoePack(p, { tier: enc.tier === 'boss' ? 'boss' : 'normal', pool: pool, kind: foekind, group: _grp });
      if (!kind) kind = 'boar';
      profile = pack.profile;
      const enemy = pack.enemies[0];
      const zoneWord = (tile === '竹林' || tile === '竹林深处') ? tile
        : (enc.deep ? '深处高危' : '边缘低危');
      const tierWord = enc.tier === 'boss'
        ? '首领 ' + Math.round(enc.rateBoss * 100) + '%'
        : '普通 ' + Math.round(enc.rateNormal * 100) + '%';
      log(p, '⚠ 在' + tile + '（' + zoneWord + '）遇到' +
        (pack.enemies.length > 1 ? pack.enemies.length + ' 只野怪：' + pack.enemies.map(x => x.name).join('、') : enemy.name) +
        '（' + tierWord + ' 段' + (enc.pity ? '，8 次保底' : '') + '）' +
        (mobPoint ? ' ／ ' + mobPoint : '') + '；下 ' + CFG.BOAR_CD + ' 次移动不再遇');
      p.pathQueue = []; p.moving = false;
      const fu = buildFightUnits(p, pack.enemies);
      p.fight = { kind, tier: enc.tier, mobPoint, profile, running: true,
        units: fu.units, progress: fu.progress, target: fu.target,
        petBind: petBindOf(p), logs: [], beast: beastStateOf(_grp) };
      if (_grp) log(p, '兽群【' + _grp.阶 + '·' + _grp.王名 + '】' + (pack.enemies.some(x => x.king) ? '：王与从属同场，斩首则兽群溃散' : '：同场小怪吃兽群光环，攻防各 +' + Math.round(((BEAST_TIER[_grp.阶] || {}).光环 || {}).攻 * 100 || 0) + '%'));
      p.cooldowns = {}; p.buffs = {}; p.wet = 0; p.hots = {};
    }
    if (!p.pathQueue.length) p.moving = false;
    savePlayer(p); push(p);
  }
}, CFG.MOVE_SEC * 1000);

// ---------- 静态 HTTP ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.db': 'application/octet-stream' };

// 公开监听 :: 之后，管理员可能用「本机全局 IPv6 地址」自连管理端点。
// 只认 127.0.0.1/::1 会把这种自连误判成远程而 403，因此把本机所有接口地址都算作本机；
// 公网客户端的 remoteAddress 不在集合里，也不会等于服务端 localAddress，仍然 403。
function localIPSet() {
  const set = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1', '0:0:0:0:0:0:0:1']);
  try {
    for (const list of Object.values(os.networkInterfaces() || {}))
      for (const a of (list || [])) {
        if (!a || !a.address) continue;
        const x = String(a.address).toLowerCase().split('%')[0];
        set.add(x);
        if (a.family === 'IPv4' || /^\d+\.\d+\.\d+\.\d+$/.test(x)) set.add('::ffff:' + x);
      }
  } catch (e) {}
  return set;
}
function isLocalReq(req) {
  const norm = s => String(s || '').toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const ip = norm(req.socket.remoteAddress), la = norm(req.socket.localAddress);
  return localIPSet().has(ip) || (!!la && la === ip);
}

// 管理端点：只允许本机访问（审核落在服务端进程内，避免多进程各持一份内存库）
function adminRoute(req, res, u) {
  const local = isLocalReq(req);
  const send = (obj, code) => {
    res.writeHead(code || 200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  if (!local) return send({ ok: false, msg: '管理端点仅本机可访问' }, 403);
  const q = new URL(req.url, 'http://localhost').searchParams;
  let out = { ok: true };
  try {
    if (u === '/admin/list') {
      out = { ok: true, pending: store.pending(), accounts: store.accounts(),
        nicks: store.nickList(), codes: codes(),
        persistence: store.fileMode ? 'SQLite 文件（WAL）' : '内存 SQLite + 原子快照 ' + store.snapFile };
    } else if (u === '/admin/approve') {
      const id = String(q.get('id') || '');
      const a = store.approve(id);
      if (!a) out = { ok: false, msg: '账号不存在，需先由客户端 hello 创建' };
      else {
        store.flush();
        const c = online.get(id);
        if (c) {
          c.state = 'approved'; online.set(id, c);
          const p = playerOf(id);
          if (p) { log(p, '管理端已确认账号状态'); savePlayer(p); push(p); }
          else c.send({ type: 'notice', msg: '审核已通过，请重新发送 hello 完成创角' });
        }
        store.audit(id, 'admin_approve', { id }, 'approved');
        out = { ok: true, account: a };
      }
    } else if (u === '/admin/addcode') {
      const code = String(q.get('code') || '').trim();
      if (code) { const c = codes(); if (!c.includes(code)) c.push(code); saveCodes(c); }
      out = { ok: true, codes: codes() };
    } else if (u === '/admin/del') {
      // 阶段1e：删单个账号 —— 踢下线 / 清内存态 / 释放昵称 / 落盘
      const id = String(q.get('id') || '').trim();
      if (!id) out = { ok: false, msg: '缺少 id' };
      else {
        const c = online.get(id);
        if (c) { c.send({ type: 'notice', msg: '账号已被管理员删除' }); try { c.socket.end(); } catch (e) {} online.delete(id); }
        playerCache.delete(id);
        for (const [sid, sp] of sparPending) if (sp.from === id || sp.to === id) sparPending.delete(sid);
        for (const [sid, sf] of sparFights) if (sf.a === id || sf.b === id) sparFights.delete(sid);
        const had = store.deleteAccount(id);
        store.audit(id, 'admin_del', { id }, had ? 'deleted' : 'not_found');
        store.flush();
        out = { ok: true, deleted: had, id, note: '该昵称已释放，可被新账号使用' };
      }
    } else if (u === '/admin/purge') {
      // 删全部账号（保留邀请码与 world 时间）：等价「清空存档.bat」但不用停服
      const n = store.purgeAccounts();
      for (const [id, c] of online) { try { c.send({ type: 'notice', msg: '全部账号已清空' }); c.socket.end(); } catch (e) {} }
      online.clear(); playerCache.clear(); sparPending.clear(); sparFights.clear();
      store.audit('', 'admin_purge', { count: n }, 'purged');
      store.flush();
      out = { ok: true, deleted: n, note: '邀请码 codes.json 保留；world 时钟保留' };
    } else if (u === '/admin/rename') {
      // 解历史重名：给指定账号换一个不冲突的昵称
      const id = String(q.get('id') || '').trim();
      const raw = String(q.get('nick') || '');
      const nick = E.normNick(raw);
      if (!id || !nick) out = { ok: false, msg: '需要 id 与合法 nick' };
      else {
        const owner = store.nickOwner(nick);
        if (owner && owner !== id) out = { ok: false, msg: '昵称「' + nick + '」已被 ' + owner + ' 占用' };
        else {
          const p = playerOf(id);
          if (!p) out = { ok: false, msg: '账号或角色档不存在：' + id };
          else {
            store.nickClaim(nick, id); p.nick = nick; savePlayer(p); store.flush();
            store.audit(id, 'admin_rename', { nick }, 'renamed');
            out = { ok: true, id, nick };
          }
        }
      }
    } else if (u === '/admin/mail') {
      // v0.4.16：运维发信。参数：id 或 nick；title / body / stones / items=名:数量,名:数量
      const id = String(q.get('id') || q.get('account_id') || '').trim();
      const nick = String(q.get('nick') || '').trim();
      let pid = id;
      if (!pid && nick) {
        const a = store.accounts().find(x => String(x.nick || x.nickname || '') === nick);
        pid = a && (a.accountId || a.account_id || a.id);
      }
      const p = pid ? playerOf(String(pid)) : null;
      if (!p) out = { ok: false, msg: '找不到该玩家：id 无效，或该昵称还没登录过一次' };
      else {
        const items = String(q.get('items') || '').split(',').map(s => s.trim()).filter(Boolean).map(s => {
          const i = s.lastIndexOf(':');
          if (i < 0) return { n: s, k: 1 };
          return { n: s.slice(0, i).trim(), k: Number(s.slice(i + 1)) || 1 };
        }).filter(x => x.n);
        const m = sendMail(p, {
          title: q.get('title') || '系统信件', body: q.get('body') || '',
          stones: Number(q.get('stones') || 0), items, from: '管理员'
        });
        push(p);
        store.audit(String(pid), 'admin_mail', { mail: m.id, title: m.title }, 'sent');
        out = { ok: true, to: String(pid), mail: m, note: '玩家在线会立即看到；离线下次登录也能领' };
      }
    } else if (u === '/admin/mail_all') {
      // v0.4.18：给所有已建角色的账号发一封运营信（可带元石/物品附件）。
      // 参数：tag（幂等标记，同 tag 的玩家不会重复收）/ title / body / stones / items=名:数量,名:数量
      const tag = String(q.get('tag') || '').trim();
      const title = String(q.get('title') || '系统信件');
      const body = String(q.get('body') || '');
      const stones = Math.max(0, Math.floor(Number(q.get('stones') || 0)) || 0);
      const items = String(q.get('items') || '').split(',').map(x => x.trim()).filter(Boolean).map(x => {
        const i = x.lastIndexOf(':');
        if (i < 0) return { n: x, k: 1 };
        return { n: x.slice(0, i).trim(), k: Number(x.slice(i + 1)) || 1 };
      }).filter(x => x.n);
      // v0.4.18 护栏：没有 tag 就没有幂等；空信只会给全服塞垃圾。两者任一不满足直接拒绝，绝不广播。
      if (!tag || (!stones && !items.length)) {
        out = { ok: false,
          error: 'tag 必填（幂等标记），且 stones 与 items 至少要有一个',
          hint: '例：/admin/mail_all?tag=test_1201&stones=1000&title=测试服福利' };
      } else {
        const list = store.accounts() || [];
        let done = 0, skipped = 0, dup = 0;
        const seen = {};
        for (const a of list) {
          const id = String(a.account_id || a.accountId || '');
          if (!id || seen[id]) continue;
          seen[id] = 1;
          const p = playerOf(id);
          if (!p) { skipped++; continue; }                   // 只建了账号、还没创角
          if (Array.isArray(p.mail) && p.mail.some(m => m && m.tag === tag)) { dup++; continue; }
          sendMail(p, { tag, title, body, stones, items, from: '蛊仙传' });
          push(p); done++;
        }
        store.flush();
        store.audit('', 'admin_mail_all', { tag, title, stones, items: items.length, done, skipped, dup }, 'sent');
        out = { ok: true, tag, title, stones, done, skipped, dup,
          note: '只发给已建角色的账号；同 tag 不会重复发，重发换一个 tag' };
      }
    } else if (u === '/admin/stones_all') {
      // v0.4.17 测试服：给所有已建角色的账号发元石。n 缺省 1000。
      const n = Math.floor(Number(q.get('n') || 1000));
      const list = store.accounts() || [];
      let done = 0, skipped = 0;
      const seen = {};
      for (const a of list) {
        const id = String(a.account_id || a.accountId || '');
        if (!id || seen[id]) continue;
        seen[id] = 1;
        const p = playerOf(id);
        if (!p) { skipped++; continue; }          // 只建了账号、还没创角
        p.stones = Number(p.stones || 0) + n;
        log(p, '测试服福利：元石 +' + n);
        savePlayer(p); push(p); done++;
      }
      store.flush();
      store.audit('', 'admin_stones_all', { n, done, skipped }, 'sent');
      out = { ok: true, n, done, skipped, note: '只发给已建角色的账号；未创角账号已跳过' };
    } else if (u === '/admin/codes') out = { ok: true, codes: codes() };
    else if (u === '/admin/audit') out = { ok: true, rows: store.auditTail(Number(q.get('n') || 20)) };
    else if (u === '/admin/flush') out = { ok: store.flush(), snapFile: store.snapFile, fileMode: store.fileMode };
    else out = { ok: false, msg: '未知管理命令' };
  } catch (e) { out = { ok: false, msg: e.message }; }
  return send(out);
}

// 公开监听后不能把整个工程目录摊开：只放行客户端真正需要的一级静态文件。
// server/ 下除 client.html 之外（源码、运行时数据、存档、tools、docs、bat、py）一律 403。
const PUBLIC_EXT = new Set(['.html', '.js', '.json', '.css', '.png', '.jpg', '.jpeg',
  '.gif', '.svg', '.ico', '.md', '.txt', '.woff', '.woff2']);
function publicAllowed(u) {
  if (u === '/health' || u === '/server/client.html') return true;
  // v0.1.6 立绘图鉴：只放行 server/ 下的扁平立绘 png，不摊开 server/ 其它内容
  if (/^\/server\/lh_[A-Za-z0-9_]+\.png$/.test(u)) return true;
  // v0.1.0：热更新目录下只放行 manifest 与打包好的资源文件，私钥/脚本一律不外露
  if (/^\/hotfix\/[A-Za-z0-9._-]+$/.test(u) && !u.includes('..')) {
    return /\.(json|zip|html|js|css|png|jpg|txt)$/i.test(u);
  }
  const parts = u.split('/').filter(Boolean);
  if (parts.length !== 1) return false;
  if (!PUBLIC_EXT.has(path.extname(u).toLowerCase())) return false;
  if (/codes\.json|\.db$|\.snapshot\.json$|清空存档|删除账号/i.test(u)) return false;
  return true;
}
function healthJSON(req) {
  const h = String(req.headers.host || '');
  let hv = (BUILD_DOC && BUILD_DOC.build_id) || 'v0.1.0';
  try {
    const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'hotfix', 'manifest.json'), 'utf8'));
    const pl = (mf && mf.payload) ? JSON.parse(mf.payload) : mf;   // v0.1.x 清单是 {payload,sig}
    if (pl && pl.version) hv = pl.version + (pl.disabled ? '(disabled)' : '');
  } catch (e) {}
  return { ok: true, app: '蛊仙传', build: (BUILD_DOC && BUILD_DOC.build_id) || 'v0.1.0',
    base: BUILD_BASE, hotfix: hv, hotfix_endpoint: '/hotfix/manifest.json',
    listen: HOST, port: PORT, host: h, ws: 'ws://' + h, time: Date.now(),
      online: online.size, grace: grace.size, net: NET.info(),
      patch: NET.bandwidth(),
      tap: { mapRows: TAPMAP.stats().rows, openapi: 'v4_mac_basic_info',
        region: 'CN', clientId: TAP_CONF.clientId, fallback: true } };   // C-1 / 步骤 6 / Tap 接入概况
}
function serve(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('method not allowed'); }
  let u;
  try { u = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch (e) { res.writeHead(400); return res.end('bad request'); }
  if (u === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(healthJSON(req)));
  }
  // C-1 / L0：每日健康面板与聚合接口，复用管理端的「仅本机」判定
  if (u === '/net/daily' || u === '/net/dashboard' || u === '/net/ground') {
    if (!isLocalReq(req)) { res.writeHead(403); return res.end('forbidden'); }
    const qd = new URL(req.url, 'http://localhost').searchParams;
    if (u === '/net/ground') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify(NET.ground()));
    }
    if (u === '/net/daily') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify(NET.daily(qd.get('day') || '')));
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(NET.dashboardHTML());
  }
  if (u.startsWith('/admin/')) return adminRoute(req, res, u);
  if (u === '/' || u === '/client.html') u = '/server/client.html';
  if (/^\/lh_[A-Za-z0-9_]+\.png$/.test(u)) u = '/server' + u;
  if (!publicAllowed(u) || u.includes('..')) { res.writeHead(403); return res.end('forbidden'); }
  // 热更新文件落在 ROOT/hotfix/（两级目录设计不变：ROOT=/opt/qms，server/ 是子目录）
  const isHotfix = u.startsWith('/hotfix/');
  const f = isHotfix ? path.join(ROOT, 'hotfix', u.slice('/hotfix/'.length))
                     : path.join(ROOT, u);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found: ' + u); }
    let body = buf;
    if (u === '/server/client.html' && process.env.QM_AUTO_WS === '1') {
      // 3l：默认地址已写死为 ws://lindeyuming.dns.army:8787 且默认锁定，
      // 因此默认不再按页面 host 覆盖。仅 QM_AUTO_WS=1 时为本地/自测开启 host 跟随。
      const inject = '<script id="qmIPv6AutoWs">/* 服务端注入：ws 目标跟随页面地址 */' +
        '(function(){try{var e=document.getElementById("url");if(!e)return;' +
        'e.value=(location.protocol==="https:"?"wss:":"ws:")+"//"+location.host;' +
        '}catch(x){}})();</script>';
      const s = buf.toString('utf8'), k = s.lastIndexOf('</body>');
      body = Buffer.from(k > 0 ? (s.slice(0, k) + inject + s.slice(k)) : (s + inject), 'utf8');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream',
      'Cache-Control': 'no-store', 'Content-Length': body.length });
    if (req.method === 'HEAD') return res.end();
    res.end(body);
  });
}

const httpServer = http.createServer(serve);
const hub = ws.attach(httpServer, {
  onOpen(c) { c.send({ type: 'hello_ack', msg: '青茅山权威服务端已连接，请发送 hello 意图',
    motd: '客户端只发意图 · 服务端裁决 · event_id 幂等' }); },
  onText(c, text) {
    let msg; try { msg = JSON.parse(text); } catch (e) { return c.send({ type: 'error', msg: '非法 JSON' }); }
    enqueue(c, msg);
  },
  onClose(c) {
    try { NET.resetPatch(c); } catch (e) {}   // 步骤 6：宽限期不持有整份快照
    // v0.1.2：不立刻删 online / 结束切磋，保留现场给重连。
    // ws.js 已把 c.closed=true，c.send() 会安全空转；online.size 在宽限期内仍算在线（不算挂机）。
    if (!c.accountId || online.get(c.accountId) !== c) return;
    let inSpar = false;
    try {
      const pp = playerOf(c.accountId);
      inSpar = !!(pp && pp.fight && pp.fight.sparId);
    } catch (e) {}
    c.graceUntil = Date.now() + (inSpar ? GRACE_SPAR_MS : GRACE_IDLE_MS);
    grace.set(c.accountId, c);
  }
});

/** 枚举本机可对外地址，IPv6 按 URL 规范加方括号；过滤回环 / 链路本地 / ULA */
function publicAddrs(port, fam) {
  const out = [];
  try {
    for (const list of Object.values(os.networkInterfaces() || {}))
      for (const a of (list || [])) {
        if (!a || a.internal || !a.address) continue;
        if (fam === 'IPv4' && a.family === 'IPv6') continue;
        if (fam === 'IPv6' && HOST !== '::' && a.family === 'IPv4') continue;
        const x = String(a.address).split('%')[0];
        if (a.family === 'IPv6' && /^(::1|fe80|fc|fd)/i.test(x)) continue;
        if (a.family === 'IPv4' && /^169\.254\./.test(x)) continue;
        const h = a.family === 'IPv6' ? '[' + x + ']' : x;
        out.push({ url: 'http://' + h + ':' + port + '/client.html', ws: 'ws://' + h + ':' + port });
      }
  } catch (e) {}
  return out;
}
function listenLog() {
  const a = httpServer.address() || {}, fam = String(a.family || '');
  const dual = fam === 'IPv6' && HOST === '::';
  const loopOnly = HOST === '::1' || HOST === '127.0.0.1';
  const desc = fam === 'IPv6'
    ? (HOST === '::' ? '（IPv6 双栈，同时接受 IPv4 映射连接）'
       : HOST === '::1' ? '（仅本机 IPv6 回环）' : '（IPv6）')
    : '（IPv4' + (HOST === '::' ? '；IPv6 不可用已自动回退' : '') + '）';
  const L = [
    '============================================================',
    ' 青茅山 · 权威服务端已启动',
    ' 监听        ' + HOST + ' : ' + PORT + ' ' + desc
  ];
  if (fam === 'IPv4' || dual) L.push(' 本机 IPv4   http://127.0.0.1:' + PORT + '/client.html');
  if (fam === 'IPv6') L.push(' 本机 IPv6   http://[::1]:' + PORT + '/client.html');
  L.push(' 单机原型    http://' + (fam === 'IPv6' && !dual ? '[::1]' : '127.0.0.1') +
    ':' + PORT + '/青茅山.html');
  const ext = publicAddrs(PORT, fam);
  if (loopOnly) {
    L.push(' 对外地址   当前仅监听回环，外部设备无法连接；去掉 HOST 或设 HOST=:: 才对外开放');
  } else if (ext.length) {
    L.push(' 可对外地址（复制给测试者；IPv6 的方括号不能省）：');
    for (const x of ext) L.push('   ' + x.url + '   →   WebSocket 填 ' + x.ws);
  } else L.push(' 可对外地址（未探测到非回环地址，请检查网卡 / 安全组 / 路由器 IPv6）');
  L.push(' 联通探测    curl "http://<上面的地址>/health"',
    ' 数据库      ' + (process.env.DB || path.join(__dirname, 'data', 'qingmao.db')),
    ' 持久化      ' + (store.fileMode ? 'SQLite 文件（WAL）' : '内存 SQLite + 原子快照 ' + store.snapFile),
    ' 邀请码      ' + codes().join(', '),
    ' 账号管理    node server/admin.js list | rename <id> <新昵称> | addcode <邀请码>  （3m 起注册即进，无需审核）',
    ' ------------------------------------------------------------',
    ' 公网测试提示：放行 TCP ' + PORT + '（IPv6 安全组 / 光猫 / 系统防火墙都要放）；',
    ' 客户端地址栏用上面的 http URL 打开，服务端地址会自动回填，无需手改；',
    ' /admin/ 管理端点仍仅本机可访问；建议先换掉默认邀请码：',
    '   node server/admin.js addcode <新邀请码>',
    '============================================================');
  console.log(L.join('\n'));
}
// 显式传 '::'（等价于不传 host，但更明确）；系统无 IPv6 时自动回退到不传 host，
// 避免 EAFNOSUPPORT 让整个服务端起不来。HOST 由调用方显式指定时不回退。
function bind(host, allowFallback) {
  const onErr = e => {
    if (allowFallback && ['EAFNOSUPPORT', 'EADDRNOTAVAIL', 'EINVAL'].indexOf(e.code) >= 0) {
      console.warn('[监听] ' + host + ' 不可用（' + e.code + '），回退到「不传 host」由系统决定');
      httpServer.removeAllListeners('error');
      bind(null, false);
    } else {
      console.error('[监听失败] ' + (e && e.message ? e.message : String(e)));
      process.exit(1);
    }
  };
  httpServer.once('error', onErr);
  const ready = () => {
    httpServer.removeListener('error', onErr);
    httpServer.on('error', e => console.error('[HTTP] ' + (e && e.message ? e.message : String(e))));
    listenLog();
  };
  if (host) httpServer.listen(PORT, host, ready);
  else httpServer.listen(PORT, ready);
}
bind(HOST, HOST === '::');
setInterval(worldTick, 1000);

// 优雅退出
process.on('SIGINT', () => { console.log('\n[exit] 保存 world 并关闭数据库'); persistWorld(); store.close(); process.exit(0); });

/* 2U_CORE_APPLIED */

/* 2U_PROTO_APPLIED */
