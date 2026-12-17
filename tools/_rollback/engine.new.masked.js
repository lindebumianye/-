/* =========================================================================
 * engine.js —— 青茅山 · 权威判定引擎（零 DOM / 零依赖）
 *
 * 前端（青茅山.html / server/client.html）与服务端（server/index.js）
 * 共用同一份常量与纯函数，避免「客户端算一套、服务端算一套」。
 *   Node:      const E = require('./engine.js')
 *   Browser:   <script src="engine.js"></script>  → window.ENGINE
 *
 * 铁律：本文件不碰 DOM、不碰 Date.now()（月相由调用方传 date）、
 *       所有随机判定接受外部注入的 rng() —— 联机时 rng 必须来自服务端。
 * ========================================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ENGINE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /** 昵称归一化：去控制字符 / 全角空格转半角 / 折叠空白 / 去首尾 / 小写 / 截长。
   *  双端共用，唯一性判定必须基于归一化值，避免「甲 」「 甲」「ＡＢＣ」「abc」绕过。 */
  function normNick(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\u3000/g, ' ')
      .trim().replace(/\s+/g, ' ')
      .toLowerCase().slice(0, CFG.NICK_MAX);
  }

  // ---------------- 常量（权威口径） ----------------
  const CFG = {
    stepMs: 200, p11_20: 0.95, p20: 0.95, decay: 0.01, capStep: 50, seaCap: 0.99,
    idleTh: 60, idleMul: 0.5, DAYS_PER_YEAR: 365, REAL_SEC_PER_DAY: 3600 / 365,
    startAge: 15, maxAge: 100, DAILY_HEAL: 0.15, REFRESH_DAY: 5, NICK_MAX: 16,
    MONTHS: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    KO_STONE: 0.10, KO_HP: 0.20,
    KO_DAYS: 0.5,                 // 第九轮：昏迷 5 现实秒 → 0.5 游戏天
    KO_SEC_DEPRECATED: 5,        // 旧值，仅登记，不再参与判定
    SHOP_BUY: 10, SHOP_SELL: 5,
    EXP_BASE: 500, EXP_SMALL: 1.3, EXP_BIG: 2.5, WIN_EXP: 50, WIN_STONE: 5,
    WIN_EXP_SMALL: 1.2, WIN_EXP_BIG: 1.4,
    LEVEL_MANUAL: true,
    SPAR_HP_WEIGHT: 20, SPAR_ZHUAN_WEIGHT: 5, SPAR_XIAO_WEIGHT: 2, SPAR_JITTER: 10,
    SPAR_MAX_ACTIONS: 40,           // 切磋僵持上限：超过按剩余血量比例裁定
    KAI_DOT_SIZE: 14,               // 暂定：光点直径 px
    KAI_VISION_RANGE: 120,          // 暂定：视线范围半径 px
    KAI_VISION_ANGLE: 90,           // 暂定：视线扇形张角 度
    KAI_TRAIL_SPEED: 140,           // 暂定：轨迹流动速度 px/s（Q106 判定合适，不改）
    KAI_DOT_ADVANCE_PER_STEP: 0.12, // 第十五轮：光点/视线同步前移，每步 px（原 1.1 过快会错开）
    KAI_DOT_ADVANCE_MAX: 6,         // 第十五轮：最大前移 px
    TASK_TIMEOUT_PENALTY: 0.10,
    DAILY_ZY_HEAL: 0.15,
    QIAO_SLOTS_BASE: 3, QIAO_SLOTS_SMALL: 2, QIAO_SLOTS_BIG: 5,
    DANGER_COST: { '竹林': 8, '竹林深处': 16 },
    ENCOUNTER_MODE: 'danger-to-danger', IDLE_MODE: 'offline',
    START_DATE: '第 1 年 1 月 1 日',
    QIAO_BASE: 1000, HP_BASE: 300, SPEED_BASE: 10, POWER_BASE: 50,
    POWER_SMALL: 1.1, POWER_BIG: 1.5,
    // v0.5.31：空窍随大阶改为 ×4.2（原 ×2.2）。五成真元：一转 500 / 二转 2100 / 三转 8820
    // 标准见《设定_蛊虫数值与图鉴标准.md》——真元池与蛊消耗同按这个口径走，跨转压制靠它拉开
    HP_SMALL: 1.2, HP_BIG: 1.6, QIAO_BIG: 4.2, SPEED_SMALL: 2, SPEED_BIG: 10,
    TRACK_MAX: 100, DROP_RATE: 0.20, LP_BIAS: 0.5,
    ENEMY_SPEED: 8, ATK_ENEMY: 25, ENEMY_HP_MUL: 0.6,
    // 阶段2s：速度值（人物≈10 / 野怪≈8）与 TRACK_MAX=100 均不变，只提高每 tick 推进量。
    // 服务端 / 单机都是 50ms 一 tick：0.2 → 1.0 后，速度10 从 50 tick(2.5s) 降到 10 tick(0.5s)。
    // 相对先手关系不变（仍按速度降序取 ready），进度条 / 日志「走满 100」口径不变。
    TICK_UNITS: 1.0,
    TASK_DAYS: 30, TASK_STONE: 8, TASK_MERIT: 5,
    MOVE_SEC: 0.2,
    ENCOUNTER: { '竹林': 0.25, '竹林深处': 0.40 },
    BOAR: { hp: 300, atk: 40, speed: 8 },
    // 阶段2b 启用：野猪王（用户：血500 / 攻60 / 速12）
    BOAR_KING: { hp: 500, atk: 60, speed: 12 },
    // v0.4.12：战斗阵位。敌方最多 5 个（野外/秘境普通层随机 1~3 只）；
    // 我方 5 个（玩家居中占 1，其余 4 格给召唤物与被奴役野兽），空位不渲染。
    ENEMY_SLOTS: 5, ALLY_SLOTS: 5,
    // 多敌时单体下调：血 ×0.75、攻 ×0.7（单只不动，实测再调）
    MULTI_HP_MUL: 0.75, MULTI_ATK_MUL: 0.7,
    TAME_MAX_CHANCE: 0.95,          // 奴役成功率上限（留 5% 意外）
    TAME_HP_STEP: 0.10,             // 每掉 10% 血 → +10% 成功率（见 tameChance）
    // 阶段2a 登记留档；阶段2b 起由 ENCOUNTER_SPLIT 实际生效
    ENCOUNTER_DEEP_PENDING: { '竹林深处': { '野猪': 0.40, '野猪王': 0.15 } },
    // Q136 按推荐：同一次 roll 分段，0~normal 普通 / normal~normal+boss 首领 / 其余无事
    ENC_NORMAL: 0.40, ENC_BOSS: 0.15,
    ENCOUNTER_SPLIT: { normal: 0.40, boss: 0.15 },
    BOAR_CD: 3, BOAR_PITY: 8,
    // 蛊虫加强方案（手册数值加强版 §二）：按蛊虫自身转数缩放绝对数值
    GU_TIERS: {
      1: { 缩放: 1,  单体: 50,  群体: 40,  护盾: 80,   治疗: 40,  冷却: 1, 真元: 50 },
      2: { 缩放: 3,  单体: 210, 群体: 180, 护盾: 360,  治疗: 180, 冷却: 2, 真元: 60 },
      3: { 缩放: 10, 单体: 950, 群体: 800, 护盾: 1600, 治疗: 850, 冷却: 3, 真元: 70 },
      4: { 缩放: 30, 单体: 2850,群体: 2400,护盾: 4800, 治疗: 2550,冷却: 4, 真元: 100 },
      // 阶段2e：手册 §1.2 五转档位（×100），随四至五转蛊虫一并收录
      5: { 缩放: 100, 单体: 9500, 群体: 8000, 护盾: 16000, 治疗: 8500, 冷却: 5, 真元: 150 }
    },
    MERIT_RATE: 0.4, GU_SELL: { 1: 10, 2: 30, 3: 80 },
    /* ===== v0.5.35：蛊铺 / 行商 / 赌石（元石口径）=====
       蛊的「买价」原本不存在（功绩商店走功绩、掉落白给），这里第一次定元石买价。
       锚点：一转 60（打野猪一场 5 元石、悬赏 8、族俸 2 → 约 12 场换一只），
       每升一转 ×4，三转 900 是中期目标，五转 12000 只能靠长期积累。 */
    SHOP_GU_PRICE: { 1: 60, 2: 240, 3: 900, 4: 3200, 5: 12000 },
    PEDDLER_MAT_MARKUP: 1.15,     // 行商材料：比商铺贵 15%
    PEDDLER_GU_MARKUP: 1.25,      // 行商蛊虫：比蛊铺贵 25%（他跑腿赚差价）
    PEDDLER_MAT_N: 8,             // 行商每次摆 8 种材料
    PEDDLER_GU_N: 3,              // 行商每次摆 3 只蛊
    /* 行商点位：三寨走坐标（寨门内第一格主路，站在「路」上就能遇到），
       两城走地块名（城市里铺天盖地的「商队棚户」就是行商落脚处，不必改地图一格）。 */
    PEDDLER_SITES: [
      { id: 'guyue',    名称: '驼铃行商·沙九',   属地: '古月寨',     r: 67, c: 120, 转数: [1, 2, 3] },
      { id: 'xiongjia', 名称: '皮毛行商·巴图',   属地: '熊家寨',     r: 67, c: 100, 转数: [1, 2, 3] },
      { id: 'baijia',   名称: '药草行商·柳三娘', 属地: '白家寨',     r: 87, c: 110, 转数: [1, 2, 3] },
      { id: 'shangjia', 名称: '行商·贾六',       属地: '商家·商家城', tile: '商队棚户', 转数: [2, 3, 4] },
      { id: 'tiejia',   名称: '行商·铁算盘',     属地: '铁家·万程山', tile: '商队棚户', 转数: [2, 3, 4] }
    ],
    /* 赌石五档：档名 → 对应转数。5% 开出该转的蛊，其余出材料包或退回元石。
       price 与「蛊价」的比例决定暴富感：特等 3500 开出五转（值 12000）≈ 3.4 倍。 */
    GAMBLE_TIERS: [
      { key: '杂等', 转: 1, 价: 30,   材料件: [1, 2],     材料种: 1 },
      { key: '下等', 转: 2, 价: 90,   材料件: [3, 6],     材料种: 2 },
      { key: '中等', 转: 3, 价: 300,  材料件: [10, 20],   材料种: 2 },
      { key: '高等', 转: 4, 价: 1000, 材料件: [32, 64],   材料种: 3 },
      { key: '特等', 转: 5, 价: 3500, 材料件: [110, 220], 材料种: 3 }
    ],
    GAMBLE_GU_P: 0.05,            // 出蛊概率
    GAMBLE_MAT_P: 0.60,           // 出材料概率（其余退回元石）
    GAMBLE_STONE_MIN: 0.30,       // 退回元石：档价的 30%~80%
    GAMBLE_STONE_MAX: 0.80,
    BAG_CATS: ['材料', '食物', '蛊虫', '配方'], QTY_MAX_BUY: 99,
    TALENT_DAILY: { '丁等': 0.008, '丙等': 0.012, '乙等': 0.016, '甲等': 0.02 },  // 第十四轮更正
    STONE_BUFF_DAILY: 0.02, STONE_BUFF_DAYS: 2, STONE_BUFF_MAX: 99, STONE_BUFF_LOCK: 97,
    REST_HP: 0.20, REST_ZY: 0.35,
    // 第九轮：酒肆 / 客栈
    WINE: { name: '青竹酒', buy: 10, sell: 5, damageMul: 1.05, speedDelta: -5, days: 1 },
    INN_HEAL: 1.0,              // 客栈休息：回满血（暂定）
    // 第九轮：图鉴
    CODEX_COLUMNS: 5,
    // 第十轮：材料图鉴 / 家主阁 / 月相词条
    CODEX_KINDS: ['蛊虫', '材料'],
    MAT_CATS: ['植物 / 草类', '矿物 / 石料', '兽材 / 血肉', '火焰（仙材）', '美酒 / 香料', '特殊物质 / 能量'],
    MOON_PHASES: ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'],
    // 阶段2r / A09·B35：八相按手册 §三 143~150 原文接入，仅带〔月相〕词条的蛊生效，Boss 不吃月相。
    // valueMul 作用于伤害 / 护盾 / 治疗 / 增益绝对数值；costMul 作用于真元消耗；cdCut / cdCutPct 作用于冷却。
    MOON_PHASE_FX: [
      { 相:'新月',   valueMul:1.20, costMul:1.00, cdCut:0, cdCutPct:0,    note:'基础属性+20%' },
      { 相:'蛾眉月', valueMul:1.00, costMul:0.50, cdCut:0, cdCutPct:0,    note:'真元消耗-50%' },
      { 相:'上弦月', valueMul:1.00, costMul:1.00, cdCut:0, cdCutPct:0.50, note:'冷却-50%（降幅至少1回合）' },
      { 相:'盈凸月', valueMul:1.40, costMul:1.10, cdCut:0, cdCutPct:0,    note:'真元+10%，伤害/护盾/治疗+40%' },
      { 相:'满月',   valueMul:1.80, costMul:1.00, cdCut:2, cdCutPct:0,    note:'伤害/治疗+50% × 基础属性+20%，冷却-2' },
      { 相:'亏凸月', valueMul:0.95, costMul:1.05, cdCut:0, cdCutPct:0,    note:'真元+5%、伤害-5%（仅参与结算的蛊）' },
      { 相:'下弦月', valueMul:1.00, costMul:1.00, cdCut:0, cdCutPct:0,
        禁疗:1, 破盾加成:0.20, note:'赋予1回合禁疗；被护盾抵挡则伤害+20%' },
      { 相:'残月',   valueMul:1.00, costMul:1.00, cdCut:0, cdCutPct:0,
        最大生命附带:0.05, 吸血:0.50, note:'附带目标最大生命5%伤害；伤害50%回自身' }
    ],
    MOON_PHASE_MUL: [1.20, 1.00, 1.00, 1.40, 1.80, 0.95, 1.00, 1.00],
    STATUS_DOT: 0.02,          // 灼烧 / 中毒 / 冻伤：每层每回合扣最大生命 1%
    SUMMON_RATIO: 0.6,         // G6 召唤位按主怪攻击 60% 结算（不生成独立单位）
    // 阶段2r：B07 地点参与寻路避让 / B17 外来蛊炼化 / B23 标记分类 / B31 冒险层
    PLACE_AVOID_COST: 3,
    REFINE_DAYS: [2, 5],
    ADVENTURE_LIFE_DAYS: 3650,
    MARK_KINDS: ['资源', '危险', '任务', '其他'],
    MARK_COLORS: { '资源':'#e8c46a', '危险':'#e0685f', '任务':'#6fa8dc', '其他':'#9aa39b' },
    CLAN_STIPEND: { stone: 2, merit: 1, perMonth: true },  // 家主阁最小钩子（暂定）
    // 阶段2o：一次行动只可释放 1 只蛊虫 / 1 个杀招；杀招表未建，接口先留
    CAST_LIMIT: 1,
    KILLMOVE_ENABLED: false,
    // 第九轮：三次开窍后只选一个，不重刷
    KAI_REBRUSH: false,
    REBIRTH_CONFIRM: true,
    DEATH_FREEZE: true,          // Q11：到期冻结实体 / 强制结束战斗
    grades: [
      { max: 10, name: '无资质' }, { max: 20, name: '丁等' }, { max: 30, name: '丙等' },
      { max: 40, name: '乙等' }, { max: 50, name: '甲等' }
    ]
  };

  /* === TUNING_BEGIN === 由 建调参.py 生成，勿手改；单一来源 runtime/调参.json === */
const TUNING = {
  "版本": "v0.4.5",
  "说明": "高频调参单一来源：改这里 → 跑 runtime/建调参.py → 契约回归。引擎生成块与服务端副本由脚本产出，勿手改。",
  "战斗": {
    "潮湿": {
      "每层加成": 0.05,
      "上限": 3
    },
    "隐身减伤": 0.5,
    "闪避基础": 0.3,
    "召唤位": {
      "血系数": 0.5,
      "攻系数": 0.6,
      "上限": 3
    },
    "炼蛊失败": {
      "死亡": 0.3,
      "残损": 0.6,
      "完好": 0.1,
      "残损天数": 3
    },
    "昏迷现实秒": 5,
    "虚弱": {
      "伤害系数": 0.85,
      "阈值饱食": 30
    },
    "命中基础": 0.95,
    "速度命中步长": 3,
    "速度命中增量": 0.01,
    "命中下限": 0.1
  },
  "真元": {
    "曲线": [
      0,
      36,
      165,
      700,
      2800,
      11200,
      50000,
      210000,
      900000
    ]
  },
  "养蛊": {
    "饱食衰减每小时": 2,
    "同材料日上限": 8,
    "成长上限": [
      0,
      100,
      140,
      180,
      220,
      260
    ],
    "喜食": {
      "排名": 8,
      "最低匹配": 0.78,
      "饱食": 40,
      "成长": 3
    },
    "能吃": {
      "排名": 30,
      "最低匹配": 0.55,
      "饱食": 25,
      "成长": 1
    },
    "六维权重": {
      "F": 4,
      "M": 2,
      "R": 4,
      "S": 5,
      "同元素加成": 0.15,
      "归一化分母": 4
    }
  },
  "经济": {
    "买价": 10,
    "卖价": 5,
    "功勋折算": 0.4,
    "任务": {
      "天数": 30,
      "元石": 8,
      "功勋": 5
    },
    "客栈回满": 1.0,
    "打坐": {
      "血": 0.2,
      "真元": 0.35
    },
    "悬赏超时惩罚": 0.05,
    "合炼天数": [
      1,
      2
    ]
  },
  "成长": {
    "打怪经验": 80,
    "每日回复倍率": 2,
    "游戏年现实秒": 14400
  },
  "猎场": {
    "上限": 9,
    "衰减天数": 10
  },
  "秘境": {
    "每批数量": [
      10,
      20
    ],
    "刷新游戏年": 1,
    "档位权重": [
      40,
      30,
      18,
      9,
      3
    ],
    "单批上限4转": 2,
    "单批上限5转": 1,
    "掉落": {
      "同转": 0.2,
      "越一转": 0.1,
      "变异": 0.03
    },
    "次数": {
      "小秘境每人每实例": 1,
      "小秘境每人每日": 3,
      "大型每人每日": 2
    },
    "元石": {
      "小": [
        30,
        80
      ],
      "大低": 120,
      "大中": 200,
      "大高": 300
    },
    "大型": {
      "花酒传承": {
        "转数档": 2,
        "层数": 3,
        "元石": 120,
        "材料份数": 3,
        "血系数": 0.5,
        "攻系数": 30,
        "速": 8,
        "每层血倍": 1.4,
        "每层攻倍": 1.3,
        "每层速加": 1,
        "首领血倍": 1.6,
        "首领攻倍": 1.4
      }
    }
  },
  "洞府": {
    "灵田格": 2,
    "储物格": 20,
    "搬迁冷却天": 7,
    "生长分钟": {
      "基础": 30,
      "进阶": 90
    },
    "每日收获上限": 2,
    "打坐倍率": 0.5,
    "收获份数": 2,
    "种子最高档": 2,
    "邀请上限": 8
  },
  "蜕变": {
    "变异概率": 0.2,
    "变异伤害加成": [
      5,
      10
    ],
    "成长清零": true
  }
};
// 消除双口径：GU_TIERS 模板真元以真元曲线为准
[1,2,3,4,5].forEach(function(t){ CFG.GU_TIERS[t].真元 = TUNING.真元.曲线[t]; });
/* === TUNING_END === */

/* === WORLD_GRID_BEGIN === 由 建南疆地图.py 生成，勿手改 === */
  const WORLD = {
    rows: 300, cols: 400,
    grid: [
<<LONGLINE len=2008 md5=dc3a2ab0>>
<<LONGLINE len=2008 md5=dc3a2ab0>>
<<LONGLINE len=2008 md5=67441ef3>>
<<LONGLINE len=2008 md5=eb7ed6cc>>
<<LONGLINE len=2008 md5=a250602f>>
<<LONGLINE len=2008 md5=2c6c4bd7>>
<<LONGLINE len=2008 md5=ce904bd2>>
<<LONGLINE len=2008 md5=282b4a80>>
<<LONGLINE len=2008 md5=112eae40>>
<<LONGLINE len=2008 md5=48bc5939>>
<<LONGLINE len=2008 md5=0515baa3>>
<<LONGLINE len=2008 md5=cb5d0e88>>
<<LONGLINE len=2008 md5=f9c35dc0>>
<<LONGLINE len=2008 md5=fd42cb5e>>
<<LONGLINE len=2008 md5=da74e443>>
<<LONGLINE len=2008 md5=9e716cf1>>
<<LONGLINE len=2008 md5=267e5d79>>
<<LONGLINE len=2008 md5=1f2cbba9>>
<<LONGLINE len=2008 md5=0d3f6e2a>>
<<LONGLINE len=2008 md5=c782bc5d>>
<<LONGLINE len=2008 md5=cd819ef9>>
<<LONGLINE len=2008 md5=c4c8ff0f>>
<<LONGLINE len=2008 md5=e088db92>>
<<LONGLINE len=2008 md5=b8d2db04>>
<<LONGLINE len=2008 md5=af2bffcd>>
<<LONGLINE len=2008 md5=f876a4bd>>
<<LONGLINE len=2008 md5=88a9aa6b>>
<<LONGLINE len=2008 md5=cb06707c>>
<<LONGLINE len=2008 md5=eaee9a46>>
<<LONGLINE len=2008 md5=2b58fb33>>
<<LONGLINE len=2008 md5=e92e12a1>>
<<LONGLINE len=2008 md5=19c40aa9>>
<<LONGLINE len=2008 md5=b2e0ae92>>
<<LONGLINE len=2008 md5=3f3ec689>>
<<LONGLINE len=2036 md5=ade3b1e9>>
<<LONGLINE len=2060 md5=054e2129>>
<<LONGLINE len=2071 md5=39a816ee>>
<<LONGLINE len=2098 md5=9c5bf1e6>>
<<LONGLINE len=2104 md5=920e789f>>
<<LONGLINE len=2132 md5=dd07061a>>
<<LONGLINE len=2133 md5=e81fb7c9>>
<<LONGLINE len=2146 md5=5239723f>>
<<LONGLINE len=2153 md5=c1aa1600>>
<<LONGLINE len=2175 md5=60dbd420>>
<<LONGLINE len=2161 md5=eb227348>>
<<LONGLINE len=2159 md5=2921ee5f>>
<<LONGLINE len=2126 md5=7d3faa39>>
<<LONGLINE len=2086 md5=67623716>>
<<LONGLINE len=2063 md5=d4ca5c50>>
<<LONGLINE len=2087 md5=6843a82b>>
<<LONGLINE len=2083 md5=32fcb246>>
<<LONGLINE len=2094 md5=d31b5ccc>>
<<LONGLINE len=2104 md5=8c51423a>>
<<LONGLINE len=2143 md5=4a8e770d>>
<<LONGLINE len=2158 md5=b7586426>>
<<LONGLINE len=2189 md5=98c66984>>
<<LONGLINE len=2173 md5=c6edf7ef>>
<<LONGLINE len=2183 md5=4c683838>>
<<LONGLINE len=2176 md5=4ee74d39>>
<<LONGLINE len=2150 md5=f399fffd>>
<<LONGLINE len=2092 md5=fbf060c1>>
<<LONGLINE len=2099 md5=3e43ccdd>>
<<LONGLINE len=2090 md5=2ee428cd>>
<<LONGLINE len=2085 md5=a7ad5c58>>
<<LONGLINE len=2060 md5=7ec8e059>>
<<LONGLINE len=2100 md5=975271b1>>
<<LONGLINE len=2110 md5=ff6d7109>>
<<LONGLINE len=2124 md5=c40a67cc>>
<<LONGLINE len=2124 md5=408c1aee>>
<<LONGLINE len=2176 md5=b79fdf26>>
<<LONGLINE len=2172 md5=c660003c>>
<<LONGLINE len=2160 md5=f7601aed>>
<<LONGLINE len=2153 md5=c020e351>>
<<LONGLINE len=2153 md5=a1aea371>>
<<LONGLINE len=2153 md5=a8d03925>>
<<LONGLINE len=2149 md5=51cd6906>>
<<LONGLINE len=2109 md5=d2b9f941>>
<<LONGLINE len=2075 md5=2c4bc68f>>
<<LONGLINE len=2094 md5=8da3dee8>>
<<LONGLINE len=2117 md5=d40ef84b>>
<<LONGLINE len=2129 md5=a675a15a>>
<<LONGLINE len=2144 md5=be9f6023>>
<<LONGLINE len=2156 md5=4a5838ec>>
<<LONGLINE len=2167 md5=91d3c42c>>
<<LONGLINE len=2197 md5=87f84229>>
<<LONGLINE len=2181 md5=b68b3dae>>
<<LONGLINE len=2190 md5=4b2216b9>>
<<LONGLINE len=2202 md5=70bbfa56>>
<<LONGLINE len=2189 md5=17a44f6e>>
<<LONGLINE len=2196 md5=5f0dd0ce>>
<<LONGLINE len=2193 md5=ef6a8d0a>>
<<LONGLINE len=2223 md5=928e6148>>
<<LONGLINE len=2214 md5=a47f582f>>
<<LONGLINE len=2244 md5=d4557680>>
<<LONGLINE len=2235 md5=cc527e75>>
<<LONGLINE len=2231 md5=149af840>>
<<LONGLINE len=2209 md5=f1852a4f>>
<<LONGLINE len=2162 md5=0aff6b0c>>
<<LONGLINE len=2138 md5=dfa32c0a>>
<<LONGLINE len=2159 md5=96f494b9>>
<<LONGLINE len=2180 md5=34db9e01>>
<<LONGLINE len=2196 md5=a46292c8>>
<<LONGLINE len=2160 md5=e8b81c5c>>
<<LONGLINE len=2172 md5=5c6a60b1>>
<<LONGLINE len=2198 md5=3b629ba9>>
<<LONGLINE len=2243 md5=b3c2d767>>
<<LONGLINE len=2301 md5=1ace0b37>>
<<LONGLINE len=2338 md5=3729a32d>>
<<LONGLINE len=2349 md5=188b185f>>
<<LONGLINE len=2344 md5=347ef76d>>
<<LONGLINE len=2338 md5=09568962>>
<<LONGLINE len=2333 md5=2b8f96eb>>
<<LONGLINE len=2274 md5=d151494e>>
<<LONGLINE len=2267 md5=185765c8>>
<<LONGLINE len=2200 md5=a2c49b24>>
<<LONGLINE len=2239 md5=153aaa70>>
<<LONGLINE len=2207 md5=d345d955>>
<<LONGLINE len=2171 md5=e92ff9cd>>
<<LONGLINE len=2159 md5=7e65323a>>
<<LONGLINE len=2145 md5=94116029>>
<<LONGLINE len=2134 md5=8ce3ebfa>>
<<LONGLINE len=2098 md5=9981ffb5>>
<<LONGLINE len=2074 md5=0fbd5e92>>
<<LONGLINE len=2094 md5=5fbc7b64>>
<<LONGLINE len=2077 md5=827d8709>>
<<LONGLINE len=2111 md5=24506675>>
<<LONGLINE len=2127 md5=7e9ae7d8>>
<<LONGLINE len=2136 md5=d9af3660>>
<<LONGLINE len=2136 md5=dc7cf120>>
<<LONGLINE len=2154 md5=dfad8e35>>
<<LONGLINE len=2142 md5=91786abb>>
<<LONGLINE len=2147 md5=e8bcf98f>>
<<LONGLINE len=2148 md5=4c179309>>
<<LONGLINE len=2148 md5=b5b36b05>>
<<LONGLINE len=2135 md5=2ba36988>>
<<LONGLINE len=2153 md5=4c21a255>>
<<LONGLINE len=2162 md5=87c3efdc>>
<<LONGLINE len=2160 md5=def1d203>>
<<LONGLINE len=2181 md5=1d64e571>>
<<LONGLINE len=2181 md5=bbd6e55e>>
<<LONGLINE len=2160 md5=82b17a0a>>
<<LONGLINE len=2145 md5=5b31ae2d>>
<<LONGLINE len=2107 md5=f3e04b95>>
<<LONGLINE len=2068 md5=997b4fd6>>
<<LONGLINE len=2048 md5=9bc52fa3>>
<<LONGLINE len=2049 md5=79d53d2b>>
<<LONGLINE len=2037 md5=411922f3>>
<<LONGLINE len=2050 md5=ce24c91d>>
<<LONGLINE len=2082 md5=71390e29>>
<<LONGLINE len=2102 md5=960c7078>>
<<LONGLINE len=2112 md5=2e68808d>>
<<LONGLINE len=2113 md5=a1f072b0>>
<<LONGLINE len=2100 md5=815b0f14>>
<<LONGLINE len=2090 md5=8f67a2b7>>
<<LONGLINE len=2088 md5=c5b33283>>
<<LONGLINE len=2086 md5=f594cdc8>>
<<LONGLINE len=2082 md5=858b38ad>>
<<LONGLINE len=2080 md5=20e24ef8>>
<<LONGLINE len=2088 md5=a10b9ae8>>
<<LONGLINE len=2068 md5=6999817c>>
<<LONGLINE len=2068 md5=03224887>>
<<LONGLINE len=2068 md5=4c81e7f0>>
<<LONGLINE len=2085 md5=6a0793c5>>
<<LONGLINE len=2081 md5=245e146d>>
<<LONGLINE len=2114 md5=775b6ed5>>
<<LONGLINE len=2136 md5=7680594e>>
<<LONGLINE len=2125 md5=e1f26342>>
<<LONGLINE len=2142 md5=5e94eb3b>>
<<LONGLINE len=2151 md5=52d482c2>>
<<LONGLINE len=2126 md5=6a56250f>>
<<LONGLINE len=2117 md5=ebe45738>>
<<LONGLINE len=2099 md5=47a9f841>>
<<LONGLINE len=2282 md5=91eee2dc>>
<<LONGLINE len=2272 md5=eb351e2a>>
<<LONGLINE len=2269 md5=540e35b6>>
<<LONGLINE len=2090 md5=c285c2a4>>
<<LONGLINE len=2241 md5=628dc3de>>
<<LONGLINE len=2246 md5=bf784a37>>
<<LONGLINE len=2278 md5=062ad740>>
<<LONGLINE len=2092 md5=16cb886e>>
<<LONGLINE len=2259 md5=0ac1acd8>>
<<LONGLINE len=2252 md5=1e0f68b4>>
<<LONGLINE len=2254 md5=28280e89>>
<<LONGLINE len=2048 md5=52c9d0d8>>
<<LONGLINE len=2242 md5=bc4ca661>>
<<LONGLINE len=2215 md5=a9cdb923>>
<<LONGLINE len=2290 md5=67c4521f>>
<<LONGLINE len=2115 md5=c234e605>>
<<LONGLINE len=2379 md5=8f3fc0db>>
<<LONGLINE len=2440 md5=997d2aa7>>
<<LONGLINE len=2441 md5=e5bb6985>>
<<LONGLINE len=2451 md5=b4e95eb6>>
<<LONGLINE len=2327 md5=6866de82>>
<<LONGLINE len=2479 md5=9d112433>>
<<LONGLINE len=2476 md5=4aa5840a>>
<<LONGLINE len=2468 md5=26ad0501>>
<<LONGLINE len=2475 md5=8bae9b58>>
<<LONGLINE len=2453 md5=327716a1>>
<<LONGLINE len=2439 md5=d59ea1b5>>
<<LONGLINE len=2402 md5=9e617c08>>
<<LONGLINE len=2237 md5=c008d7ad>>
<<LONGLINE len=2279 md5=69dec195>>
<<LONGLINE len=2235 md5=3660ff82>>
<<LONGLINE len=2126 md5=d9ddfceb>>
<<LONGLINE len=2120 md5=21212920>>
<<LONGLINE len=2115 md5=a2cee318>>
<<LONGLINE len=2089 md5=1f10af1d>>
<<LONGLINE len=2122 md5=cc6a72de>>
<<LONGLINE len=2124 md5=f2a84b90>>
<<LONGLINE len=2116 md5=d1712ee8>>
<<LONGLINE len=2087 md5=07b7711b>>
<<LONGLINE len=2112 md5=ff2e23a9>>
<<LONGLINE len=2108 md5=bb11b3de>>
<<LONGLINE len=2113 md5=a71b711a>>
<<LONGLINE len=2093 md5=c5dc6316>>
<<LONGLINE len=2094 md5=1e1252ce>>
<<LONGLINE len=2088 md5=8fede65f>>
<<LONGLINE len=2088 md5=c9df2289>>
<<LONGLINE len=2061 md5=1661d807>>
<<LONGLINE len=2056 md5=36b61111>>
<<LONGLINE len=2050 md5=858f839f>>
<<LONGLINE len=2035 md5=14a64eea>>
<<LONGLINE len=2038 md5=58d23219>>
<<LONGLINE len=2038 md5=0d593cde>>
<<LONGLINE len=2044 md5=74fe3a5b>>
<<LONGLINE len=2044 md5=3642e777>>
<<LONGLINE len=2044 md5=ec201297>>
<<LONGLINE len=2054 md5=58be498a>>
<<LONGLINE len=2060 md5=54224055>>
<<LONGLINE len=2043 md5=8eba9ac6>>
<<LONGLINE len=2047 md5=f7cdfc22>>
<<LONGLINE len=2069 md5=083fbb00>>
<<LONGLINE len=2073 md5=13c6ccea>>
<<LONGLINE len=2078 md5=130d8a5a>>
<<LONGLINE len=2079 md5=8a785c61>>
<<LONGLINE len=2079 md5=75cac1c4>>
<<LONGLINE len=2074 md5=0cc22a01>>
<<LONGLINE len=2071 md5=44aaf131>>
<<LONGLINE len=2049 md5=173962d1>>
<<LONGLINE len=2045 md5=d1360541>>
<<LONGLINE len=2041 md5=9dbe1af7>>
<<LONGLINE len=2033 md5=5aa7b97d>>
<<LONGLINE len=2020 md5=cedd56bd>>
<<LONGLINE len=2040 md5=31753114>>
<<LONGLINE len=2053 md5=518db823>>
<<LONGLINE len=2066 md5=a49a757e>>
<<LONGLINE len=2076 md5=fa07c1b0>>
<<LONGLINE len=2106 md5=8fa19992>>
<<LONGLINE len=2108 md5=88de3dc2>>
<<LONGLINE len=2136 md5=4d6acd0a>>
<<LONGLINE len=2138 md5=be7f9860>>
<<LONGLINE len=2144 md5=aa5a8f24>>
<<LONGLINE len=2139 md5=6a017121>>
<<LONGLINE len=2136 md5=c43fce6e>>
<<LONGLINE len=2107 md5=9401755c>>
<<LONGLINE len=2101 md5=4072c85b>>
<<LONGLINE len=2072 md5=06194e43>>
<<LONGLINE len=2056 md5=45ec1c1c>>
<<LONGLINE len=2031 md5=23129f6c>>
<<LONGLINE len=2024 md5=fa78827e>>
<<LONGLINE len=2019 md5=b796f20e>>
<<LONGLINE len=2017 md5=cf44af32>>
<<LONGLINE len=2018 md5=3125d2f2>>
<<LONGLINE len=2018 md5=da2fce86>>
<<LONGLINE len=2019 md5=079860ee>>
<<LONGLINE len=2017 md5=42008c6f>>
<<LONGLINE len=2018 md5=cf99e88b>>
<<LONGLINE len=2018 md5=125edd9e>>
<<LONGLINE len=2018 md5=438b72e3>>
<<LONGLINE len=2017 md5=a7e32b34>>
<<LONGLINE len=2047 md5=4148950c>>
<<LONGLINE len=2061 md5=621aba21>>
<<LONGLINE len=2070 md5=6d3a1c1c>>
<<LONGLINE len=2078 md5=3db4b442>>
<<LONGLINE len=2106 md5=ee50250d>>
<<LONGLINE len=2106 md5=881fde4b>>
<<LONGLINE len=2112 md5=307ea2eb>>
<<LONGLINE len=2112 md5=7b8bae34>>
<<LONGLINE len=2112 md5=2b56c31e>>
<<LONGLINE len=2105 md5=1fca8d45>>
<<LONGLINE len=2102 md5=1959379a>>
<<LONGLINE len=2076 md5=c3268453>>
<<LONGLINE len=2068 md5=f601872b>>
<<LONGLINE len=2060 md5=007fe881>>
<<LONGLINE len=2044 md5=246e9ff9>>
<<LONGLINE len=2015 md5=aab975e0>>
<<LONGLINE len=2015 md5=76f3e599>>
<<LONGLINE len=2015 md5=fc21ea23>>
<<LONGLINE len=2015 md5=a84cd0dc>>
<<LONGLINE len=2014 md5=0b9fa77e>>
<<LONGLINE len=2015 md5=c0776cda>>
<<LONGLINE len=2014 md5=19a6a7ce>>
<<LONGLINE len=2014 md5=34879a3a>>
<<LONGLINE len=2014 md5=482c7bec>>
<<LONGLINE len=2014 md5=d1d824e7>>
<<LONGLINE len=2013 md5=0e079cfb>>
<<LONGLINE len=2013 md5=ddbf9c30>>
<<LONGLINE len=2014 md5=837e3f09>>
<<LONGLINE len=2013 md5=0b4a1a71>>
<<LONGLINE len=2012 md5=f25b0a84>>
    ],
    REGIONS: {
      "熊家寨": {
        "regionId": "xiongjia",
        "faction": "熊家寨",
        "r0": 65,
        "c0": 94,
        "h": 14,
        "w": 13,
        "innerR0": 66,
        "innerC0": 95,
        "内城高": 10,
        "内城宽": 9,
        "gate": {
          "r": 65,
          "c": 100
        },
        "gateOuter": {
          "r": 64,
          "c": 100
        },
        "birth": {
          "r": 66,
          "c": 100
        },
        "本命蛊": "熊力蛊",
        "流派": [
          "力道",
          "奴道"
        ],
        "建筑": [
          "东坡蜂箱",
          "熊家聚材坊",
          "熊家酒场"
        ],
        "遭遇表": {
          "竹林": 0.25,
          "竹林深处": 0.4
        },
        "危险权重": {
          "竹林": 8,
          "竹林深处": 16
        },
        "有瀑布与花酒传承": false
      },
      "古月寨": {
        "regionId": "guyue",
        "faction": "古月寨",
        "r0": 65,
        "c0": 113,
        "h": 14,
        "w": 13,
        "innerR0": 66,
        "innerC0": 114,
        "内城高": 10,
        "内城宽": 9,
        "gate": {
          "r": 65,
          "c": 120
        },
        "gateOuter": {
          "r": 64,
          "c": 120
        },
        "birth": {
          "r": 66,
          "c": 120
        },
        "本命蛊": "月光蛊",
        "流派": [
          "月道",
          "光道"
        ],
        "建筑": [
          "花酒行商"
        ],
        "遭遇表": {
          "竹林": 0.25,
          "竹林深处": 0.4
        },
        "危险权重": {
          "竹林": 8,
          "竹林深处": 16
        },
        "有瀑布与花酒传承": false
      },
      "白家寨": {
        "regionId": "baijia",
        "faction": "白家寨",
        "r0": 85,
        "c0": 103,
        "h": 14,
        "w": 13,
        "innerR0": 86,
        "innerC0": 104,
        "内城高": 10,
        "内城宽": 9,
        "gate": {
          "r": 85,
          "c": 110
        },
        "gateOuter": {
          "r": 84,
          "c": 110
        },
        "birth": {
          "r": 86,
          "c": 110
        },
        "本命蛊": "溪流蛊",
        "流派": [
          "冰道",
          "水道"
        ],
        "建筑": [
          "醉肆",
          "东坡养鱼鳞盘",
          "白家聚材坊"
        ],
        "遭遇表": {
          "竹林": 0.25,
          "竹林深处": 0.4
        },
        "危险权重": {
          "竹林": 8,
          "竹林深处": 16
        },
        "有瀑布与花酒传承": false
      }
    },
    PLACES: {
      "黄果山": {
        "名称": "黄果山",
        "类别": "资源",
        "r": 42,
        "c": 56,
        "说明": "黄龙江发源，流经首节点",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·上游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "黄果山",
          "深处地形": "黄果山·深处",
          "中心": {
            "r": 42,
            "c": 56
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "玄冥山": {
        "名称": "玄冥山",
        "类别": "危险",
        "r": 52,
        "c": 84,
        "说明": "黄龙江流经第二节点",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·上游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "玄冥山",
          "深处地形": "玄冥山·深处",
          "中心": {
            "r": 52,
            "c": 84
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 156,
          "深处格数": 55,
          "总格数": 211,
          "边缘厚度": 3.7
        }
      },
      "龟背山": {
        "名称": "龟背山",
        "类别": "资源",
        "r": 82,
        "c": 48,
        "说明": "SVG 未画龟背山；阶段2m 降为青茅山核心区内的子地点/地貌名（地名不丢）",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·上游",
        "来源": "文字/示意补位",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "龟背山",
          "深处地形": "龟背山·深处",
          "中心": {
            "r": 82,
            "c": 48
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        }
      },
      "青茅山": {
        "名称": "青茅山",
        "类别": "核心",
        "r": 94,
        "c": 94,
        "说明": "古月/熊家/白家三寨，地下溶洞灵泉，黄龙江流经",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·中游",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "青茅山核心区",
          "边缘地形": "青茅山",
          "深处地形": "",
          "中心": {
            "r": 94,
            "c": 94
          },
          "半径": {
            "rx": 30,
            "ry": 34
          },
          "边缘格数": 2880,
          "深处格数": 0,
          "总格数": 2880,
          "边缘厚度": 0
        }
      },
      "白骨山": {
        "名称": "白骨山",
        "类别": "危险",
        "r": 138,
        "c": 184,
        "说明": "黄龙江流经，荒芜之地，与白骨原相关",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·中游",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "白骨山",
          "深处地形": "白骨山·深处",
          "中心": {
            "r": 138,
            "c": 184
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 153,
          "深处格数": 55,
          "总格数": 208,
          "边缘厚度": 3.7
        }
      },
      "蟾鸣山·贾家": {
        "名称": "蟾鸣山·贾家",
        "类别": "势力",
        "r": 192,
        "c": 170,
        "说明": "形似元宝，三千丈，多沼泽；蟾蛊/蛙蛊/吞江蟾",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·几字中段",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "蟾鸣山·贾家",
          "深处地形": "蟾鸣山·贾家·深处",
          "中心": {
            "r": 192,
            "c": 170
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "悬磁山·雷磁山": {
        "名称": "悬磁山·雷磁山",
        "类别": "危险",
        "r": 202,
        "c": 308,
        "说明": "黄龙江流经，近入海",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·下游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "悬磁山·雷磁山",
          "深处地形": "悬磁山·雷磁山·深处",
          "中心": {
            "r": 202,
            "c": 308
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "黄龙江入海口": {
        "名称": "黄龙江入海口",
        "类别": "资源",
        "r": 277,
        "c": 336,
        "说明": "黄龙江入海",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "黄龙江·入海",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "黄龙江入海口",
          "深处地形": "黄龙江入海口·深处",
          "中心": {
            "r": 277,
            "c": 336
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "花果山": {
        "名称": "花果山",
        "类别": "资源",
        "r": 165,
        "c": 42,
        "说明": "赤龙江流经首节点",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "花果山",
          "深处地形": "花果山·深处",
          "中心": {
            "r": 165,
            "c": 42
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "雷流山": {
        "名称": "雷流山",
        "类别": "危险",
        "r": 155,
        "c": 80,
        "说明": "赤龙江流经，水流湍急",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "雷流山",
          "深处地形": "雷流山·深处",
          "中心": {
            "r": 155,
            "c": 80
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 153,
          "深处格数": 55,
          "总格数": 208,
          "边缘厚度": 3.7
        }
      },
      "百兽山": {
        "名称": "百兽山",
        "类别": "危险",
        "r": 133,
        "c": 132,
        "说明": "赤龙江流经",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "百兽山",
          "深处地形": "百兽山·深处",
          "中心": {
            "r": 133,
            "c": 132
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "紫竹山": {
        "名称": "紫竹山",
        "类别": "资源",
        "r": 175,
        "c": 122,
        "说明": "赤龙江流经",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·中游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "紫竹山",
          "深处地形": "紫竹山·深处",
          "中心": {
            "r": 175,
            "c": 122
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "凤凰山": {
        "名称": "凤凰山",
        "类别": "资源",
        "r": 126,
        "c": 210,
        "说明": "赤龙江流经",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·中游",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "凤凰山",
          "深处地形": "凤凰山·深处",
          "中心": {
            "r": 126,
            "c": 210
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 158,
          "深处格数": 55,
          "总格数": 213,
          "边缘厚度": 3.7
        }
      },
      "火炭山": {
        "名称": "火炭山",
        "类别": "资源",
        "r": 179,
        "c": 222,
        "说明": "赤龙江流经；视野开阔，产火炭石",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·下游",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "火炭山",
          "深处地形": "火炭山·深处",
          "中心": {
            "r": 179,
            "c": 222
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "东南群山": {
        "名称": "东南群山",
        "类别": "群山",
        "r": 191,
        "c": 334,
        "说明": "七十二寨示意区，赤龙江下游",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·下游",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "东南群山",
          "深处地形": "东南群山·深处",
          "中心": {
            "r": 191,
            "c": 334
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 153,
          "深处格数": 55,
          "总格数": 208,
          "边缘厚度": 3.7
        }
      },
      "百炼山": {
        "名称": "百炼山",
        "类别": "资源",
        "r": 72,
        "c": 140,
        "说明": "炼道/木道资源，正魔争夺商业枢纽",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "百炼山",
          "深处地形": "百炼山·深处",
          "中心": {
            "r": 72,
            "c": 140
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "云竹山脉": {
        "名称": "云竹山脉",
        "类别": "资源",
        "r": 106,
        "c": 286,
        "说明": "枪尖竹/云狸，东西纵横大型资源点",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "云竹山脉",
          "深处地形": "云竹山脉·深处",
          "中心": {
            "r": 106,
            "c": 286
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "栖凰顶": {
        "名称": "栖凰顶",
        "类别": "资源",
        "r": 81,
        "c": 312,
        "说明": "凰鸟繁衍下蛋",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "栖凰顶",
          "深处地形": "栖凰顶·深处",
          "中心": {
            "r": 81,
            "c": 312
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "罗家·天蓝山": {
        "名称": "罗家·天蓝山",
        "类别": "势力",
        "r": 110,
        "c": 180,
        "说明": "罗家大本营",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "罗家·天蓝山",
          "深处地形": "罗家·天蓝山·深处",
          "中心": {
            "r": 110,
            "c": 180
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "江心大漩涡·尸皇芋顶天": {
        "名称": "江心大漩涡·尸皇芋顶天",
        "类别": "禁地",
        "r": 195,
        "c": 256,
        "说明": "赤黄交汇江心大漩涡，东北岸尸皇芋顶天；三大超级势力交汇",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "江心交汇",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "江心大漩涡·尸皇芋顶天",
          "深处地形": "江心大漩涡·尸皇芋顶天·深处",
          "中心": {
            "r": 195,
            "c": 256
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "夏家": {
        "名称": "夏家",
        "类别": "势力",
        "r": 139,
        "c": 242,
        "说明": "光道/智道，赤碧江心三大家族之一",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤碧江心",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "夏家",
          "深处地形": "夏家·深处",
          "中心": {
            "r": 139,
            "c": 242
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "巴家": {
        "名称": "巴家",
        "类别": "势力",
        "r": 94,
        "c": 260,
        "说明": "与柴家、夏家关系复杂",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤碧江心",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "巴家",
          "深处地形": "巴家·深处",
          "中心": {
            "r": 94,
            "c": 260
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 156,
          "深处格数": 55,
          "总格数": 211,
          "边缘厚度": 3.7
        }
      },
      "武家·武仪山": {
        "名称": "武家·武仪山",
        "类别": "势力",
        "r": 90,
        "c": 202,
        "说明": "风道，唯一有蛊仙坐镇的顶级势力",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "赤龙江·偏中东",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "武家·武仪山",
          "深处地形": "武家·武仪山·深处",
          "中心": {
            "r": 90,
            "c": 202
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "铁家·万程山": {
  "名称": "铁家·万程山",
  "类别": "势力",
  "r": 113,
  "c": 152,
  "说明": "金道，铁家城黑石城墙，山巅镇魔塔",
  "危险": false,
  "状态": "2026-12-08：椭圆铁家·万程山已删除，原位换成 15×15 山城（冷铁灰 / 黑石 / 金铜）",
  "流域": "赤龙江·附近",
  "来源": "SVG",
  "可进入": true,
  "遇怪": {
    "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
    "怪物": "按地点档位（未挂怪表者复用野猪档）",
    "状态": "已实装"
  },
  "区域": {
    "类型": "铁家城 15×15 山城（从南门上山，纵向结构）",
    "中心": {
      "r": 113,
      "c": 152
    },
    "矩形": {
      "r0": 106,
      "c0": 145,
      "r1": 120,
      "c1": 159
    },
    "总格数": 225,
    "建筑数": 15,
    "结构": "r1 北墙 / r2-6 山顶核心 / r7 内城墙(门洞c9-11) / r8-13 山腰外城 / r14 南墙(主城门c7-9) / r15 城外山道"
  }
},
      "商家·商家城": {
  "名称": "商家·商家城",
  "类别": "势力",
  "r": 182,
  "c": 90,
  "说明": "族长坐骑血龙蝠",
  "危险": false,
  "状态": "2026-12-08：椭圆商家城已删除，原位换成 32×32 六带不规则商家城",
  "流域": "赤龙江·流域",
  "来源": "SVG",
  "可进入": true,
  "遇怪": {
    "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
    "怪物": "按地点档位（未挂怪表者复用野猪档）",
    "状态": "已实装"
  },
  "区域": {
    "类型": "商家城 32×32 不规则六带",
    "中心": {
      "r": 182,
      "c": 90
    },
    "矩形": {
      "r0": 171,
      "c0": 74,
      "r1": 202,
      "c1": 105
    },
    "总格数": 1024,
    "建筑数": 61
  },
  "平移记录": {
    "原矩形": [
      166,
      74,
      197,
      105
    ],
    "新矩形": [
      171,
      74,
      202,
      105
    ],
    "平移": [
      5,
      0
    ],
    "日期": "2026-12-08",
    "依据": "用户「往下面移一点，3~6格」"
  }
},
      "侯家": {
        "名称": "侯家",
        "类别": "势力",
        "r": 148,
        "c": 274,
        "说明": "奴道超级势力",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "江心·东",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "侯家",
          "深处地形": "侯家·深处",
          "中心": {
            "r": 148,
            "c": 274
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 153,
          "深处格数": 55,
          "总格数": 208,
          "边缘厚度": 3.7
        }
      },
      "翼家": {
        "名称": "翼家",
        "类别": "势力",
        "r": 171,
        "c": 306,
        "说明": "水道，偏东南",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "东南·偏东",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "翼家",
          "深处地形": "翼家·深处",
          "中心": {
            "r": 171,
            "c": 306
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "影宗": {
        "名称": "影宗",
        "类别": "势力",
        "r": 118,
        "c": 320,
        "说明": "魂道超级势力",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "东北",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "影宗",
          "深处地形": "影宗·深处",
          "中心": {
            "r": 118,
            "c": 320
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "柴家·人烟山": {
        "名称": "柴家·人烟山",
        "类别": "势力",
        "r": 40,
        "c": 134,
        "说明": "人烟山脉政治中心，超级家族",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "人烟山脉",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "柴家·人烟山",
          "深处地形": "柴家·人烟山·深处",
          "中心": {
            "r": 40,
            "c": 134
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "人烟山脉": {
        "名称": "人烟山脉",
        "类别": "群山",
        "r": 96,
        "c": 44,
        "说明": "七十二寨示意区之一，人烟山脉",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "人烟山脉",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "人烟山脉",
          "深处地形": "人烟山脉·深处",
          "中心": {
            "r": 96,
            "c": 44
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 153,
          "深处格数": 55,
          "总格数": 208,
          "边缘厚度": 3.7
        }
      },
      "西部群山": {
        "名称": "西部群山",
        "类别": "群山",
        "r": 132,
        "c": 64,
        "说明": "七十二寨散布区",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "西部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "西部群山",
          "深处地形": "西部群山·深处",
          "中心": {
            "r": 132,
            "c": 64
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 156,
          "深处格数": 55,
          "总格数": 211,
          "边缘厚度": 3.7
        }
      },
      "乔家": {
        "名称": "乔家",
        "类别": "势力",
        "r": 187,
        "c": 60,
        "说明": "凡人级大型山寨，无蛊仙，地理位置关键",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "西部中心",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "乔家",
          "深处地形": "乔家·深处",
          "中心": {
            "r": 187,
            "c": 60
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 157,
          "深处格数": 55,
          "总格数": 212,
          "边缘厚度": 3.7
        }
      },
      "池家": {
        "名称": "池家",
        "类别": "势力",
        "r": 225,
        "c": 102,
        "说明": "阵道，拥有两座仙蛊屋",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "南疆西部",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "池家",
          "深处地形": "池家·深处",
          "中心": {
            "r": 225,
            "c": 102
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "羊家": {
  "名称": "羊家",
  "类别": "势力",
  "r": 210,
  "c": 60,
  "说明": "魂道",
  "危险": false,
  "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
  "流域": "西南",
  "来源": "SVG",
  "可进入": true,
  "遇怪": {
    "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
    "怪物": "按地点档位（未挂怪表者复用野猪档）",
    "状态": "已实装"
  },
  "区域": {
    "类型": "南疆区域",
    "边缘地形": "羊家",
    "深处地形": "羊家·深处",
    "中心": {
      "r": 210,
      "c": 60
    },
    "半径": {
      "rx": 7.67,
      "ry": 8.76
    },
    "边缘格数": 154,
    "深处格数": 55,
    "总格数": 209,
    "边缘厚度": 3.7
  },
  "左移记录": {
    "原中心": [
      210,
      76
    ],
    "新中心": [
      210,
      60
    ],
    "平移": [
      0,
      -16
    ],
    "日期": "2026-12-08",
    "依据": "用户「往左边移，移到乔家下面差不多」"
  }
},
      "腐臭烂泥山": {
        "名称": "腐臭烂泥山",
        "类别": "资源",
        "r": 214,
        "c": 150,
        "说明": "腐泥/腐臭沼泥/腐泥冻土，毒道荒兽",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "西南·名山",
        "来源": "SVG",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "腐臭烂泥山",
          "深处地形": "腐臭烂泥山·深处",
          "中心": {
            "r": 214,
            "c": 150
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "弑魂大凹地": {
        "名称": "弑魂大凹地",
        "类别": "禁地",
        "r": 250,
        "c": 212,
        "说明": "魔尊幽魂杀招，方圆千里黑灰，魂道道痕/魂雾/魂兽",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "特殊",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "弑魂大凹地",
          "深处地形": "弑魂大凹地·深处",
          "中心": {
            "r": 250,
            "c": 212
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "顽石滩": {
        "名称": "顽石滩",
        "类别": "资源",
        "r": 252,
        "c": 61,
        "说明": "方圆万里天然石场",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "特殊",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "顽石滩",
          "深处地形": "顽石滩·深处",
          "中心": {
            "r": 252,
            "c": 61
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "剑断山谷": {
        "名称": "剑断山谷",
        "类别": "危险",
        "r": 64,
        "c": 248,
        "说明": "仙僵薄青剑光斩断山脉，野生剑道蛊虫",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "特殊",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "剑断山谷",
          "深处地形": "剑断山谷·深处",
          "中心": {
            "r": 64,
            "c": 248
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 157,
          "深处格数": 55,
          "总格数": 212,
          "边缘厚度": 3.7
        }
      },
      "蜈蚣峡谷": {
        "名称": "蜈蚣峡谷",
        "类别": "危险",
        "r": 234,
        "c": 182,
        "说明": "盛产各种蜈蚣",
        "危险": true,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "特殊",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "蜈蚣峡谷",
          "深处地形": "蜈蚣峡谷·深处",
          "中心": {
            "r": 234,
            "c": 182
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 155,
          "深处格数": 55,
          "总格数": 210,
          "边缘厚度": 3.7
        }
      },
      "悲风山脉": {
        "名称": "悲风山脉",
        "类别": "资源",
        "r": 56,
        "c": 326,
        "说明": "绵延十多万里，山势平缓，多风道资源",
        "危险": false,
        "状态": "阶段2m：区域已建，可进入；遇怪按地点档位",
        "流域": "特殊",
        "来源": "文字",
        "可进入": true,
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按地点档位（未挂怪表者复用野猪档）",
          "状态": "已实装"
        },
        "区域": {
          "类型": "南疆区域",
          "边缘地形": "悲风山脉",
          "深处地形": "悲风山脉·深处",
          "中心": {
            "r": 56,
            "c": 326
          },
          "半径": {
            "rx": 7.67,
            "ry": 8.76
          },
          "边缘格数": 154,
          "深处格数": 55,
          "总格数": 209,
          "边缘厚度": 3.7
        }
      },
      "野松林": {
        "名称": "野松林",
        "类别": "危险",
        "r": 87,
        "c": 134,
        "说明": "松林幽深，兽力蛊虫出没。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "野松林",
          "深处地形": "野松林·深处",
          "中心": {
            "r": 87,
            "c": 134
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "狗熊岭": {
        "名称": "狗熊岭",
        "类别": "危险",
        "r": 121,
        "c": 80,
        "说明": "熊家领地边界，犬熊盘踞。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "狗熊岭",
          "深处地形": "狗熊岭·深处",
          "中心": {
            "r": 121,
            "c": 80
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "白骨原": {
        "名称": "白骨原",
        "类别": "资源",
        "r": 45,
        "c": 111,
        "说明": "荒芜平原，遍地骨粉。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "白骨原",
          "深处地形": "白骨原·深处",
          "中心": {
            "r": 45,
            "c": 111
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "黄金山": {
        "名称": "黄金山",
        "类别": "资源",
        "r": 139,
        "c": 91,
        "说明": "露天金矿，青茅山外围。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "黄金山",
          "深处地形": "黄金山·深处",
          "中心": {
            "r": 139,
            "c": 91
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "月兰花海": {
        "名称": "月兰花海",
        "类别": "资源",
        "r": 127,
        "c": 91,
        "说明": "月光蛊食材，月兰成海。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "月兰花海",
          "深处地形": "月兰花海·深处",
          "中心": {
            "r": 127,
            "c": 91
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "地下溶洞·灵泉": {
        "名称": "地下溶洞·灵泉",
        "类别": "资源",
        "r": 71,
        "c": 48,
        "说明": "元石根基，灵泉暗涌。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "地下溶洞·灵泉",
          "深处地形": "地下溶洞·灵泉·深处",
          "中心": {
            "r": 71,
            "c": 48
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "月下竹林": {
        "名称": "月下竹林",
        "类别": "危险",
        "r": 97,
        "c": 70,
        "说明": "酒虫与青竹酒坊所酿，月下竹影最密。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "月下竹林",
          "深处地形": "月下竹林·深处",
          "中心": {
            "r": 97,
            "c": 70
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "山鹿草甸": {
        "名称": "山鹿草甸",
        "类别": "危险",
        "r": 107,
        "c": 83,
        "说明": "血豪鹿王栖居，草药丰茂。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "山鹿草甸",
          "深处地形": "山鹿草甸·深处",
          "中心": {
            "r": 107,
            "c": 83
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "山溪瀑布": {
        "名称": "山溪瀑布",
        "类别": "危险",
        "r": 56,
        "c": 104,
        "说明": "水蜗潜伏，近水易中毒。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "山溪瀑布",
          "深处地形": "山溪瀑布·深处",
          "中心": {
            "r": 56,
            "c": 104
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "猴群石林": {
        "名称": "猴群石林",
        "类别": "危险",
        "r": 113,
        "c": 133,
        "说明": "群攻关卡，石林间猴群成阵。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "猴群石林",
          "深处地形": "猴群石林·深处",
          "中心": {
            "r": 113,
            "c": 133
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "毒虫崖": {
        "名称": "毒虫崖",
        "类别": "危险",
        "r": 74,
        "c": 62,
        "说明": "花酒传承一脉，蛊师毒腺之地。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "毒虫崖",
          "深处地形": "毒虫崖·深处",
          "中心": {
            "r": 74,
            "c": 62
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "狮子岭": {
        "名称": "狮子岭",
        "类别": "危险",
        "r": 92,
        "c": 151,
        "说明": "月痕兽适合栖息之岭。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "狮子岭",
          "深处地形": "狮子岭·深处",
          "中心": {
            "r": 92,
            "c": 151
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "黑棘林": {
        "名称": "黑棘林",
        "类别": "危险",
        "r": 57,
        "c": 128,
        "说明": "大光蛊与月芒蛊方所出。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "黑棘林",
          "深处地形": "黑棘林·深处",
          "中心": {
            "r": 57,
            "c": 128
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "寒潭": {
        "名称": "寒潭",
        "类别": "危险",
        "r": 100,
        "c": 123,
        "说明": "寒潭极冷，火炉蛊可克。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "寒潭",
          "深处地形": "寒潭深处",
          "中心": {
            "r": 100,
            "c": 123
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "铁鳞坡": {
        "名称": "铁鳞坡",
        "类别": "危险",
        "r": 117,
        "c": 113,
        "说明": "山中王盘踞，需战甲方可过。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "铁鳞坡",
          "深处地形": "铁鳞坡·深处",
          "中心": {
            "r": 117,
            "c": 113
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "刺棘林": {
        "名称": "刺棘林",
        "类别": "危险",
        "r": 142,
        "c": 107,
        "说明": "二转防御可过。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "刺棘林",
          "深处地形": "刺棘林·深处",
          "中心": {
            "r": 142,
            "c": 107
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "豺狼领地": {
        "名称": "豺狼领地",
        "类别": "危险",
        "r": 68,
        "c": 84,
        "说明": "兽群群攻之地。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "豺狼领地",
          "深处地形": "豺狼领地·深处",
          "中心": {
            "r": 68,
            "c": 84
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "赤炎坡": {
        "名称": "赤炎坡",
        "类别": "危险",
        "r": 57,
        "c": 115,
        "说明": "推荐月痕蛊应对。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "赤炎坡",
          "深处地形": "赤炎坡·深处",
          "中心": {
            "r": 57,
            "c": 115
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "月兰花田": {
        "名称": "月兰花田",
        "类别": "资源",
        "r": 140,
        "c": 79,
        "说明": "月光蛊出没的花田。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "月兰花田",
          "深处地形": "月兰花田·深处",
          "中心": {
            "r": 140,
            "c": 79
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "大瀑布": {
        "名称": "大瀑布",
        "类别": "资源",
        "r": 45,
        "c": 100,
        "说明": "后山大瀑布。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "大瀑布",
          "深处地形": "大瀑布·深处",
          "中心": {
            "r": 45,
            "c": 100
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "深潭·苦贝": {
        "名称": "深潭·苦贝",
        "类别": "资源",
        "r": 85,
        "c": 61,
        "说明": "苦贝酒原料出处。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "深潭·苦贝",
          "深处地形": "深潭·苦贝·深处",
          "中心": {
            "r": 85,
            "c": 61
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "溪流分支": {
        "名称": "溪流分支",
        "类别": "资源",
        "r": 107,
        "c": 59,
        "说明": "水道路线分支。",
        "危险": false,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "溪流分支",
          "深处地形": "溪流分支·深处",
          "中心": {
            "r": 107,
            "c": 59
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "轰雷山·禁地": {
        "名称": "轰雷山·禁地",
        "类别": "禁地",
        "r": 110,
        "c": 43,
        "说明": "三寨禁地，无人敢入。",
        "危险": true,
        "状态": "地形区域已建 · 功能按各点挂靠，遇怪见 encounter",
        "遇怪": {
          "概率": "边缘低危 普通40% / 深处高危 普通40%+首领15%",
          "怪物": "按 历练点怪物表.json 挂靠，首领只在深处高危格出现",
          "状态": "已实装 · 阶段2c 区域化 / 2d 放大 / 2h 重排"
        },
        "区域": {
          "类型": "青茅山子地点",
          "边缘地形": "轰雷山·禁地",
          "深处地形": "轰雷山·禁地·深处",
          "中心": {
            "r": 110,
            "c": 43
          },
          "半径": {
            "rx": 4.2,
            "ry": 4.8
          },
          "边缘格数": 44,
          "深处格数": 21,
          "总格数": 65,
          "边缘厚度": 2.1
        },
        "可进入": true
      },
      "东坡蜂箱": {
        "名称": "东坡蜂箱",
        "类别": "寨内建筑",
        "归属山寨": "熊家寨",
        "r": 67,
        "c": 104,
        "说明": "大片蜂场，产蜂蜜。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "熊家寨",
          "格位": {
            "r": 4,
            "c": 12
          },
          "边缘地形": "东坡蜂箱",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "熊家聚材坊": {
        "名称": "熊家聚材坊",
        "类别": "寨内建筑",
        "归属山寨": "熊家寨",
        "r": 69,
        "c": 104,
        "说明": "兑换材料的寨属作坊。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "熊家寨",
          "格位": {
            "r": 6,
            "c": 12
          },
          "边缘地形": "熊家聚材坊",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "熊家酒场": {
        "名称": "熊家酒场",
        "类别": "寨内建筑",
        "归属山寨": "熊家寨",
        "r": 71,
        "c": 104,
        "说明": "酿猴豪酒的寨属酒场。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "熊家寨",
          "格位": {
            "r": 8,
            "c": 12
          },
          "边缘地形": "熊家酒场",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "花酒行商": {
        "名称": "花酒行商",
        "类别": "寨内建筑",
        "归属山寨": "古月寨",
        "r": 67,
        "c": 123,
        "说明": "玉皮蛊与酒虫、花酒的行商。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "古月寨",
          "格位": {
            "r": 54,
            "c": 80
          },
          "边缘地形": "花酒行商",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "醉肆": {
        "名称": "醉肆",
        "类别": "寨内建筑",
        "归属山寨": "白家寨",
        "r": 87,
        "c": 113,
        "说明": "白家酒肆，酒旗斜挑。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "白家寨",
          "格位": {
            "r": 98,
            "c": 138
          },
          "边缘地形": "醉肆",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "东坡养鱼鳞盘": {
        "名称": "东坡养鱼鳞盘",
        "类别": "寨内建筑",
        "归属山寨": "白家寨",
        "r": 89,
        "c": 113,
        "说明": "鱼鳞蛊养殖的鳞盘。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "白家寨",
          "格位": {
            "r": 100,
            "c": 138
          },
          "边缘地形": "东坡养鱼鳞盘",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      },
      "白家聚材坊": {
        "名称": "白家聚材坊",
        "类别": "寨内建筑",
        "归属山寨": "白家寨",
        "r": 91,
        "c": 113,
        "说明": "兑换材料的寨属作坊。",
        "危险": false,
        "状态": "已迁回寨内 · 建筑格已落寨墙内 · 功能挂起",
        "遇怪": {
          "状态": "寨内不刷怪",
          "概率": 0,
          "怪物": "无"
        },
        "区域": {
          "类型": "寨内建筑",
          "归属山寨": "白家寨",
          "格位": {
            "r": 102,
            "c": 138
          },
          "边缘地形": "白家聚材坊",
          "说明": "位于寨墙内，不铺野外区域，不刷怪"
        },
        "可进入": true
      }
    },
    PLACE_AREAS: {
      "青茅山": {
        "名称": "青茅山",
        "类别": "核心",
        "边缘": "青茅山",
        "深处": "",
        "r": 94,
        "c": 94,
        "rx": 30,
        "ry": 34,
        "边缘格数": 2880,
        "深处格数": 0,
        "总格数": 2880,
        "边缘厚度": 0,
        "深处比例": 0,
        "流域": "黄龙江·中游",
        "来源": "SVG/方案2m",
        "可进入": true,
        "区域类型": "青茅山核心区"
      },
      "黄果山": {
        "名称": "黄果山",
        "类别": "资源",
        "边缘": "黄果山",
        "深处": "黄果山·深处",
        "r": 42,
        "c": 56,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "黄龙江·上游",
        "来源": "文字",
        "可进入": true
      },
      "玄冥山": {
        "名称": "玄冥山",
        "类别": "危险",
        "边缘": "玄冥山",
        "深处": "玄冥山·深处",
        "r": 52,
        "c": 84,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 156,
        "深处格数": 55,
        "总格数": 211,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "黄龙江·上游",
        "来源": "文字",
        "可进入": true
      },
      "白骨山": {
        "名称": "白骨山",
        "类别": "危险",
        "边缘": "白骨山",
        "深处": "白骨山·深处",
        "r": 138,
        "c": 184,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 153,
        "深处格数": 55,
        "总格数": 208,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "黄龙江·中游",
        "来源": "SVG",
        "可进入": true
      },
      "蟾鸣山·贾家": {
  "名称": "蟾鸣山·贾家",
  "类别": "势力",
  "边缘": "蟾鸣山·贾家",
  "深处": "蟾鸣山·贾家·深处",
  "r": 192,
  "c": 170,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "黄龙江·几字中段",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "悬磁山·雷磁山": {
        "名称": "悬磁山·雷磁山",
        "类别": "危险",
        "边缘": "悬磁山·雷磁山",
        "深处": "悬磁山·雷磁山·深处",
        "r": 202,
        "c": 308,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "黄龙江·下游",
        "来源": "文字",
        "可进入": true
      },
      "黄龙江入海口": {
        "名称": "黄龙江入海口",
        "类别": "资源",
        "边缘": "黄龙江入海口",
        "深处": "黄龙江入海口·深处",
        "r": 277,
        "c": 336,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "黄龙江·入海",
        "来源": "文字",
        "可进入": true
      },
      "花果山": {
        "名称": "花果山",
        "类别": "资源",
        "边缘": "花果山",
        "深处": "花果山·深处",
        "r": 165,
        "c": 42,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true
      },
      "雷流山": {
        "名称": "雷流山",
        "类别": "危险",
        "边缘": "雷流山",
        "深处": "雷流山·深处",
        "r": 155,
        "c": 80,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 153,
        "深处格数": 55,
        "总格数": 208,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true
      },
      "百兽山": {
        "名称": "百兽山",
        "类别": "危险",
        "边缘": "百兽山",
        "深处": "百兽山·深处",
        "r": 133,
        "c": 132,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·上游",
        "来源": "文字",
        "可进入": true
      },
      "紫竹山": {
        "名称": "紫竹山",
        "类别": "资源",
        "边缘": "紫竹山",
        "深处": "紫竹山·深处",
        "r": 175,
        "c": 122,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·中游",
        "来源": "文字",
        "可进入": true
      },
      "凤凰山": {
        "名称": "凤凰山",
        "类别": "资源",
        "边缘": "凤凰山",
        "深处": "凤凰山·深处",
        "r": 126,
        "c": 210,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 158,
        "深处格数": 55,
        "总格数": 213,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·中游",
        "来源": "文字",
        "可进入": true
      },
      "火炭山": {
        "名称": "火炭山",
        "类别": "资源",
        "边缘": "火炭山",
        "深处": "火炭山·深处",
        "r": 179,
        "c": 222,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·下游",
        "来源": "SVG",
        "可进入": true
      },
      "东南群山": {
        "名称": "东南群山",
        "类别": "群山",
        "边缘": "东南群山",
        "深处": "东南群山·深处",
        "r": 191,
        "c": 334,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 153,
        "深处格数": 55,
        "总格数": 208,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "赤龙江·下游",
        "来源": "SVG",
        "可进入": true
      },
      "百炼山": {
        "名称": "百炼山",
        "类别": "资源",
        "边缘": "百炼山",
        "深处": "百炼山·深处",
        "r": 72,
        "c": 140,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true
      },
      "云竹山脉": {
        "名称": "云竹山脉",
        "类别": "资源",
        "边缘": "云竹山脉",
        "深处": "云竹山脉·深处",
        "r": 106,
        "c": 286,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true
      },
      "栖凰顶": {
        "名称": "栖凰顶",
        "类别": "资源",
        "边缘": "栖凰顶",
        "深处": "栖凰顶·深处",
        "r": 81,
        "c": 312,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "碧龙江·上部",
        "来源": "SVG",
        "可进入": true
      },
      "罗家·天蓝山": {
  "名称": "罗家·天蓝山",
  "类别": "势力",
  "边缘": "罗家·天蓝山",
  "深处": "罗家·天蓝山·深处",
  "r": 110,
  "c": 180,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "碧龙江·上部",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "江心大漩涡·尸皇芋顶天": {
        "名称": "江心大漩涡·尸皇芋顶天",
        "类别": "禁地",
        "边缘": "江心大漩涡·尸皇芋顶天",
        "深处": "江心大漩涡·尸皇芋顶天·深处",
        "r": 195,
        "c": 256,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "江心交汇",
        "来源": "SVG",
        "可进入": true
      },
      "夏家": {
  "名称": "夏家",
  "类别": "势力",
  "边缘": "夏家",
  "深处": "夏家·深处",
  "r": 139,
  "c": 242,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 154,
  "深处格数": 55,
  "总格数": 209,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "赤碧江心",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "巴家": {
  "名称": "巴家",
  "类别": "势力",
  "边缘": "巴家",
  "深处": "巴家·深处",
  "r": 94,
  "c": 260,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 156,
  "深处格数": 55,
  "总格数": 211,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "赤碧江心",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "武家·武仪山": {
  "名称": "武家·武仪山",
  "类别": "势力",
  "边缘": "武家·武仪山",
  "深处": "武家·武仪山·深处",
  "r": 90,
  "c": 202,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "赤龙江·偏中东",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "铁家·万程山": {
  "名称": "铁家·万程山",
  "类别": "势力",
  "形状": "15×15 矩形（山城）",
  "r0": 106,
  "c0": 145,
  "r1": 120,
  "c1": 159,
  "r": 113,
  "c": 152,
  "行": 15,
  "列": 15,
  "总格数": 225,
  "建筑数": 15,
  "建筑格数": 73,
  "唯一格名数": 88,
  "可进入": true,
  "流域": "赤龙江·附近",
  "来源": "用户 铁家城15 资料（2026-12-08）",
  "旧椭圆口径_历史": {
    "rx": 7.67,
    "ry": 8.76,
    "边缘格数": 157,
    "深处格数": 55,
    "总格数": 212,
    "边缘厚度": 3.7,
    "范围": "r106..120 c144..160"
  }
},
      "商家·商家城": {
  "名称": "商家·商家城",
  "类别": "势力",
  "形状": "32×32 矩形",
  "r0": 171,
  "c0": 74,
  "r1": 202,
  "c1": 105,
  "r": 182,
  "c": 90,
  "行": 32,
  "列": 32,
  "总格数": 1024,
  "建筑数": 61,
  "可进入": true,
  "流域": "赤龙江·流域",
  "来源": "用户 商家城32 资料（2026-12-08）",
  "旧椭圆口径_历史": {
    "rx": 7.67,
    "ry": 8.76,
    "边缘格数": 153,
    "深处格数": 55,
    "边缘厚度": 3.7
  },
  "平移记录": {
    "原矩形": [
      166,
      74,
      197,
      105
    ],
    "新矩形": [
      171,
      74,
      202,
      105
    ],
    "平移": [
      5,
      0
    ],
    "日期": "2026-12-08",
    "依据": "用户「往下面移一点，3~6格」"
  }
},
      "侯家": {
  "名称": "侯家",
  "类别": "势力",
  "边缘": "侯家",
  "深处": "侯家·深处",
  "r": 148,
  "c": 274,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 153,
  "深处格数": 55,
  "总格数": 208,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "江心·东",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "翼家": {
  "名称": "翼家",
  "类别": "势力",
  "边缘": "翼家",
  "深处": "翼家·深处",
  "r": 171,
  "c": 306,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "东南·偏东",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "影宗": {
  "名称": "影宗",
  "类别": "势力",
  "边缘": "影宗",
  "深处": "影宗·深处",
  "r": 118,
  "c": 320,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "东北",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "柴家·人烟山": {
  "名称": "柴家·人烟山",
  "类别": "势力",
  "边缘": "柴家·人烟山",
  "深处": "柴家·人烟山·深处",
  "r": 40,
  "c": 134,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 154,
  "深处格数": 55,
  "总格数": 209,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "人烟山脉",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "人烟山脉": {
        "名称": "人烟山脉",
        "类别": "群山",
        "边缘": "人烟山脉",
        "深处": "人烟山脉·深处",
        "r": 96,
        "c": 44,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 153,
        "深处格数": 55,
        "总格数": 208,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "人烟山脉",
        "来源": "文字",
        "可进入": true
      },
      "西部群山": {
        "名称": "西部群山",
        "类别": "群山",
        "边缘": "西部群山",
        "深处": "西部群山·深处",
        "r": 132,
        "c": 64,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 156,
        "深处格数": 55,
        "总格数": 211,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "西部",
        "来源": "SVG",
        "可进入": true
      },
      "乔家": {
  "名称": "乔家",
  "类别": "势力",
  "边缘": "乔家",
  "深处": "乔家·深处",
  "r": 187,
  "c": 60,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 157,
  "深处格数": 55,
  "总格数": 212,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "西部中心",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "池家": {
  "名称": "池家",
  "类别": "势力",
  "边缘": "池家",
  "深处": "池家·深处",
  "r": 225,
  "c": 102,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 155,
  "深处格数": 55,
  "总格数": 210,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "南疆西部",
  "来源": "SVG",
  "可进入": true,
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "羊家": {
  "名称": "羊家",
  "类别": "势力",
  "边缘": "羊家",
  "深处": "羊家·深处",
  "r": 210,
  "c": 60,
  "rx": 7.67,
  "ry": 8.76,
  "边缘格数": 154,
  "深处格数": 55,
  "总格数": 209,
  "边缘厚度": 3.7,
  "深处比例": 0.52,
  "流域": "西南",
  "来源": "SVG",
  "可进入": true,
  "左移记录": {
    "原中心": [
      210,
      76
    ],
    "新中心": [
      210,
      60
    ],
    "平移": [
      0,
      -16
    ],
    "日期": "2026-12-08",
    "依据": "用户「往左边移，移到乔家下面差不多」"
  },
  "石墙外层格数": 44,
  "石墙外层口径": "4 邻接边界：区域内且上下左右至少一邻不在区域内（2026-12-08）"
},
      "腐臭烂泥山": {
        "名称": "腐臭烂泥山",
        "类别": "资源",
        "边缘": "腐臭烂泥山",
        "深处": "腐臭烂泥山·深处",
        "r": 214,
        "c": 150,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "西南·名山",
        "来源": "SVG",
        "可进入": true
      },
      "弑魂大凹地": {
        "名称": "弑魂大凹地",
        "类别": "禁地",
        "边缘": "弑魂大凹地",
        "深处": "弑魂大凹地·深处",
        "r": 250,
        "c": 212,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "特殊",
        "来源": "文字",
        "可进入": true
      },
      "顽石滩": {
        "名称": "顽石滩",
        "类别": "资源",
        "边缘": "顽石滩",
        "深处": "顽石滩·深处",
        "r": 252,
        "c": 61,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "特殊",
        "来源": "文字",
        "可进入": true
      },
      "剑断山谷": {
        "名称": "剑断山谷",
        "类别": "危险",
        "边缘": "剑断山谷",
        "深处": "剑断山谷·深处",
        "r": 64,
        "c": 248,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 157,
        "深处格数": 55,
        "总格数": 212,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "特殊",
        "来源": "文字",
        "可进入": true
      },
      "蜈蚣峡谷": {
        "名称": "蜈蚣峡谷",
        "类别": "危险",
        "边缘": "蜈蚣峡谷",
        "深处": "蜈蚣峡谷·深处",
        "r": 234,
        "c": 182,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 155,
        "深处格数": 55,
        "总格数": 210,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "特殊",
        "来源": "文字",
        "可进入": true
      },
      "悲风山脉": {
        "名称": "悲风山脉",
        "类别": "资源",
        "边缘": "悲风山脉",
        "深处": "悲风山脉·深处",
        "r": 56,
        "c": 326,
        "rx": 7.67,
        "ry": 8.76,
        "边缘格数": 154,
        "深处格数": 55,
        "总格数": 209,
        "边缘厚度": 3.7,
        "深处比例": 0.52,
        "流域": "特殊",
        "来源": "文字",
        "可进入": true
      },
      "野松林": {
        "名称": "野松林",
        "类别": "危险",
        "边缘": "野松林",
        "深处": "野松林·深处",
        "r": 87,
        "c": 134,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "狗熊岭": {
        "名称": "狗熊岭",
        "类别": "危险",
        "边缘": "狗熊岭",
        "深处": "狗熊岭·深处",
        "r": 121,
        "c": 80,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "白骨原": {
        "名称": "白骨原",
        "类别": "资源",
        "边缘": "白骨原",
        "深处": "白骨原·深处",
        "r": 45,
        "c": 111,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "黄金山": {
        "名称": "黄金山",
        "类别": "资源",
        "边缘": "黄金山",
        "深处": "黄金山·深处",
        "r": 139,
        "c": 91,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "月兰花海": {
        "名称": "月兰花海",
        "类别": "资源",
        "边缘": "月兰花海",
        "深处": "月兰花海·深处",
        "r": 127,
        "c": 91,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "地下溶洞·灵泉": {
        "名称": "地下溶洞·灵泉",
        "类别": "资源",
        "边缘": "地下溶洞·灵泉",
        "深处": "地下溶洞·灵泉·深处",
        "r": 71,
        "c": 48,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "月下竹林": {
        "名称": "月下竹林",
        "类别": "危险",
        "边缘": "月下竹林",
        "深处": "月下竹林·深处",
        "r": 97,
        "c": 70,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "山鹿草甸": {
        "名称": "山鹿草甸",
        "类别": "危险",
        "边缘": "山鹿草甸",
        "深处": "山鹿草甸·深处",
        "r": 107,
        "c": 83,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "山溪瀑布": {
        "名称": "山溪瀑布",
        "类别": "危险",
        "边缘": "山溪瀑布",
        "深处": "山溪瀑布·深处",
        "r": 56,
        "c": 104,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "猴群石林": {
        "名称": "猴群石林",
        "类别": "危险",
        "边缘": "猴群石林",
        "深处": "猴群石林·深处",
        "r": 113,
        "c": 133,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "毒虫崖": {
        "名称": "毒虫崖",
        "类别": "危险",
        "边缘": "毒虫崖",
        "深处": "毒虫崖·深处",
        "r": 74,
        "c": 62,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "狮子岭": {
        "名称": "狮子岭",
        "类别": "危险",
        "边缘": "狮子岭",
        "深处": "狮子岭·深处",
        "r": 92,
        "c": 151,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "黑棘林": {
        "名称": "黑棘林",
        "类别": "危险",
        "边缘": "黑棘林",
        "深处": "黑棘林·深处",
        "r": 57,
        "c": 128,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "寒潭": {
        "名称": "寒潭",
        "类别": "危险",
        "边缘": "寒潭",
        "深处": "寒潭深处",
        "r": 100,
        "c": 123,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "铁鳞坡": {
        "名称": "铁鳞坡",
        "类别": "危险",
        "边缘": "铁鳞坡",
        "深处": "铁鳞坡·深处",
        "r": 117,
        "c": 113,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "刺棘林": {
        "名称": "刺棘林",
        "类别": "危险",
        "边缘": "刺棘林",
        "深处": "刺棘林·深处",
        "r": 142,
        "c": 107,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "豺狼领地": {
        "名称": "豺狼领地",
        "类别": "危险",
        "边缘": "豺狼领地",
        "深处": "豺狼领地·深处",
        "r": 68,
        "c": 84,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "赤炎坡": {
        "名称": "赤炎坡",
        "类别": "危险",
        "边缘": "赤炎坡",
        "深处": "赤炎坡·深处",
        "r": 57,
        "c": 115,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "月兰花田": {
        "名称": "月兰花田",
        "类别": "资源",
        "边缘": "月兰花田",
        "深处": "月兰花田·深处",
        "r": 140,
        "c": 79,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "大瀑布": {
        "名称": "大瀑布",
        "类别": "资源",
        "边缘": "大瀑布",
        "深处": "大瀑布·深处",
        "r": 45,
        "c": 100,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "深潭·苦贝": {
        "名称": "深潭·苦贝",
        "类别": "资源",
        "边缘": "深潭·苦贝",
        "深处": "深潭·苦贝·深处",
        "r": 85,
        "c": 61,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "溪流分支": {
        "名称": "溪流分支",
        "类别": "资源",
        "边缘": "溪流分支",
        "深处": "溪流分支·深处",
        "r": 107,
        "c": 59,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "轰雷山·禁地": {
        "名称": "轰雷山·禁地",
        "类别": "禁地",
        "边缘": "轰雷山·禁地",
        "深处": "轰雷山·禁地·深处",
        "r": 110,
        "c": 43,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "青茅山·子地点",
        "来源": "原青茅山",
        "可进入": true
      },
      "龟背山": {
        "名称": "龟背山",
        "类别": "资源",
        "边缘": "龟背山",
        "深处": "龟背山·深处",
        "r": 82,
        "c": 48,
        "rx": 4.2,
        "ry": 4.8,
        "边缘格数": 44,
        "深处格数": 21,
        "总格数": 65,
        "边缘厚度": 2.1,
        "深处比例": 0.52,
        "流域": "黄龙江·上游",
        "来源": "文字/示意补位",
        "可进入": true
      }
    },
    PLACE_TILE_MAP: {
      "青茅山": "青茅山",
      "黄果山": "黄果山",
      "黄果山·深处": "黄果山",
      "玄冥山": "玄冥山",
      "玄冥山·深处": "玄冥山",
      "白骨山": "白骨山",
      "白骨山·深处": "白骨山",
      "蟾鸣山·贾家": "蟾鸣山·贾家",
      "蟾鸣山·贾家·深处": "蟾鸣山·贾家",
      "悬磁山·雷磁山": "悬磁山·雷磁山",
      "悬磁山·雷磁山·深处": "悬磁山·雷磁山",
      "黄龙江入海口": "黄龙江入海口",
      "黄龙江入海口·深处": "黄龙江入海口",
      "花果山": "花果山",
      "花果山·深处": "花果山",
      "雷流山": "雷流山",
      "雷流山·深处": "雷流山",
      "百兽山": "百兽山",
      "百兽山·深处": "百兽山",
      "紫竹山": "紫竹山",
      "紫竹山·深处": "紫竹山",
      "凤凰山": "凤凰山",
      "凤凰山·深处": "凤凰山",
      "火炭山": "火炭山",
      "火炭山·深处": "火炭山",
      "东南群山": "东南群山",
      "东南群山·深处": "东南群山",
      "百炼山": "百炼山",
      "百炼山·深处": "百炼山",
      "云竹山脉": "云竹山脉",
      "云竹山脉·深处": "云竹山脉",
      "栖凰顶": "栖凰顶",
      "栖凰顶·深处": "栖凰顶",
      "罗家·天蓝山": "罗家·天蓝山",
      "罗家·天蓝山·深处": "罗家·天蓝山",
      "江心大漩涡·尸皇芋顶天": "江心大漩涡·尸皇芋顶天",
      "江心大漩涡·尸皇芋顶天·深处": "江心大漩涡·尸皇芋顶天",
      "夏家": "夏家",
      "夏家·深处": "夏家",
      "巴家": "巴家",
      "巴家·深处": "巴家",
      "武家·武仪山": "武家·武仪山",
      "武家·武仪山·深处": "武家·武仪山",
      "铁家·万程山": "铁家·万程山",
      "铁家·万程山·深处": "铁家·万程山",
      "商家·商家城": "商家·商家城",
      "商家·商家城·深处": "商家·商家城",
      "侯家": "侯家",
      "侯家·深处": "侯家",
      "翼家": "翼家",
      "翼家·深处": "翼家",
      "影宗": "影宗",
      "影宗·深处": "影宗",
      "柴家·人烟山": "柴家·人烟山",
      "柴家·人烟山·深处": "柴家·人烟山",
      "人烟山脉": "人烟山脉",
      "人烟山脉·深处": "人烟山脉",
      "西部群山": "西部群山",
      "西部群山·深处": "西部群山",
      "乔家": "乔家",
      "乔家·深处": "乔家",
      "池家": "池家",
      "池家·深处": "池家",
      "羊家": "羊家",
      "羊家·深处": "羊家",
      "腐臭烂泥山": "腐臭烂泥山",
      "腐臭烂泥山·深处": "腐臭烂泥山",
      "弑魂大凹地": "弑魂大凹地",
      "弑魂大凹地·深处": "弑魂大凹地",
      "顽石滩": "顽石滩",
      "顽石滩·深处": "顽石滩",
      "剑断山谷": "剑断山谷",
      "剑断山谷·深处": "剑断山谷",
      "蜈蚣峡谷": "蜈蚣峡谷",
      "蜈蚣峡谷·深处": "蜈蚣峡谷",
      "悲风山脉": "悲风山脉",
      "悲风山脉·深处": "悲风山脉",
      "野松林": "野松林",
      "野松林·深处": "野松林",
      "狗熊岭": "狗熊岭",
      "狗熊岭·深处": "狗熊岭",
      "白骨原": "白骨原",
      "白骨原·深处": "白骨原",
      "黄金山": "黄金山",
      "黄金山·深处": "黄金山",
      "月兰花海": "月兰花海",
      "月兰花海·深处": "月兰花海",
      "地下溶洞·灵泉": "地下溶洞·灵泉",
      "地下溶洞·灵泉·深处": "地下溶洞·灵泉",
      "月下竹林": "月下竹林",
      "月下竹林·深处": "月下竹林",
      "山鹿草甸": "山鹿草甸",
      "山鹿草甸·深处": "山鹿草甸",
      "山溪瀑布": "山溪瀑布",
      "山溪瀑布·深处": "山溪瀑布",
      "猴群石林": "猴群石林",
      "猴群石林·深处": "猴群石林",
      "毒虫崖": "毒虫崖",
      "毒虫崖·深处": "毒虫崖",
      "狮子岭": "狮子岭",
      "狮子岭·深处": "狮子岭",
      "黑棘林": "黑棘林",
      "黑棘林·深处": "黑棘林",
      "寒潭": "寒潭",
      "寒潭深处": "寒潭",
      "铁鳞坡": "铁鳞坡",
      "铁鳞坡·深处": "铁鳞坡",
      "刺棘林": "刺棘林",
      "刺棘林·深处": "刺棘林",
      "豺狼领地": "豺狼领地",
      "豺狼领地·深处": "豺狼领地",
      "赤炎坡": "赤炎坡",
      "赤炎坡·深处": "赤炎坡",
      "月兰花田": "月兰花田",
      "月兰花田·深处": "月兰花田",
      "大瀑布": "大瀑布",
      "大瀑布·深处": "大瀑布",
      "深潭·苦贝": "深潭·苦贝",
      "深潭·苦贝·深处": "深潭·苦贝",
      "溪流分支": "溪流分支",
      "溪流分支·深处": "溪流分支",
      "轰雷山·禁地": "轰雷山·禁地",
      "轰雷山·禁地·深处": "轰雷山·禁地",
      "龟背山": "龟背山",
      "龟背山·深处": "龟背山"
    },
    DEEP_TILES: {
      "黄果山·深处": true,
      "玄冥山·深处": true,
      "白骨山·深处": true,
      "蟾鸣山·贾家·深处": true,
      "悬磁山·雷磁山·深处": true,
      "黄龙江入海口·深处": true,
      "花果山·深处": true,
      "雷流山·深处": true,
      "百兽山·深处": true,
      "紫竹山·深处": true,
      "凤凰山·深处": true,
      "火炭山·深处": true,
      "东南群山·深处": true,
      "百炼山·深处": true,
      "云竹山脉·深处": true,
      "栖凰顶·深处": true,
      "罗家·天蓝山·深处": true,
      "江心大漩涡·尸皇芋顶天·深处": true,
      "夏家·深处": true,
      "巴家·深处": true,
      "武家·武仪山·深处": true,
      "铁家·万程山·深处": true,
      "商家·商家城·深处": true,
      "侯家·深处": true,
      "翼家·深处": true,
      "影宗·深处": true,
      "柴家·人烟山·深处": true,
      "人烟山脉·深处": true,
      "西部群山·深处": true,
      "乔家·深处": true,
      "池家·深处": true,
      "羊家·深处": true,
      "腐臭烂泥山·深处": true,
      "弑魂大凹地·深处": true,
      "顽石滩·深处": true,
      "剑断山谷·深处": true,
      "蜈蚣峡谷·深处": true,
      "悲风山脉·深处": true,
      "野松林·深处": true,
      "狗熊岭·深处": true,
      "白骨原·深处": true,
      "黄金山·深处": true,
      "月兰花海·深处": true,
      "地下溶洞·灵泉·深处": true,
      "月下竹林·深处": true,
      "山鹿草甸·深处": true,
      "山溪瀑布·深处": true,
      "猴群石林·深处": true,
      "毒虫崖·深处": true,
      "狮子岭·深处": true,
      "黑棘林·深处": true,
      "寒潭深处": true,
      "铁鳞坡·深处": true,
      "刺棘林·深处": true,
      "豺狼领地·深处": true,
      "赤炎坡·深处": true,
      "月兰花田·深处": true,
      "大瀑布·深处": true,
      "深潭·苦贝·深处": true,
      "溪流分支·深处": true,
      "轰雷山·禁地·深处": true,
      "龟背山·深处": true,
      "竹林深处": true
    },
    RIVER_NAMES: [
      "黄龙江",
      "赤龙江",
      "碧龙江"
    ],
    RIVER_TILES: {
      "黄龙江": [
        [
          41,
          0
        ],
        [
          42,
          0
        ],
        [
          42,
          1
        ],
        [
          42,
          2
        ],
        [
          42,
          3
        ],
        [
          42,
          4
        ],
        [
          42,
          5
        ],
        [
          43,
          0
        ],
        [
          43,
          1
        ],
        [
          43,
          2
        ],
        [
          43,
          3
        ],
        [
          43,
          4
        ],
        [
          43,
          5
        ],
        [
          43,
          6
        ],
        [
          43,
          7
        ],
        [
          43,
          8
        ],
        [
          43,
          9
        ],
        [
          43,
          10
        ],
        [
          44,
          0
        ],
        [
          44,
          1
        ],
        [
          44,
          2
        ],
        [
          44,
          3
        ],
        [
          44,
          4
        ],
        [
          44,
          5
        ],
        [
          44,
          6
        ],
        [
          44,
          7
        ],
        [
          44,
          8
        ],
        [
          44,
          9
        ],
        [
          44,
          10
        ],
        [
          44,
          11
        ],
        [
          44,
          12
        ],
        [
          44,
          13
        ],
        [
          44,
          14
        ],
        [
          44,
          15
        ],
        [
          45,
          5
        ],
        [
          45,
          6
        ],
        [
          45,
          7
        ],
        [
          45,
          8
        ],
        [
          45,
          9
        ],
        [
          45,
          10
        ],
        [
          45,
          11
        ],
        [
          45,
          12
        ],
        [
          45,
          13
        ],
        [
          45,
          14
        ],
        [
          45,
          15
        ],
        [
          45,
          16
        ],
        [
          45,
          17
        ],
        [
          45,
          18
        ],
        [
          45,
          19
        ],
        [
          45,
          20
        ],
        [
          46,
          10
        ],
        [
          46,
          11
        ],
        [
          46,
          12
        ],
        [
          46,
          13
        ],
        [
          46,
          14
        ],
        [
          46,
          15
        ],
        [
          46,
          16
        ],
        [
          46,
          17
        ],
        [
          46,
          18
        ],
        [
          46,
          19
        ],
        [
          46,
          20
        ],
        [
          46,
          21
        ],
        [
          46,
          22
        ],
        [
          46,
          23
        ],
        [
          46,
          24
        ],
        [
          46,
          25
        ],
        [
          47,
          15
        ],
        [
          47,
          16
        ],
        [
          47,
          17
        ],
        [
          47,
          18
        ],
        [
          47,
          19
        ],
        [
          47,
          20
        ],
        [
          47,
          21
        ],
        [
          47,
          22
        ],
        [
          47,
          23
        ],
        [
          47,
          24
        ],
        [
          47,
          25
        ],
        [
          47,
          26
        ],
        [
          47,
          27
        ],
        [
          47,
          28
        ],
        [
          47,
          29
        ],
        [
          47,
          30
        ],
        [
          48,
          20
        ],
        [
          48,
          21
        ],
        [
          48,
          22
        ],
        [
          48,
          23
        ],
        [
          48,
          24
        ],
        [
          48,
          25
        ],
        [
          48,
          26
        ],
        [
          48,
          27
        ],
        [
          48,
          28
        ],
        [
          48,
          29
        ],
        [
          48,
          30
        ],
        [
          48,
          31
        ],
        [
          48,
          32
        ],
        [
          48,
          33
        ],
        [
          48,
          34
        ],
        [
          49,
          25
        ],
        [
          49,
          26
        ],
        [
          49,
          27
        ],
        [
          49,
          28
        ],
        [
          49,
          29
        ],
        [
          49,
          30
        ],
        [
          49,
          31
        ],
        [
          49,
          32
        ],
        [
          49,
          33
        ],
        [
          49,
          34
        ],
        [
          49,
          35
        ],
        [
          49,
          36
        ],
        [
          49,
          37
        ],
        [
          49,
          38
        ],
        [
          49,
          39
        ],
        [
          50,
          30
        ],
        [
          50,
          31
        ],
        [
          50,
          32
        ],
        [
          50,
          33
        ],
        [
          50,
          34
        ],
        [
          50,
          35
        ],
        [
          50,
          36
        ],
        [
          50,
          37
        ],
        [
          50,
          38
        ],
        [
          50,
          39
        ],
        [
          50,
          40
        ],
        [
          50,
          41
        ],
        [
          50,
          42
        ],
        [
          50,
          43
        ],
        [
          50,
          44
        ],
        [
          51,
          34
        ],
        [
          51,
          35
        ],
        [
          51,
          36
        ],
        [
          51,
          37
        ],
        [
          51,
          38
        ],
        [
          51,
          39
        ],
        [
          51,
          40
        ],
        [
          51,
          41
        ],
        [
          51,
          42
        ],
        [
          51,
          43
        ],
        [
          51,
          44
        ],
        [
          51,
          45
        ],
        [
          51,
          46
        ],
        [
          51,
          47
        ],
        [
          51,
          48
        ],
        [
          51,
          49
        ],
        [
          52,
          39
        ],
        [
          52,
          40
        ],
        [
          52,
          41
        ],
        [
          52,
          42
        ],
        [
          52,
          43
        ],
        [
          52,
          44
        ],
        [
          52,
          45
        ],
        [
          52,
          46
        ],
        [
          52,
          47
        ],
        [
          52,
          48
        ],
        [
          52,
          49
        ],
        [
          52,
          50
        ],
        [
          52,
          51
        ],
        [
          52,
          52
        ],
        [
          52,
          53
        ],
        [
          52,
          54
        ],
        [
          53,
          44
        ],
        [
          53,
          45
        ],
        [
          53,
          46
        ],
        [
          53,
          47
        ],
        [
          53,
          48
        ],
        [
          53,
          49
        ],
        [
          53,
          50
        ],
        [
          53,
          51
        ],
        [
          53,
          52
        ],
        [
          53,
          53
        ],
        [
          53,
          54
        ],
        [
          53,
          55
        ],
        [
          53,
          56
        ],
        [
          53,
          57
        ],
        [
          53,
          58
        ],
        [
          53,
          59
        ],
        [
          54,
          49
        ],
        [
          54,
          50
        ],
        [
          54,
          51
        ],
        [
          54,
          52
        ],
        [
          54,
          53
        ],
        [
          54,
          54
        ],
        [
          54,
          55
        ],
        [
          54,
          56
        ],
        [
          54,
          57
        ],
        [
          54,
          58
        ],
        [
          54,
          59
        ],
        [
          54,
          60
        ],
        [
          54,
          61
        ],
        [
          54,
          62
        ],
        [
          54,
          63
        ],
        [
          54,
          64
        ],
        [
          55,
          54
        ],
        [
          55,
          55
        ],
        [
          55,
          56
        ],
        [
          55,
          57
        ],
        [
          55,
          58
        ],
        [
          55,
          59
        ],
        [
          55,
          60
        ],
        [
          55,
          61
        ],
        [
          55,
          62
        ],
        [
          55,
          63
        ],
        [
          55,
          64
        ],
        [
          55,
          65
        ],
        [
          55,
          66
        ],
        [
          56,
          59
        ],
        [
          56,
          60
        ],
        [
          56,
          61
        ],
        [
          56,
          62
        ],
        [
          56,
          63
        ],
        [
          56,
          64
        ],
        [
          56,
          65
        ],
        [
          56,
          66
        ],
        [
          57,
          63
        ],
        [
          57,
          64
        ],
        [
          57,
          65
        ],
        [
          57,
          66
        ],
        [
          58,
          63
        ],
        [
          58,
          64
        ],
        [
          58,
          65
        ],
        [
          58,
          66
        ],
        [
          58,
          67
        ],
        [
          59,
          64
        ],
        [
          59,
          65
        ],
        [
          59,
          66
        ],
        [
          59,
          67
        ],
        [
          59,
          68
        ],
        [
          60,
          65
        ],
        [
          60,
          66
        ],
        [
          60,
          67
        ],
        [
          60,
          68
        ],
        [
          61,
          65
        ],
        [
          61,
          66
        ],
        [
          61,
          67
        ],
        [
          61,
          68
        ],
        [
          62,
          65
        ],
        [
          62,
          66
        ],
        [
          62,
          67
        ],
        [
          62,
          68
        ],
        [
          62,
          69
        ],
        [
          63,
          66
        ],
        [
          63,
          67
        ],
        [
          63,
          68
        ],
        [
          63,
          69
        ],
        [
          64,
          66
        ],
        [
          64,
          67
        ],
        [
          64,
          68
        ],
        [
          64,
          69
        ],
        [
          64,
          70
        ],
        [
          65,
          67
        ],
        [
          65,
          68
        ],
        [
          65,
          69
        ],
        [
          65,
          70
        ],
        [
          66,
          67
        ],
        [
          66,
          68
        ],
        [
          66,
          69
        ],
        [
          66,
          70
        ],
        [
          66,
          71
        ],
        [
          67,
          68
        ],
        [
          67,
          69
        ],
        [
          67,
          70
        ],
        [
          67,
          71
        ],
        [
          68,
          68
        ],
        [
          68,
          69
        ],
        [
          68,
          70
        ],
        [
          68,
          71
        ],
        [
          68,
          72
        ],
        [
          69,
          69
        ],
        [
          69,
          70
        ],
        [
          69,
          71
        ],
        [
          69,
          72
        ],
        [
          69,
          73
        ],
        [
          70,
          70
        ],
        [
          70,
          71
        ],
        [
          70,
          72
        ],
        [
          70,
          73
        ],
        [
          71,
          70
        ],
        [
          71,
          71
        ],
        [
          71,
          72
        ],
        [
          71,
          73
        ],
        [
          71,
          74
        ],
        [
          72,
          71
        ],
        [
          72,
          72
        ],
        [
          72,
          73
        ],
        [
          72,
          74
        ],
        [
          73,
          71
        ],
        [
          73,
          72
        ],
        [
          73,
          73
        ],
        [
          73,
          74
        ],
        [
          73,
          75
        ],
        [
          74,
          72
        ],
        [
          74,
          73
        ],
        [
          74,
          74
        ],
        [
          74,
          75
        ],
        [
          75,
          72
        ],
        [
          75,
          73
        ],
        [
          75,
          74
        ],
        [
          75,
          75
        ],
        [
          75,
          76
        ],
        [
          76,
          73
        ],
        [
          76,
          74
        ],
        [
          76,
          75
        ],
        [
          76,
          76
        ],
        [
          76,
          77
        ],
        [
          77,
          74
        ],
        [
          77,
          75
        ],
        [
          77,
          76
        ],
        [
          77,
          77
        ],
        [
          78,
          74
        ],
        [
          78,
          75
        ],
        [
          78,
          76
        ],
        [
          78,
          77
        ],
        [
          78,
          78
        ],
        [
          79,
          75
        ],
        [
          79,
          76
        ],
        [
          79,
          77
        ],
        [
          79,
          78
        ],
        [
          80,
          75
        ],
        [
          80,
          76
        ],
        [
          80,
          77
        ],
        [
          80,
          78
        ],
        [
          80,
          79
        ],
        [
          81,
          76
        ],
        [
          81,
          77
        ],
        [
          81,
          78
        ],
        [
          81,
          79
        ],
        [
          82,
          76
        ],
        [
          82,
          77
        ],
        [
          82,
          78
        ],
        [
          82,
          79
        ],
        [
          82,
          80
        ],
        [
          83,
          77
        ],
        [
          83,
          78
        ],
        [
          83,
          79
        ],
        [
          83,
          80
        ],
        [
          83,
          81
        ],
        [
          84,
          78
        ],
        [
          84,
          79
        ],
        [
          84,
          80
        ],
        [
          84,
          81
        ],
        [
          85,
          78
        ],
        [
          85,
          79
        ],
        [
          85,
          80
        ],
        [
          85,
          81
        ],
        [
          85,
          82
        ],
        [
          86,
          79
        ],
        [
          86,
          80
        ],
        [
          86,
          81
        ],
        [
          86,
          82
        ],
        [
          86,
          83
        ],
        [
          87,
          80
        ],
        [
          87,
          81
        ],
        [
          87,
          82
        ],
        [
          87,
          83
        ],
        [
          88,
          80
        ],
        [
          88,
          81
        ],
        [
          88,
          82
        ],
        [
          88,
          83
        ],
        [
          88,
          84
        ],
        [
          89,
          81
        ],
        [
          89,
          82
        ],
        [
          89,
          83
        ],
        [
          89,
          84
        ],
        [
          89,
          85
        ],
        [
          90,
          82
        ],
        [
          90,
          83
        ],
        [
          90,
          84
        ],
        [
          90,
          85
        ],
        [
          91,
          82
        ],
        [
          91,
          83
        ],
        [
          91,
          84
        ],
        [
          91,
          85
        ],
        [
          91,
          86
        ],
        [
          92,
          83
        ],
        [
          92,
          84
        ],
        [
          92,
          85
        ],
        [
          92,
          86
        ],
        [
          93,
          83
        ],
        [
          93,
          84
        ],
        [
          93,
          85
        ],
        [
          93,
          86
        ],
        [
          93,
          87
        ],
        [
          94,
          84
        ],
        [
          94,
          85
        ],
        [
          94,
          86
        ],
        [
          94,
          87
        ],
        [
          94,
          88
        ],
        [
          95,
          85
        ],
        [
          95,
          86
        ],
        [
          95,
          87
        ],
        [
          95,
          88
        ],
        [
          95,
          89
        ],
        [
          96,
          86
        ],
        [
          96,
          87
        ],
        [
          96,
          88
        ],
        [
          96,
          89
        ],
        [
          97,
          86
        ],
        [
          97,
          87
        ],
        [
          97,
          88
        ],
        [
          97,
          89
        ],
        [
          97,
          90
        ],
        [
          98,
          87
        ],
        [
          98,
          88
        ],
        [
          98,
          89
        ],
        [
          98,
          90
        ],
        [
          98,
          91
        ],
        [
          99,
          88
        ],
        [
          99,
          89
        ],
        [
          99,
          90
        ],
        [
          99,
          91
        ],
        [
          100,
          88
        ],
        [
          100,
          89
        ],
        [
          100,
          90
        ],
        [
          100,
          91
        ],
        [
          100,
          92
        ],
        [
          101,
          89
        ],
        [
          101,
          90
        ],
        [
          101,
          91
        ],
        [
          101,
          92
        ],
        [
          102,
          89
        ],
        [
          102,
          90
        ],
        [
          102,
          91
        ],
        [
          102,
          92
        ],
        [
          102,
          93
        ],
        [
          103,
          90
        ],
        [
          103,
          91
        ],
        [
          103,
          92
        ],
        [
          103,
          93
        ],
        [
          103,
          94
        ],
        [
          104,
          91
        ],
        [
          104,
          92
        ],
        [
          104,
          93
        ],
        [
          104,
          94
        ],
        [
          104,
          95
        ],
        [
          105,
          92
        ],
        [
          105,
          93
        ],
        [
          105,
          94
        ],
        [
          105,
          95
        ],
        [
          106,
          92
        ],
        [
          106,
          93
        ],
        [
          106,
          94
        ],
        [
          106,
          95
        ],
        [
          106,
          96
        ],
        [
          107,
          93
        ],
        [
          107,
          94
        ],
        [
          107,
          95
        ],
        [
          107,
          96
        ],
        [
          107,
          97
        ],
        [
          108,
          94
        ],
        [
          108,
          95
        ],
        [
          108,
          96
        ],
        [
          108,
          97
        ],
        [
          109,
          94
        ],
        [
          109,
          95
        ],
        [
          109,
          96
        ],
        [
          109,
          97
        ],
        [
          109,
          98
        ],
        [
          110,
          95
        ],
        [
          110,
          96
        ],
        [
          110,
          97
        ],
        [
          110,
          98
        ],
        [
          110,
          99
        ],
        [
          111,
          96
        ],
        [
          111,
          97
        ],
        [
          111,
          98
        ],
        [
          111,
          99
        ],
        [
          111,
          100
        ],
        [
          113,
          97
        ],
        [
          113,
          98
        ],
        [
          113,
          99
        ],
        [
          113,
          100
        ],
        [
          113,
          101
        ],
        [
          114,
          98
        ],
        [
          114,
          99
        ],
        [
          114,
          100
        ],
        [
          114,
          101
        ],
        [
          114,
          102
        ],
        [
          115,
          99
        ],
        [
          115,
          100
        ],
        [
          115,
          101
        ],
        [
          115,
          102
        ],
        [
          115,
          103
        ],
        [
          116,
          99
        ],
        [
          116,
          100
        ],
        [
          116,
          101
        ],
        [
          116,
          102
        ],
        [
          116,
          103
        ],
        [
          117,
          100
        ],
        [
          117,
          101
        ],
        [
          117,
          102
        ],
        [
          117,
          103
        ],
        [
          117,
          104
        ],
        [
          118,
          101
        ],
        [
          118,
          102
        ],
        [
          118,
          103
        ],
        [
          118,
          104
        ],
        [
          118,
          105
        ],
        [
          119,
          101
        ],
        [
          119,
          102
        ],
        [
          119,
          103
        ],
        [
          119,
          104
        ],
        [
          119,
          105
        ],
        [
          120,
          102
        ],
        [
          120,
          103
        ],
        [
          120,
          104
        ],
        [
          120,
          105
        ],
        [
          120,
          106
        ],
        [
          121,
          103
        ],
        [
          121,
          104
        ],
        [
          121,
          105
        ],
        [
          121,
          106
        ],
        [
          121,
          107
        ],
        [
          122,
          104
        ],
        [
          122,
          105
        ],
        [
          122,
          106
        ],
        [
          122,
          107
        ],
        [
          123,
          104
        ],
        [
          123,
          105
        ],
        [
          123,
          106
        ],
        [
          123,
          107
        ],
        [
          123,
          108
        ],
        [
          124,
          105
        ],
        [
          124,
          106
        ],
        [
          124,
          107
        ],
        [
          124,
          108
        ],
        [
          124,
          109
        ],
        [
          125,
          106
        ],
        [
          125,
          107
        ],
        [
          125,
          108
        ],
        [
          125,
          109
        ],
        [
          126,
          106
        ],
        [
          126,
          107
        ],
        [
          126,
          108
        ],
        [
          126,
          109
        ],
        [
          126,
          110
        ],
        [
          127,
          107
        ],
        [
          127,
          108
        ],
        [
          127,
          109
        ],
        [
          127,
          110
        ],
        [
          127,
          111
        ],
        [
          128,
          108
        ],
        [
          128,
          109
        ],
        [
          128,
          110
        ],
        [
          128,
          111
        ],
        [
          128,
          112
        ],
        [
          129,
          108
        ],
        [
          129,
          109
        ],
        [
          129,
          110
        ],
        [
          129,
          111
        ],
        [
          129,
          112
        ],
        [
          130,
          109
        ],
        [
          130,
          110
        ],
        [
          130,
          111
        ],
        [
          130,
          112
        ],
        [
          130,
          113
        ],
        [
          131,
          110
        ],
        [
          131,
          111
        ],
        [
          131,
          112
        ],
        [
          131,
          113
        ],
        [
          131,
          114
        ],
        [
          132,
          111
        ],
        [
          132,
          112
        ],
        [
          132,
          113
        ],
        [
          132,
          114
        ],
        [
          133,
          111
        ],
        [
          133,
          112
        ],
        [
          133,
          113
        ],
        [
          133,
          114
        ],
        [
          133,
          115
        ],
        [
          134,
          112
        ],
        [
          134,
          113
        ],
        [
          134,
          114
        ],
        [
          134,
          115
        ],
        [
          134,
          116
        ],
        [
          135,
          113
        ],
        [
          135,
          114
        ],
        [
          135,
          115
        ],
        [
          135,
          116
        ],
        [
          136,
          113
        ],
        [
          136,
          114
        ],
        [
          136,
          115
        ],
        [
          136,
          116
        ],
        [
          136,
          117
        ],
        [
          137,
          114
        ],
        [
          137,
          115
        ],
        [
          137,
          116
        ],
        [
          137,
          117
        ],
        [
          137,
          118
        ],
        [
          138,
          115
        ],
        [
          138,
          116
        ],
        [
          138,
          117
        ],
        [
          138,
          118
        ],
        [
          138,
          119
        ],
        [
          139,
          115
        ],
        [
          139,
          116
        ],
        [
          139,
          117
        ],
        [
          139,
          118
        ],
        [
          139,
          119
        ],
        [
          140,
          116
        ],
        [
          140,
          117
        ],
        [
          140,
          118
        ],
        [
          140,
          119
        ],
        [
          140,
          120
        ],
        [
          141,
          117
        ],
        [
          141,
          118
        ],
        [
          141,
          119
        ],
        [
          141,
          120
        ],
        [
          141,
          121
        ],
        [
          142,
          118
        ],
        [
          142,
          119
        ],
        [
          142,
          120
        ],
        [
          142,
          121
        ],
        [
          142,
          122
        ],
        [
          143,
          118
        ],
        [
          143,
          119
        ],
        [
          143,
          120
        ],
        [
          143,
          121
        ],
        [
          143,
          122
        ],
        [
          143,
          123
        ],
        [
          144,
          119
        ],
        [
          144,
          120
        ],
        [
          144,
          121
        ],
        [
          144,
          122
        ],
        [
          144,
          123
        ],
        [
          145,
          120
        ],
        [
          145,
          121
        ],
        [
          145,
          122
        ],
        [
          145,
          123
        ],
        [
          145,
          124
        ],
        [
          146,
          121
        ],
        [
          146,
          122
        ],
        [
          146,
          123
        ],
        [
          146,
          124
        ],
        [
          146,
          125
        ],
        [
          147,
          122
        ],
        [
          147,
          123
        ],
        [
          147,
          124
        ],
        [
          147,
          125
        ],
        [
          147,
          126
        ],
        [
          148,
          123
        ],
        [
          148,
          124
        ],
        [
          148,
          125
        ],
        [
          148,
          126
        ],
        [
          148,
          127
        ],
        [
          149,
          123
        ],
        [
          149,
          124
        ],
        [
          149,
          125
        ],
        [
          149,
          126
        ],
        [
          149,
          127
        ],
        [
          149,
          128
        ],
        [
          150,
          124
        ],
        [
          150,
          125
        ],
        [
          150,
          126
        ],
        [
          150,
          127
        ],
        [
          150,
          128
        ],
        [
          150,
          129
        ],
        [
          151,
          125
        ],
        [
          151,
          126
        ],
        [
          151,
          127
        ],
        [
          151,
          128
        ],
        [
          151,
          129
        ],
        [
          151,
          130
        ],
        [
          152,
          126
        ],
        [
          152,
          127
        ],
        [
          152,
          128
        ],
        [
          152,
          129
        ],
        [
          152,
          130
        ],
        [
          152,
          131
        ],
        [
          153,
          127
        ],
        [
          153,
          128
        ],
        [
          153,
          129
        ],
        [
          153,
          130
        ],
        [
          153,
          131
        ],
        [
          157,
          133
        ],
        [
          157,
          134
        ],
        [
          157,
          135
        ],
        [
          157,
          136
        ],
        [
          157,
          137
        ],
        [
          158,
          132
        ],
        [
          158,
          133
        ],
        [
          158,
          134
        ],
        [
          158,
          135
        ],
        [
          158,
          136
        ],
        [
          158,
          137
        ],
        [
          158,
          138
        ],
        [
          159,
          134
        ],
        [
          159,
          135
        ],
        [
          159,
          136
        ],
        [
          159,
          137
        ],
        [
          159,
          138
        ],
        [
          159,
          139
        ],
        [
          159,
          140
        ],
        [
          160,
          135
        ],
        [
          160,
          136
        ],
        [
          160,
          137
        ],
        [
          160,
          138
        ],
        [
          160,
          139
        ],
        [
          160,
          140
        ],
        [
          160,
          141
        ],
        [
          160,
          142
        ],
        [
          161,
          137
        ],
        [
          161,
          138
        ],
        [
          161,
          139
        ],
        [
          161,
          140
        ],
        [
          161,
          141
        ],
        [
          161,
          142
        ],
        [
          161,
          143
        ],
        [
          161,
          144
        ],
        [
          162,
          138
        ],
        [
          162,
          139
        ],
        [
          162,
          140
        ],
        [
          162,
          141
        ],
        [
          162,
          142
        ],
        [
          162,
          143
        ],
        [
          162,
          144
        ],
        [
          162,
          145
        ],
        [
          162,
          146
        ],
        [
          162,
          147
        ],
        [
          163,
          140
        ],
        [
          163,
          141
        ],
        [
          163,
          142
        ],
        [
          163,
          143
        ],
        [
          163,
          144
        ],
        [
          163,
          145
        ],
        [
          163,
          146
        ],
        [
          163,
          147
        ],
        [
          163,
          148
        ],
        [
          163,
          149
        ],
        [
          163,
          150
        ],
        [
          164,
          142
        ],
        [
          164,
          143
        ],
        [
          164,
          144
        ],
        [
          164,
          145
        ],
        [
          164,
          146
        ],
        [
          164,
          147
        ],
        [
          164,
          148
        ],
        [
          164,
          149
        ],
        [
          164,
          150
        ],
        [
          164,
          151
        ],
        [
          164,
          152
        ],
        [
          164,
          153
        ],
        [
          164,
          154
        ],
        [
          164,
          215
        ],
        [
          164,
          216
        ],
        [
          164,
          217
        ],
        [
          164,
          218
        ],
        [
          164,
          219
        ],
        [
          164,
          220
        ],
        [
          164,
          221
        ],
        [
          164,
          222
        ],
        [
          164,
          223
        ],
        [
          164,
          224
        ],
        [
          164,
          225
        ],
        [
          164,
          226
        ],
        [
          164,
          227
        ],
        [
          164,
          228
        ],
        [
          164,
          229
        ],
        [
          164,
          230
        ],
        [
          164,
          231
        ],
        [
          164,
          232
        ],
        [
          164,
          233
        ],
        [
          164,
          234
        ],
        [
          164,
          235
        ],
        [
          164,
          236
        ],
        [
          164,
          237
        ],
        [
          164,
          238
        ],
        [
          164,
          239
        ],
        [
          165,
          144
        ],
        [
          165,
          145
        ],
        [
          165,
          146
        ],
        [
          165,
          147
        ],
        [
          165,
          148
        ],
        [
          165,
          149
        ],
        [
          165,
          150
        ],
        [
          165,
          151
        ],
        [
          165,
          152
        ],
        [
          165,
          153
        ],
        [
          165,
          154
        ],
        [
          165,
          155
        ],
        [
          165,
          156
        ],
        [
          165,
          157
        ],
        [
          165,
          208
        ],
        [
          165,
          209
        ],
        [
          165,
          210
        ],
        [
          165,
          211
        ],
        [
          165,
          212
        ],
        [
          165,
          213
        ],
        [
          165,
          214
        ],
        [
          165,
          215
        ],
        [
          165,
          216
        ],
        [
          165,
          217
        ],
        [
          165,
          218
        ],
        [
          165,
          219
        ],
        [
          165,
          220
        ],
        [
          165,
          221
        ],
        [
          165,
          222
        ],
        [
          165,
          223
        ],
        [
          165,
          224
        ],
        [
          165,
          225
        ],
        [
          165,
          226
        ],
        [
          165,
          227
        ],
        [
          165,
          228
        ],
        [
          165,
          229
        ],
        [
          165,
          230
        ],
        [
          165,
          231
        ],
        [
          165,
          232
        ],
        [
          165,
          233
        ],
        [
          165,
          234
        ],
        [
          165,
          235
        ],
        [
          165,
          236
        ],
        [
          165,
          237
        ],
        [
          165,
          238
        ],
        [
          165,
          239
        ],
        [
          165,
          240
        ],
        [
          165,
          241
        ],
        [
          166,
          147
        ],
        [
          166,
          148
        ],
        [
          166,
          149
        ],
        [
          166,
          150
        ],
        [
          166,
          151
        ],
        [
          166,
          152
        ],
        [
          166,
          153
        ],
        [
          166,
          154
        ],
        [
          166,
          155
        ],
        [
          166,
          156
        ],
        [
          166,
          157
        ],
        [
          166,
          158
        ],
        [
          166,
          159
        ],
        [
          166,
          160
        ],
        [
          166,
          161
        ],
        [
          166,
          162
        ],
        [
          166,
          163
        ],
        [
          166,
          164
        ],
        [
          166,
          201
        ],
        [
          166,
          202
        ],
        [
          166,
          203
        ],
        [
          166,
          204
        ],
        [
          166,
          205
        ],
        [
          166,
          206
        ],
        [
          166,
          207
        ],
        [
          166,
          208
        ],
        [
          166,
          209
        ],
        [
          166,
          210
        ],
        [
          166,
          211
        ],
        [
          166,
          212
        ],
        [
          166,
          213
        ],
        [
          166,
          214
        ],
        [
          166,
          215
        ],
        [
          166,
          216
        ],
        [
          166,
          217
        ],
        [
          166,
          218
        ],
        [
          166,
          219
        ],
        [
          166,
          220
        ],
        [
          166,
          221
        ],
        [
          166,
          222
        ],
        [
          166,
          223
        ],
        [
          166,
          224
        ],
        [
          166,
          225
        ],
        [
          166,
          226
        ],
        [
          166,
          227
        ],
        [
          166,
          228
        ],
        [
          166,
          229
        ],
        [
          166,
          230
        ],
        [
          166,
          231
        ],
        [
          166,
          232
        ],
        [
          166,
          233
        ],
        [
          166,
          234
        ],
        [
          166,
          235
        ],
        [
          166,
          236
        ],
        [
          166,
          237
        ],
        [
          166,
          238
        ],
        [
          166,
          239
        ],
        [
          166,
          240
        ],
        [
          166,
          241
        ],
        [
          166,
          242
        ],
        [
          166,
          243
        ],
        [
          167,
          150
        ],
        [
          167,
          151
        ],
        [
          167,
          152
        ],
        [
          167,
          153
        ],
        [
          167,
          154
        ],
        [
          167,
          155
        ],
        [
          167,
          156
        ],
        [
          167,
          157
        ],
        [
          167,
          158
        ],
        [
          167,
          159
        ],
        [
          167,
          160
        ],
        [
          167,
          161
        ],
        [
          167,
          162
        ],
        [
          167,
          163
        ],
        [
          167,
          164
        ],
        [
          167,
          165
        ],
        [
          167,
          166
        ],
        [
          167,
          167
        ],
        [
          167,
          168
        ],
        [
          167,
          169
        ],
        [
          167,
          170
        ],
        [
          167,
          171
        ],
        [
          167,
          172
        ],
        [
          167,
          173
        ],
        [
          167,
          174
        ],
        [
          167,
          189
        ],
        [
          167,
          190
        ],
        [
          167,
          191
        ],
        [
          167,
          192
        ],
        [
          167,
          193
        ],
        [
          167,
          194
        ],
        [
          167,
          195
        ],
        [
          167,
          196
        ],
        [
          167,
          197
        ],
        [
          167,
          198
        ],
        [
          167,
          199
        ],
        [
          167,
          200
        ],
        [
          167,
          201
        ],
        [
          167,
          202
        ],
        [
          167,
          203
        ],
        [
          167,
          204
        ],
        [
          167,
          205
        ],
        [
          167,
          206
        ],
        [
          167,
          207
        ],
        [
          167,
          208
        ],
        [
          167,
          209
        ],
        [
          167,
          210
        ],
        [
          167,
          211
        ],
        [
          167,
          212
        ],
        [
          167,
          213
        ],
        [
          167,
          214
        ],
        [
          167,
          215
        ],
        [
          167,
          216
        ],
        [
          167,
          217
        ],
        [
          167,
          218
        ],
        [
          167,
          219
        ],
        [
          167,
          220
        ],
        [
          167,
          221
        ],
        [
          167,
          222
        ],
        [
          167,
          223
        ],
        [
          167,
          224
        ],
        [
          167,
          225
        ],
        [
          167,
          226
        ],
        [
          167,
          227
        ],
        [
          167,
          228
        ],
        [
          167,
          229
        ],
        [
          167,
          230
        ],
        [
          167,
          231
        ],
        [
          167,
          232
        ],
        [
          167,
          233
        ],
        [
          167,
          234
        ],
        [
          167,
          235
        ],
        [
          167,
          236
        ],
        [
          167,
          237
        ],
        [
          167,
          238
        ],
        [
          167,
          239
        ],
        [
          167,
          240
        ],
        [
          167,
          241
        ],
        [
          167,
          242
        ],
        [
          167,
          243
        ],
        [
          167,
          244
        ],
        [
          167,
          245
        ],
        [
          168,
          154
        ],
        [
          168,
          155
        ],
        [
          168,
          156
        ],
        [
          168,
          157
        ],
        [
          168,
          158
        ],
        [
          168,
          159
        ],
        [
          168,
          160
        ],
        [
          168,
          161
        ],
        [
          168,
          162
        ],
        [
          168,
          163
        ],
        [
          168,
          164
        ],
        [
          168,
          165
        ],
        [
          168,
          166
        ],
        [
          168,
          167
        ],
        [
          168,
          168
        ],
        [
          168,
          169
        ],
        [
          168,
          170
        ],
        [
          168,
          171
        ],
        [
          168,
          172
        ],
        [
          168,
          173
        ],
        [
          168,
          174
        ],
        [
          168,
          175
        ],
        [
          168,
          176
        ],
        [
          168,
          177
        ],
        [
          168,
          178
        ],
        [
          168,
          179
        ],
        [
          168,
          180
        ],
        [
          168,
          181
        ],
        [
          168,
          182
        ],
        [
          168,
          183
        ],
        [
          168,
          184
        ],
        [
          168,
          185
        ],
        [
          168,
          186
        ],
        [
          168,
          187
        ],
        [
          168,
          188
        ],
        [
          168,
          189
        ],
        [
          168,
          190
        ],
        [
          168,
          191
        ],
        [
          168,
          192
        ],
        [
          168,
          193
        ],
        [
          168,
          194
        ],
        [
          168,
          195
        ],
        [
          168,
          196
        ],
        [
          168,
          197
        ],
        [
          168,
          198
        ],
        [
          168,
          199
        ],
        [
          168,
          200
        ],
        [
          168,
          201
        ],
        [
          168,
          202
        ],
        [
          168,
          203
        ],
        [
          168,
          204
        ],
        [
          168,
          205
        ],
        [
          168,
          206
        ],
        [
          168,
          207
        ],
        [
          168,
          208
        ],
        [
          168,
          209
        ],
        [
          168,
          210
        ],
        [
          168,
          211
        ],
        [
          168,
          212
        ],
        [
          168,
          213
        ],
        [
          168,
          214
        ],
        [
          168,
          215
        ],
        [
          168,
          239
        ],
        [
          168,
          240
        ],
        [
          168,
          241
        ],
        [
          168,
          242
        ],
        [
          168,
          243
        ],
        [
          168,
          244
        ],
        [
          168,
          245
        ],
        [
          168,
          246
        ],
        [
          169,
          157
        ],
        [
          169,
          158
        ],
        [
          169,
          159
        ],
        [
          169,
          160
        ],
        [
          169,
          161
        ],
        [
          169,
          162
        ],
        [
          169,
          163
        ],
        [
          169,
          164
        ],
        [
          169,
          165
        ],
        [
          169,
          166
        ],
        [
          169,
          167
        ],
        [
          169,
          168
        ],
        [
          169,
          169
        ],
        [
          169,
          170
        ],
        [
          169,
          171
        ],
        [
          169,
          172
        ],
        [
          169,
          173
        ],
        [
          169,
          174
        ],
        [
          169,
          175
        ],
        [
          169,
          176
        ],
        [
          169,
          177
        ],
        [
          169,
          178
        ],
        [
          169,
          179
        ],
        [
          169,
          180
        ],
        [
          169,
          181
        ],
        [
          169,
          182
        ],
        [
          169,
          183
        ],
        [
          169,
          184
        ],
        [
          169,
          185
        ],
        [
          169,
          186
        ],
        [
          169,
          187
        ],
        [
          169,
          188
        ],
        [
          169,
          189
        ],
        [
          169,
          190
        ],
        [
          169,
          191
        ],
        [
          169,
          192
        ],
        [
          169,
          193
        ],
        [
          169,
          194
        ],
        [
          169,
          195
        ],
        [
          169,
          196
        ],
        [
          169,
          197
        ],
        [
          169,
          198
        ],
        [
          169,
          199
        ],
        [
          169,
          200
        ],
        [
          169,
          201
        ],
        [
          169,
          202
        ],
        [
          169,
          203
        ],
        [
          169,
          204
        ],
        [
          169,
          205
        ],
        [
          169,
          206
        ],
        [
          169,
          207
        ],
        [
          169,
          208
        ],
        [
          169,
          243
        ],
        [
          169,
          244
        ],
        [
          169,
          245
        ],
        [
          169,
          246
        ],
        [
          169,
          247
        ],
        [
          169,
          248
        ],
        [
          170,
          164
        ],
        [
          170,
          165
        ],
        [
          170,
          166
        ],
        [
          170,
          167
        ],
        [
          170,
          168
        ],
        [
          170,
          169
        ],
        [
          170,
          170
        ],
        [
          170,
          171
        ],
        [
          170,
          172
        ],
        [
          170,
          173
        ],
        [
          170,
          174
        ],
        [
          170,
          175
        ],
        [
          170,
          176
        ],
        [
          170,
          177
        ],
        [
          170,
          178
        ],
        [
          170,
          179
        ],
        [
          170,
          180
        ],
        [
          170,
          181
        ],
        [
          170,
          182
        ],
        [
          170,
          183
        ],
        [
          170,
          184
        ],
        [
          170,
          185
        ],
        [
          170,
          186
        ],
        [
          170,
          187
        ],
        [
          170,
          188
        ],
        [
          170,
          189
        ],
        [
          170,
          190
        ],
        [
          170,
          191
        ],
        [
          170,
          192
        ],
        [
          170,
          193
        ],
        [
          170,
          194
        ],
        [
          170,
          195
        ],
        [
          170,
          196
        ],
        [
          170,
          197
        ],
        [
          170,
          198
        ],
        [
          170,
          199
        ],
        [
          170,
          200
        ],
        [
          170,
          201
        ],
        [
          170,
          247
        ],
        [
          170,
          248
        ],
        [
          170,
          249
        ],
        [
          171,
          174
        ],
        [
          171,
          175
        ],
        [
          171,
          176
        ],
        [
          171,
          177
        ],
        [
          171,
          178
        ],
        [
          171,
          179
        ],
        [
          171,
          180
        ],
        [
          171,
          181
        ],
        [
          171,
          182
        ],
        [
          171,
          183
        ],
        [
          171,
          184
        ],
        [
          171,
          185
        ],
        [
          171,
          186
        ],
        [
          171,
          187
        ],
        [
          171,
          188
        ],
        [
          171,
          189
        ],
        [
          171,
          249
        ],
        [
          171,
          250
        ],
        [
          172,
          251
        ],
        [
          172,
          252
        ],
        [
          173,
          253
        ],
        [
          173,
          254
        ],
        [
          175,
          256
        ],
        [
          176,
          257
        ],
        [
          178,
          266
        ],
        [
          179,
          267
        ],
        [
          180,
          268
        ],
        [
          181,
          269
        ],
        [
          182,
          269
        ],
        [
          182,
          270
        ],
        [
          183,
          271
        ],
        [
          184,
          272
        ],
        [
          186,
          274
        ],
        [
          188,
          275
        ],
        [
          189,
          276
        ],
        [
          190,
          277
        ],
        [
          192,
          279
        ],
        [
          193,
          280
        ],
        [
          197,
          278
        ],
        [
          198,
          279
        ],
        [
          202,
          282
        ],
        [
          203,
          283
        ],
        [
          204,
          284
        ],
        [
          205,
          285
        ],
        [
          206,
          286
        ],
        [
          207,
          286
        ],
        [
          207,
          287
        ],
        [
          208,
          287
        ],
        [
          208,
          288
        ],
        [
          209,
          288
        ],
        [
          210,
          289
        ],
        [
          211,
          289
        ],
        [
          211,
          290
        ],
        [
          211,
          291
        ],
        [
          212,
          290
        ],
        [
          212,
          291
        ],
        [
          213,
          291
        ],
        [
          213,
          292
        ],
        [
          214,
          292
        ],
        [
          214,
          293
        ],
        [
          215,
          292
        ],
        [
          215,
          293
        ],
        [
          215,
          294
        ],
        [
          216,
          293
        ],
        [
          216,
          294
        ],
        [
          216,
          295
        ],
        [
          217,
          294
        ],
        [
          217,
          295
        ],
        [
          217,
          296
        ],
        [
          218,
          295
        ],
        [
          218,
          296
        ],
        [
          219,
          295
        ],
        [
          219,
          296
        ],
        [
          219,
          297
        ],
        [
          220,
          296
        ],
        [
          220,
          297
        ],
        [
          220,
          298
        ],
        [
          220,
          299
        ],
        [
          221,
          297
        ],
        [
          221,
          298
        ],
        [
          221,
          299
        ],
        [
          222,
          297
        ],
        [
          222,
          298
        ],
        [
          222,
          299
        ],
        [
          222,
          300
        ],
        [
          223,
          298
        ],
        [
          223,
          299
        ],
        [
          223,
          300
        ],
        [
          223,
          301
        ],
        [
          224,
          299
        ],
        [
          224,
          300
        ],
        [
          224,
          301
        ],
        [
          224,
          302
        ],
        [
          225,
          300
        ],
        [
          225,
          301
        ],
        [
          225,
          302
        ],
        [
          225,
          303
        ],
        [
          226,
          301
        ],
        [
          226,
          302
        ],
        [
          226,
          303
        ],
        [
          226,
          304
        ],
        [
          227,
          302
        ],
        [
          227,
          303
        ],
        [
          227,
          304
        ],
        [
          227,
          305
        ],
        [
          228,
          303
        ],
        [
          228,
          304
        ],
        [
          228,
          305
        ],
        [
          228,
          306
        ],
        [
          229,
          304
        ],
        [
          229,
          305
        ],
        [
          229,
          306
        ],
        [
          229,
          307
        ],
        [
          230,
          305
        ],
        [
          230,
          306
        ],
        [
          230,
          307
        ],
        [
          230,
          308
        ],
        [
          231,
          306
        ],
        [
          231,
          307
        ],
        [
          231,
          308
        ],
        [
          231,
          309
        ],
        [
          232,
          306
        ],
        [
          232,
          307
        ],
        [
          232,
          308
        ],
        [
          232,
          309
        ],
        [
          233,
          308
        ],
        [
          233,
          309
        ],
        [
          233,
          310
        ],
        [
          233,
          311
        ],
        [
          234,
          308
        ],
        [
          234,
          309
        ],
        [
          234,
          310
        ],
        [
          234,
          311
        ],
        [
          235,
          309
        ],
        [
          235,
          310
        ],
        [
          235,
          311
        ],
        [
          235,
          312
        ],
        [
          235,
          313
        ],
        [
          236,
          310
        ],
        [
          236,
          311
        ],
        [
          236,
          312
        ],
        [
          236,
          313
        ],
        [
          236,
          314
        ],
        [
          237,
          311
        ],
        [
          237,
          312
        ],
        [
          237,
          313
        ],
        [
          237,
          314
        ],
        [
          237,
          315
        ],
        [
          238,
          312
        ],
        [
          238,
          313
        ],
        [
          238,
          314
        ],
        [
          238,
          315
        ],
        [
          238,
          316
        ],
        [
          239,
          313
        ],
        [
          239,
          314
        ],
        [
          239,
          315
        ],
        [
          239,
          316
        ],
        [
          239,
          317
        ],
        [
          240,
          314
        ],
        [
          240,
          315
        ],
        [
          240,
          316
        ],
        [
          240,
          317
        ],
        [
          240,
          318
        ],
        [
          241,
          315
        ],
        [
          241,
          316
        ],
        [
          241,
          317
        ],
        [
          241,
          318
        ],
        [
          241,
          319
        ],
        [
          242,
          316
        ],
        [
          242,
          317
        ],
        [
          242,
          318
        ],
        [
          242,
          319
        ],
        [
          242,
          320
        ],
        [
          243,
          318
        ],
        [
          243,
          319
        ],
        [
          243,
          320
        ],
        [
          243,
          321
        ],
        [
          243,
          322
        ],
        [
          244,
          319
        ],
        [
          244,
          320
        ],
        [
          244,
          321
        ],
        [
          244,
          322
        ],
        [
          244,
          323
        ],
        [
          245,
          320
        ],
        [
          245,
          321
        ],
        [
          245,
          322
        ],
        [
          245,
          323
        ],
        [
          245,
          324
        ],
        [
          246,
          321
        ],
        [
          246,
          322
        ],
        [
          246,
          323
        ],
        [
          246,
          324
        ],
        [
          246,
          325
        ],
        [
          247,
          322
        ],
        [
          247,
          323
        ],
        [
          247,
          324
        ],
        [
          247,
          325
        ],
        [
          247,
          326
        ],
        [
          247,
          327
        ],
        [
          248,
          323
        ],
        [
          248,
          324
        ],
        [
          248,
          325
        ],
        [
          248,
          326
        ],
        [
          248,
          327
        ],
        [
          248,
          328
        ],
        [
          248,
          329
        ],
        [
          249,
          325
        ],
        [
          249,
          326
        ],
        [
          249,
          327
        ],
        [
          249,
          328
        ],
        [
          249,
          329
        ],
        [
          249,
          330
        ],
        [
          250,
          326
        ],
        [
          250,
          327
        ],
        [
          250,
          328
        ],
        [
          250,
          329
        ],
        [
          250,
          330
        ],
        [
          250,
          331
        ],
        [
          251,
          327
        ],
        [
          251,
          328
        ],
        [
          251,
          329
        ],
        [
          251,
          330
        ],
        [
          251,
          331
        ],
        [
          251,
          332
        ],
        [
          251,
          333
        ],
        [
          252,
          328
        ],
        [
          252,
          329
        ],
        [
          252,
          330
        ],
        [
          252,
          331
        ],
        [
          252,
          332
        ],
        [
          252,
          333
        ],
        [
          252,
          334
        ],
        [
          253,
          330
        ],
        [
          253,
          331
        ],
        [
          253,
          332
        ],
        [
          253,
          333
        ],
        [
          253,
          334
        ],
        [
          253,
          335
        ],
        [
          253,
          336
        ],
        [
          254,
          331
        ],
        [
          254,
          332
        ],
        [
          254,
          333
        ],
        [
          254,
          334
        ],
        [
          254,
          335
        ],
        [
          254,
          336
        ],
        [
          254,
          337
        ],
        [
          254,
          338
        ],
        [
          255,
          333
        ],
        [
          255,
          334
        ],
        [
          255,
          335
        ],
        [
          255,
          336
        ],
        [
          255,
          337
        ],
        [
          255,
          338
        ],
        [
          255,
          339
        ],
        [
          256,
          334
        ],
        [
          256,
          335
        ],
        [
          256,
          336
        ],
        [
          256,
          337
        ],
        [
          256,
          338
        ],
        [
          256,
          339
        ],
        [
          256,
          340
        ],
        [
          256,
          341
        ],
        [
          257,
          336
        ],
        [
          257,
          337
        ],
        [
          257,
          338
        ],
        [
          257,
          339
        ],
        [
          257,
          340
        ],
        [
          257,
          341
        ],
        [
          257,
          342
        ],
        [
          257,
          343
        ],
        [
          258,
          338
        ],
        [
          258,
          339
        ],
        [
          258,
          340
        ],
        [
          258,
          341
        ],
        [
          258,
          342
        ],
        [
          258,
          343
        ],
        [
          259,
          340
        ],
        [
          259,
          341
        ],
        [
          259,
          342
        ],
        [
          259,
          343
        ],
        [
          259,
          344
        ],
        [
          260,
          340
        ],
        [
          260,
          341
        ],
        [
          260,
          342
        ],
        [
          260,
          343
        ],
        [
          260,
          344
        ],
        [
          260,
          345
        ],
        [
          261,
          341
        ],
        [
          261,
          342
        ],
        [
          261,
          343
        ],
        [
          261,
          344
        ],
        [
          261,
          345
        ],
        [
          262,
          342
        ],
        [
          262,
          343
        ],
        [
          262,
          344
        ],
        [
          262,
          345
        ],
        [
          262,
          346
        ],
        [
          263,
          342
        ],
        [
          263,
          343
        ],
        [
          263,
          344
        ],
        [
          263,
          345
        ],
        [
          263,
          346
        ],
        [
          263,
          347
        ],
        [
          264,
          343
        ],
        [
          264,
          344
        ],
        [
          264,
          345
        ],
        [
          264,
          346
        ],
        [
          264,
          347
        ],
        [
          264,
          348
        ],
        [
          265,
          344
        ],
        [
          265,
          345
        ],
        [
          265,
          346
        ],
        [
          265,
          347
        ],
        [
          265,
          348
        ],
        [
          266,
          345
        ],
        [
          266,
          346
        ],
        [
          266,
          347
        ],
        [
          266,
          348
        ],
        [
          266,
          349
        ],
        [
          267,
          345
        ],
        [
          267,
          346
        ],
        [
          267,
          347
        ],
        [
          267,
          348
        ],
        [
          267,
          349
        ],
        [
          267,
          350
        ],
        [
          268,
          346
        ],
        [
          268,
          347
        ],
        [
          268,
          348
        ],
        [
          268,
          349
        ],
        [
          268,
          350
        ],
        [
          269,
          347
        ],
        [
          269,
          348
        ],
        [
          269,
          349
        ],
        [
          269,
          350
        ],
        [
          269,
          351
        ],
        [
          270,
          347
        ],
        [
          270,
          348
        ],
        [
          270,
          349
        ],
        [
          270,
          350
        ],
        [
          270,
          351
        ],
        [
          270,
          352
        ],
        [
          271,
          348
        ],
        [
          271,
          349
        ],
        [
          271,
          350
        ],
        [
          271,
          351
        ],
        [
          271,
          352
        ],
        [
          272,
          349
        ],
        [
          272,
          350
        ],
        [
          272,
          351
        ],
        [
          272,
          352
        ],
        [
          272,
          353
        ],
        [
          273,
          349
        ],
        [
          273,
          350
        ],
        [
          273,
          351
        ],
        [
          273,
          352
        ],
        [
          273,
          353
        ],
        [
          273,
          354
        ],
        [
          274,
          350
        ],
        [
          274,
          351
        ],
        [
          274,
          352
        ],
        [
          274,
          353
        ],
        [
          274,
          354
        ],
        [
          275,
          351
        ],
        [
          275,
          352
        ],
        [
          275,
          353
        ],
        [
          275,
          354
        ],
        [
          275,
          355
        ],
        [
          276,
          352
        ],
        [
          276,
          353
        ],
        [
          276,
          354
        ],
        [
          276,
          355
        ],
        [
          277,
          352
        ],
        [
          277,
          353
        ],
        [
          277,
          354
        ],
        [
          277,
          355
        ],
        [
          277,
          356
        ],
        [
          278,
          353
        ],
        [
          278,
          354
        ],
        [
          278,
          355
        ],
        [
          278,
          356
        ],
        [
          279,
          354
        ],
        [
          279,
          355
        ],
        [
          279,
          356
        ],
        [
          279,
          357
        ],
        [
          280,
          354
        ],
        [
          280,
          355
        ],
        [
          280,
          356
        ],
        [
          280,
          357
        ],
        [
          281,
          355
        ],
        [
          281,
          356
        ],
        [
          281,
          357
        ],
        [
          281,
          358
        ],
        [
          282,
          356
        ],
        [
          282,
          357
        ],
        [
          282,
          358
        ],
        [
          283,
          356
        ],
        [
          283,
          357
        ],
        [
          283,
          358
        ],
        [
          283,
          359
        ],
        [
          284,
          357
        ],
        [
          284,
          358
        ],
        [
          284,
          359
        ],
        [
          285,
          358
        ],
        [
          285,
          359
        ],
        [
          285,
          360
        ],
        [
          286,
          359
        ],
        [
          286,
          360
        ],
        [
          287,
          359
        ],
        [
          287,
          360
        ],
        [
          287,
          361
        ],
        [
          288,
          360
        ],
        [
          288,
          361
        ],
        [
          289,
          361
        ],
        [
          289,
          362
        ],
        [
          290,
          361
        ],
        [
          290,
          362
        ],
        [
          291,
          362
        ],
        [
          291,
          363
        ],
        [
          292,
          363
        ],
        [
          293,
          363
        ],
        [
          293,
          364
        ],
        [
          294,
          364
        ],
        [
          295,
          365
        ],
        [
          297,
          366
        ],
        [
          297,
          371
        ],
        [
          299,
          372
        ]
      ],
<<LONGLINE len=19757 md5=d7fa9cd4>>
      "碧龙江": [
        [
          112,
          97
        ],
        [
          112,
          98
        ],
        [
          112,
          99
        ],
        [
          112,
          100
        ],
        [
          112,
          101
        ],
        [
          100,
          170
        ],
        [
          100,
          171
        ],
        [
          100,
          172
        ],
        [
          100,
          173
        ],
        [
          100,
          174
        ],
        [
          100,
          175
        ],
        [
          100,
          176
        ],
        [
          100,
          177
        ],
        [
          100,
          178
        ],
        [
          100,
          179
        ],
        [
          100,
          180
        ],
        [
          100,
          181
        ],
        [
          100,
          182
        ],
        [
          100,
          183
        ],
        [
          100,
          184
        ],
        [
          100,
          185
        ],
        [
          100,
          186
        ],
        [
          100,
          187
        ],
        [
          100,
          188
        ],
        [
          100,
          189
        ],
        [
          100,
          190
        ],
        [
          100,
          191
        ],
        [
          100,
          192
        ],
        [
          100,
          193
        ],
        [
          100,
          194
        ],
        [
          100,
          195
        ],
        [
          100,
          196
        ],
        [
          100,
          197
        ],
        [
          100,
          198
        ],
        [
          100,
          199
        ],
        [
          100,
          200
        ],
        [
          100,
          201
        ],
        [
          100,
          202
        ],
        [
          100,
          203
        ],
        [
          100,
          204
        ],
        [
          100,
          205
        ],
        [
          100,
          206
        ],
        [
          100,
          207
        ],
        [
          100,
          208
        ],
        [
          100,
          209
        ],
        [
          100,
          210
        ],
        [
          100,
          211
        ],
        [
          100,
          212
        ],
        [
          100,
          213
        ],
        [
          100,
          214
        ],
        [
          100,
          215
        ],
        [
          101,
          158
        ],
        [
          101,
          159
        ],
        [
          101,
          160
        ],
        [
          101,
          161
        ],
        [
          101,
          162
        ],
        [
          101,
          163
        ],
        [
          101,
          164
        ],
        [
          101,
          165
        ],
        [
          101,
          166
        ],
        [
          101,
          167
        ],
        [
          101,
          168
        ],
        [
          101,
          169
        ],
        [
          101,
          170
        ],
        [
          101,
          171
        ],
        [
          101,
          172
        ],
        [
          101,
          173
        ],
        [
          101,
          174
        ],
        [
          101,
          175
        ],
        [
          101,
          176
        ],
        [
          101,
          177
        ],
        [
          101,
          178
        ],
        [
          101,
          179
        ],
        [
          101,
          180
        ],
        [
          101,
          181
        ],
        [
          101,
          182
        ],
        [
          101,
          183
        ],
        [
          101,
          184
        ],
        [
          101,
          185
        ],
        [
          101,
          186
        ],
        [
          101,
          187
        ],
        [
          101,
          188
        ],
        [
          101,
          189
        ],
        [
          101,
          190
        ],
        [
          101,
          191
        ],
        [
          101,
          192
        ],
        [
          101,
          193
        ],
        [
          101,
          194
        ],
        [
          101,
          195
        ],
        [
          101,
          196
        ],
        [
          101,
          197
        ],
        [
          101,
          198
        ],
        [
          101,
          199
        ],
        [
          101,
          200
        ],
        [
          101,
          201
        ],
        [
          101,
          202
        ],
        [
          101,
          203
        ],
        [
          101,
          204
        ],
        [
          101,
          205
        ],
        [
          101,
          206
        ],
        [
          101,
          207
        ],
        [
          101,
          208
        ],
        [
          101,
          209
        ],
        [
          101,
          210
        ],
        [
          101,
          211
        ],
        [
          101,
          212
        ],
        [
          101,
          213
        ],
        [
          101,
          214
        ],
        [
          101,
          215
        ],
        [
          101,
          216
        ],
        [
          101,
          217
        ],
        [
          101,
          218
        ],
        [
          101,
          219
        ],
        [
          101,
          220
        ],
        [
          101,
          221
        ],
        [
          101,
          222
        ],
        [
          101,
          223
        ],
        [
          102,
          149
        ],
        [
          102,
          150
        ],
        [
          102,
          151
        ],
        [
          102,
          152
        ],
        [
          102,
          153
        ],
        [
          102,
          154
        ],
        [
          102,
          155
        ],
        [
          102,
          156
        ],
        [
          102,
          157
        ],
        [
          102,
          158
        ],
        [
          102,
          159
        ],
        [
          102,
          160
        ],
        [
          102,
          161
        ],
        [
          102,
          162
        ],
        [
          102,
          163
        ],
        [
          102,
          164
        ],
        [
          102,
          165
        ],
        [
          102,
          166
        ],
        [
          102,
          167
        ],
        [
          102,
          168
        ],
        [
          102,
          169
        ],
        [
          102,
          170
        ],
        [
          102,
          215
        ],
        [
          102,
          216
        ],
        [
          102,
          217
        ],
        [
          102,
          218
        ],
        [
          102,
          219
        ],
        [
          102,
          220
        ],
        [
          102,
          221
        ],
        [
          102,
          222
        ],
        [
          102,
          223
        ],
        [
          102,
          224
        ],
        [
          102,
          225
        ],
        [
          102,
          226
        ],
        [
          102,
          227
        ],
        [
          102,
          228
        ],
        [
          102,
          229
        ],
        [
          102,
          230
        ],
        [
          103,
          142
        ],
        [
          103,
          143
        ],
        [
          103,
          144
        ],
        [
          103,
          145
        ],
        [
          103,
          146
        ],
        [
          103,
          147
        ],
        [
          103,
          148
        ],
        [
          103,
          149
        ],
        [
          103,
          150
        ],
        [
          103,
          151
        ],
        [
          103,
          152
        ],
        [
          103,
          153
        ],
        [
          103,
          154
        ],
        [
          103,
          155
        ],
        [
          103,
          156
        ],
        [
          103,
          157
        ],
        [
          103,
          158
        ],
        [
          103,
          223
        ],
        [
          103,
          224
        ],
        [
          103,
          225
        ],
        [
          103,
          226
        ],
        [
          103,
          227
        ],
        [
          103,
          228
        ],
        [
          103,
          229
        ],
        [
          103,
          230
        ],
        [
          103,
          231
        ],
        [
          103,
          232
        ],
        [
          103,
          233
        ],
        [
          103,
          234
        ],
        [
          103,
          235
        ],
        [
          104,
          135
        ],
        [
          104,
          136
        ],
        [
          104,
          137
        ],
        [
          104,
          138
        ],
        [
          104,
          139
        ],
        [
          104,
          140
        ],
        [
          104,
          141
        ],
        [
          104,
          142
        ],
        [
          104,
          143
        ],
        [
          104,
          144
        ],
        [
          104,
          145
        ],
        [
          104,
          146
        ],
        [
          104,
          147
        ],
        [
          104,
          148
        ],
        [
          104,
          149
        ],
        [
          104,
          230
        ],
        [
          104,
          231
        ],
        [
          104,
          232
        ],
        [
          104,
          233
        ],
        [
          104,
          234
        ],
        [
          104,
          235
        ],
        [
          104,
          236
        ],
        [
          104,
          237
        ],
        [
          104,
          238
        ],
        [
          104,
          239
        ],
        [
          105,
          129
        ],
        [
          105,
          130
        ],
        [
          105,
          131
        ],
        [
          105,
          132
        ],
        [
          105,
          133
        ],
        [
          105,
          134
        ],
        [
          105,
          135
        ],
        [
          105,
          136
        ],
        [
          105,
          137
        ],
        [
          105,
          138
        ],
        [
          105,
          139
        ],
        [
          105,
          140
        ],
        [
          105,
          141
        ],
        [
          105,
          142
        ],
        [
          105,
          235
        ],
        [
          105,
          236
        ],
        [
          105,
          237
        ],
        [
          105,
          238
        ],
        [
          105,
          239
        ],
        [
          105,
          240
        ],
        [
          105,
          241
        ],
        [
          105,
          242
        ],
        [
          105,
          243
        ],
        [
          106,
          124
        ],
        [
          106,
          125
        ],
        [
          106,
          126
        ],
        [
          106,
          127
        ],
        [
          106,
          128
        ],
        [
          106,
          129
        ],
        [
          106,
          130
        ],
        [
          106,
          131
        ],
        [
          106,
          132
        ],
        [
          106,
          133
        ],
        [
          106,
          134
        ],
        [
          106,
          135
        ],
        [
          106,
          239
        ],
        [
          106,
          240
        ],
        [
          106,
          241
        ],
        [
          106,
          242
        ],
        [
          106,
          243
        ],
        [
          106,
          244
        ],
        [
          106,
          245
        ],
        [
          106,
          246
        ],
        [
          106,
          247
        ],
        [
          107,
          118
        ],
        [
          107,
          119
        ],
        [
          107,
          120
        ],
        [
          107,
          121
        ],
        [
          107,
          122
        ],
        [
          107,
          123
        ],
        [
          107,
          124
        ],
        [
          107,
          125
        ],
        [
          107,
          126
        ],
        [
          107,
          127
        ],
        [
          107,
          128
        ],
        [
          107,
          129
        ],
        [
          107,
          242
        ],
        [
          107,
          243
        ],
        [
          107,
          244
        ],
        [
          107,
          245
        ],
        [
          107,
          246
        ],
        [
          107,
          247
        ],
        [
          107,
          248
        ],
        [
          107,
          249
        ],
        [
          107,
          250
        ],
        [
          108,
          113
        ],
        [
          108,
          114
        ],
        [
          108,
          115
        ],
        [
          108,
          116
        ],
        [
          108,
          117
        ],
        [
          108,
          118
        ],
        [
          108,
          119
        ],
        [
          108,
          120
        ],
        [
          108,
          121
        ],
        [
          108,
          122
        ],
        [
          108,
          123
        ],
        [
          108,
          124
        ],
        [
          108,
          246
        ],
        [
          108,
          247
        ],
        [
          108,
          248
        ],
        [
          108,
          249
        ],
        [
          108,
          250
        ],
        [
          108,
          251
        ],
        [
          108,
          252
        ],
        [
          109,
          110
        ],
        [
          109,
          111
        ],
        [
          109,
          112
        ],
        [
          109,
          113
        ],
        [
          109,
          114
        ],
        [
          109,
          115
        ],
        [
          109,
          116
        ],
        [
          109,
          117
        ],
        [
          109,
          118
        ],
        [
          109,
          250
        ],
        [
          109,
          251
        ],
        [
          109,
          252
        ],
        [
          109,
          253
        ],
        [
          109,
          254
        ],
        [
          109,
          255
        ],
        [
          110,
          105
        ],
        [
          110,
          106
        ],
        [
          110,
          107
        ],
        [
          110,
          108
        ],
        [
          110,
          109
        ],
        [
          110,
          110
        ],
        [
          110,
          111
        ],
        [
          110,
          112
        ],
        [
          110,
          113
        ],
        [
          110,
          252
        ],
        [
          110,
          253
        ],
        [
          110,
          254
        ],
        [
          110,
          255
        ],
        [
          110,
          256
        ],
        [
          110,
          257
        ],
        [
          110,
          258
        ],
        [
          111,
          104
        ],
        [
          111,
          105
        ],
        [
          111,
          106
        ],
        [
          111,
          107
        ],
        [
          111,
          108
        ],
        [
          111,
          109
        ],
        [
          111,
          110
        ],
        [
          111,
          255
        ],
        [
          111,
          256
        ],
        [
          111,
          257
        ],
        [
          111,
          258
        ],
        [
          111,
          259
        ],
        [
          111,
          260
        ],
        [
          111,
          261
        ],
        [
          112,
          92
        ],
        [
          112,
          93
        ],
        [
          112,
          94
        ],
        [
          112,
          95
        ],
        [
          112,
          96
        ],
        [
          112,
          102
        ],
        [
          112,
          103
        ],
        [
          112,
          104
        ],
        [
          112,
          105
        ],
        [
          112,
          258
        ],
        [
          112,
          259
        ],
        [
          112,
          260
        ],
        [
          112,
          261
        ],
        [
          112,
          262
        ],
        [
          112,
          263
        ],
        [
          113,
          81
        ],
        [
          113,
          82
        ],
        [
          113,
          83
        ],
        [
          113,
          84
        ],
        [
          113,
          85
        ],
        [
          113,
          86
        ],
        [
          113,
          87
        ],
        [
          113,
          88
        ],
        [
          113,
          89
        ],
        [
          113,
          90
        ],
        [
          113,
          91
        ],
        [
          113,
          92
        ],
        [
          113,
          261
        ],
        [
          113,
          262
        ],
        [
          113,
          263
        ],
        [
          113,
          264
        ],
        [
          113,
          265
        ],
        [
          114,
          69
        ],
        [
          114,
          70
        ],
        [
          114,
          71
        ],
        [
          114,
          72
        ],
        [
          114,
          73
        ],
        [
          114,
          74
        ],
        [
          114,
          75
        ],
        [
          114,
          76
        ],
        [
          114,
          77
        ],
        [
          114,
          78
        ],
        [
          114,
          79
        ],
        [
          114,
          80
        ],
        [
          114,
          81
        ],
        [
          114,
          263
        ],
        [
          114,
          264
        ],
        [
          114,
          265
        ],
        [
          114,
          266
        ],
        [
          114,
          267
        ],
        [
          114,
          268
        ],
        [
          115,
          58
        ],
        [
          115,
          59
        ],
        [
          115,
          60
        ],
        [
          115,
          61
        ],
        [
          115,
          62
        ],
        [
          115,
          63
        ],
        [
          115,
          64
        ],
        [
          115,
          65
        ],
        [
          115,
          66
        ],
        [
          115,
          67
        ],
        [
          115,
          68
        ],
        [
          115,
          69
        ],
        [
          115,
          265
        ],
        [
          115,
          266
        ],
        [
          115,
          267
        ],
        [
          115,
          268
        ],
        [
          115,
          269
        ],
        [
          116,
          46
        ],
        [
          116,
          47
        ],
        [
          116,
          48
        ],
        [
          116,
          49
        ],
        [
          116,
          50
        ],
        [
          116,
          51
        ],
        [
          116,
          52
        ],
        [
          116,
          53
        ],
        [
          116,
          54
        ],
        [
          116,
          55
        ],
        [
          116,
          56
        ],
        [
          116,
          57
        ],
        [
          116,
          58
        ],
        [
          116,
          267
        ],
        [
          116,
          268
        ],
        [
          116,
          269
        ],
        [
          116,
          270
        ],
        [
          116,
          271
        ],
        [
          117,
          35
        ],
        [
          117,
          36
        ],
        [
          117,
          37
        ],
        [
          117,
          38
        ],
        [
          117,
          39
        ],
        [
          117,
          40
        ],
        [
          117,
          41
        ],
        [
          117,
          42
        ],
        [
          117,
          43
        ],
        [
          117,
          44
        ],
        [
          117,
          45
        ],
        [
          117,
          46
        ],
        [
          117,
          269
        ],
        [
          117,
          270
        ],
        [
          117,
          271
        ],
        [
          117,
          272
        ],
        [
          117,
          273
        ],
        [
          118,
          23
        ],
        [
          118,
          24
        ],
        [
          118,
          25
        ],
        [
          118,
          26
        ],
        [
          118,
          27
        ],
        [
          118,
          28
        ],
        [
          118,
          29
        ],
        [
          118,
          30
        ],
        [
          118,
          31
        ],
        [
          118,
          32
        ],
        [
          118,
          33
        ],
        [
          118,
          34
        ],
        [
          118,
          35
        ],
        [
          118,
          271
        ],
        [
          118,
          272
        ],
        [
          118,
          273
        ],
        [
          118,
          274
        ],
        [
          118,
          275
        ],
        [
          118,
          276
        ],
        [
          119,
          12
        ],
        [
          119,
          13
        ],
        [
          119,
          14
        ],
        [
          119,
          15
        ],
        [
          119,
          16
        ],
        [
          119,
          17
        ],
        [
          119,
          18
        ],
        [
          119,
          19
        ],
        [
          119,
          20
        ],
        [
          119,
          21
        ],
        [
          119,
          22
        ],
        [
          119,
          23
        ],
        [
          119,
          273
        ],
        [
          119,
          274
        ],
        [
          119,
          275
        ],
        [
          119,
          276
        ],
        [
          119,
          277
        ],
        [
          120,
          0
        ],
        [
          120,
          1
        ],
        [
          120,
          2
        ],
        [
          120,
          3
        ],
        [
          120,
          4
        ],
        [
          120,
          5
        ],
        [
          120,
          6
        ],
        [
          120,
          7
        ],
        [
          120,
          8
        ],
        [
          120,
          9
        ],
        [
          120,
          10
        ],
        [
          120,
          11
        ],
        [
          120,
          12
        ],
        [
          120,
          275
        ],
        [
          120,
          276
        ],
        [
          120,
          277
        ],
        [
          120,
          278
        ],
        [
          120,
          279
        ],
        [
          121,
          0
        ],
        [
          121,
          277
        ],
        [
          121,
          278
        ],
        [
          121,
          279
        ],
        [
          121,
          280
        ],
        [
          122,
          279
        ],
        [
          122,
          280
        ],
        [
          122,
          281
        ],
        [
          122,
          282
        ],
        [
          123,
          280
        ],
        [
          123,
          281
        ],
        [
          123,
          282
        ],
        [
          123,
          283
        ],
        [
          123,
          284
        ],
        [
          124,
          281
        ],
        [
          124,
          282
        ],
        [
          124,
          283
        ],
        [
          124,
          284
        ],
        [
          124,
          285
        ],
        [
          125,
          284
        ],
        [
          125,
          285
        ],
        [
          125,
          286
        ],
        [
          125,
          287
        ],
        [
          125,
          288
        ],
        [
          125,
          289
        ],
        [
          125,
          290
        ],
        [
          125,
          291
        ],
        [
          125,
          292
        ],
        [
          126,
          292
        ],
        [
          126,
          293
        ],
        [
          126,
          294
        ],
        [
          126,
          295
        ],
        [
          126,
          296
        ],
        [
          126,
          297
        ],
        [
          126,
          298
        ],
        [
          126,
          299
        ],
        [
          127,
          299
        ],
        [
          127,
          300
        ],
        [
          127,
          301
        ],
        [
          127,
          302
        ],
        [
          127,
          303
        ],
        [
          127,
          304
        ],
        [
          127,
          305
        ],
        [
          127,
          306
        ],
        [
          127,
          307
        ],
        [
          128,
          307
        ],
        [
          128,
          308
        ],
        [
          128,
          309
        ],
        [
          128,
          310
        ],
        [
          128,
          311
        ],
        [
          128,
          312
        ],
        [
          128,
          313
        ],
        [
          128,
          314
        ],
        [
          128,
          315
        ],
        [
          129,
          315
        ],
        [
          129,
          316
        ],
        [
          129,
          317
        ],
        [
          129,
          318
        ],
        [
          129,
          319
        ],
        [
          129,
          320
        ],
        [
          129,
          321
        ],
        [
          129,
          322
        ],
        [
          129,
          323
        ],
        [
          130,
          323
        ],
        [
          130,
          324
        ],
        [
          130,
          325
        ],
        [
          130,
          326
        ],
        [
          130,
          327
        ],
        [
          130,
          328
        ],
        [
          130,
          329
        ],
        [
          130,
          330
        ],
        [
          131,
          330
        ],
        [
          131,
          331
        ],
        [
          131,
          332
        ],
        [
          131,
          333
        ],
        [
          131,
          334
        ],
        [
          131,
          335
        ],
        [
          131,
          336
        ],
        [
          131,
          337
        ],
        [
          131,
          338
        ],
        [
          132,
          338
        ],
        [
          132,
          339
        ],
        [
          132,
          340
        ],
        [
          132,
          341
        ],
        [
          132,
          342
        ],
        [
          132,
          343
        ],
        [
          132,
          344
        ],
        [
          132,
          345
        ],
        [
          132,
          346
        ],
        [
          133,
          346
        ],
        [
          133,
          347
        ],
        [
          133,
          348
        ],
        [
          133,
          349
        ],
        [
          133,
          350
        ],
        [
          133,
          351
        ],
        [
          133,
          352
        ],
        [
          133,
          353
        ],
        [
          133,
          354
        ],
        [
          134,
          354
        ],
        [
          134,
          355
        ],
        [
          134,
          356
        ],
        [
          134,
          357
        ],
        [
          134,
          358
        ],
        [
          134,
          359
        ],
        [
          134,
          360
        ],
        [
          134,
          361
        ],
        [
          135,
          361
        ],
        [
          135,
          362
        ],
        [
          135,
          363
        ],
        [
          135,
          364
        ],
        [
          135,
          365
        ],
        [
          135,
          366
        ],
        [
          135,
          367
        ],
        [
          135,
          368
        ],
        [
          135,
          369
        ],
        [
          136,
          369
        ],
        [
          136,
          370
        ],
        [
          136,
          371
        ],
        [
          136,
          372
        ],
        [
          136,
          373
        ],
        [
          136,
          374
        ],
        [
          136,
          375
        ],
        [
          136,
          376
        ],
        [
          136,
          377
        ],
        [
          137,
          377
        ],
        [
          137,
          378
        ],
        [
          137,
          379
        ],
        [
          137,
          380
        ],
        [
          137,
          381
        ],
        [
          137,
          382
        ],
        [
          137,
          383
        ],
        [
          137,
          384
        ],
        [
          137,
          385
        ],
        [
          138,
          385
        ],
        [
          138,
          386
        ],
        [
          138,
          387
        ],
        [
          138,
          388
        ],
        [
          138,
          389
        ],
        [
          138,
          390
        ],
        [
          138,
          391
        ],
        [
          138,
          392
        ],
        [
          139,
          392
        ],
        [
          139,
          393
        ],
        [
          139,
          394
        ],
        [
          139,
          395
        ],
        [
          139,
          396
        ],
        [
          139,
          397
        ],
        [
          139,
          398
        ],
        [
          139,
          399
        ]
      ]
    },
    BRIDGE_TILES: [
      [
        42,
        1
      ],
      [
        43,
        1
      ],
      [
        44,
        1
      ],
      [
        100,
        170
      ],
      [
        101,
        170
      ],
      [
        102,
        170
      ],
      [
        147,
        178
      ],
      [
        148,
        127
      ],
      [
        148,
        178
      ],
      [
        149,
        127
      ],
      [
        149,
        178
      ],
      [
        150,
        127
      ],
      [
        150,
        178
      ],
      [
        151,
        127
      ],
      [
        151,
        178
      ],
      [
        152,
        127
      ],
      [
        153,
        127
      ],
      [
        154,
        127
      ],
      [
        155,
        127
      ],
      [
        156,
        127
      ],
      [
        157,
        127
      ]
    ],
    WADE_TILES: [
      [
        149,
        159
      ],
      [
        177,
        43
      ],
      [
        274,
        355
      ],
      [
        170,
        172
      ],
      [
        166,
        245
      ],
      [
        149,
        193
      ],
      [
        166,
        160
      ],
      [
        166,
        216
      ],
      [
        213,
        296
      ],
      [
        118,
        28
      ],
      [
        148,
        195
      ],
      [
        158,
        232
      ],
      [
        184,
        12
      ],
      [
        199,
        281
      ],
      [
        85,
        80
      ],
      [
        151,
        173
      ],
      [
        89,
        85
      ],
      [
        231,
        314
      ]
    ],
    BRIDGE: '渡口', WADE: '浅滩',
    CORE_AREA: { name: '青茅山', r: 94, c: 94,
                 rx: 30, ry: 34,
                 cells: 2880, ratio: 13.7 },
    VIEW_RADIUS: 7, PATH_MAX_STEPS: 30, ERODE: 2
  };
  function tileWorld(r, c) { return (WORLD.grid[r] || [])[c] || ''; }
  /** 玩家是否满足「特殊涉水」条件：先留接口，默认 false；
   *  服务端可据蛊虫 / 道具 / 境界 / 任务白名单覆写。 */
  function canWade(p, r, c) {
    if (!p) return false;
    if (p.wadePermit) return true;
    if (Array.isArray(p.equipped) && p.equipped.some(x => /避水|渡水|踏浪/.test(x))) return true;
    return false;
  }
  function passableWorld(r, c, wade) {
    const t = tileWorld(r, c);
    if (!(r >= 0 && r < WORLD.rows && c >= 0 && c < WORLD.cols)) return false;
    if (WORLD.RIVER_NAMES.indexOf(t) >= 0) return false;   // 江水：不可移动、不可涉水
    if (t === WORLD.WADE) return !!wade;                    // 浅滩：仅特殊情况放行
    return t !== '' && t !== '寨墙' && t !== '山岩';
  }
  function regionFactionAt(r, c) {
    for (const k in WORLD.REGIONS) {
      const x = WORLD.REGIONS[k];
      if (r >= x.r0 && r < x.r0 + x.h && c >= x.c0 && c < x.c0 + x.w) return x.faction;
    } return null;
  }
  function regionAt(r, c) {
    for (const k in WORLD.REGIONS) {
      const x = WORLD.REGIONS[k];
      if (r >= x.r0 && r < x.r0 + x.h && c >= x.c0 && c < x.c0 + x.w) return x.regionId;
    } return 'wild';
  }
  function placeInfo(t) {
    if (Object.prototype.hasOwnProperty.call(WORLD.PLACES, t)) return WORLD.PLACES[t];
    const n = WORLD.PLACE_TILE_MAP[t];
    return n ? WORLD.PLACES[n] : null;
  }
  function placeAreaOf(t) {
    const n = WORLD.PLACE_TILE_MAP[t];
    return n ? WORLD.PLACE_AREAS[n] : null;
  }
  function isDeepTile(t) { return t === '竹林深处' || !!WORLD.DEEP_TILES[t]; }
  function viewportOf(r, c) {
    /* v0.5.0：底图改造——多给一圈，供客户端算 Wang 掩码；内圈才是渲染范围。
       ⚠ 只改这里，VIEW_RADIUS 常量不动（探索/寻路/移动判定仍读常量）。 */
    const k = WORLD.VIEW_RADIUS + 1, r0 = r - k, c0 = c - k, out = [];
    for (let rr = r0; rr <= r + k; rr++) {
      const line = [];
      for (let cc = c0; cc <= c + k; cc++) line.push(tileWorld(rr, cc));
      out.push(line);
    }
    return { r0: r0, c0: c0, r: r, c: c, grid: out };
  }
  function findPathWorld(sr, sc, tr, tc, wade) {
    if (!passableWorld(tr, tc, wade)) return null;
    if (Math.abs(tr - sr) > WORLD.VIEW_RADIUS || Math.abs(tc - sc) > WORLD.VIEW_RADIUS) return null;
    const local = (r, c) => {
      const f = regionFactionAt(r, c) || regionFactionAt(sr, sc);
      return f ? CFG.DANGER_COST : { '竹林': 8, '竹林深处': 16 };
    };
    const key = (r, c) => r + ',' + c;
    const dist = { [key(sr, sc)]: 0 }, prev = { [key(sr, sc)]: null }, q = [[0, sr, sc]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, r, c] = q.shift();
      if (d > (dist[key(r, c)] ?? Infinity)) continue;
      if (r === tr && c === tc) break;
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = r + dr, nc = c + dc, k = key(nr, nc);
        if (!passableWorld(nr, nc, wade)) continue;
        const w = 1 + (local(nr, nc)[tileWorld(nr, nc)] || 0);
        const nd = d + w;
        if (nd < (dist[k] ?? Infinity)) { dist[k] = nd; prev[k] = [r, c]; q.push([nd, nr, nc]); }
      }
    }
    const k = key(tr, tc);
    if (!(k in prev)) return null;
    const path = []; let cur = [tr, tc];
    while (cur) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; }
    path.shift();
    return path.length > WORLD.PATH_MAX_STEPS ? null : path;
  }
  function gateNeedsTwo(zhuan, fromR, fromC, toR, toC) {
    const a = regionFactionAt(fromR, fromC), b = regionFactionAt(toR, toC);
    return !!a && !b && zhuan < 2;
  }
  /* === WORLD_GRID_END === */
  /* === WORLD_GROUND_BEGIN === v0.5.0 底图双层派生：只给渲染用，grid 地名一个字不动 === */
  /** grid 行缺行时的兜底（等价于「越界=草地」） */
  const EMPTY_ROW = new Array(WORLD.cols).fill('草地');
  /** 视作道路的地名：路 / 石路 / 渡口 / 巷道 / 城外山道
   *  后两个是寨内街巷与城外山道，本来就是「走人的路」，不图层会显得地图断头。 */
  WORLD.ROAD_NAMES = new Set(['路', '石路', '渡口', '巷道', '城外山道']);
  WORLD._ground = null;                      // Uint8Array(rows*cols)，首次访问时构建并缓存
  /** groundOf(r,c): 0=草地 1=道路；越界按草地 */
  WORLD.groundOf = function groundOf(r, c) {
    if (!(r >= 0 && c >= 0 && r < WORLD.rows && c < WORLD.cols)) return 0;
    if (!WORLD._ground) {
      const g = new Uint8Array(WORLD.rows * WORLD.cols);
      for (let rr = 0; rr < WORLD.rows; rr++) {
        const row = WORLD.grid[rr] || EMPTY_ROW;
        const base = rr * WORLD.cols;
        for (let cc = 0; cc < WORLD.cols; cc++)
          g[base + cc] = WORLD.ROAD_NAMES.has(row[cc]) ? 1 : 0;
      }
      WORLD._ground = g;
    }
    return WORLD._ground[r * WORLD.cols + c];
  };
  /* === WORLD_GROUND_END === */
  /* === WORLD_SURFACE_BEGIN === v0.5.0 第 11 批：地表材质码（只给渲染用，grid 地名不动）
     0 草 1 水 2 竹 3 岩 4 山体 5 夯土 6 石地 7 暗土 8 墙 9 竹深 10 花 11 林 12 花深 13 林深
     14 青山（青茅山这类长草的山坡） 15 木地（屋内地板／院落地）
     口径：先看「墙/路/草」硬点名，再走 SURFACE_BY_NAME 的植被映射，再看 SURFACE_BY_KEY 的关键字
     （园林/竹林/荷塘/假山/摊棚/屋内），再看「岩/水」，最后按 PLACES 的「类别」归类。
     653 个地名不逐个建码——具体是哪栋建筑仍由 .tile 文字与皮肤上色区分。 */
  WORLD.WALL_NAMES = new Set(['石墙', '城墙', '寨墙', '黑石城墙']);
  WORLD.SURFACE_BY_CAT = {
    '水域': 1, '林': 11, '岩石': 3, '群山': 4, '资源': 4, '核心': 4,
    '势力': 5, '禁地': 7, '危险': 7, '寨内建筑': 15
  };
  WORLD.SURFACE_NAMES = ['草', '水', '竹', '岩', '山体', '夯土', '石地', '暗土', '墙',
    '竹深', '花', '林', '花深', '林深', '青山', '木地'];
  /* 第 10 批：植被按名点名，不再靠「类别」笼统归类。
     竹 2 / 竹深 9 / 花 10 / 花深 12 / 林 11 / 林深 13 —— 深处一律更暗更密。 */
  WORLD.SURFACE_BY_NAME = {
    '竹林': 2, '竹林深处': 9,
    '月下竹林': 9, '月下竹林·深处': 9,
    '野松林': 11, '野松林·深处': 13,
    '黑棘林': 11, '黑棘林·深处': 13,
    '刺棘林': 11, '刺棘林·深处': 13,
    '花果山': 11, '花果山·深处': 13,
    '月兰花海': 10, '月兰花海·深处': 12,
    '月兰花田': 10, '月兰花田·深处': 12,
    '山鹿草甸': 0, '山鹿草甸·深处': 0,
    '猴群石林': 3, '猴群石林·深处': 3,
    '青茅山': 14, '青茅山·深处': 14
  };
  /* 第 11 批：城里那些「名字里带关键字」的格子不能一律算石地 ——
     园林/竹林/荷塘/假山是绿化，摊棚是踩实的土，阁堂楼肆栈铺民居是屋内地。
     顺序即优先级，命中第一条就停。 */
  WORLD.SURFACE_BY_KEY = [
    ['荷塘', 1], ['竹林', 2], ['园林', 11], ['绿化', 11], ['名木', 11], ['松林', 11],
    ['假山', 3], ['林', 11],
    ['地摊', 5], ['摊', 5], ['棚', 5],
    ['阁', 15], ['堂', 15], ['厅', 15], ['房', 15], ['室', 15], ['楼', 15],
    ['肆', 15], ['栈', 15], ['铺', 15], ['屋', 15], ['居', 15], ['院', 15],
    ['庐', 15], ['舍', 15], ['塔', 15], ['营', 15], ['司', 15], ['坊', 15]
  ];
  WORLD._surf = null;
  /* 路格没有「实心邻居」时的兜底铺面：石路/巷道归石地，路/城外山道归夯土。
     第 9 批：路格不再一律写 0（草），否则王字图集十字臂之外的四个角会露出草，
     城里看就是「石板路中间夹半个草」。 */
  WORLD.ROAD_BED = { '石路': 6, '巷道': 6, '城外山道': 5, '路': 5 };
  /** surfaceOf(r,c): 0..8 材质码；越界按草地 */
  WORLD.surfaceOf = function surfaceOf(r, c) {
    if (!(r >= 0 && c >= 0 && r < WORLD.rows && c < WORLD.cols)) return 0;
    if (!WORLD._surf) {
      /* 关键字映射：地名里带「园林/竹林/阁楼/摊棚…」的一律归到对应材质，没命中返回 -1 */
      const KEYW = WORLD.SURFACE_BY_KEY;
      const byKey = function (t) {
        for (let i = 0; i < KEYW.length; i++) {
          if (t.indexOf(KEYW[i][0]) >= 0) return KEYW[i][1];
        }
        return -1;
      };
      const s = new Uint8Array(WORLD.rows * WORLD.cols);
      const RIVER = WORLD.RIVER_NAMES || [];
      for (let rr = 0; rr < WORLD.rows; rr++) {
        const row = WORLD.grid[rr] || EMPTY_ROW;
        const base = rr * WORLD.cols;
        for (let cc = 0; cc < WORLD.cols; cc++) {
          const t = row[cc];
          let code;
          if (!t) code = 0;
          else if (WORLD.WALL_NAMES.has(t)) code = 8;
          else if (t === '渡口') code = 1;        /* 渡口是「水上的桥」：底子是水，桥由路层画 */
          else if (WORLD.ROAD_NAMES.has(t)) code = (WORLD.ROAD_BED[t] === 6) ? 6 : 255;  /* 石路/巷道：城里就是石板，不参与投票；路/山道待定 */
          else if (t === '草地') code = 0;
          else if (WORLD.SURFACE_BY_NAME[t] != null) code = WORLD.SURFACE_BY_NAME[t];
          else if ((code = byKey(t)) >= 0) { /* 关键字命中：园林/竹林/荷塘/摊棚/屋内地 */ }
          else if (t === '山岩') code = 3;
          else if (t === '浅滩' || RIVER.indexOf(t) >= 0 || /江|渡口/.test(t)) code = 1;
          else {
            const p = WORLD.PLACES[t] || WORLD.PLACES[WORLD.PLACE_TILE_MAP[t]];
            code = (p && WORLD.SURFACE_BY_CAT[p.类别] != null) ? WORLD.SURFACE_BY_CAT[p.类别] : 6;
          }
          s[base + cc] = code;
        }
      }
      /* 第二遍：路格取 8 邻实心铺面（3 岩 / 4 山体 / 5 夯土 / 6 石地 / 7 暗土）的众数。
         城里的街巷四周是寨内建筑（6 石地），山道四周是势力/资源地（5 夯土），自然对上。
         先读第一遍的冻结副本，避免扫描顺序把值一路传染成斑块。 */
      const src = s.slice();
      for (let rr = 0; rr < WORLD.rows; rr++) {
        for (let cc = 0; cc < WORLD.cols; cc++) {
          const i = rr * WORLD.cols + cc;
          if (src[i] !== 255) continue;
          const cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0];
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (!dr && !dc) continue;
              const nr = rr + dr, nc = cc + dc;
              if (nr < 0 || nc < 0 || nr >= WORLD.rows || nc >= WORLD.cols) continue;
              const v0 = src[nr * WORLD.cols + nc];
              /* 屋内地板(15) 在城里的意义就是「房子」，街巷挨着房子仍该铺石板(6)，
                 所以投票时把 15 当成 6 记，别让商铺把街道带成夯土。 */
              const v = v0 === 15 ? 6 : v0;
              if (v >= 3 && v <= 7) cnt[v]++;
            }
          }
          let best = 0, bi = -1;
          for (let k = 3; k <= 7; k++) if (cnt[k] > best) { best = cnt[k]; bi = k; }
          if (bi > 0) s[i] = bi;
        }
      }
      /* 第三遍：四周全是路/水/草、没投票结果的路格，按路名兜底 */
      for (let i = 0; i < s.length; i++) {
        if (s[i] !== 255) continue;
        const t = (WORLD.grid[(i / WORLD.cols) | 0] || EMPTY_ROW)[i % WORLD.cols];
        s[i] = WORLD.ROAD_BED[t] || 5;
      }
      /* 第四遍：城内摊棚去杂色 —— 地摊/棚户被石板街包着时并进石地，
         否则一块夯土孤零零插在街心，像路面脏了一块。城外棚户仍是夯土。 */
      const fz = s.slice();
      for (let rr2 = 0; rr2 < WORLD.rows; rr2++) {
        const row2 = WORLD.grid[rr2] || EMPTY_ROW;
        for (let cc2 = 0; cc2 < WORLD.cols; cc2++) {
          const t2 = row2[cc2] || '';
          if (s[rr2 * WORLD.cols + cc2] !== 5) continue;
          if (!/摊|棚|市集/.test(t2)) continue;
          let stone = 0;
          for (let dr2 = -1; dr2 <= 1; dr2++) {
            for (let dc2 = -1; dc2 <= 1; dc2++) {
              if (!dr2 && !dc2) continue;
              const nr2 = rr2 + dr2, nc2 = cc2 + dc2;
              if (nr2 < 0 || nc2 < 0 || nr2 >= WORLD.rows || nc2 >= WORLD.cols) continue;
              const v2 = fz[nr2 * WORLD.cols + nc2];
              if (v2 === 6 || v2 === 15) stone++;
            }
          }
          /* 地摊多是街心单格，门槛放低到 2；棚户成片连营，仍要 4 以上才并 */
          if (stone >= (/地摊/.test(t2) ? 2 : 4)) s[rr2 * WORLD.cols + cc2] = 6;
        }
      }
      WORLD._surf = s;
    }
    return WORLD._surf[r * WORLD.cols + c];
  };
  /* === WORLD_SURFACE_END === */
  /* === GATE_BEGIN === 由 建进入门槛.py 生成，勿手改 === */
  const GATE_RULES_FULL = {
    "meta": {
      "阶段": "2n",
      "说明": "南疆势力 / 地点进入门槛。四维组合（经济 / 身份权限 / 武力危险 / 规则行为），非单一修为≥X。",
      "层级映射": {
        "层0": "椭圆 d>0.78 外城/外围",
        "层1": "0.52<d<=0.78 内城",
        "层2": "0.35<d<=0.52 第三内城（深处）",
        "层3": "d<=0.35 家城/核心"
      },
      "判定优先级": "身份权限 > 资质/正魔 > 规则 > 武力(仅提示) > 经济",
      "通行策略": "经济与武力门槛不拦通行；身份硬拦层在 move_path / 逐格推进 / 双端渲染三处同时拦截",
      "已通过": "gatePass[地点#层] 记账，一次通过后不再重复扣元石",
      "存档字段": "permits[] / gatePass{} / wanted / vassalOf / dao / aptitudeTag / invited",
      "令牌获取": "本轮只留接口与字段，发放路径（任务 / 邀请 / 功绩兑换）挂起，见「原 17 条挂起」口径",
      "地图改动": "无。沿用 2m 定稿的 300×400 grid，层级按 PLACE_AREAS 椭圆距离动态计算",
      "点名地点数": 21,
      "默认档位": [
        "势力",
        "资源",
        "危险",
        "禁地",
        "群山",
        "核心"
      ]
    },
    "默认档位": {
      "势力": {
        "档位": "身份型（未点名）",
        "层": [
          {
            "名": "外围",
            "文案": "势力外围，缴纳十枚元石放行。",
            "经济": 10
          },
          {
            "名": "内圈",
            "文案": "参照商家内城逻辑，用元石筛掉无关人物。",
            "经济": 200
          },
          {
            "名": "核心外",
            "文案": "本族身份、高层邀请或附庸关系几乎是默认前提。",
            "经济": 600
          },
          {
            "名": "核心",
            "文案": "无根无底的散修会被当作可疑人员；需令牌。",
            "令牌": [
              "该势力·令牌"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "用户资料·参照商家内城"
      },
      "资源": {
        "档位": "武力型（名山资源点）",
        "层": [
          {
            "名": "外围",
            "文案": "进入不需要令牌或元石，但需足以自保的武力。",
            "自由": true
          },
          {
            "名": "采集带",
            "文案": "普通蛊材产区，注意荒兽。",
            "最低转数": 2
          },
          {
            "名": "深处",
            "文案": "深处高危，低转数几乎无自保能力。",
            "最低转数": 3
          },
          {
            "名": "最深处",
            "文案": "高危区域，陨落风险自负。",
            "最低转数": 5
          }
        ],
        "来源": "用户资料·纯危险型代表"
      },
      "危险": {
        "档位": "武力型（危险地）",
        "层": [
          {
            "名": "外围",
            "文案": "武力是唯一通行证。",
            "自由": true
          },
          {
            "名": "危险带",
            "文案": "荒兽 / 道痕出没。",
            "最低转数": 2
          },
          {
            "名": "深处",
            "文案": "需足以应对的实力或极好的隐匿。",
            "最低转数": 4
          },
          {
            "名": "核心",
            "文案": "高危，陨落风险自负。",
            "最低转数": 5
          }
        ],
        "来源": "用户资料"
      },
      "禁地": {
        "档位": "武力型（禁地）",
        "层": [
          {
            "名": "外围",
            "文案": "禁地外围，无令牌要求但风险自负。",
            "自由": true
          },
          {
            "名": "禁地带",
            "文案": "非常规危险。",
            "最低转数": 3
          },
          {
            "名": "深处",
            "文案": "高危。",
            "最低转数": 5
          },
          {
            "名": "核心",
            "文案": "陨落风险自负。",
            "最低转数": 5
          }
        ],
        "来源": "用户资料"
      },
      "群山": {
        "档位": "自由型（群山示意区）",
        "层": [
          {
            "名": "外围",
            "文案": "七十二寨散布区，自由通行。",
            "自由": true
          },
          {
            "名": "山间",
            "文案": "自由通行。",
            "自由": true
          },
          {
            "名": "深处",
            "文案": "自由通行。",
            "自由": true
          },
          {
            "名": "核心",
            "文案": "自由通行。",
            "自由": true
          }
        ],
        "来源": "用户资料"
      },
      "核心": {
        "档位": "本家",
        "层": [
          {
            "名": "外围",
            "文案": "本家地界，自由通行。",
            "自由": true
          },
          {
            "名": "山道",
            "文案": "本家地界，自由通行。",
            "自由": true
          },
          {
            "名": "三寨之间",
            "文案": "本家地界，自由通行。",
            "自由": true
          },
          {
            "名": "寨门内",
            "文案": "本家地界，自由通行。",
            "自由": true
          }
        ],
        "来源": "用户资料"
      }
    },
    "地点": {
      "商家·商家城": {
        "档位": "四层样板 · 商业城邦",
        "门楣": "赤龙江流域超级家族 · 族长坐骑血龙蝠",
        "层": [
          {
            "名": "外城 / 第一层",
            "文案": "缴纳十枚元石即可入城；理论上「只要付得起元石就能进入城中」，连魔道蛊师也能从守卫眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城 / 第二层",
            "文案": "门票跃升至一百到两百元石，目的是防止无关人物涌入，用金钱筛掉底层散修和凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "没有令牌需缴纳六百块元石；持商家令牌则免。",
            "经济": 600,
            "令牌": [
              "商家·族令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "第二内城（家城）",
            "文案": "只提供给商家本族子弟居住。外人进入「就不是元石的问题了」，必须持商家颁发的高规格令牌。",
            "令牌": [
              "商家·族令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料（门槛描述最具体的样本）"
      },
      "铁家·万程山": {
        "档位": "超级势力核心区 · 镇魔塔特例",
        "门楣": "金道 · 黑石城墙绵延数千里 · 山巅镇魔塔近百层蛊屋",
        "层": [
          {
            "名": "铁家城外郭",
            "文案": "缴纳十枚元石入城；对魔道蛊师而言，进城本身就意味着极高的暴露与被捕风险。",
            "经济": 10,
            "魔道风险": true
          },
          {
            "名": "内城",
            "文案": "一百至两百元石；正道人士可参观、述职。",
            "经济": 200
          },
          {
            "名": "镇魔塔外围",
            "文案": "关押魔道蛊师的蛊屋。正道凭令牌参观；魔道进入的「条件」就是被铁家蛊师抓住并关进去。",
            "经济": 600,
            "令牌": [
              "铁家·镇魔塔牒"
            ],
            "令牌可抵经济": true,
            "正道_only": true
          },
          {
            "名": "镇魔塔 / 家城",
            "文案": "南疆正道的象征。仅铁家高层与持高规格令牌者；魔道只会被押入，不会作为客人进入。",
            "令牌": [
              "铁家·镇魔塔牒"
            ],
            "身份硬拦": true,
            "正道_only": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "池家": {
        "档位": "超级势力核心区 · 仙级蛊阵",
        "门楣": "阵道 · 南疆西部 · 两座仙蛊屋 · 大本营与资源点皆布仙级蛊阵",
        "层": [
          {
            "名": "阵外围",
            "文案": "地理位置偏僻；外围可见蛊阵余光，硬闯几乎不可能。",
            "自由": true
          },
          {
            "名": "蛊阵外围",
            "文案": "即便修为足够，无池家许可或引导也寸步难行；硬闯几乎不可能。",
            "阵道": true,
            "硬拦": true
          },
          {
            "名": "内阵",
            "文案": "需池家许可、附庸拜见，或以阵道造诣获得认可。",
            "阵道": true,
            "令牌": [
              "池家·阵牒"
            ],
            "令牌可抵经济": true,
            "经济": 600,
            "硬拦": true
          },
          {
            "名": "阵眼 / 家城",
            "文案": "阵眼只向受邀者、附庸势力与阵道认可者开放。",
            "令牌": [
              "池家·阵牒"
            ],
            "附庸": "池家",
            "受邀": true,
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "影宗": {
        "档位": "隐秘组织 · 幽魂魔尊",
        "门楣": "魂道 · 幽魂魔尊暗中建立 · 逆组织筛选成员",
        "层": [
          {
            "名": "外围",
            "文案": "外围连门径都摸不到；这里不是「报名」的地方。",
            "自由": true
          },
          {
            "名": "筛选层",
            "文案": "逆组织筛选成员，但大多不是天外之魔，也几乎不是逃脱宿命之人。",
            "资质": [
              "分魂",
              "传人"
            ],
            "硬拦": true
          },
          {
            "名": "核心圈层",
            "文案": "要么本身是幽魂体系的分魂 / 传人，要么具备逃脱宿命的潜质。",
            "资质": [
              "分魂",
              "传人",
              "逃脱宿命"
            ],
            "硬拦": true
          },
          {
            "名": "幽魂中枢",
            "文案": "普通蛊师连门径都摸不到；仅幽魂体系核心。",
            "资质": [
              "分魂",
              "传人",
              "逃脱宿命"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "武家·武仪山": {
        "档位": "超级势力核心区",
        "门楣": "风道 · 南疆唯一有蛊仙坐镇的顶级势力 · 赤龙江流域偏中东部",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "武家·风令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 武家·风令。无根无底的散修即便三转，也很难被当作客人而非可疑人员。",
            "令牌": [
              "武家·风令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "夏家": {
        "档位": "超级势力核心区",
        "门楣": "光道 / 智道 · 赤碧江心三大家族之一",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "夏家·光令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 夏家·光令。",
            "令牌": [
              "夏家·光令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "侯家": {
        "档位": "超级势力核心区",
        "门楣": "奴道 · 超级势力",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "侯家·奴令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 侯家·奴令。",
            "令牌": [
              "侯家·奴令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "羊家": {
        "档位": "超级势力核心区",
        "门楣": "魂道 · 南疆西南",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "羊家·魂令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 羊家·魂令。",
            "令牌": [
              "羊家·魂令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "翼家": {
        "档位": "超级势力核心区",
        "门楣": "水道 · 偏东南",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "翼家·水令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 翼家·水令。",
            "令牌": [
              "翼家·水令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "柴家·人烟山": {
        "档位": "超级势力核心区",
        "门楣": "人烟山脉的政治中心 · 超级家族",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "柴家·人烟令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 柴家·人烟令。",
            "令牌": [
              "柴家·人烟令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "巴家": {
        "档位": "超级势力核心区",
        "门楣": "赤碧江心 · 与柴家、夏家关系复杂",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "巴家·巴令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 巴家·巴令。",
            "令牌": [
              "巴家·巴令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "罗家·天蓝山": {
        "档位": "超级势力核心区",
        "门楣": "正道大型家族 · 百炼山分家所在",
        "层": [
          {
            "名": "外城 / 外围",
            "文案": "缴纳十枚元石即可进入；守卫只认钱不认人，魔道蛊师亦能从眼皮底下过去。",
            "经济": 10
          },
          {
            "名": "内城",
            "文案": "门票一百至两百元石，本质是筛掉底层散修与凡人。",
            "经济": 200
          },
          {
            "名": "第三内城",
            "文案": "无令牌者需缴六百元石；有令牌则免。",
            "经济": 600,
            "令牌": [
              "罗家·天蓝令"
            ],
            "令牌可抵经济": true
          },
          {
            "名": "核心 / 家城",
            "文案": "只供本族子弟与高层贵宾。外人进入「就不是元石的问题了」——必须持 罗家·天蓝令。",
            "令牌": [
              "罗家·天蓝令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "蟾鸣山·贾家": {
        "档位": "商业型山寨",
        "门楣": "黄龙江「几」字中段 · 蟾蛊 / 蛙蛊 / 蛤蟆蛊 · 族长豢养五转吞江蟾",
        "层": [
          {
            "名": "寨门",
            "文案": "每人缴纳五枚元石即可进入。五枚对蛊师不算大数目，对凡人却是一笔负担，天然筛选消费能力。",
            "经济": 5,
            "规则": [
              "禁蛊"
            ]
          },
          {
            "名": "市集",
            "文案": "城内不得滥用蛊虫，违者「压入监牢至少三天」。",
            "规则": [
              "禁蛊",
              "监牢三天"
            ]
          },
          {
            "名": "内寨",
            "文案": "商队与交易者需再验身份；贾家多行商，对熟客放行。",
            "经济": 50,
            "规则": [
              "禁蛊"
            ]
          },
          {
            "名": "族寨",
            "文案": "贾家本族与长期行商伙伴；外人须投靠或正式往来。",
            "令牌": [
              "贾家·商牒"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "乔家": {
        "档位": "凡人级大型山寨 · 武家附庸",
        "门楣": "西部中心 · 掌控人烟山脉核心地带与「归空天坑」 · 无蛊仙但地理位置关键",
        "层": [
          {
            "名": "地界外围",
            "文案": "金钱门槛不高，但政治身份很重要：你是以什么身份来的？",
            "经济": 10
          },
          {
            "名": "关隘",
            "文案": "武家体系内的盟友 / 附庸，或与乔家有商业往来的商队，才被视作正常来客。",
            "经济": 50,
            "附庸": "武家",
            "令牌": [
              "武家·风令"
            ]
          },
          {
            "名": "寨内",
            "文案": "孤身散修进入附庸家族核心地盘，会被天然视为需要警惕的对象。",
            "附庸": "武家",
            "令牌": [
              "武家·风令"
            ],
            "硬拦": true
          },
          {
            "名": "归空天坑",
            "文案": "可牵制多方的战略要地，仅武家体系与乔家高层。",
            "令牌": [
              "武家·风令",
              "乔家·天坑牒"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "百炼山": {
        "档位": "商业枢纽 · 正魔争夺",
        "门楣": "炼道 / 木道资源 · 商家 / 翼家 / 罗家分家 · 五毒教 · 施家（奴道）",
        "层": [
          {
            "名": "集市",
            "文案": "相对开放，以交易为目的；进入不难。",
            "经济": 10
          },
          {
            "名": "作坊区",
            "文案": "正魔两道都在盯：没有明确立场的散修，可能同时被两边当作探子或肥羊。",
            "经济": 100,
            "势力风险": true
          },
          {
            "名": "争夺区",
            "文案": "进入不难，活着带着收获离开才是真正的门槛。",
            "最低转数": 3,
            "势力风险": true
          },
          {
            "名": "枢纽核心",
            "文案": "正魔共管，需任一方背书。",
            "令牌": [
              "商家·族令",
              "翼家·水令",
              "施家·奴牒"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "江心大漩涡·尸皇芋顶天": {
        "档位": "已被占据 · 非公共地点",
        "门楣": "赤黄交汇 · 元泉成千上万 · 三个超级势力大本营所在 · 东北岸尸皇芋顶天",
        "占据": true,
        "层": [
          {
            "名": "公共商业通道",
            "文案": "外人能进入的范围，仅限于这些势力允许的公共区域或商业通道。",
            "经济": 10
          },
          {
            "名": "外围元泉带",
            "文案": "周边灵气磅礴；核心元泉是势力禁脔，不对外开放。",
            "经济": 200
          },
          {
            "名": "元泉禁脔",
            "文案": "核心资源点已被瓜分占据，进入门槛等同于获得某超级势力的核心成员或贵宾身份。",
            "令牌": [
              "夏家·光令",
              "巴家·巴令",
              "武家·风令"
            ],
            "身份硬拦": true
          },
          {
            "名": "势力中枢",
            "文案": "三大超级势力交汇处，非「可进入」地点。",
            "令牌": [
              "夏家·光令",
              "巴家·巴令",
              "武家·风令"
            ],
            "身份硬拦": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "腐臭烂泥山": {
        "档位": "纯危险型名山",
        "门楣": "腐泥 / 腐臭沼泥 / 腐泥冻土 · 毒道荒兽甚至上古荒兽 · 周边山寨顶多五转，无蛊仙",
        "层": [
          {
            "名": "山脚",
            "文案": "不需要令牌或元石，但需要足以应对荒兽的武力，或极好的隐匿和运气。",
            "自由": true
          },
          {
            "名": "腐泥带",
            "文案": "大众蛊材产地，荒兽出没；周边山寨不敢上山驻扎。",
            "最低转数": 2
          },
          {
            "名": "深处",
            "文案": "修为低于五转几乎没有自保能力。",
            "最低转数": 5
          },
          {
            "名": "上古荒兽巢",
            "文案": "即便五转，面对上古荒兽也有陨落风险。",
            "最低转数": 5,
            "危险": "陨落风险"
          }
        ],
        "来源": "原著/用户资料"
      },
      "青茅山": {
        "档位": "家族山寨 · 本家",
        "门楣": "古月 / 熊家 / 白家三寨 · 地下溶洞灵泉 · 黄龙江流经",
        "本家": true,
        "层": [
          {
            "名": "山脚 / 外围",
            "文案": "外来者需通过联姻、投靠、商队身份或家族间正式往来获得接纳；开窍大典是本族子弟的正式入口。",
            "自由": true
          },
          {
            "名": "山道",
            "文案": "本族子弟自由通行；三转后「出山」的前提是已被家族培养。",
            "自由": true
          },
          {
            "名": "三寨之间",
            "文案": "家族体系内部地界，非本族者需体系内接口。",
            "自由": true
          },
          {
            "名": "寨门内",
            "文案": "本族子弟与已获接纳者。",
            "自由": true
          }
        ],
        "来源": "原著/用户资料"
      },
      "西部群山": {
        "档位": "七十二寨散布区",
        "门楣": "示意区 · 不逐一虚构七十二个点位",
        "默认档": "群山",
        "来源": "用户资料"
      },
      "东南群山": {
        "档位": "七十二寨散布区",
        "门楣": "赤龙江下游 · 示意区",
        "默认档": "群山",
        "来源": "用户资料"
      },
      "人烟山脉": {
        "档位": "七十二寨散布区 / 人烟山脉",
        "门楣": "柴家政治中心所在山脉",
        "默认档": "群山",
        "来源": "用户资料"
      }
    }
  };
  const GATE_RULES = GATE_RULES_FULL.地点;
  const GATE_DEFAULT = GATE_RULES_FULL.默认档位;
  const GATE_META = GATE_RULES_FULL.meta;

  /** 地点名 → 门槛档（未点名者按类别派生默认档；青茅山子地点不设势力门槛）。 */
  function gateRuleOf(place) {
    if (!place) return null;
    if (GATE_RULES[place]) return GATE_RULES[place];
    const a = WORLD.PLACE_AREAS[place];
    if (!a) return null;
    if (a.来源 === '原青茅山' || a.来源 === '文字/示意补位') return null;  // 子地点：青茅山体系内部
    return GATE_DEFAULT[a.类别] || GATE_DEFAULT['资源'];
  }
  /** 地形值 → 地点名（复用 PLACE_TILE_MAP，深处地形也归回本区）。 */
  function gatePlaceOf(r, c) {
    const t = tileWorld(r, c);
    if (!t) return null;
    return WORLD.PLACE_TILE_MAP[t] || (WORLD.PLACES[t] ? t : null);
  }
  /** 层级：按片区椭圆距离，0 外城 / 1 内城 / 2 第三内城(深处) / 3 家城(核心)。 */
  function gateLayerAt(place, r, c) {
    const a = WORLD.PLACE_AREAS[place];
    if (!a || !a.rx || !a.ry) return 0;
    const d = Math.hypot((r - a.r) / a.rx, (c - a.c) / a.ry);
    if (d <= 0.35) return 3;
    if (d <= 0.52) return 2;
    if (d <= 0.78) return 1;
    return 0;
  }
  /** 老档字段兜底：只补字段，不改坐标、不重建 explored。 */
  function ensureGateFields(p) {
    if (!p) return p;
    if (!Array.isArray(p.permits)) p.permits = [];
    if (!p.gatePass || typeof p.gatePass !== 'object') p.gatePass = {};
    if (typeof p.wanted !== 'boolean') p.wanted = false;
    if (typeof p.vassalOf !== 'string') p.vassalOf = '';
    if (typeof p.dao !== 'string' || !p.dao) p.dao = '正道';   // 三寨皆正道家族
    if (typeof p.aptitudeTag !== 'string') p.aptitudeTag = '';
    if (typeof p.invited !== 'boolean') p.invited = false;
    if (!Array.isArray(p.gateRules)) p.gateRules = [];
    return p;
  }
  /**
   * 纯判定：某个地点的某一层，玩家是否满足四维门槛。
   * 返回 { ok, place, layer, 层名, cost, miss[], hints[], rule, passed, free, 硬拦 }。
   * 已通过（gatePass）直接放行且不再扣费。
   */
  function gateCheck(place, layer, p) {
    const rule = gateRuleOf(place);
    const base = { place, layer, cost: 0, miss: [], hints: [], rule, passed: false, free: false, 硬拦: false };
    if (!rule) return Object.assign(base, { ok: true, free: true, 层名: '无门槛' });
    const L = (rule.层 && rule.层[Math.min(layer, rule.层.length - 1)]) || { 自由: true };
    const out = Object.assign(base, { 层名: L.名 || ('第' + layer + '层'), 硬拦: !!(L.身份硬拦 || L.硬拦) });
    const key = place + '#' + layer;
    const pp = p || {};
    const permits = Array.isArray(pp.permits) ? pp.permits : [];
    if (pp.gatePass && pp.gatePass[key]) return Object.assign(out, { ok: true, passed: true, 文案: L.文案 });
    if (L.自由) return Object.assign(out, { ok: true, free: true, 文案: L.文案 });

    // ① 身份 / 令牌（决定性）
    if (L.令牌 && L.令牌.length) {
      const byToken = L.令牌.some(t => permits.indexOf(t) >= 0);
      const byVassal = L.附庸 && pp.vassalOf === L.附庸;
      const byInvite = L.受邀 && pp.invited;
      const byArray = !!(L.阵道 && permits.some(t => /阵牒|池家/.test(t)));
      if (!(byToken || byVassal || byInvite || byArray)) {
        if (L.令牌可抵经济 && !(L.身份硬拦 || L.硬拦)) {
          // 令牌可抵经济：没令牌就走经济分支（第三内城 600 元石）
        } else {
          out.miss.push('身份/令牌：需 ' + L.令牌.join(' 或 ')
            + (L.附庸 ? '，或为' + L.附庸 + '附庸' : '') + (L.受邀 ? '，或持邀请' : ''));
        }
      } else if (L.令牌可抵经济) {
        out.cost = 0;   // 有令牌免元石
        out.hints.push('令牌已验，免缴元石');
      }
    }
    if (L.阵道 && !L.令牌 && !out.hints.length)
      out.miss.push('阵道：需池家许可、附庸拜见，或以阵道造诣获得认可');

    // ② 资质（影宗）
    if (L.资质 && L.资质.indexOf(pp.aptitudeTag) < 0)
      out.miss.push('资质：需 ' + L.资质.join(' / ') + '（普通蛊师连门径都摸不到）');

    // ③ 正魔（铁家镇魔塔）
    if (L.正道_only && pp.dao === '魔道')
      out.miss.push('正魔：魔道蛊师进入镇魔塔的条件是被铁家蛊师抓住并关进去，而非作为客人');
    if (L.魔道风险 && pp.dao === '魔道')
      out.hints.push('魔道身份：进城意味着极高的暴露与被捕风险');
    if (rule.魔道风险 && pp.dao === '魔道')
      out.hints.push('魔道身份：此地正魔杂处，注意暴露风险');
    if (L.势力风险 || rule.势力风险)
      out.hints.push('正魔争夺：无立场的散修可能同时被两边当作探子或肥羊');

    // ④ 规则 / 行为
    if (L.通缉筛查 && pp.wanted) out.miss.push('通缉在身，守卫不会放行');
    if (L.规则 && L.规则.length) out.hints.push('城内规矩：' + L.规则.join(' / ')
      + (L.规则.indexOf('禁蛊') >= 0 ? '（违者压入监牢至少三天）' : ''));
    if (rule.占据) out.hints.push('此地不是「进入」，而是已被超级势力占据；核心元泉是势力禁脔');

    // ⑤ 武力 / 危险（只提示，不硬拦）
    if (L.最低转数 && (pp.zhuan || 0) < L.最低转数)
      out.hints.push('武力：建议 ' + L.最低转数 + ' 转以上（当前 ' + (pp.zhuan || 0) + ' 转）；'
        + (L.危险 ? L.危险 : '低转数几乎无自保能力'));
    else if (L.最低转数) out.hints.push('武力：已达 ' + L.最低转数 + ' 转自保线');

    // ⑥ 经济（不拦通行，申请进入时由服务端权威扣费）
    if (!out.miss.length && L.经济 && !(L.令牌可抵经济 && L.令牌
        && L.令牌.some(t => permits.indexOf(t) >= 0))) {
      out.cost = L.经济;
      if ((pp.stones || 0) < L.经济)
        out.miss.push('元石不足：需 ' + L.经济 + ' 枚（现有 ' + (pp.stones || 0) + '）');
    }

    out.ok = out.miss.length === 0;
    out.文案 = L.文案;
    return out;
  }
  /** 带玩家的通行判定：只有「身份硬拦」层挡路；经济 / 武力 / 规则不挡。 */
  function passableWorldFor(p, r, c, wade) {
    if (!passableWorld(r, c, wade)) return false;
    const place = gatePlaceOf(r, c);
    if (!place) return true;
    const rule = gateRuleOf(place);
    if (!rule) return true;
    const layer = gateLayerAt(place, r, c);
    const L = rule.层 && rule.层[Math.min(layer, rule.层.length - 1)];
    if (!L || !(L.身份硬拦 || L.硬拦)) return true;
    return gateCheck(place, layer, p).ok;
  }
  /* === GATE_END === */



  // ---------------- 三寨地图（权威，与 地图.json 一致） ----------------
  const MAPS = {
    '古月寨': {
      birth: { r: 0, c: 6 },
      grid: [
        ['竹林', '竹林', '竹林', '竹林', '竹林', '竹林', '寨门', '竹林', '竹林'],
        ['竹林', '竹林', '路', '路', '路', '路', '路', '路', '路'],
        ['竹林', '竹林', '路', '蛊室', '路', '路', '路', '酒肆', '路'],
        ['竹林', '竹林', '路', '学堂', '路', '演武广场', '路', '客栈', '路'],
        ['竹林', '竹林深处', '竹林', '路', '路', '路', '悬赏榜', '路', '路'],
        ['竹林', '竹林', '竹林', '路', '路', '商铺', '路', '路', '路'],
        ['竹林', '竹林', '竹林', '路', '家主阁', '路', '路', '路', '路'],
        ['竹林', '竹林', '竹林', '路', '路', '竹林', '竹林', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林', '竹林', '竹林深处', '竹林深处', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林', '竹林'],
      ]
    },
    '白家寨': {
      birth: { r: 0, c: 6 },
      grid: [
        ['竹林', '竹林', '竹林', '竹林', '竹林', '竹林', '寨门', '竹林', '竹林'],
        ['竹林', '竹林', '路', '路', '路', '路', '路', '路', '路'],
        ['竹林', '竹林', '路', '蛊室', '路', '商铺', '路', '酒肆', '路'],
        ['竹林', '竹林', '路', '学堂', '路', '演武广场', '路', '客栈', '路'],
        ['竹林', '竹林深处', '竹林', '路', '路', '路', '悬赏榜', '路', '路'],
        ['竹林', '竹林', '竹林', '竹林', '路', '家主阁', '路', '路', '路'],
        ['竹林', '竹林', '竹林', '竹林', '路', '路', '竹林', '竹林', '路'],
        ['竹林', '竹林', '竹林', '竹林', '竹林', '竹林', '竹林', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林', '竹林'],
      ]
    },
    '熊家寨': {
      birth: { r: 0, c: 5 },
      grid: [
        ['竹林', '竹林', '竹林', '竹林', '竹林', '寨门', '竹林', '竹林', '竹林'],
        ['竹林', '竹林', '路', '路', '路', '路', '路', '路', '路'],
        ['竹林', '竹林', '路', '蛊室', '路', '路', '酒肆', '路', '路'],
        ['竹林', '竹林', '路', '学堂', '路', '演武广场', '竹林', '客栈', '路'],
        ['竹林', '竹林深处', '竹林', '路', '路', '路', '悬赏榜', '路', '路'],
        ['竹林', '竹林', '竹林', '路', '路', '商铺', '路', '路', '路'],
        ['竹林', '竹林', '竹林', '路', '家主阁', '路', '竹林', '竹林', '路'],
        ['竹林', '竹林', '竹林', '路', '路', '路', '竹林', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林', '竹林', '竹林', '竹林深处', '竹林', '竹林'],
        ['竹林', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林深处', '竹林', '竹林'],
      ]
    }
  };
  const VILLAGES = ['古月寨', '白家寨', '熊家寨'];
  /** 阶段3a：各寨「蛊室」的全局坐标 —— 玩家出生点。内城模板逐格照抄 + 寨框偏移。 */
  function guRoomOf(village) {
    const m = MAPS[village];
    const reg = (typeof WORLD !== 'undefined' && WORLD.REGIONS) ? WORLD.REGIONS[village] : null;
    if (!m || !reg) return null;
    for (let r = 0; r < m.grid.length; r++)
      for (let c = 0; c < m.grid[r].length; c++)
        if (m.grid[r][c] === '蛊室') return { r: (reg.innerR0 || 0) + r, c: (reg.innerC0 || 0) + c };
    return reg.birth || null;
  }
  const VILLAGE_LP = {
    '古月寨': ['月道', '光道'], '白家寨': ['冰道', '水道'], '熊家寨': ['力道', '奴道']
  };
  const BENMING = { '古月寨': '月光蛊', '白家寨': '溪流蛊', '熊家寨': '熊力蛊' };
  const FUNC_TILES = new Set(['寨门', '商铺', '悬赏榜', '演武广场', '学堂', '蛊室',
    '酒肆', '客栈', '家主阁', '后山瀑布', '花酒传承']);
  const HANG_TILES = ['后山瀑布', '花酒传承'];   // 第九轮：先不确定

  // ===== v0.5.0 洞府：可建地块判定（服务端权威；客户端同源引用，不另造口径）=====
  // 口径：非建筑 / 非势力 / 非城市 / 非水域，且该格本身可站立。
  const ESTATE_BLOCK_TILES = new Set([
    '石路', '城墙', '黑石城墙', '城门', '巷道', '石阶', '城外郊野', '城外山道',
    '民居', '破败民居', '石屋铁楼', '破败石屋', '高墙深院', '绿树假山', '铁松林',
    '山岩绿化', '山体', '山体边界', '树荫地摊', '街边小摊', '商队棚户', '黑区',
    '销赃黑市', '阵法光幕', '巡逻队', '寨墙', '石墙', '山岩', '路', '渡口', '浅滩'
  ]);
  function estateBuildable(t) {
    if (!t) return { ok: false, why: '空白地块不能建府' };
    if (WORLD.RIVER_NAMES.indexOf(t) >= 0) return { ok: false, why: '水面不能建府' };
    if (ESTATE_BLOCK_TILES.has(t)) return { ok: false, why: '建筑 / 道路 / 城墙之地不能建府' };
    if (FUNC_TILES.has(t)) return { ok: false, why: '寨内功能区不能建府' };
    if (/家$|城$|寨$/.test(t)) return { ok: false, why: '势力 / 城池之地不能建府' };
    return { ok: true, why: '' };
  }
  function estateBuildableAt(r, c) { return estateBuildable(tileWorld(r, c)); }

  // v0.5.2：洞府灵田只能种「灵植」。材料表只存 T 与六维、没有类别字段，
  // 因此可种清单按内容显式维护（兽皮 / 兽肉 / 矿料 / 酒水等一律不可种）。
  const ESTATE_PLANTABLE = new Set([
    '九叶生机草', '仙人掌', '千年松脂', '参须', '幻竹叶', '星屑草', '星屑草籽',
    '月兰花瓣', '月兰花粉', '木兰', '松子', '松脂', '生机叶', '知心草', '竹露',
    '竹青粉', '花灵露', '花瓣', '花蜜', '金簪草', '鬼脸葵', '九宫花',
    '斑斓霸王花', '四季香', '丹青香'
  ]);
  function estatePlantable(mat) { return !!mat && ESTATE_PLANTABLE.has(String(mat)); }
  function estatePlantableList() { return Array.from(ESTATE_PLANTABLE); }

  // ===== v0.5.1 秘境：入口与层级（内容数据；数值读 TUNING.秘境.大型）=====
  // 入口由地图地块反查，不另存坐标：地块本身是唯一事实来源。
  const SECRET_FLOOR_NAMES = {
    '花酒传承': ['花仆·醉猿', '花仆·酒傀', '守灵·花酒真君']
  };
  const SECRET_GATES = (function () {
    const out = [];
    for (let r = 0; r < WORLD.rows; r++)
      for (let c = 0; c < WORLD.cols; c++)
        if (tileWorld(r, c) === '花酒传承')
          out.push({ id: '花酒传承', name: '花酒传承秘境', tile: '花酒传承', r: r, c: c });
    return out;
  })();
  function secretGateAt(r, c) {
    for (const g of SECRET_GATES) if (g.r === Number(r) && g.c === Number(c)) return g;
    return null;
  }
  function secretCfg(gateId) {
    const L = (TUNING.秘境 && TUNING.秘境.大型) || {};
    return L[gateId] || L['花酒传承'] || null;
  }
  /** 第 floor 层（1 起）秘境怪档案：血量按玩家 hpMax 自适应，末层为首领 */
  function makeSecretProfile(gateId, floor, hpMax) {
    const C = secretCfg(gateId);
    if (!C) return null;
    const total = Math.max(1, Number(C.层数) || 3);
    const f = Math.max(1, Math.min(total, Number(floor) || 1));
    const boss = f >= total;
    const hpMul = Number(C.血系数 != null ? C.血系数 : 0.5) *
      Math.pow(Number(C.每层血倍 != null ? C.每层血倍 : 1.4), f - 1) *
      (boss ? Number(C.首领血倍 != null ? C.首领血倍 : 1.6) : 1);
    const atk = Number(C.攻系数 != null ? C.攻系数 : 30) *
      Math.pow(Number(C.每层攻倍 != null ? C.每层攻倍 : 1.3), f - 1) *
      (boss ? Number(C.首领攻倍 != null ? C.首领攻倍 : 1.4) : 1);
    const spd = Number(C.速 != null ? C.速 : 8) +
      (f - 1) * Number(C.每层速加 != null ? C.每层速加 : 1);
    const names = SECRET_FLOOR_NAMES[gateId] || [];
    return {
      名称: names[f - 1] || ('秘境守卫·' + f + '层'),
      HP: Math.max(1, Math.round(Math.max(1, Number(hpMax) || 100) * hpMul)),
      攻: Math.max(1, Math.round(atk)), 速: Math.max(1, spd), 减伤: 0,
      掉落: [], 秘境: gateId, 层: f, boss: boss
    };
  }

  // ---------------- 物品 / 蛊技能 ----------------
  const ITEM_FIXED = {
    '兽骨': { 分类: '材料', 买价: 10, 卖价: 5, 介绍: '野兽骨骼，质地坚实，可作炼器与合炼的辅材。' },
    '兽肉': { 分类: '食物', 买价: 10, 卖价: 5, 介绍: '新割的兽肉，生火烤熟即可充饥。' },
    '青竹酒': {
      分类: '食物', 买价: CFG.WINE.buy, 卖价: CFG.WINE.sell,
      介绍: '青竹酿成的烈酒，入喉灼热。饮用后伤害 +5%、战斗速度 −5 点，持续 1 游戏天。',
      饮用: true, 仅酒肆: true   // Q59~69 按默认：价格不变，商铺不卖酒，只有酒肆卖
    }
  };
  const GU_SKILLS = {
    '月光蛊': { 类型: '攻击', 伤害: 80, 真元: 40, 冷却: 0, 流派: '月道/光道', 机制: '月相接口' },
    '溪流蛊': { 类型: '攻击', 伤害: 90, 真元: 40, 冷却: 0, 流派: '水道', 机制: '一层潮湿（最高3），每层使目标受到的水道伤害+5%' },// Q6 + Q85：战斗中可用回血蛊；真元消耗按用户裁定 = 30,
    '熊力蛊': { 类型: '增益', 力量: 30, 持续: 5, 真元: 30, 冷却: 5, 流派: '力道', 机制: '增加30点力量，持续5回合' }
  
  };

  /* === GU_BATTLE_BEGIN === 由 建蛊虫战斗表.py 生成，勿手改 === */
  // 阶段2e：569 条蛊虫（1~3 转 251 + 4~5 转 318）+ 60 只野怪的战斗表现，同源单一口径
  const GU_BATTLE = {
<<LONGLINE len=2022 md5=f47ac917>>
<<LONGLINE len=263288 md5=fa5a08f0>>
<<LONGLINE len=9905 md5=bb8243a5>>
    tiers: {"1": {"缩放": 1, "单体": 50, "群体": 40, "护盾": 80, "治疗": 40, "冷却": 1, "真元": 50}, "2": {"缩放": 3, "单体": 210, "群体": 180, "护盾": 360, "治疗": 180, "冷却": 2, "真元": 60}, "3": {"缩放": 10, "单体": 950, "群体": 800, "护盾": 1600, "治疗": 850, "冷却": 3, "真元": 70}, "4": {"缩放": 30, "单体": 2850, "群体": 2400, "护盾": 4800, "治疗": 2550, "冷却": 4, "真元": 100}, "5": {"缩放": 100, "单体": 9500, "群体": 8000, "护盾": 16000, "治疗": 8500, "冷却": 5, "真元": 150}},
    status: ["威慑免疫", "灼烧", "潮湿", "中毒", "冻伤", "冻结", "禁疗", "护盾", "吸血", "反伤", "隐身", "净化", "闪避", "定身", "睡眠", "沉默", "麻痹", "封印", "失声", "侦测", "标记"],
    control: ["定身", "睡眠", "沉默", "麻痹", "冻结", "封印", "失声", "威慑免疫"]
  };
  /** 蛊虫转数（用于释放门槛）；未收录返回 null */
  function guRankOf(n) { const g = GU_BATTLE.gu[n]; return g ? g.转数 : null; }
  /** 转数门槛：4~5 转需达对应转数才可用（手册 §1.1 高转对低转秒杀级压制）；
   *  1~3 转沿用项目既有口径，本轮全部可释放，优先落地已收录蛊虫的战斗表现 */
  function canCastGu(n, zhuan) {
    const z = guRankOf(n);
    if (z == null) return false;
    /* v0.5.30：取消转数硬门槛。高于自身转数的蛊也能装、也能放，
       能不能放出来完全看真元（越一转 ×2、越两转 ×3，通常直接放不出）。
       标准见《设定_蛊虫数值与图鉴标准.md》。 */
    return true;
  }
  /** 冒险层月相：每游戏日推进 1 相、8 日一轮；进入战斗锁定当日 */
  function moonPhaseOfDays(days) {
    const P = ['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'];
    return P[((Math.floor(Math.max(0, days)) % 8) + 8) % 8];
  }
  function moonCycleIndex(days) { return ((Math.floor(Math.max(0, days)) % 8) + 8) % 8; }
  /** 阶段2r：八相完整效果（手册 §三 143~150）；仅带〔月相〕词条的蛊调用，Boss 不吃月相 */
  function moonEffectFor(days) {
    const fx = (CFG.MOON_PHASE_FX || [])[moonCycleIndex(days || 0)];
    return fx || { valueMul: 1, costMul: 1, cdCut: 0, cdCutPct: 0 };
  }
  /** 月相加成：仅限带〔月相〕词条的蛊虫；返回该相的数值倍率 */
  function moonBonusFor(tags, days) {
    if (!tags || !tags.length) return 1;
    return moonEffectFor(days).valueMul || 1;
  }
  /** 阶段2e：把编译表并入 GU_SKILLS，4 只原稿自带数值蛊保留显式定义（只补 effects） */
  for (const k in GU_BATTLE.gu) {
    if (!Object.prototype.hasOwnProperty.call(GU_SKILLS, k))
      GU_SKILLS[k] = Object.assign({ legacy: false }, GU_BATTLE.gu[k]);
    else {
      GU_SKILLS[k].effects = GU_BATTLE.gu[k].effects;
      GU_SKILLS[k].转数 = GU_BATTLE.gu[k].转数;
      GU_SKILLS[k].词条 = GU_BATTLE.gu[k].词条;
      GU_SKILLS[k].带月相词条 = GU_BATTLE.gu[k].带月相词条;
    }
  }
  /* === GU_BATTLE_END === */

  /* 2026-12-14：奴役线 GU_TAME_SPEC 运行时注入段已拆除。
   10 条（驭兽蛊一~五转／奴隶蛊一~五转）已直接写入 GU_BATTLE 块，真元按锚点 36/165/700/2800/11200。
   原段用的是旧真元 50/60/70/100/150，会把锚点盖掉。 */

  /* === GU_REFINE_BEGIN === 由 建2t合炼与材料.py 生成，勿手改 === */
  // 阶段2t：144 条合炼配方 + 61 只怪的新增材料挂点；双端 / 服务端同源
<<LONGLINE len=45215 md5=959e152b>>
<<LONGLINE len=4541 md5=a0fc2f92>>
<<LONGLINE len=2061 md5=f1a91766>>
  /** 查某只蛊的合炼路线：作为输入的下游 / 作为输出的上游 */
  function refineRoutesOf(name) {
    const 下游 = [], 上游 = [];
    for (const id in REFINE_RECIPES) {
      const r = REFINE_RECIPES[id];
      if ((r.输入 || []).some(x => x.n === name)) 下游.push({ 编号: id, 配方名: r.配方名,
        输入: (r.输入 || []).map(x => x.n + (x.q > 1 ? '×' + x.q : '')).join('＋'),
        材料: r.材料, 输出: r.输出, 率: r.率, 可: r.可, 因: r.因, 来源分组: r.来源分组 });
      if (r.输出 === name) 上游.push({ 编号: id, 配方名: r.配方名,
        输入: (r.输入 || []).map(x => x.n + (x.q > 1 ? '×' + x.q : '')).join('＋'),
        材料: r.材料, 输出: r.输出, 率: r.率, 可: r.可, 因: r.因, 来源分组: r.来源分组 });
    }
    return { 名称: name, 下游, 上游 };
  }
  function refineRecipeById(id) { return REFINE_RECIPES[id] || null; }
  /** 合炼前置校验：state = { gu:{名:数量}, mats:{名:数量}, stones, zhenyuan, zhuan, refineBonus } */
  function refineCheck(state, id) {
    const r = REFINE_RECIPES[id];
    if (!r) return { ok: false, reason: '配方不存在' };
    if (!r.可) return { ok: false, reason: r.因 || '该配方暂不可合炼' };
    const gu = state.gu || {}, mats = state.mats || {};
    const badDmg = damagedGuNames({ damagedGu: state.damagedGu, worldDays: state.worldDays })
      .filter(n => (r.输入 || []).some(x => x.n === n));
    if (badDmg.length) return { ok: false,
      reason: '参与蛊处于损伤期，不可继续合炼：' + badDmg.join('、'), recipe: r };
    const missingGu = [], missingMat = [];
    for (const x of (r.输入 || [])) {
      if (x.g) { missingGu.push(x.n + '（泛称，需指定）'); continue; }
      if ((Number(gu[x.n]) || 0) < x.q) missingGu.push(x.n + (x.q > 1 ? '×' + x.q : ''));
    }
    for (const m of (r.材料 || [])) if ((Number(mats[m]) || 0) < 1) missingMat.push(m);
    const stones = Number(state.stones) || 0, zy = Number(state.zhenyuan) || 0;
    if (stones < r.石) return { ok: false, reason: '元石不足（需 ' + r.石 + '）', recipe: r };
    if (zy < r.真元) return { ok: false, reason: '真元不足（需 ' + r.真元 + '）', recipe: r };
    const z = Number(state.zhuan) || 1;
    if (r.转数 > z) return { ok: false, reason: '转数未达：需 ' + r.转数 + ' 转', recipe: r };
    const bonus = Math.max(0, Number(state.refineBonus) || 0);
    const rate = Math.min(1, r.率 + bonus);
    return { ok: !missingGu.length && !missingMat.length,
      reason: missingGu.length ? '缺少蛊虫：' + missingGu.join('、') :
              (missingMat.length ? '缺少材料：' + missingMat.join('、') : '可合炼'),
      missingGu, missingMat, rate, costZy: r.真元, costStone: r.石, days: r.日, recipe: r };
  }
  /** 成功率判定：炼蛊类冒险蛊（+20%~30%）由 state.refineBonus 传入 */
  function refineRoll(recipe, rnd, bonus) {
    const rate = Math.min(1, (recipe.率 || 0) + Math.max(0, Number(bonus) || 0));
    return { success: (rnd() < rate), rate };
  }
  /** 新增材料挂点：按怪名掷概率，返回本次应掉落的材料与数量 */
  function refineMaterialDropsOf(mob) { return MAT_DROPS[mob] || []; }
  function refineRollDrops(mob, rnd) {
    const out = [];
    for (const x of (MAT_DROPS[mob] || [])) {
      if (rnd() >= x.p) continue;
      const q = x.q[0] + Math.floor(rnd() * (x.q[1] - x.q[0] + 1));
      out.push({ name: x.m, q: q });
    }
    return out;
  }
  /* ---- 阶段2u 规则块（用户批注裁定，随生成器同源注入，勿手改） ---- */
  const U2 = {
    FAIL: { death: TUNING.战斗.炼蛊失败.死亡, damaged: TUNING.战斗.炼蛊失败.残损, intact: TUNING.战斗.炼蛊失败.完好, damageDays: TUNING.战斗.炼蛊失败.残损天数 },
    STALL_FEE: 0.01,
    TEAM_DROP: { min: 3, max: 5 },
    TELEPORT: { '洞地蛊': 100, '星门蛊': 200 },
    PASSIVE_KINDS: ['passive'],
    BUFF_TERMS: ['护盾', '吸血', '反伤', '隐身', '净化', '闪避', '灼烧', '潮湿',
                 '中毒', '冻伤', '冻结', '禁疗'],
    HIDDEN_TASK: '酒肆·隐藏悬赏',
    SHOP_A_ONLY: true
  };
  /* === 2V_BEGIN === 阶段2v：F05 按实际效果落地（随生成器同源注入，勿手改） === */
  /** 155 条「未收录」蛊的实际效果表：landed 接现有通道，pending 收录挂起并留启用钩子 */
<<LONGLINE len=29785 md5=9fd18de3>>

  /* 2026-12-14：原 D03_2V 运行时覆盖段已拆除。
     该段把星辉叠影/月芒/青鬃/血月凝/钢皮/萍踪浪迹/浪迹江湖 7 条的旧真元(60/70/150)与旧伤害(210)
     盖回 GU_BATTLE，导致锚点体系在这 7 条上失效。现已把最新值直接并入 GU_BATTLE 块，此处不再覆盖。 */

  /** 把写明战斗效果的 F05 蛊并入 GU_SKILLS，行动面板不再只提示「未收录」 */
  for (const n in GU_EQUIP) {
    const e = GU_EQUIP[n];
    if (e.状态 !== 'landed' || e.通道 !== 'battle_skill') continue;
    /* v0.4.14：战斗表已给出完整条目（转数/真元/冷却/effects）时不再用空壳覆盖 */
    if (GU_SKILLS[n] && Number(GU_SKILLS[n].转数) > 0) continue;
    GU_SKILLS[n] = Object.assign({ legacy: false, 转数: 0, 真元: e.真元 || 0,
      冷却: e.冷却 || 0, 持续: null, 消耗自身: false, 词条: [], 带月相词条: false },
      { effects: e.effects || [] });
  }
  /* v0.4.14：舍利蛊只能野外／秘境掉落 —— 任何配方都不许产出（双保险，数据源见 合炼配方表.json HL032 停用） */
  for (const _rid in REFINE_RECIPES) {
    const _rr = REFINE_RECIPES[_rid];
    if (_rr && ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'].indexOf(_rr.输出) >= 0) {
      _rr.可 = 0; _rr.停用 = true;
      _rr.因 = '舍利蛊只能野外／秘境掉落，不能通过合炼获得';
    }
  }
  /** 汇总空窍里已生效的实际效果（供 UI / 服务端快照） */
  function equipEffectOf(names) {
    const r = { landed: [], pending: [], refineBonus: 0, passiveNames: [] };
    for (const n of (names || [])) {
      const e = GU_EQUIP[n];
      if (!e) continue;
      if (e.状态 === 'landed') {
        r.landed.push(n);
        if (e.通道 === 'refine_bonus') r.refineBonus = Math.max(r.refineBonus, Number(e.数值.成功率) || 0);
        if (e.通道 === 'equip_passive') r.passiveNames.push(n);
      } else r.pending.push({ name: n, hook: e.启用钩子, why: e.挂起原因 });
    }
    return r;
  }
  /** 挂起项钩子索引：后续做玩法时按 hook 名批量翻 enabled 即可启用 */
  function pendingHooksOf(names) {
    const m = {};
    for (const n of (names || [])) {
      const e = GU_EQUIP[n];
      if (e && e.状态 === 'pending') (m[e.启用钩子] = m[e.启用钩子] || []).push(n);
    }
    return m;
  }
  /* === 2V_END === */
  /* === 2W_BEGIN === 阶段2w：材料获取方式（随生成器注入，勿手改） === */
<<LONGLINE len=5001 md5=0078bdd7>>
  /** 材料详情：优先读图鉴条目自带字段，兜底同源表，都没有则「未知」 */
  function matSourceOf(d) {
    if (!d) return '未知';
    const v = d.获取方式 || MAT_SOURCES[d.名称];
    return (v && String(v).trim()) ? v : '未知';
  }
  /* === 2W_END === */

  /** T03：合炼失败后果 30% 死亡 / 60% 损伤 / 10% 完好；材料一律不返还 */
  function refineFailure(rnd) {
    const r = rnd();
    if (r < U2.FAIL.death) return 'death';
    if (r < U2.FAIL.death + U2.FAIL.damaged) return 'damaged';
    return 'intact';
  }
  /** 损伤期内：效果不生效 / 不可使用 / 不可继续合炼 */
  function guDamaged(state, name) {
    const d = (state && state.damagedGu) || {};
    const until = d[name] || 0;
    return until > (state && state.worldDays || 0);
  }
  function damagedGuNames(state) {
    const d = (state && state.damagedGu) || {}, w = (state && state.worldDays) || 0;
    return Object.keys(d).filter(n => d[n] > w);
  }
  /** T05：A 档 18 种新材料常驻商铺（B / C 档不进） */
  function refineShopA() {
    const out = {};
    for (const n in (MAT_SHOP_A || {})) out[n] = MAT_SHOP_A[n];
    return out;
  }
  /** F03：摆摊成交收 1% 手续费，面对面交易不收 */
  function stallFee(price) { return Math.max(0, Math.floor((Number(price) || 0) * U2.STALL_FEE)); }
  /** F02：每只普通敌怪随机掉落 3~5 个相关材料 */
  function partyDropCount(rnd) {
    return U2.TEAM_DROP.min + Math.floor(rnd() * (U2.TEAM_DROP.max - U2.TEAM_DROP.min + 1));
  }
  /** T04：洞地蛊 / 星门蛊按冒险层，非战斗时选「已探索无迷雾」的目标格传送 */
  function teleportRadiusOf(names) {
    let r = 0;
    for (const n of (names || [])) r = Math.max(r, U2.TELEPORT[n] || 0);
    return r;
  }
  function teleportValid(tile, r, c, exploredFn, radius, fromR, fromC) {
    if (!tile || radius <= 0) return false;
    if (!exploredFn || !exploredFn(r, c)) return false;   // 有迷雾不能选
    if (Math.abs(r - fromR) > radius || Math.abs(c - fromC) > radius) return false;
    return passableWorld({ permits: [], dao: '正道' }, r, c, false);
  }
  /** F17：召唤位与玩家同级（同速 / 我方 / 可承伤，由玩家统一指挥不单独行动）
   *  v0.4.12：我方阵位 ALLY_SLOTS，玩家占 1 格，其余格由召唤物与被奴役野兽共用；
   *  满位时拒绝召唤（不顶替），并把已占格数记在 me.summons 之外的 partyUsed。 */
  function allySlotsFree(ctx, me) {
    const used = (ctx.units || []).filter(u => u.me && u !== me && u.hp > 0).length;
    return Math.max(0, CFG.ALLY_SLOTS - 1 - used);
  }
  function spawnSummon(ctx, me, count, kind) {
    const list = [];
    const room = Math.min(TUNING.战斗.召唤位.上限, allySlotsFree(ctx, me));
    for (let i = 0; i < Math.min(room, count || 1); i++) {
      const id = 'sum' + ((ctx.units.length || 0) + i) + '_' + (ctx.units.filter(u => u.summon).length + i);
      const u = { id, name: '召唤位·' + (kind || '蛊'), speed: me.speed,
        hp: Math.round((me.max || 100) * TUNING.战斗.召唤位.血系数), max: Math.round((me.max || 100) * TUNING.战斗.召唤位.血系数),
        atk: Math.round((me.atk || 10) * TUNING.战斗.召唤位.攻系数), me: true, summon: true, noAct: true };
      ctx.units.push(u); ctx.progress && (ctx.progress[id] = 0);
      list.push(u);
    }
    return list;
  }
  /** v0.4.12 奴役：成功率＝(1−目标血量比)×100% ＋ 蛊的加成，满血必失败，封顶 95%
   *  用户口径：满血 0%、80% 血 20%，依次类推（每损失 10% 血 +10%）。 */
  function tameChance(target, bonus) {
    if (!target || !target.max || target.hp <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, target.hp / target.max));
    const base = (1 - ratio) * 100;
    return Math.max(0, Math.min(CFG.TAME_MAX_CHANCE, base / 100 + (Number(bonus) || 0)));
  }
  /**
   * 尝试奴役一只野兽。ctx.petBind = { 蛊名: 野兽id }，ctx.tameOut 回传服务端落库。
   * 规则：一只蛊只绑一只；被绑野兽在场则不能再用同蛊；死亡/放生后可重绑；
   * 成功后野兽转入我方（me:true / pet:true / noAct:true），血量与攻防保持当前原值。
   */
  function tryTame(ctx, player, me, target, opt) {
    opt = opt || {};
    const rng = opt.rng || ctx.rng || Math.random;
    const gu = opt.guName || '奴役蛊';
    if (!target || target.hp <= 0) return { ok: false, blocked: true, msg: '目标已倒下' };
    if (target.me || target.summon || target.ally) return { ok: false, blocked: true, msg: '只能奴役敌方野兽' };
    if (target.boss && !opt.allowBoss) return { ok: false, blocked: true, msg: '这只野兽是首领，' + gu + '压不住' };
    ctx.petBind = ctx.petBind || {};
    const bound = ctx.petBind[gu];
    if (bound) {
      const b = (ctx.units || []).find(u => u.id === bound);
      if (b && b.hp > 0) return { ok: false, blocked: true, msg: gu + ' 已绑定「' + b.name + '」，一只蛊只奴役一只' };
      delete ctx.petBind[gu];
    }
    const room = allySlotsFree(ctx, me);
    if (room <= 0) return { ok: false, blocked: true, msg: '我方阵位已满（' + CFG.ALLY_SLOTS + ' 格），无法再收野兽' };
    const chance = tameChance(target, opt.bonus);
    const roll = rng();
    if (target.hp >= target.max) return { ok: false, blocked: false, chance, msg: '目标满血，奴役必定失败（成功率 0%）' };
    if (roll >= chance) return { ok: false, blocked: false, chance,
      msg: '奴役失败（成功率 ' + Math.round(chance * 100) + '%，掷出 ' + Math.round(roll * 100) + '%），本场此蛊进入冷却' };
    // 成功：转入我方，数值保持当前原值。单位 id 改成「p_蛊名」，
    // 这样同一只蛊下次战斗重建出来的野兽 id 也是它，绑定关系天然对得上。
    const oldId = target.id, newId = 'p_' + gu;
    target.me = true; target.pet = true; target.noAct = true; target.tamed = true;
    target.tameBy = gu; target.boss = target.boss || false; target._wasFoe = true;
    target.id = newId;
    if (ctx.progress) {
      ctx.progress[newId] = ctx.progress[oldId] || 0;
      if (oldId !== newId) delete ctx.progress[oldId];
    }
    ctx.petBind[gu] = newId;
    ctx.tameOut = ctx.tameOut || [];
    ctx.tameOut.push({ 蛊: gu, 怪: target.name, hp: target.hp,
      max: target.max, atk: target.atk, speed: target.speed, boss: !!target.boss });
    if (player) {
      player.pets = player.pets || {};
      player.pets[gu] = { 怪: target.name, max: target.max,
        atk: target.atk, speed: target.speed, boss: !!target.boss };
    }
    return { ok: true, chance,
      msg: '奴役成功！（' + Math.round(chance * 100) + '%）「' + target.name + '」转入我方阵位，血量 ' +
        Math.round(target.hp) + '/' + target.max };
  }
  /** 被动文本 → 属性名：编译表里纯 passive 只给了 raw 描述（如「获得15%伤害减免」） */
  function statFromRaw(raw) {
    const s = String(raw || '');
    if (/减免|减伤|抗性/.test(s)) return '减伤';
    if (/伤害/.test(s)) return '伤害';
    if (/速度/.test(s)) return '速度';
    if (/力量|攻击/.test(s)) return '力量';
    if (/气血|生命/.test(s)) return '气血';
    if (/真元/.test(s)) return '真元';
    return '';
  }
  /** F18：被动装备通道 —— 收入空窍即持续生效的 passive / buff 汇总 */
  function equipPassiveOf(names, worldDays, equipSince) {
    const out = { add: 0, growAdd: 0, mul: 1, hpMax: 0, zhenyuanMax: 0, speed: 0, hit: 0, dodge: 0,
      damageReduce: 0, logs: [], count: 0 };
    const _seenGrow = new Set();   /* 同名只算一只：两只一样的蛊不叠加 */
    for (const n of (names || [])) {
      if (_seenGrow.has(n)) continue;
      _seenGrow.add(n);
      /* 阶段2v：F05 按实际效果落地 —— 收入空窍的被动数值也读 GU_EQUIP */
      const _e2v = GU_EQUIP[n];
      const g = (GU_BATTLE.gu || {})[n] ||
        ((_e2v && _e2v.状态 === 'landed' && _e2v.通道 === 'equip_passive')
          ? { effects: _e2v.effects || [] } : null);
      if (!g) continue;
      for (const e of (g.effects || [])) {
        if (e.type === 'passive' || (e.type === 'buff' && e.passive)) {
          out.count++;
          const stat = e.stat || e.属性 || statFromRaw(e.raw);
          const raw = Number(e.value != null ? e.value : e.delta) || 0;
          // 编译表里 passive 用比例（0.15），buff 用百分数（15）——统一成百分数再折算
          const v = (e.value != null && Math.abs(raw) <= 1) ? raw * 100 : raw;
          if (stat.indexOf('伤害') >= 0) out.mul += v / 100;
          else if (stat.indexOf('力量') >= 0 || stat.indexOf('全属性') >= 0) out.add += v;
          else if (stat.indexOf('气血') >= 0 || stat.indexOf('生命') >= 0) out.hpMax += v;
          else if (stat.indexOf('真元') >= 0) out.zhenyuanMax += v;
          else if (stat.indexOf('速度') >= 0) out.speed += v;
          else if (stat.indexOf('减伤') >= 0) out.damageReduce += v / 100;
          else if (stat.indexOf('命中') >= 0) out.hit += v;
          else if (stat.indexOf('闪避') >= 0) out.dodge += v / 100;
          out.logs.push('【' + n + '】被动生效：' + (stat || e.raw || '装备加成') + ' ' + v);
        }
      }
      /* v0.4.14：白豕 / 黑豕 —— 装备后每游戏天成长，受上限约束（装备起始日由存档 equipSince 提供） */
      if (_e2v && _e2v.数值 && Number(_e2v.数值.每游戏天) > 0) {
        const per = Number(_e2v.数值.每游戏天) || 0;
        const cap = Number(_e2v.数值.上限) || 0;
        const every = Math.max(1, Math.floor(Number(_e2v.数值.间隔) || 1));   /* 每 N 游戏日 +per */
        const since = Number((equipSince || {})[n]);
        const days = Number.isFinite(since) ? Math.max(0, (worldDays || 0) - since) : 0;
        const grow = Math.min(cap, Math.floor(days / every) * per);
        if (grow > 0) {
          out.count++;
          out.add += grow;
          out.growAdd += grow;
          out.logs.push('【' + n + '】养成：装备 ' + days + ' 日 ÷ 每 ' + every + ' 日 = 力量 +' + grow + '（上限 ' + cap + '）');
          out.logs.push('【' + n + '】成长 +' + grow + ' 力量（已装备 ' + Math.floor(days) + ' 游戏天）');
        }
      }
    }
    return out;
  }
  /** D06：Q76 全部 buff / debuff 词条逐类核对（返回已结算 / 仅登记两类） */
  function buffDebuffAudit() {
    const settled = {}, pending = [];
    const names = U2.BUFF_TERMS;
    const all = [];
    for (const n in (GU_BATTLE.gu || {})) for (const e of ((GU_BATTLE.gu[n].effects) || [])) all.push(e);
    for (const t of names) {
      const hit = all.some(e => (e.type === 'status' && e.name === t) ||
        (e.raw || '').indexOf(t) >= 0 || (e.type === 'buff' && (e.stat || '') === t) ||
        (e.type === 'reflect' && t === '反伤') || (e.type === 'immune_hit' && t === '闪避') ||
        (e.type === 'damage_reduce' && t === '护盾'));
      if (hit) settled[t] = true; else pending.push(t);
    }
    return { 词条: names, 已结算: Object.keys(settled), 仅登记: pending,
      可关单: pending.length === 0 };
  }
  /* ---- 2U_END ---- */

  /* === GU_REFINE_END === */

  // ---------------- 开窍 / 元海 ----------------
  const SEA_POINTS = [[0, 0], [10, 0.10], [19, 0.39], [20, 0.40], [29, 0.59], [50, 0.99]];
  function probOf(n) {
    if (n <= 10) return 1;
    if (n <= 20) return CFG.p11_20;
    return clamp(CFG.p20 - (n - 20) * CFG.decay, 0, 1);
  }
  function segOf(n) { return n <= 10 ? '1–10 必成' : (n <= 20 ? '11–20 锁定 95%' : '21–50 每步 −1%'); }
  function gradeOf(s) { for (const g of CFG.grades) if (s < g.max) return g; return CFG.grades[4]; }
  function grade0(s) { return s < 10 ? CFG.grades[0] : gradeOf(s); }
  function seaOf(s) {
    if (s >= CFG.capStep) return CFG.seaCap;
    for (let i = 1; i < SEA_POINTS.length; i++) {
      const [x0, y0] = SEA_POINTS[i - 1], [x1, y1] = SEA_POINTS[i];
      if (s <= x1) return clamp(y0 + (s - x0) * (y1 - y0) / (x1 - x0), 0, CFG.seaCap);
    }
    return CFG.seaCap;
  }
  function seaText(v) {
    if (v == null) return '—';
    const c = Math.floor(v * 10), f = Math.round(v * 100 - c * 10);
    const cn = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    return (cn[c] || c) + '成' + (f ? (cn[f] || f) + '分' : '');
  }
  /** 开窍单步：返回 {step, failed, capped}；rng 由调用方注入 */
  function kaiStep(state, rng) {
    const n = state.step + 1;
    if (n > CFG.capStep) return { step: state.step, failed: false, capped: true };
    if (rng() < probOf(n)) return { step: n, failed: false, capped: n >= CFG.capStep };
    return { step: state.step, failed: true, capped: false };
  }
  function kaiSettle(step, reason) {
    const g = grade0(step), sea = step >= 10 ? seaOf(step) : 0;
    return { steps: step, name: g.name, sea, reason };
  }

  // ---------------- 日期 / 成长 ----------------
  function dateParts(days) {
    const y = Math.floor(days / 365) + 1;
    let r = Math.floor(days) % 365, m = 1;
    for (const md of CFG.MONTHS) { if (r < md) break; r -= md; m++; }
    return { y, m, d: r + 1, key: y + '-' + m };
  }
  function gameDate(days) { const p = dateParts(days); return '第 ' + p.y + ' 年 ' + p.m + ' 月 ' + p.d + ' 日'; }
  const XIAO = ['初阶', '中阶', '高阶', '巅峰'];
  function realmName(zhuan, xiao) { return zhuan + '转·' + XIAO[xiao]; }
  function levelStats(zhuan, xiao) {
    const big = zhuan - 1, small = big * 3 + xiao;
    return {
      hpMax: Math.ceil(CFG.HP_BASE * Math.pow(CFG.HP_SMALL, small) * Math.pow(CFG.HP_BIG, big)),
      qiaoCap: Math.ceil(CFG.QIAO_BASE * Math.pow(CFG.QIAO_BIG, big)),
      speed: CFG.SPEED_BASE + small * CFG.SPEED_SMALL + big * CFG.SPEED_BIG,
      power: Math.ceil(CFG.POWER_BASE * Math.pow(CFG.POWER_SMALL, small) * Math.pow(CFG.POWER_BIG, big))
    };
  }
  function nextExpNeed(need, becomesXiao3) { return need * (becomesXiao3 ? CFG.EXP_BIG : CFG.EXP_SMALL); }
  /** 经验满 → 升级（纯函数，返回新状态） */
  function applyLevel(p) {
    let { zhuan, xiao, exp, expNeed } = p;
    exp -= expNeed;
    let big = false;
    if (xiao === 3) { xiao = 0; zhuan++; big = true; }
    else xiao++;
    expNeed = expNeed * (big ? CFG.EXP_BIG : CFG.EXP_SMALL);
    return { zhuan, xiao, exp, expNeed, big };
  }
  /** 经验是否够手动进阶（不再由引擎自动升） */
  function canLevel(p) { return (p.exp || 0) >= (p.expNeed || 1); }
  /** Q99/Q100：经验满后不再增加，不保留溢出；返回本次实际增加量 */
  function addExp(p, amount) {
    const cap = p.expNeed || 1, before = p.exp || 0;
    p.exp = Math.min(cap, before + Math.max(0, amount || 0));
    return p.exp - before;
  }
  /** 阶段2r / B16·B36 用户裁定：真元（元海）= 空窍基数 × 天赋成数，不是固定五成。
   *  例：天赋六成 → 空窍 1000 得 600，空窍 2000 得 1200；qiaoCap 本身随大阶 ×QIAO_BIG 增长。 */
  function zhenyuanMaxOf(qiaoCap, seaRatio) { return Math.round(qiaoCap * (seaRatio || 0)); }
  /** 延寿类冒险层效果：lifeBonusDays 增加可用天数（默认 0，不影响老档） */
  function leftYears(burnedDays, lifeBonusDays) {
    return Math.ceil((CFG.maxAge * CFG.DAYS_PER_YEAR + (lifeBonusDays || 0) - burnedDays) / CFG.DAYS_PER_YEAR);
  }
  /** 每游戏日的经验增量（天赋 + 元石 buff），talentRate 已由调用方按天赋查表 */
  function dailyExpGain(expNeed, talentRate, buffActive) {
    return expNeed * (talentRate + (buffActive ? CFG.STONE_BUFF_DAILY : 0));
  }

  // ---------------- 月相 ----------------
  function moonPhase(date) {
    const SYN = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    const age = ((((date.getTime() - ref) / 86400000) % SYN) + SYN) % SYN;
    if (age < 1.84566) return '新月';
    if (age < 5.53099) return '蛾眉月';
    if (age < 9.21632) return '上弦月';
    if (age < 12.90165) return '盈凸月';
    if (age < 16.58698) return '满月';
    if (age < 20.27231) return '亏凸月';
    if (age < 23.95764) return '下弦月';
    if (age < 27.64297) return '残月';
    return '新月';
  }
  function moonBonus() { return 1; }   // 阶段2r：全局不吃月相，八相只在带词条的蛊上结算

  // ---------------- 经济 ----------------
  function meritPrice(yuan) { return Math.ceil(yuan * CFG.MERIT_RATE); }  // 10 → 4
  function meritPriceOfGu(z) { return meritPrice(CFG.GU_SELL[z] || CFG.GU_SELL[1]); }

  // ---------------- 地图 / 寻路 / 遭遇 ----------------
  function tileAt(grid, r, c) { return (grid[r] || [])[c] || ''; }
  function passable(grid, r, c) {
    const t = tileAt(grid, r, c);
    return r >= 0 && r < grid.length && c >= 0 && c < grid[0].length &&
      t !== '' && t !== '寨墙' && t !== '山岩';
  }
  /** BFS 四邻；返回不含起点的路径，不可达返回 null；当前格返回 [] */
  function findPath(grid, sr, sc, tr, tc) {
    if (!passable(grid, tr, tc)) return null;
    if (sr === tr && sc === tc) return [];
    const key = (r, c) => r + ',' + c, prev = {}, q = [[sr, sc]];
    prev[key(sr, sc)] = null;
    while (q.length) {
      const [r, c] = q.shift();
      if (r === tr && c === tc) break;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc, k = key(nr, nc);
        if (passable(grid, nr, nc) && !(k in prev)) { prev[k] = [r, c]; q.push([nr, nc]); }
      }
    }
    const k = key(tr, tc);
    if (!(k in prev)) return null;
    const path = []; let cur = [tr, tc];
    while (cur) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; }
    path.shift();
    return path;
  }
  /** 危险格 = 竹林 / 竹林深处 / 挂了怪表的历练点（边缘低危 + 深处高危都算）。
   *  mobTiles 由服务端从「历练点怪物表.json」+ WORLD.PLACE_AREAS 构造注入：
   *  键是地形值（「名」与「名·深处」都登记），值是怪表点位名。
   *  引擎保持纯函数：不传则地点不触发，向后兼容单机原型与旧冒烟。 */
  function isDanger(t, mobTiles) {
    return t === '竹林' || t === '竹林深处' || !!(mobTiles && mobTiles[t]);
  }
  /** Q37：仅「危险格 → 危险格」才判定，概率取目的格；冷却按每次移动递减。
   *  Q136：同一次 roll 分段（普通 40% / 首领 15%），不重复遇怪。
   *  Q137：野猪王只出竹林深处；其余历练点 15% 段出该点怪物表的首领。
   *  阶段2c：只有「深处高危」格才有首领段（rateBoss=0.15）；边缘低危格
   *  rateBoss=0，落在 0.40~0.55 段视为无事并累计 miss。
   *  deepTiles 第 6 参由服务端注入（WORLD.DEEP_TILES），不传则仅竹林深处算深处。 */
  function encounter(fromTile, toTile, st, rng, mobTiles, deepTiles) {
    let cd = st.cd || 0, miss = st.miss || 0;
    let hit = false, pity = false, checked = false, tier = null, mobPoint = null;
    let rateNormal = 0, rateBoss = 0;
    const deep = toTile === '竹林深处' || !!(deepTiles && deepTiles[toTile]);
    if (cd > 0) { cd--; }
    else if (isDanger(fromTile, mobTiles) && isDanger(toTile, mobTiles)) {
      checked = true;
      if (toTile === '竹林深处') { rateNormal = CFG.ENC_NORMAL; rateBoss = CFG.ENC_BOSS; }
      else if (toTile === '竹林') { rateNormal = CFG.ENCOUNTER['竹林']; rateBoss = 0; }
      else if (mobTiles && mobTiles[toTile]) {
        rateNormal = CFG.ENC_NORMAL;
        rateBoss = deep ? CFG.ENC_BOSS : 0;   // 阶段2c：首领只在深处高危
        mobPoint = mobTiles[toTile];
      }
      pity = miss >= CFG.BOAR_PITY;
      const r = rng();
      if (pity || r < rateNormal) { hit = true; tier = 'normal'; }
      else if (r < rateNormal + rateBoss) { hit = true; tier = 'boss'; }
      if (hit) { cd = CFG.BOAR_CD; miss = 0; } else miss++;
    }
    return { cd, miss, hit, pity, checked, tier, mobPoint, deep,
      rateNormal, rateBoss, probTile: checked ? toTile : null };
  }
  /** 蛊虫加强方案：按蛊虫自身转数取档位（纯函数，供战斗结算调用） */
  function guTier(zhuan) { return CFG.GU_TIERS[clamp(Number(zhuan) || 1, 1, 5)] || CFG.GU_TIERS[1]; }
  /** 寻路尽量避免危险地块：带权最短路（普通 1 / 竹林 9 / 深处 17），仍保证可达 */
  function findPathSafe(grid, sr, sc, tr, tc) {
    if (!passable(grid, tr, tc)) return null;
    if (sr === tr && sc === tc) return [];
    const key = (r, c) => r + ',' + c;
    const dist = { [key(sr, sc)]: 0 }, prev = { [key(sr, sc)]: null }, q = [[0, sr, sc]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, r, c] = q.shift();
      if (d > (dist[key(r, c)] ?? Infinity)) continue;
      if (r === tr && c === tc) break;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc, k = key(nr, nc);
        if (!passable(grid, nr, nc)) continue;
        const w = 1 + (CFG.DANGER_COST[tileAt(grid, nr, nc)] || 0);
        const nd = d + w;
        if (nd < (dist[k] ?? Infinity)) { dist[k] = nd; prev[k] = [r, c]; q.push([nd, nr, nc]); }
      }
    }
    const k = key(tr, tc);
    if (!(k in prev)) return null;
    const path = []; let cur = [tr, tc];
    while (cur) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; }
    path.shift(); return path;
  }

  // ---------------- 战斗（纯判定） ----------------
  function makeEnemy(kind, hpMax, profile, id) {
    const eid = id || 'e1';
    // 阶段2b：怪表档案优先（HP / 攻 / 减伤 / 速 全部来自权威数值表）
    if (profile) {
      const hp = Math.round(profile.HP);
      // 阶段2e：野怪「特点 / 首领特性 / 附带」编译后的 traits 同源注入
      const M = GU_BATTLE.mob[profile.名称];
      const traits = M ? M.traits.slice() : [];
      let speed = profile.速, 减伤 = (profile.减伤 || 0) / 100;
      let evade = 0, shieldFirst = 0;
      for (const t of traits) {
        if (t.type === 'speed_up') speed += t.value;
        if (t.type === 'first_strike') speed += 2;
        if (t.type === 'damage_reduce') 减伤 += t.value;
        // v0.4.11：野怪「闪避 +15%」「首回合护盾」此前只编译不结算
        if (t.type === 'evade') evade += Number(t.value) || 0;
        if (t.type === 'shield_first') shieldFirst += Number(t.value) || 0;
      }
      /* v0.5.33 首领标记修正：原来一律 boss:true，导致普通 profile 怪（如水蜗）也被驭兽蛊当成首领拒绝。
         现在按档案有没有「首领特性」判定——首领档案带 首领特性名 / 首领特性，普通怪没有。 */
      const _isBossMob = !!(profile['首领特性名'] || profile['首领特性'] || profile['首领'] || profile.boss);
      return { id: eid, name: profile.名称, speed, hp, max: hp,
        atk: profile.攻, 减伤, profile, traits, shield: shieldFirst, evade, boss: _isBossMob };
    }
    if (kind === 'boarKing')
      /* v0.5.33：野猪王是首领，补上 boss 标记——否则驭兽蛊能抓走它（奴隶蛊才该抓首领） */
      return { id: eid, name: '野猪王', speed: CFG.BOAR_KING.speed,
        hp: CFG.BOAR_KING.hp, max: CFG.BOAR_KING.hp, atk: CFG.BOAR_KING.atk, boss: true };
    if (kind === 'boar')
      return { id: eid, name: '野猪', speed: CFG.BOAR.speed,
        hp: CFG.BOAR.hp, max: CFG.BOAR.hp, atk: CFG.BOAR.atk };
    return { id: eid, name: '关卡怪·甲', speed: CFG.ENEMY_SPEED,
      hp: Math.round(hpMax * CFG.ENEMY_HP_MUL), max: Math.round(hpMax * CFG.ENEMY_HP_MUL), atk: CFG.ATK_ENEMY };
  }
  /** v0.4.12：单场多敌时的单体下调（血 ×0.75 / 攻 ×0.7），单只不动 */
  function scaleForCount(unit, count) {
    if (!unit || !count || count <= 1) return unit;
    unit.max = Math.max(1, Math.round(unit.max * CFG.MULTI_HP_MUL));
    unit.hp = unit.max;
    unit.atk = Math.max(1, Math.round(unit.atk * CFG.MULTI_ATK_MUL));
    return unit;
  }
  /** 敌方单位（野怪 / 首领），不含我方召唤物与被奴役野兽 */
  function isFoe(u) { return !!u && !u.me; }
  /** 活着的敌方列表（按 units 顺序 = 界面从左到右） */
  function liveFoes(units) { return (units || []).filter(u => isFoe(u) && u.hp > 0); }
  /** 我方在场单位（玩家 + 召唤物 + 被奴役野兽） */
  function liveAllies(units) { return (units || []).filter(u => u && u.me && u.hp > 0); }
  /** 当前攻击目标：ctx.target 指向的活敌，失效则回落到最左侧活敌 */
  function pickTarget(ctx) {
    const foes = liveFoes(ctx && ctx.units);
    if (!foes.length) return null;
    const t = ctx.target;
    if (t != null) { const hit0 = foes.find(u => u.id === t); if (hit0) return hit0; }
    return foes[0];
  }
  /** 一次 tick：返回可行动单位 id 列表（进度溢出继承由调用方减 100） */
  function battleTick(units, progress) {
    units.forEach(u => { if (u.hp > 0) progress[u.id] = (progress[u.id] || 0) + u.speed * CFG.TICK_UNITS; });
    return units.filter(u => u.hp > 0 && !u.noAct && progress[u.id] >= CFG.TRACK_MAX)
      .sort((a, b) => b.speed - a.speed).map(u => u.id);
  }
  /** 伤害倍率：青竹酒 +5%；月相加成只作用于带〔月相〕词条的蛊，全局不吃月相 */
  function damageMul(wineActive) { return (wineActive ? CFG.WINE.damageMul : 1) * moonBonus(); }
  // ================ 阶段2e：状态词条系统（Q76 / 手册 §四 结算口径）================
  const LEGACY_GU = { '月光蛊': 1, '溪流蛊': 1 };
  const DOT_STATUS = ['灼烧', '中毒', '冻伤'];
  const CTRL_STATUS = ['定身', '睡眠', '沉默', '麻痹', '冻结', '封印', '失声'];
  function statusBag(u) { return u.statuses || (u.statuses = {}); }
  function statusLayers(u, name) { const x = statusBag(u)[name]; return x ? x.layers : 0; }
  function addStatus(u, name, layers, turns) {
    if (!u) return null;
    const immune = (u.traits || []).find(t => t.type === 'immune' && t.name === name);
    if (immune || u.immuneStatus === name) return null;      // 免疫不叠层
    if (CTRL_STATUS.includes(name) && statusLayers(u, '威慑免疫') > 0) {
      rmStatus(u, '威慑免疫', 1); return null;                // 威慑免疫：判定即消耗
    }
    const b = statusBag(u), cur = b[name] || { layers: 0, turns: 0 };
    cur.layers = Math.min(9, cur.layers + (layers || 1));
    cur.turns = Math.max(cur.turns || 0, turns || 2);
    cur.fresh = true;        // 本回合新加：本回合末不减层，至少持续到下一回合
    b[name] = cur; return cur;
  }
  function rmStatus(u, name, layers) {
    const b = statusBag(u), x = b[name]; if (!x) return;
    x.layers -= (layers || 99);
    if (x.layers <= 0) delete b[name];
  }
  function purgeDebuff(u, count) {
    const b = statusBag(u), keys = Object.keys(b).filter(k =>
      !['隐身', '护盾', '闪避', '威慑免疫'].includes(k));
    for (const k of keys.slice(0, count >= 99 ? 99 : count)) delete b[k];
  }
  function absorbShield(u, d) {
    if (!u.shield || u.shield <= 0) return d;
    const a = Math.min(u.shield, d); u.shield -= a; return d - a;
  }
  /** 每回合状态结算：持续伤害 + 叠层递减；decay=false 只跳伤害不减层 */
  function tickStatuses(ctx, logs, decay) {
    for (const u of ctx.units) {
      if (!u || u.hp <= 0) continue;
      const b = statusBag(u);
      for (const k of DOT_STATUS) {
        const x = b[k]; if (!x || x.layers <= 0) continue;
        const d = Math.max(1, Math.round(u.max * (CFG.STATUS_DOT || 0.01) * x.layers));
        const real = absorbShield(u, d);
        u.hp = Math.max(0, u.hp - real);
        logs.push((u.me ? '我' : '敌') + ' 受 ' + k + ' ' + x.layers + ' 层 → ' + real + ' 伤害');
      }
    }
    if (!decay) return;
    for (const u of ctx.units) {
      if (!u) continue;
      const b = statusBag(u);
      for (const k of Object.keys(b)) {
        if (b[k].fresh) { b[k].fresh = false; continue; }
        b[k].layers--; b[k].turns--;
        if (b[k].layers <= 0 || b[k].turns <= 0) delete b[k];
      }
    }
  }
  /** 战斗结束统一口径：敌方全灭 = 胜；玩家死 = 负（v0.4.12 多敌：看全体，不再只看第一个） */
  function battleOver(units) {
    const me = units.find(u => u.me);
    // 奴役会把野怪改成我方单位，于是「曾经有敌人」不能只看现在的 isFoe，
    // 还要看有没有被奴役过来的兽（_wasFoe 由 tryTame 打标）。
    const anyFoe = units.some(u => isFoe(u)) || units.some(u => u._wasFoe);
    const foesLeft = liveFoes(units).length;
    return { over: !me || me.hp <= 0 || foesLeft === 0,
             win: !!me && me.hp > 0 && anyFoe && foesLeft === 0 };
  }
  function powerBonusOf(player) {
    let add = 0, mul = 1;
    for (const k in (player.buffs || {})) {
      const b = player.buffs[k];
      if (!b || typeof b !== 'object') continue;
      if (b.stat === '力量' || b.stat === '全属性') add += b.delta;
      if (b.stat === '伤害' || b.stat === '所有蛊虫造成的伤害') mul += b.delta / 100;
    }
    return { add, mul };
  }
  /* ============ v0.4.11：战斗数值接线（蛊 / 被动 → 真实战斗属性） ============
   * 旧版 buff 只写 player.buffs 和一条日志，unit.speed / atk 始终是开战时的快照，
   * 于是「臂骨翼蛊 速度+15、攻击速度+20%」放完仍是 10。这里把 buff / 装备被动
   * 统一折算到 unit：开战快照一次，之后每次加减都从快照重算，到期自然回落。
   */
  const GU_STAT_MAP = {
    '速度': 'speed', '出手速度': 'speed',
    '力量': 'atk', '攻击': 'atk', '全属性': 'all',
    '防御': 'reduce', '护甲': 'reduce', '减伤': 'reduce',
    '闪避': 'evade', '命中': 'hit', '判定成功率': 'hit',
    '伤害': 'dmg', '所有蛊虫造成的伤害': 'dmg',
    '生命上限': 'hpMax', '气血上限': 'hpMax',
    '真元上限': 'zyMax'
  };
  /** '%' 单位 → 比例；非百分比返回 null（按点数值处理） */
  function pctOf(v, unit) {
    const n = Number(v) || 0;
    return String(unit == null ? '' : unit).indexOf('%') >= 0 ? n / 100 : null;
  }
  /** 第 15 批：命中率统一口径（唯一判定入口，玩家打敌人与敌人打玩家共用）
   *  - 双方速度相等时命中 = TUNING.战斗.命中基础（0.95），即对方闪避 5%
   *  - 速度每相差「速度命中步长」点（默认 3 点），命中 ±「速度命中增量」（默认 1%）
   *    攻方更快 → 命中更高；攻方更慢 → 命中更低（守方闪避更高）
   *  - 攻方 hit 与守方 evade 直接做加法（均为比例），不做乘算
   *  - 夹紧到 [命中下限, 1]：下限 10% 即闪避上限 90%
   */
  function hitRateOf(atk, def) {
    const C = (TUNING && TUNING.战斗) || {};
    const base = C.命中基础 != null ? Number(C.命中基础) : 0.95;
    const step = Number(C.速度命中步长) || 3;
    const gain = Number(C.速度命中增量) || 0.01;
    const floor = C.命中下限 != null ? Number(C.命中下限) : 0.1;
    const as = Number(atk && atk.speed) || 0;
    const ds = Number(def && def.speed) || 0;
    let hit = base + ((as - ds) / step) * gain;
    hit += Number(atk && atk.hit) || 0;        // 攻方命中加成（比例）
    hit -= Number(def && def.evade) || 0;      // 守方闪避加成（比例）
    if (def && statusLayers(def, '闪避') > 0) hit -= Number(C.闪避基础) || 0;
    if (!(hit >= 0)) hit = 0;
    return Math.max(floor, Math.min(1, hit));
  }
  /** 第 15 批：把「刚刚这次攻击被躲开」写到对局对象上，供客户端飘 miss（只留最近一条） */
  function markMiss(player, unit) {
    if (!player || !player.fight || !unit) return;
    const n = ((player.fight.missFx && player.fight.missFx.n) || 0) + 1;
    player.fight.missFx = { uid: unit.id, n: n };
  }
  /** 开战快照：只记一次，是所有加成回落的基准 */
  function ensureBase(u) {
    if (!u) return null;
    if (!u._b) u._b = { speed: u.speed || 1, atk: u.atk || 1, max: u.max || 1,
      evade: u.evade || 0, hit: u.hit || 0, reduce: u.减伤 || 0, zyMax: null };
    return u._b;
  }
  /** 编译表把「使其速度-10」这类对敌减益也标成了 target:self。
   * 全表 16 条负向 buff 的机制陈述都是「对敌方」，因此负值一律归到敌方；
   * 游戏里不存在「自我削属性」的蛊，这个归一化不会误伤。 */
  function buffTargetOf(q) {
    const t = String(q && q.target || 'self');
    if (t === 'self' && Number(q && q.delta) < 0) return 'enemy';
    return t;
  }
  /** 流派伤害加成：{冰:0.25} → 冰系蛊伤害 ×1.25 */
  function schoolMulOf(player, school) {
    const m = player && player.schoolMul;
    if (!m) return 1;
    if (school) {
      const k = String(school).replace(/道$/, '');
      if (m[k] != null) return 1 + m[k];
    }
    return 1 + (m['全'] || 0);
  }
  /** 把 player.buffs（我）与 unit.mods（敌我减益 / 装备常驻）折算成最终战斗属性 */
  function recalcUnit(u, player) {
    const b = ensureBase(u); if (!b) return u;
    let spd = b.speed, spdPct = 0, atk = b.atk, atkPct = 0;
    let maxAdd = 0, maxPct = 0, reduce = b.reduce, evade = b.evade, hit = b.hit;
    let dmg = 1, zyAdd = 0, zyPct = 0, allPct = 0;
    const school = {};
    const eat = (stat, delta, unit) => {
      const s0 = String(stat || '');
      const v = Number(delta) || 0, pct = pctOf(v, unit);
      if (s0.indexOf('道伤害') >= 0) {          // 冰道伤害 / 火道伤害 / 星道伤害
        const k = s0.replace('道伤害', '') || '全';
        school[k] = (school[k] || 0) + (pct == null ? v / 100 : pct);
        return;
      }
      const key = GU_STAT_MAP[s0]; if (!key) return;
      if (key === 'speed') { if (pct == null) spd += v; else spdPct += pct; }
      else if (key === 'atk') { if (pct == null) atk += v; else atkPct += pct; }
      else if (key === 'all') { if (pct == null) { spd += v; atk += v; } else allPct += pct; }
      else if (key === 'reduce') reduce += (pct == null ? v / 100 : pct);
      else if (key === 'evade') evade += (pct == null ? v / 100 : pct);
      else if (key === 'hit') hit += (pct == null ? v / 100 : pct);
      else if (key === 'dmg') dmg += (pct == null ? v / 100 : pct);
      else if (key === 'hpMax') { if (pct == null) maxAdd += v; else maxPct += pct; }
      else if (key === 'zyMax') { if (pct == null) zyAdd += v; else zyPct += pct; }
    };
    for (const k in ((player && player.buffs) || {})) {
      const bb = player.buffs[k];
      if (bb && typeof bb === 'object') eat(bb.stat, bb.delta, bb.unit);
    }
    for (const m of (u.mods || [])) eat(m.stat, m.delta, m.unit);
    u.speed = Math.max(1, Math.round((spd + b.speed * allPct) * (1 + spdPct)));
    u.atk = Math.max(1, Math.round((atk + b.atk * allPct) * (1 + atkPct)));
    u.max = Math.max(1, Math.round(b.max * (1 + maxPct) + maxAdd));
    if (u.hp > u.max) u.hp = u.max;
    u.减伤 = Math.min(0.85, Math.max(-0.9, reduce + (u.reduceBonus || 0)));
    u.damageReduce = u.减伤;
    u.dmgMul = dmg;
    u.evade = Math.max(0, evade);
    u.hit = hit;
    if (player) {
      player.dmgMul = Math.max(0.1, dmg * (u.passiveMul || 1));
      player.schoolMul = school;
      if (zyAdd || zyPct) {
        if (b.zyMax == null) b.zyMax = player.zhenyuanMax || 0;
        player.zhenyuanMax = Math.max(0, Math.round(b.zyMax * (1 + zyPct) + zyAdd));
      }
    }
    return u;
  }
  /** 开战一次的准备工作：快照 + 空窍被动（equipPassiveOf）合并。重复调用无副作用 */
  function prepareBattleUnit(me, player) {
    if (!me || me._began) return me;
    ensureBase(me);
    const pas = equipPassiveOf((player && player.equipped) || [], player && player.worldDays,
      (player && player.equipSince) || {});
    const b = me._b;
    if (pas.speed) b.speed += pas.speed;
    /* 成长力量已计入面板 power，这里扣掉避免双算 */
    if (pas.add) b.atk += (pas.add - (pas.growAdd || 0));
    if (pas.hit) { player.judgeBonus = (player.judgeBonus || 0) + pas.hit;   // 火眼蛊：命中（百分数）
      b.hit += pas.hit / 100; }                                             // 第 15 批：命中加成并入 hitRateOf
    if (pas.dodge) me.evade = (me.evade || 0) + pas.dodge;                 // 追烟蛊：闪避（比例）
    if (pas.hpMax) { b.max += pas.hpMax; me.hp += pas.hpMax; }
    if (pas.damageReduce) me.reduceBonus = Math.max(me.reduceBonus || 0, pas.damageReduce);
    if (pas.mul && pas.mul !== 1) me.passiveMul = (me.passiveMul || 1) * pas.mul;
    if (pas.count) me.passiveCount = pas.count;
    /* v0.4.14：变异蛊（灵光一现蛊 / 一心多用蛊 提升变异率产出的）—— 每档 +3% 蛊伤害 */
    const _mg = (player && player.mutantGu) || {};
    let _ms = 0;
    for (let _i = 0; _i < ((player && player.equipped) || []).length; _i++)
      _ms += Number(_mg[player.equipped[_i]]) || 0;
    if (_ms > 0) me.passiveMul = (me.passiveMul || 1) * (1 + 0.03 * _ms);
    recalcUnit(me, player);
    me._began = 1;
    return me;
  }
  /** buff 到期：fresh（本回合新加）不动，其余回合数 -1；返回是否有变化 */
  function ageBuffs(player) {
    if (!player || !player.buffs) return false;
    let changed = false;
    for (const k of Object.keys(player.buffs)) {
      const b = player.buffs[k];
      if (typeof b === 'number') { player.buffs[k]--; if (player.buffs[k] <= 0) delete player.buffs[k]; changed = true; }
      else if (b && typeof b === 'object') {
        if (b.fresh) { b.fresh = false; continue; }
        b.turns--; if (b.turns <= 0) delete player.buffs[k];
        changed = true;
      }
    }
    return changed;
  }
  /** 敌我减益（state.mods）到期 */
  function ageMods(u) {
    if (!u || !Array.isArray(u.mods)) return false;
    let changed = false;
    for (let i = u.mods.length - 1; i >= 0; i--) {
      const m = u.mods[i];
      if (m.fresh) { m.fresh = false; continue; }
      m.turns--; if (m.turns <= 0) u.mods.splice(i, 1);
      changed = true;
    }
    return changed;
  }
  /** 通用蛊虫效果执行器：557 条编译表逐 effect 结算，未解析片段照实写日志 */
  function applyGuEffects(x) {
    const { n, s, e, me, player, ctx, logs, hitE, rng } = x;
    const fx = s.effects || [];
    let pierce = 0, lifesteal = 0, trueHit = false, 消耗自身 = false;
    for (const q of fx) {
      if (q.type === 'pierce') { pierce = Math.max(pierce, q.value || 0);
        if (q.true_hit) trueHit = true; if (q.ignore_shield) e.shield = 0; }
      if (q.type === 'lifesteal') lifesteal += q.value;
      if (q.type === 'consume') 消耗自身 = true;
    }
    const mfx = s.带月相词条 ? moonEffectFor(ctx.worldDays) : null;
    const guMul = mfx ? mfx.valueMul : 1;
    for (let fxI = 0; fxI < fx.length; fxI++) {
      const q = fx[fxI];
      const raw = q.raw || q.type;
      const tag = '【' + n + '】' + raw;
      switch (q.type) {
        case 'damage': {
          const aoe = q.target === 'enemy_all', cnt = q.count || 1;
          let total = 0, dmgMul = guMul;
          // 下弦月：伤害被护盾抵挡则增加 20%
          if (mfx && mfx.破盾加成 && (e.shield || 0) > 0) dmgMul *= 1 + mfx.破盾加成;
          // v0.4.12：enemy_all 真打全体（每个活敌各结算一次），不再只打第一只
          const reps = aoe ? 1 : cnt;
          for (let i = 0; i < reps; i++)
            total += hitE(q.value, { pierce, lifesteal, trueHit, school: q.school, aoe, mul: dmgMul });
          // 残月：附带目标最大生命 5% 伤害，造成伤害的 50% 恢复自身
          if (mfx && mfx.最大生命附带 && e && e.hp > 0) {
            const extra = Math.round((e.max || 0) * mfx.最大生命附带);
            e.hp = Math.max(0, e.hp - extra); total += extra;
            logs.push('〔残月〕附带目标最大生命 ' + Math.round(mfx.最大生命附带 * 100) + '% → ' + extra + ' 伤害');
          }
          if (mfx && mfx.吸血 && total > 0) {
            const back = Math.round(total * mfx.吸血);
            me.hp = Math.min(me.max, me.hp + back);
            logs.push('〔残月〕吸血 ' + Math.round(mfx.吸血 * 100) + '% → 恢复 ' + back + ' 生命');
          }
          // 下弦月：造成伤害时赋予目标 1 回合禁疗
          if (mfx && mfx.禁疗 && total > 0 && e && e.hp > 0) { addStatus(e, '禁疗', mfx.禁疗, 1); logs.push('〔下弦月〕目标获得禁疗 1 回合'); }
          logs.push(tag + ' → ' + total + ' 伤害' +
            (aoe ? '（敌方全体各 ' + liveFoes(ctx.units).length + ' 个）' : (cnt > 1 ? '（' + cnt + ' 次）' : '')) +
            '，敌剩 ' + (e && e.hp > 0 ? Math.round(e.hp) : 0));
          break;
        }
        case 'shield': {
          const u = q.target === 'self' || q.target === 'ally' || q.target === 'ally_all' ? me : e;
          u.shield = Math.max(u.shield || 0, Math.round(q.value * guMul));   // 同名护盾不叠加（月相缩放）
          if (q.减伤) u.reduceBonus = Math.max(u.reduceBonus || 0, q.减伤);
          logs.push(tag + ' → 护盾 ' + Math.round(u.shield) +
            (q.减伤 ? ' / 减伤 ' + Math.round(q.减伤 * 100) + '%' : ''));
          break;
        }
        case 'eat_burn': {
          /* v0.4.14 吞火蛊：吃掉自身全部灼烧，每层回 perLayer 比例的血 */
          const lay = statusLayers(me, '灼烧');
          const hp0 = Math.round((me.max || 0) * (Number(q.perLayer) || 0.08) * lay);
          if (lay > 0) rmStatus(me, '灼烧', lay);
          me.hp = Math.min(me.max || 0, (me.hp || 0) + hp0);
          logs.push(tag + ' → 吞噬灼烧 ' + lay + ' 层，恢复 ' + hp0 + ' 血');
          break;
        }
        case 'heal': case 'heal_pct': case 'regen': {
          const base = Math.round((q.type === 'heal' ? q.value : Math.round(me.max * q.value)) * guMul);
          const h = statusLayers(me, '禁疗') > 0 ? 0 : base;
          me.hp = Math.min(me.max, me.hp + h);
          if (q.type === 'regen') player.hots[n] = { 每回合: 0, 固定: base, 剩余: s.持续 || 3 };
          logs.push(tag + ' → 恢复 ' + h + ' 生命' + (h === 0 ? '（禁疗）' : ''));
          break;
        }
        case 'zy':
          player.zhenyuan = Math.min(player.zhenyuanMax || player.zhenyuan, player.zhenyuan + q.value);
          logs.push(tag + ' → 真元 +' + q.value); break;
        case 'zy_cost':
          player.zyUpkeep = (player.zyUpkeep || 0) + q.value; logs.push(tag); break;
        case 'status': {
          const u = q.target === 'self' ? me : e;
          const before = statusLayers(u, q.name);
          addStatus(u, q.name, q.layers, s.持续 || 2);
          logs.push(tag + ' → ' + (u.me ? '我' : '敌') + ' 获得 ' + q.name + ' ' +
            (statusLayers(u, q.name) - before) + ' 层' +
            (statusLayers(u, q.name) === before ? '（被免疫）' : ''));
          break;
        }
        case 'cleanse': purgeDebuff(me, q.count); logs.push(tag + ' → 净化 ' + q.count + ' 个减益'); break;
        case 'cleanse_status': rmStatus(me, q.name, q.layers); logs.push(tag); break;
        case 'buff': {
          // v0.4.11：不再只写日志——加成真的进 unit（速度决定 ATB 出手频率）
          if (buffTargetOf(q) === 'enemy') {
            e.mods = e.mods || [];
            e.mods.push({ stat: q.stat, delta: q.delta, unit: q.unit,
              turns: s.持续 || 2, name: n, fresh: true });
            recalcUnit(e, null);
            logs.push(tag + ' → 敌 ' + q.stat + ' ' + (q.delta > 0 ? '+' : '') + q.delta +
              (q.unit || '') + '（实际速度 ' + e.speed + '）');
          } else {
            // 键带 effect 序号：同一只蛊可能同时给「+15 点」和「+20%」，不能互相覆盖
            player.buffs[n + ':' + q.stat + ':' + fxI] = { stat: q.stat, delta: q.delta, unit: q.unit,
              turns: s.持续 || 3, target: q.target, fresh: true };
            recalcUnit(me, player);
            logs.push(tag + ' → ' + q.stat + ' ' + (q.delta > 0 ? '+' : '') + q.delta +
              (q.unit || '') + (q.stat === '速度' ? '（实际速度 ' + me.speed + '）' : ''));
          }
          break;
        }
        case 'damage_reduce':
          me.reduceBonus = Math.max(me.reduceBonus || 0, q.value * (q.value > 1 ? 0.01 : 1));
          recalcUnit(me, player);
          logs.push(tag + ' → 减伤 ' + Math.round((me.reduceBonus || 0) * 100) + '%'); break;
        case 'summon': {
          // 2u / F17：召唤位与玩家同级（同速 / 我方 / 可承伤，由玩家统一指挥不单独行动）
          const made = spawnSummon(ctx, me, q.count, q.kind);
          me.summons = Math.min(3, (me.summons || 0) + made.length);
          logs.push(tag + ' → 我方召唤位 ' + me.summons + '/3（' + q.kind +
            '）· 与玩家同级，可承伤'); break;
        }
        case 'detect': rmStatus(e, '隐身', 99); logs.push(tag + ' → 破除敌方隐身'); break;
        case 'tame': {
          // v0.4.12 奴役：对当前目标结算；失败则本场该蛊进入冷却（不给反复试）
          const tr = tryTame(ctx, player, me, e, { guName: n, bonus: q.bonus, allowBoss: q.allowBoss });
          logs.push(tag + ' → ' + tr.msg);
          // 结构性拒绝（已是队友／首领压不住／位满／已绑定）不惩罚；真掷点失败才进长冷却
          if (!tr.ok && !tr.blocked) player.cooldowns[n] = Math.max(player.cooldowns[n] || 0, 999);
          break;
        }
        case 'extra_action': me.extraActions = (me.extraActions || 0) + 1;
          logs.push(tag + ' → 额外行动 +1'); break;
        case 'mark': {
          /* 第 14 批：原来只置 e.marked 而全代码无人读取 —— 写了等于没写。
             现在落成「目标受到的伤害 +N%」：N 取条目数值；条目无数值时从原文里读百分比
             （星辉叠影蛊原文「受到伤害+8%」）；两者都没有则只留标记、不加伤，不编造数值。
             层数由状态系统承载，回合结束自动衰减归零，无需另派清理逻辑。 */
          const mvTxt = String(q.raw || '').match(/(\d+(?:\.\d+)?)\s*%/);
          const mv = Number(q.value) || (mvTxt ? Math.abs(Number(mvTxt[1])) / 100 : 0);
          addStatus(e, '标记', 1, s.持续 || 3);
          e.marked = true;
          if (mv > 0) e.markedValue = Math.max(e.markedValue || 0, mv);
          logs.push(mv > 0
            ? (tag + ' → 目标受到伤害 +' + Math.round(mv * 100) + '%，持续 ' + (s.持续 || 3) + ' 回合')
            : tag);
          break;
        }
        case 'swap': {
          // v0.4.11：互换要连 base 一起换，否则下一次重算会把速度抹回原值
          ensureBase(me); ensureBase(e);
          const ts = me.speed; me.speed = e.speed; e.speed = ts;
          const tb = me._b.speed; me._b.speed = e._b.speed; e._b.speed = tb;
          logs.push(tag + ' → 速度互换（我 ' + me.speed + ' / 敌 ' + e.speed + '）'); break;
        }
        case 'judge': {
          // v0.4.11：判定成功率落成「命中」——抵扣目标闪避；旧字段保留供老存档读取
          const jv0 = Number(q.value) || 0, jv = jv0 <= 1 ? jv0 * 100 : jv0;
          player.judgeBonus = (player.judgeBonus || 0) + jv;
          player.buffs[n + ':judge'] = { stat: '判定成功率', delta: jv, unit: '%',
            turns: s.持续 || 3, fresh: true };
          recalcUnit(me, player);
          logs.push(tag + ' → 命中判定 +' + jv + '%（实际命中 +' + Math.round((me.hit || 0) * 100) + '%）');
          break;
        }
        case 'rank_shift': logs.push(tag + ' → 地域压制 cur_rank 提升（冒险层结算）'); break;
        case 'reflect': me.reflect = (me.reflect || 0) + q.value; logs.push(tag); break;
        case 'immune_hit': me.immuneHits = (me.immuneHits || 0) + q.layers; logs.push(tag); break;
        case 'immune_status': me.immuneStatus = q.name; logs.push(tag); break;
        case 'self_skip': case 'delay': addStatus(me, '定身', 1, 1); logs.push(tag); break;
        case 'split': {
          /* 第 14 批：原来落在 log-only 分支，分身从不分担伤害。
             落成「自身受到的伤害按 value 比例由分身分担」，等价于同比例减伤，上限 90%。 */
          me.splitRatio = Math.max(me.splitRatio || 0, Number(q.value) || 0);
          logs.push(tag + ' → 分身分担 ' + Math.round((me.splitRatio || 0) * 100) + '% 伤害');
          break;
        }
        case 'flavor': logs.push(tag); break;
        case 'passive': case 'pierce': case 'lifesteal':
        case 'consume': case 'extra': logs.push(tag); break;
        default: logs.push(tag + '（表现登记）');
      }
    }
    for (const f of (s.未解析片段 || [])) logs.push('【' + n + '】' + f);
    return { 消耗自身 };
  }
  /** v0.4.12：敌人挑一个我方可承伤单位下手——玩家优先（55%），其余轮到召唤物 / 被奴役野兽 */
  function pickAllyTarget(ctx, enemy, rng) {
    const al = liveAllies(ctx.units);
    if (!al.length) return null;
    const me = al.find(u => u.me && !u.summon && !u.pet) || al[0];
    if (al.length === 1) return me;
    if (rng() < 0.55) return me;
    const others = al.filter(u => u !== me);
    return others[Math.floor(rng() * others.length)] || me;
  }
  /** 野怪一次行动：普攻 + 编译后的 traits 逐条结算（阶段2e / Q148 落地） */
  function enemyTurn(ctx, enemy, rng) {
    const { units, player } = ctx;
    const me = units.find(u => u.me), logs = [];
    rng = rng || Math.random;
    if (!me || me.hp <= 0 || !enemy || enemy.hp <= 0) return { logs, over: battleOver(units) };
    prepareBattleUnit(me, player);   // 敌方先手时也要先把被动 / 快照准备好
    if (CTRL_STATUS.some(k => statusLayers(enemy, k) > 0)) {
      logs.push(enemy.name + ' 受控制 → 本回合无法行动');
      tickStatuses(ctx, logs, false);
      return { logs, over: battleOver(units) };
    }
    const tgt = pickAllyTarget(ctx, enemy, rng) || me;
    const who = tgt === me ? '你' : tgt.name;
    const traits = enemy.traits || [];
    enemy.turnNo = (enemy.turnNo || 0) + 1;
    let dmg = enemy.atk;
    const charge = traits.find(t => t.type === 'charge');
    if (charge && enemy.turnNo === 1) { enemy.charged = charge.mul;
      logs.push(enemy.name + ' 蓄力（下回合 ' + charge.mul + ' 倍攻击）'); }
    // v0.4.19：蓄力一回合、下回合对「全体」造成 N 倍攻击（坡主·炎犀）
    const chargeAoe = traits.find(t => t.type === 'charge_aoe');
    if (chargeAoe && enemy.turnNo === 1) { enemy.chargedAoe = chargeAoe.mul;
      logs.push(enemy.name + ' 蓄力（下回合对全体 ' + chargeAoe.mul + ' 倍攻击）'); }
    let hitAll = false;
    // v0.4.19：蓄力必须「下一回合」才爆发（此前当回合就结算，导致延迟蓄力形同虚设）
    if (enemy.charged && enemy.turnNo > 1) { dmg *= enemy.charged;
      logs.push(enemy.name + ' 蓄力爆发 ×' + enemy.charged); enemy.charged = 0; }
    if (enemy.chargedAoe && enemy.turnNo > 1) { dmg *= enemy.chargedAoe; hitAll = true;
      logs.push(enemy.name + ' 蓄力爆发 ×' + enemy.chargedAoe + '（全体）'); enemy.chargedAoe = 0; }
    const atkMul = traits.find(t => t.type === 'atk_mul'); if (atkMul) dmg *= atkMul.mul;
    const aoeR = traits.find(t => t.type === 'aoe_ratio'); if (aoeR) dmg *= (1 + aoeR.ratio);
    const aoeT = traits.find(t => t.type === 'aoe');
    if (aoeT && enemy.turnNo % aoeT.every === 0) { dmg *= 1.5; logs.push(enemy.name + ' 群体齐射'); }
    const hpT = traits.find(t => t.type === 'hp_threshold');
    if (hpT && tgt.hp / tgt.max < hpT.hp) dmg *= (1 + hpT.value);
    const dup = traits.find(t => t.type === 'damage_up'); if (dup) dmg *= (1 + dup.value);
    dmg *= (enemy.dmgMul || 1);   // v0.4.11：敌方「伤害-10%」减益真实生效
    // v0.4.19：护盾在身时攻击 +N%（潭主·寒螭）/ 先手首击额外 +N%（崖蜂）
    const shAtk = traits.find(t => t.type === 'shield_atk_bonus');
    if (shAtk && (enemy.shield || 0) > 0) { dmg *= (1 + shAtk.value);
      logs.push(enemy.name + ' 护盾在身 → 攻击 +' + Math.round(shAtk.value * 100) + '%'); }
    const openBonus = traits.find(t => t.type === 'opening_bonus');
    if (openBonus && enemy.turnNo === 1) { dmg *= (1 + openBonus.value);
      logs.push(enemy.name + ' 先手群袭 → 首击 +' + Math.round(openBonus.value * 100) + '%'); }
    const multi = traits.find(t => t.type === 'multi'); if (multi) dmg *= multi.ratio * multi.max;
    const pierceT = traits.find(t => t.type === 'pierce');
    dmg = Math.max(1, Math.round(dmg * (1 - (tgt.damageReduce || 0) * (1 - (pierceT ? pierceT.value : 0)))));
    const hitDown = traits.find(t => t.type === 'hit_down');
    // v0.4.19：蓄力后「对全体」倍攻 → 同一发伤害依次结算到全部我方单位
    const targets = hitAll ? liveAllies(units) : [tgt];
    for (const tt of targets) {
      if (!tt || tt.hp <= 0) continue;
      const who2 = tt === me ? '你' : tt.name;
      /* 第 15 批：命中/闪避由速度差统一派生；hit_down 类特性作为额外的命中惩罚叠加 */
      const ev = Math.min(0.9, Math.max(0, 1 - hitRateOf(enemy, tt) + (hitDown ? hitDown.value : 0)));
      if (ev > 0 && rng() < ev) {
        logs.push(enemy.name + ' 攻击被闪避 / 命中降低（' + who2 + '）miss');
        markMiss(player, tt); continue; }
      if (tt.immuneHits > 0) { tt.immuneHits--; logs.push(who2 + ' 免疫 1 次伤害'); continue; }
      /* 第 14 批：幻影分身分担（split）—— 受击时按比例折减，上限 90% */
      const splitCut = Math.min(0.9, tt.splitRatio || 0);
      const real = absorbShield(tt, splitCut > 0 ? Math.max(1, Math.round(dmg * (1 - splitCut))) : dmg);
      tt.hp = Math.max(0, tt.hp - real);
      logs.push(enemy.name + ' 出手 → ' + who2 + ' 受 ' + real + ' 伤害，' + who2 + '剩 ' + Math.round(tt.hp) + ' 血');
      if (tt.reflect > 0) { const rd = Math.round(real * tt.reflect);
        enemy.hp = Math.max(0, enemy.hp - rd); logs.push(who2 + ' 反伤 ' + rd); }
      // 玩家反伤蛊：受击结算时反弹（持续伤害不触发）
    }
    for (const t of traits) if (t.type === 'on_attack_status') {
      addStatus(tgt, t.name, t.layers, 2); logs.push(enemy.name + ' 附加 ' + t.name + ' ' + t.layers + ' 层'); }
    for (const t of traits) if (t.type === 'periodic_status' && enemy.turnNo % t.every === 0) {
      addStatus(tgt, t.name, t.layers, 2); logs.push(enemy.name + ' 周期附加 ' + t.name); }
    const ls = traits.find(t => t.type === 'lifesteal');
    if (ls) { const h = Math.round(dmg * ls.value);
      enemy.hp = Math.min(enemy.max, enemy.hp + h); logs.push(enemy.name + ' 吸血 +' + h); }
    for (const t of traits) if (t.type === 'shield_every' && enemy.turnNo % t.every === 0) {
      enemy.shield = (enemy.shield || 0) + t.value; logs.push(enemy.name + ' 获得 ' + t.value + ' 护盾'); }
    if (traits.some(t => t.type === 'stealth') && enemy.turnNo === 1)
      { addStatus(enemy, '隐身', 1, 1); logs.push(enemy.name + ' 首回合隐身'); }
    if (traits.some(t => t.type === 'detect')) rmStatus(tgt, '隐身', 99);
    for (const t of traits) if (t.type === 'summon') {
      const mx = traits.find(q => q.type === 'max_summon'), cap = mx ? mx.max : (t.max || 2);
      enemy.summons = Math.min(cap, (enemy.summons || 0) + t.count);
      const extra = Math.round(enemy.atk * (CFG.SUMMON_RATIO || 0.6) * enemy.summons);
      const real = absorbShield(tgt, extra);
      tgt.hp = Math.max(0, tgt.hp - real);
      logs.push(enemy.name + ' 召唤 ' + t.kind + '（场上 ' + enemy.summons + '/' + cap + '）→ 额外 ' + real + ' 伤害');
    }
    for (const t of traits) if (t.type === 'speed_down') {
      const b0 = ensureBase(tgt); b0.speed = Math.max(1, b0.speed - t.value);
      recalcUnit(tgt, tgt === me ? player : null);
      logs.push(enemy.name + ' 使' + who + '速度 -' + t.value + '（现 ' + tgt.speed + '）'); }
    tickStatuses(ctx, logs, false);
    return { logs, over: battleOver(units) };
  }

  /** 玩家一次行动结算（纯函数，改 units / state，返回日志） */
  // 阶段2o：杀招表占位。未开放时任何杀招都返回 null；开放后只在此登记，不改裁决流程。
  const KILLMOVES = {};
  function killmoveOf(name) { return CFG.KILLMOVE_ENABLED ? (KILLMOVES[name] || null) : null; }
  /** v0.4.14：一心两用蛊 —— 空窍内有则每回合可施放两只蛊（否则 1 只） */
  function castLimitOf(player) {
    const eq = (player && player.equipped) || [];
    for (let i = 0; i < eq.length; i++) {
      const q = GU_EQUIP[eq[i]];
      if (q && q.状态 === 'landed' && q.通道 === 'rule_cast') {
        return Math.max(CFG.CAST_LIMIT, Number((q.数值 || {}).每回合施放数) || 2);
      }
    }
    return CFG.CAST_LIMIT;
  }
  function resolvePlayerAction(ctx, seq, doAttack, rest) {
    // 阶段2o：权威截断——一次行动最多 CAST_LIMIT 个施放项（蛊虫 / 未来的杀招），
    // 防止绕过 UI 直接发多只蛊虫；单机与服务端共用这一份口径。
    const { units, player } = ctx;
    seq = (Array.isArray(seq) ? seq : []).slice(0, castLimitOf(player));
    let e = pickTarget(ctx);                 // v0.4.12：当前攻击目标（多敌时由 ctx.target 指定）
    const me = units.find(u => u.me);
    if (me) prepareBattleUnit(me, player);   // v0.4.11：开战快照 + 空窍被动
    if (!e) return { logs: ['场上已无敌人'], win: battleOver(units).win };
    const logs = [];
    const baseMul = damageMul(player.wineUntilDays > ctx.worldDays);
    const rng = ctx.rng || Math.random;
    player.cooldowns = player.cooldowns || {};
    player.buffs = player.buffs || {};
    player.hots = player.hots || {};
    player.wet = player.wet || 0;
    // 控制：玩家被定身 / 麻痹 / 冻结 / 睡眠 → 本回合不能行动
    if (me && CTRL_STATUS.some(k => statusLayers(me, k) > 0)) {
      logs.push('我 受控制（' + CTRL_STATUS.filter(k => statusLayers(me, k) > 0).join('/') + '）→ 本回合无法行动');
      tickStatuses(ctx, logs, true);
      return { logs, win: battleOver(units).win };
    }
    /** 护盾吸收 + 减伤 + 潮湿 + 隐身 + 闪避 + 吸血 + 反伤 + 受击附带状态
     *  v0.4.12：拆成「对某一个敌人结算」，多目标时逐个跑一遍 */
    const hitOne = (tgt, d, opts) => {
      opts = opts || {};
      if (!tgt || tgt.hp <= 0) return 0;
      const mul = opts.mul || baseMul;
      // v0.4.11：蛊伤害吃「伤害 / 所有蛊虫造成的伤害」buff、空窍被动、道系伤害加成
      let val = Math.max(1, Math.round(d * mul * (player.dmgMul || 1) * schoolMulOf(player, opts.school)));
      const wetL = statusLayers(tgt, '潮湿') + (player.wet || 0);
      if (opts.school === '水道' || opts.school === '水') val = Math.round(val * (1 + TUNING.战斗.潮湿.每层加成 * wetL));
      let real = Math.max(1, Math.round(val * (1 - (tgt.减伤 || 0) * (1 - (opts.pierce || 0)))));
      // v0.4.19：野怪 traits —— 状态层数达标增伤 / 道系减伤 / 蓄力期减伤 / 点数减伤
      for (const t of (tgt.traits || [])) {
        if (t.type === 'status_amp' && opts.school &&
            (opts.school.indexOf(t.school) >= 0 || t.school.indexOf(opts.school) >= 0) &&
            statusLayers(tgt, t.name) >= t.layers) {
          real = Math.max(1, Math.round(real * (1 + t.value)));
          logs.push(tgt.name + ' ' + t.name + ' ' + statusLayers(tgt, t.name) + ' 层 → ' + t.school + '行伤害 +' + Math.round(t.value * 100) + '%');
        }
      }
      let schCut = 0, flatCut = 0;
      for (const t of (tgt.traits || [])) {
        if (t.type === 'school_reduce' && opts.school &&
            (opts.school.indexOf(t.school) >= 0 || t.school.indexOf(opts.school) >= 0)) schCut += t.value;
        if (t.type === 'charge_guard' && (tgt.charged || tgt.chargedAoe)) schCut += t.value;
        if (t.type === 'flat_reduce') flatCut += Number(t.value) || 0;
      }
      if (schCut) real = Math.max(1, Math.round(real * (1 - Math.min(0.9, schCut))));
      if (flatCut) real = Math.max(0, real - flatCut);
      /* 第 14 批：标记增伤 —— 层数来自 statusLayers，过期自动归零 */
      const markL = statusLayers(tgt, '标记');
      if (markL > 0 && tgt.markedValue) {
        real = Math.max(1, Math.round(real * (1 + tgt.markedValue * markL)));
      }
      const mark = (liveFoes(units).length > 1 ? '「' + tgt.name + '」' : '敌');
      if (statusLayers(tgt, '隐身') > 0 && !opts.aoe) {
        // v0.4.11：雾隐蛇「破隐当次攻击伤害 +30%」落地——打中隐身目标即破隐
        const sb = (tgt.traits || []).find(t => t.type === 'stealth_bonus');
        real = Math.max(1, Math.round(real * TUNING.战斗.隐身减伤 * (sb ? 1 + sb.value : 1)));
        if (sb) { rmStatus(tgt, '隐身', 1); logs.push(mark + ' 隐身被破（当次伤害 +' + Math.round(sb.value * 100) + '%）'); }
      }
      /* 第 15 批：命中/闪避改由速度差统一派生（hitRateOf），不再各自加减 */
      const evade = 1 - hitRateOf(me, tgt);
      if (!opts.trueHit && evade > 0 && rng() < evade) {
        logs.push(mark + ' 闪避了这次攻击 miss'); markMiss(player, tgt); return 0; }
      const shBefore = tgt.shield || 0;
      real = absorbShield(tgt, real);
      tgt.hp = Math.max(0, tgt.hp - real);
      // v0.4.19：护盾破裂 → 对全体反震（坡主·铁甲犀）/ 首次受击后闪避提升（鳞背蜥）
      const burst = (tgt.traits || []).find(t => t.type === 'shield_burst');
      if (burst && shBefore > 0 && (tgt.shield || 0) <= 0) {
        const bd = Math.max(1, Math.round((tgt.atk || 0) * burst.ratio));
        for (const a of liveAllies(units)) { const r2 = absorbShield(a, bd); a.hp = Math.max(0, a.hp - r2); }
        logs.push(mark + ' 护盾破裂 → 反震我方全体 ' + bd);
      }
      const tail = (tgt.traits || []).find(t => t.type === 'evade_on_first_hit');
      if (tail && !tgt.tailUsed) { tgt.tailUsed = true; tgt.evade = (tgt.evade || 0) + tail.value;
        logs.push(mark + ' 断尾求生 → 闪避 +' + Math.round(tail.value * 100) + '%'); }
      if (opts.lifesteal) {
        const h = Math.round(real * opts.lifesteal);
        me.hp = Math.min(me.max, me.hp + h); logs.push('吸血 +' + h);
      }
      const reflect = (tgt.traits || []).filter(t => t.type === 'reflect')
        .reduce((a, t) => a + t.value, 0);
      if (reflect > 0) {
        const rd = Math.round(real * reflect);
        me.hp = Math.max(0, me.hp - rd); logs.push('敌 反伤 ' + rd);
      }
      for (const t of (tgt.traits || [])) if (t.type === 'on_hit_status') {
        // v0.4.19：带概率的受击反弹（雷纹獐 25% 反弹 1 层麻痹）
        if (t.chance && rng() >= t.chance) continue;
        addStatus(me, t.name, t.layers, 2);
        logs.push('敌 反附 ' + t.name + ' ' + t.layers + ' 层');
      }
      for (const t of (tgt.traits || [])) if (t.type === 'on_hit_speed_down') {
        if (t.chance && rng() >= t.chance) continue;
        const b0 = ensureBase(me); b0.speed = Math.max(1, b0.speed - t.value);
        recalcUnit(me, player);
        logs.push(mark + ' 寒鳞缠身 → 我方速度 -' + t.value);
      }
      return real;
    };
    /** 默认打当前目标；opts.aoe 时对敌方全体各结算一次 */
    const hitE = (d, opts) => {
      opts = opts || {};
      if (opts.aoe) {
        const foes = liveFoes(units);
        let total = 0;
        for (const t of foes) total += hitOne(t, d, opts);
        return total;
      }
      return hitOne(e, d, opts);
    };
    if (rest) {
      me.hp = Math.min(me.max, me.hp + Math.round(me.max * CFG.REST_HP));
      player.zhenyuan = Math.min(player.zhenyuanMax, player.zhenyuan + Math.round(player.zhenyuanMax * CFG.REST_ZY));
      logs.push('调息：恢复 20% 血 / 35% 真元');
      tickStatuses(ctx, logs, true);
      return { logs, win: battleOver(units).win };
    }
    for (const n of seq) {
      const s = GU_SKILLS[n];
      if (!s) { logs.push(n + ' 未收录，跳过'); continue; }
      // v0.4.14 空窍门槛：只有装入空窍的蛊才能施放
      if (Array.isArray(player.equipped) && player.equipped.length >= 0 && !player.equipped.includes(n)) {
        logs.push(n + ' 未装入空窍，无法施放（先把它放进空窍）');
        continue;
      }
      // 阶段2r：八相真元消耗 / 冷却，仅带〔月相〕词条的蛊参与
      const mfx2 = s.带月相词条 ? moonEffectFor(ctx.worldDays) : null;
      /* v0.5.31：真元按蛊自身转数固定扣，不因玩家转数再加成。
         「越转用不了」是靠玩家真元池不够自然挡住的，不是靠加价。 */
      const cost = Math.max(0, Math.round((s.真元 || 0) * (mfx2 ? mfx2.costMul : 1)));
      if (player.zhenyuan < cost) { logs.push(n + ' 真元不足，跳过'); continue; }
      player.zhenyuan -= cost;
      let cd = s.冷却 || 0;
      if (mfx2 && cd > 0) {
        if (mfx2.cdCutPct) cd = Math.max(1, cd - Math.max(1, Math.ceil(cd * mfx2.cdCutPct)));
        if (mfx2.cdCut) cd = Math.max(0, cd - mfx2.cdCut);
      }
      if (cd) player.cooldowns[n] = cd + 1;
      if (LEGACY_GU[n]) {
        // 4 只原稿自带数值蛊：保留第九轮裁定数值与旧日志（Q77 不替换）
        if (n === '月光蛊') {
          const d = hitE(s.伤害, { mul: baseMul * (s.带月相词条 ? moonEffectFor(ctx.worldDays).valueMul : 1) });
          logs.push('月光蛊 → ' + d + ' 伤害，敌剩 ' + Math.round(e.hp));
        } else if (n === '溪流蛊') {
          const L = player.wet || 0;
          const wetCap = TUNING.战斗.潮湿.上限;
          const d = hitE(s.伤害 * (1 + TUNING.战斗.潮湿.每层加成 * L), { school: '水道' });
          player.wet = Math.min(wetCap, L + 1);
          logs.push('溪流蛊 → ' + d + ' 水道伤害（潮湿 ' + L + '/' + wetCap + '），潮湿 ' + player.wet + '/' + wetCap);
        } else if (n === '熊力蛊') {
          player.buffs['熊力蛊'] = s.持续 + 1;
          logs.push('熊力蛊 → 力量 +30，持续 ' + s.持续 + ' 回合');
        } else if (s.类型 === '治疗') {
          player.hots[n] = { 每回合: s.每回合恢复, 固定: s.固定恢复, 剩余: s.持续 };
          logs.push(n + ' → 每回合恢复 ' + Math.round(s.每回合恢复 * 100) + '%+' + s.固定恢复 +
            '，持续 ' + s.持续 + ' 回合');
        }
      } else {
        const ex = applyGuEffects({ n, s, e, me, player, ctx, logs, hitE, rng });
        if (ex.消耗自身) {
          player.cooldowns[n] = 999;   // 消耗型蛊本场不再可用
          logs.push(n + ' 使用后消耗自身（本场不再可用）');
        }
      }
      // v0.4.12：目标倒下就切下一个活敌，全灭才收手（多敌不再「打第一只就结束」）
      if (!e || e.hp <= 0) { const nx = pickTarget(ctx); if (!nx) break; e = nx; }
    }
    if (doAttack && e && e.hp > 0) {
      const pb = powerBonusOf(player);
      const atk = hitE(Math.round((player.power + pb.add) * pb.mul));
      logs.push('普攻 → ' + atk + ' 伤害，敌剩 ' + Math.round(e.hp));
    }
    for (const k of Object.keys(player.cooldowns)) if (player.cooldowns[k] > 0) player.cooldowns[k]--;
    // v0.4.11：buff / 减益按回合衰减 → 重算一次，速度等属性到期回落
    ageBuffs(player);
    recalcUnit(me, player);
    for (const foe of liveFoes(units)) if (ageMods(foe)) recalcUnit(foe, null);
    // v0.4.11：维持型蛊（zy_cost）每回合扣真元；扣不满则维持中断
    if (player.zyUpkeep > 0) {
      const pay = Math.min(player.zhenyuan || 0, player.zyUpkeep);
      player.zhenyuan = Math.max(0, (player.zhenyuan || 0) - pay);
      if (pay < player.zyUpkeep) { player.zyUpkeep = 0; logs.push('维持真元不足 → 维持型蛊效中断'); }
      else logs.push('维持真元 −' + pay);
    }
    if (player.hots) for (const k of Object.keys(player.hots)) {
      const h = player.hots[k];
      if (h.剩余 > 0) {
        me.hp = Math.min(me.max, me.hp + Math.round(me.max * h.每回合) + h.固定);
        h.剩余--; logs.push(k + ' 回复 → 我 ' + Math.round(me.hp) + ' 血');
      }
      if (h.剩余 <= 0) delete player.hots[k];
    }
    tickStatuses(ctx, logs, true);
    return { logs, win: battleOver(units).win };
  }
  /** 战败：不直接用现实秒，返回应醒来的游戏天 */
  function koUntil(worldDays) { return worldDays + CFG.KO_DAYS; }

  // ---------------- 功绩商店刷新（rng 注入） ----------------
  function refreshShop(guByZ, v, rng) {
    const list = [], lp = VILLAGE_LP[v] || [];
    for (const [z, n] of [[1, 3], [2, 3], [3, 2]]) {
      const pool = guByZ[z] || [], used = new Set();
      for (let i = 0; i < n; i++) {
        const biased = pool.filter(g => g.流派 && lp.includes(g.流派));
        const src = (biased.length && rng() < CFG.LP_BIAS) ? biased : pool;
        let g = null, tries = 0;
        do { g = src.length ? src[Math.floor(rng() * src.length)] : null; tries++; }
        while (g && used.has(g.名称) && tries < 30);
        if (g && !used.has(g.名称)) { used.add(g.名称); list.push({ 名称: g.名称, 转数: z, 流派: g.流派 || null, 售罄: false }); }
      }
    }
    return list;
  }

  // ---------------- 图鉴：排序 + 多选筛选 ----------------
  /** 排序：从上到下从一转开始；同转内按入册顺序（稳定） */
  function codexSorted(guList) {
    return guList.map((g, i) => ({ g, i }))
      .sort((a, b) => (a.g.转数 - b.g.转数) || (a.i - b.i))
      .map(x => x.g);
  }
  /** 阶段2w：复合流派（血道／月道）拆成单项，筛选项只保留单流派 */
  function splitSchools(v) {
    if (v == null) return [];
    return String(v).split(/[\/／、,，|｜]+/)
      .map(x => x.trim()).filter(x => x && !/^[-—待考未明确无]$/.test(x));
  }
  function codexSchools(guList) {
    const s = new Set();
    guList.forEach(g => splitSchools(g.流派).forEach(x => s.add(x)));
    return [...s];
  }
  /** v0.5.35：蛊是否属于给定流派组（月道/光道…）。流派字段可能是「月道／光道」复合，逐项比。 */
  function guSchoolMatch(g, schools) {
    const want = (schools || []).filter(Boolean);
    if (!want.length) return false;
    return splitSchools(g && g.流派).some(s => want.indexOf(s) >= 0);
  }
  /**
   * 多选筛选：转数保留；流派组内 OR、组间 AND（与旧口径一致）。
   * 阶段2w：一只蛊有两个流派时，两个单项筛选都能命中它。
   */
  function codexFilter(guList, selZhuan, selSchools) {
    return codexSorted(guList).filter(g =>
      (!selZhuan || !selZhuan.length || selZhuan.includes(g.转数)) &&
      (!selSchools || !selSchools.length ||
        splitSchools(g.流派).some(x => selSchools.includes(x)))
    );
  }

  // ---------------- 世界时钟推进（服务端权威） ----------------
  /** 返回这一秒推进的游戏天；挂机只影响寿元与已接任务时限 */
  function tickDays(realSeconds, idle) {
    const d = realSeconds / CFG.REAL_SEC_PER_DAY;
    return { worldDays: d, burnedDays: d * (idle ? CFG.idleMul : 1), taskDays: d * (idle ? CFG.idleMul : 1) };
  }
  /** Q4/Q93：胜利经验按「上一阶实际所得」递推放大，基数不是一成不变
   *  一转初阶 50；每升一小阶 = 上一阶所得 ×1.2；每升一大阶 = 上一转巅峰所得 ×1.4；
   *  每步向上取整，逐步把结果当新基数，以此类推。
   *  例：50 → 60 → 72 → 87（一转巅峰）→ 122（二转初阶）→ 147 → 177 → 213 → 299（三转初阶） */
  function winExpOf(zhuan, xiao) {
    let v = CFG.WIN_EXP;
    for (let z = 1; z <= zhuan; z++) {
      const maxX = z === zhuan ? Math.min(xiao, 3) : 3;
      for (let x = 1; x <= maxX; x++) v = Math.ceil(v * CFG.WIN_EXP_SMALL);
      if (z < zhuan) v = Math.ceil(v * CFG.WIN_EXP_BIG);
    }
    return v;
  }
  /** Q78：空窍就是槽位（一转初阶 3，小阶 +2，大阶 +5） */
  function qiaoSlots(zhuan, xiao) {
    const big = zhuan - 1, small = big * 3 + xiao;
    return CFG.QIAO_SLOTS_BASE + small * CFG.QIAO_SLOTS_SMALL + big * CFG.QIAO_SLOTS_BIG;
  }
  // ================ 阶段2p：悬赏任务事件点（双端同源）================
  /** 稳定 hash：任务事件点 / 悬赏榜刷新都靠它做确定性取模，避免每次打开都换位置 */
  function hashStr(s) {
    let h = 2166136261;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }
  /**
   * 任务事件点：在【发榜寨内城】挑一处可走空地。
   * 排除功能格 / 寨墙 / 山岩 / 竹林深处 / 玩家当前格；偏好格按传入顺序优先
   * （例如竹林委托优先刷在寨内竹林格，守夜委托优先刷在路边空地）。
   * 纯几何选点，不参与任何数值裁决；服务端与单机共用同一份口径。
   */
  function taskEventSpot(regionName, preferred, avoidRC, seed) {
    const R = WORLD.REGIONS[regionName];
    if (!R) return null;
    const FUNC = new Set(['寨门', '商铺', '悬赏榜', '演武广场', '学堂', '蛊室',
      '酒肆', '客栈', '家主阁', '后山瀑布', '花酒传承', '寨墙', '山岩', '竹林深处']);
    const avoid = {};
    (avoidRC || []).forEach(x => { if (x && x.r != null) avoid[x.r + ',' + x.c] = 1; });
    const cand = [];
    for (let r = R.r0; r < R.r0 + R.h; r++) {
      for (let c = R.c0; c < R.c0 + R.w; c++) {
        const t = tileWorld(r, c);
        if (!t || FUNC.has(t) || !passableWorld(r, c, false)) continue;
        if (avoid[r + ',' + c]) continue;
        cand.push({ r, c, tile: t });
      }
    }
    if (!cand.length) return null;
    let pool = cand;
    for (const want of (preferred || [])) {
      const sub = cand.filter(x => x.tile === want);
      if (sub.length) { pool = sub; break; }
    }
    return pool[Math.abs(seed | 0) % pool.length];
  }

  // ================ 阶段2r：冒险层最小钩子（B31，储物不做）================
  /** 按已放入空窍的蛊名汇总冒险层能力；多个赶路蛊取最高，不叠乘（G13） */
  function adventureOf(effects, names) {
    const r = { moveBonus: 0, canDirect: false, canChat: false, refineBoost: false,
                refineBonus: 0, mutateBonus: 0, mutateQuality: 0, lifeBonusDays: 0, kinds: [] };
    // 阶段2t / q7：延寿年数 × 365 天累加进 lifeBonusDays（leftYears 自动并入寿元总量）
    for (const n of (names || [])) {
      // 阶段2v：F05 实际效果表里的炼蛊加成（用户举例：山九仞蛊入空窍 → 合炼成功率增加）
      const _e2v = GU_EQUIP[n];
      if (_e2v && _e2v.状态 === 'landed' && _e2v.通道 === 'refine_bonus') {
        r.refineBoost = true;
        r.refineBonus = Math.max(r.refineBonus, Number(_e2v.数值 && _e2v.数值.成功率) || 0);
      }
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 —— 合炼变异率与变异品质 */
      if (_e2v && _e2v.状态 === 'landed' && _e2v.数值) {
        if (Number(_e2v.数值.变异率) > 0) r.mutateBonus += Number(_e2v.数值.变异率);
        if (Number(_e2v.数值.变异品质) > 0) r.mutateQuality += Number(_e2v.数值.变异品质);
      }
      const e = effects && effects[n];
      if (!e) continue;
      for (const k of (e.kinds || [])) {
        if (k.kind === '赶路') r.moveBonus = Math.max(r.moveBonus, k.value || 2);
        else if (k.kind === '直达') r.canDirect = true;
        else if (k.kind === '传信') r.canChat = true;
        else if (k.kind === '炼蛊') {
          r.refineBoost = true;
          r.refineBonus = Math.max(r.refineBonus, Number(k.value) || 0.30);
        }
        else if (k.kind === '延寿') {
          const yrs = (k.value != null && Number(k.value) > 0)
            ? Number(k.value) : (CFG.ADVENTURE_LIFE_DAYS / CFG.DAYS_PER_YEAR);
          r.lifeBonusDays += yrs * CFG.DAYS_PER_YEAR;
        }
        if (r.kinds.indexOf(k.kind) < 0) r.kinds.push(k.kind);
      }
    }
    return r;
  }
  /** 标记分类合法性（B23）；非法回落「其他」 */
  function markKindOf(k) { return CFG.MARK_KINDS.indexOf(k) >= 0 ? k : '其他'; }
  /** 外来蛊炼化时长（B17）：2~5 游戏天；带炼蛊类冒险蛊取下限 */
  function refineDaysOf(rnd, boost) {
    const [lo, hi] = CFG.REFINE_DAYS;
    return boost ? lo : lo + (rnd() * (hi - lo));
  }

  /** Q2：任务超时扣该任务奖励的 10%（向下取整） */
  function taskPenalty(p, village) {
    const st = Math.floor(CFG.TASK_STONE * CFG.TASK_TIMEOUT_PENALTY);
    const mt = Math.floor(CFG.TASK_MERIT * CFG.TASK_TIMEOUT_PENALTY);
    p.stones = Math.max(0, (p.stones || 0) - st);
    const v = village || p.village || p.birth;
    if (p.merit) p.merit[v] = Math.max(0, (p.merit[v] || 0) - mt);
    return { stones: st, merit: mt, village: v };
  }
  /** Q51：每游戏日回血 + 回真元 */
  function dailyRecover(p, d) {
    p.hp = clamp((p.hp || 0) + (p.hpMax || 0) * CFG.DAILY_HEAL * d, 0, p.hpMax || 0);
    p.zhenyuan = clamp((p.zhenyuan || 0) + (p.zhenyuanMax || 0) * CFG.DAILY_ZY_HEAL * d, 0, p.zhenyuanMax || 0);
  }
  /** 战斗中禁止移动 */
  function canMove(p) { return !p.fight && !p.dead && !p.koPending && !p.moving; }

  // ---------------- 第十轮：材料图鉴 / 家主阁 / 月相词条 ----------------
  /** 图鉴两个标签页：蛊虫 / 材料；非法值回落蛊虫 */
  function codexKind(k) { return CFG.CODEX_KINDS.includes(k) ? k : '蛊虫'; }
  /** 材料排序：按权威分类顺序，同类内保持入册顺序 */
  function materialSorted(matList) {
    const ord = {};
    CFG.MAT_CATS.forEach((c, i) => { ord[c] = i; });
    return matList.map((m, i) => ({ m, i }))
      .sort((a, b) => ((ord[a.m.分类] ?? 99) - (ord[b.m.分类] ?? 99)) || (a.i - b.i))
      .map(x => x.m);
  }
  function materialCats(matList) {
    const s = new Set(matList.map(m => m.分类).filter(Boolean));
    return CFG.MAT_CATS.filter(c => s.has(c)).concat([...s].filter(c => !CFG.MAT_CATS.includes(c)));
  }
  /** 材料多选筛选：分类组内 OR；不勾 = 不限制；q 为名称/说明模糊匹配 */
  function materialFilter(matList, selCats, q) {
    // 2u / D05：仙级材料先在图鉴隐藏
    matList = (matList || []).filter(m => !m.隐藏);
    let list = materialSorted(matList);
    if (selCats && selCats.length) list = list.filter(m => selCats.includes(m.分类));
    if (q && String(q).trim()) {
      const k = String(q).trim();
      list = list.filter(m => (m.名称 || '').includes(k) || (m.作用说明 || '').includes(k));
    }
    return list;
  }
  /** 月相词条：八相各自效果由数据表承载，引擎只给序号与合法性 */
  function moonPhaseIndex(phase) { return CFG.MOON_PHASES.indexOf(phase); }
  function moonPhaseValid(phase) { return moonPhaseIndex(phase) >= 0; }
  /** 家主阁最小钩子：每游戏月一次族俸，纯判定（调用方落账） */
  function clanStipend(state, worldDays) {
    const key = dateParts(worldDays).key;
    if (state.clanKey === key) return { ok: false, reason: '本月已领', key };
    return { ok: true, key, stone: CFG.CLAN_STIPEND.stone, merit: CFG.CLAN_STIPEND.merit };
  }
  /** 统一数值判定：供单机原型删除本地副本后直接调用 */
  function gradeInfo(steps) {
    const g = grade0(steps);
    return { name: g.name, sea: steps >= 10 ? seaOf(steps) : 0, steps };
  }
  /** 统一经验升级：把纯函数 applyLevel 包成可直接读落的形态 */
  function levelUp(p) { return applyLevel(p); }
  /** 统一掉落判定：20% 命中后从池里抽一只，rng 由调用方注入 */
  function rollDrop(pool, rng) {
    if (!pool || !pool.length || rng() >= CFG.DROP_RATE) return null;
    return pool[Math.floor(rng() * pool.length)];
  }

  return {
    guRoomOf, CFG, TUNING, MAPS, VILLAGES, VILLAGE_LP, BENMING, FUNC_TILES, HANG_TILES,
    ESTATE_BLOCK_TILES, estateBuildable, estateBuildableAt,
    ESTATE_PLANTABLE, estatePlantable, estatePlantableList,
    SECRET_FLOOR_NAMES, SECRET_GATES, secretGateAt, secretCfg, makeSecretProfile,
    WORLD, tileWorld, passableWorld, regionAt, regionFactionAt, viewportOf,
    findPathWorld, gateNeedsTwo,
    ITEM_FIXED, GU_SKILLS, XIAO,
    clamp, normNick,
    probOf, segOf, gradeOf, grade0, seaOf, seaText, kaiStep, kaiSettle, gradeInfo,
    dateParts, gameDate, realmName, levelStats, nextExpNeed, applyLevel, levelUp,
    zhenyuanMaxOf, leftYears, dailyExpGain,
    moonPhase, moonBonus, moonPhaseIndex, moonPhaseValid,
    meritPrice, meritPriceOfGu,
    tileAt, passable, findPath, encounter,
    makeEnemy, battleTick, damageMul, resolvePlayerAction, koUntil, placeInfo, guTier,
    // v0.4.12：多单位与奴役（服务端编队 / 测试 / 客户端读取）
    isFoe, liveFoes, liveAllies, pickTarget, pickAllyTarget, allySlotsFree,
    tameChance, tryTame, scaleForCount,
    hitRateOf, markMiss,   // 第 15 批：命中/闪避统一口径
    GU_BATTLE, guRankOf, canCastGu, moonPhaseOfDays, moonCycleIndex, moonBonusFor,
    enemyTurn, battleOver, tickStatuses, addStatus, statusLayers, LEGACY_GU,
    GU_BATTLE, guRankOf, canCastGu, moonPhaseOfDays, moonCycleIndex, moonBonusFor,
    enemyTurn, battleOver, tickStatuses, addStatus, statusLayers, LEGACY_GU,
    GU_BATTLE, guRankOf, canCastGu, moonPhaseOfDays, moonCycleIndex, moonBonusFor,
    enemyTurn, battleOver, tickStatuses, addStatus, statusLayers, LEGACY_GU,
    GU_BATTLE, guRankOf, canCastGu, moonPhaseOfDays, moonCycleIndex, moonBonusFor,
    enemyTurn, battleOver, tickStatuses, addStatus, statusLayers, LEGACY_GU,
    KILLMOVES, killmoveOf,
    refineFailure, guDamaged, damagedGuNames, refineShopA, stallFee,
    partyDropCount, teleportRadiusOf, teleportValid, spawnSummon,
    equipPassiveOf, castLimitOf, buffDebuffAudit, U2,
    // v0.4.11：战斗数值接线（供服务端 / 测试 / 客户端读取）
    prepareBattleUnit, recalcUnit, ageBuffs, ageMods, schoolMulOf, GU_STAT_MAP,
    GU_EQUIP, equipEffectOf, pendingHooksOf,
    MAT_SOURCES, matSourceOf, splitSchools,
    placeAreaOf, isDeepTile,
    GATE_RULES, GATE_DEFAULT, GATE_META, gateRuleOf, gatePlaceOf, gateLayerAt,
    ensureGateFields, gateCheck, passableWorldFor,
    refreshShop, codexSorted, codexSchools, codexFilter, tickDays,
    guSchoolMatch,
    codexKind, materialSorted, materialCats, materialFilter, clanStipend, rollDrop,
    isDanger, findPathSafe, winExpOf, qiaoSlots, taskPenalty, dailyRecover, canMove, canLevel, addExp,
    hashStr, taskEventSpot, moonEffectFor, adventureOf, markKindOf, refineDaysOf,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS,
    refineRoutesOf, refineRecipeById, refineCheck, refineRoll,
    refineMaterialDropsOf, refineRollDrops, REFINE_RECIPES, MAT_DROPS
  };
});

/* 2U_ENGINE_APPLIED */
