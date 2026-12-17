/* 建材料总表：以 自创蛊_运行时.材料 187 为骨架，并入 材料图鉴 90 / 新增材料 21 / 掉落证据，
 * 推导 转数（1~5）+ 品相（凡/精/珍），给无来源材料落点，产出 材料总表.json
 * 用法：node tools\_建材料总表.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');

const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const RT = rd('server/自创蛊_运行时.json');
const CRAFT = RT.材料;
const GUIDE = rd('材料图鉴.json').材料;
const NEWMAT = rd('新增材料表.json');
const NEWDROP = rd('新增材料掉落明细.json');
const MATPIN = rd('材料挂点表.json');
const PLACES = rd('历练点怪物表.json');
const MOBS = rd('怪物战斗表现.json').怪物;
const R2 = rd('2r数据.json');
const DROPT = rd('掉落表.json');
const SRC = rd('材料获取方式.json').获取方式;
let FIVE = {};
try { FIVE = Object.assign({}, rd('新增5转材料.json').材料 || {}, rd('新增流派材料.json').材料 || {}); } catch (e) { FIVE = {}; }

/* ---------- 档位归一 ---------- */
const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8 };
function tierOf(s) {
  if (s == null) return 0;
  s = String(s);
  let m = s.match(/^(\d)转/); if (m) return Number(m[1]);
  m = s.match(/^([一二三四五六七八])转/); if (m) return CN[m[1]];
  return 0;
}
/* ---------- 点位名归一 ---------- */
const ALIAS = {
  '深潭·苦贝': '深潭·黄贝', '山鹿草甸': '山脚草甸', '刺棘林': '刺猬岭',
  '花酒行商': '花酒行者遗迹', '溪流分支': '溪湾分支'
};
function normPlace(s) {
  if (!s) return '';
  let t = String(s).trim().replace(/\s+/g, '');
  t = t.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '');
  t = t.replace(/·/g, '');
  const rev = { '地下溶洞灵泉': '地下溶洞·灵泉', '深潭黄贝': '深潭·黄贝' };
  if (rev[t]) return rev[t];
  if (ALIAS[s]) return ALIAS[s];
  for (const p of PLACES.历练点) {
    const n = p.名称.replace(/\s+/g, '').replace(/（[^）]*）/g, '');
    if (n === t || n.startsWith(t) || t.startsWith(n)) return p.名称;
  }
  return s;
}
const PLACE_TIER = {}, PLACE_OBJ = {};
PLACES.历练点.forEach(p => { PLACE_TIER[p.名称] = tierOf(p.推荐档位); PLACE_OBJ[p.名称] = p; });

/* 怪名 → 点位 */
const MOB_PLACE = {};
Object.values(MOBS).forEach(m => { if (m.点位) MOB_PLACE[m.名称] = normPlace(m.点位); });
PLACES.历练点.forEach(p => {
  (p.普通怪 || []).forEach(m => { MOB_PLACE[m.名称] = p.名称; });
  if (p.首领) MOB_PLACE[p.首领.名称] = p.名称;
});

/* ---------- 证据收集 ---------- */
/** ev[name] = [{档,点位,怪,怪级,概率,类型}] */
const ev = {};
function addEv(name, o) {
  if (!name || /^[?？]+$/.test(name)) return;
  name = String(name).trim();
  if (!name || name.length > 20) return;
  (ev[name] = ev[name] || []).push(o);
}
/* 1) 历练点怪表掉落 */
PLACES.历练点.forEach(p => {
  (p.普通怪 || []).forEach(m => (m.掉落 || []).forEach(x => addEv(x, { 档: PLACE_TIER[p.名称], 点位: p.名称, 怪: m.名称, 怪级: '普通', 概率: 0.2, 类型: '怪表' })));
  if (p.首领) (p.首领.掉落 || []).forEach(x => addEv(x, { 档: PLACE_TIER[p.名称], 点位: p.名称, 怪: p.首领.名称, 怪级: '首领', 概率: 0.35, 类型: '怪表' }));
});
/* 2) 2r 点位掉落池 */
Object.entries(R2.点位掉落池 || {}).forEach(([pl, arr]) => {
  const place = normPlace(pl);
  arr.forEach(g => (g.掉落 || []).forEach(x => addEv(x, { 档: PLACE_TIER[place] || tierOf((R2.月相八相 || {}).档位) || 0, 点位: place, 怪: g.名称, 怪级: '普通', 概率: 0.2, 类型: '点位池' })));
});
/* 3) 2r 怪物掉落映射 */
Object.entries(R2.怪物掉落映射 || {}).forEach(([mob, arr]) => {
  const place = MOB_PLACE[mob] || '';
  arr.forEach(x => addEv(x, { 档: PLACE_TIER[place] || 0, 点位: place, 怪: mob, 怪级: '', 概率: 0.2, 类型: '映射' }));
});
/* 4) 新增材料掉落明细 */
(NEWDROP.条目 || []).forEach(it => addEv(it.材料名, { 档: tierOf(it.点位档位), 点位: normPlace(it.点位), 怪: it.怪名, 怪级: it.怪级, 概率: parseFloat(it.掉落概率) / 100 || 0.12, 类型: '新增明细' }));
/* 5) 材料挂点表 */
(MATPIN.掉落挂点 || []).forEach(it => addEv(it.材料, { 档: PLACE_TIER[normPlace(it.点位)] || 0, 点位: normPlace(it.点位), 怪: it.怪, 怪级: it.怪级, 概率: parseFloat(it.概率) / 100 || 0.18, 类型: '挂点表' }));
/* 6) 掉落表·掉落与转数挂钩 */
(DROPT.掉落与转数挂钩 || []).forEach(g => (g.可出材料 || []).forEach(x => addEv(x, { 档: tierOf(g.档位), 点位: '', 怪: '', 怪级: '', 概率: 0, 类型: '档位表' })));

/* 7) 材料获取方式 文本解析：识别「点位（怪 · 12%）」「点位（首领·狮王·金鬃 · 12%）」「野怪掉落：怪」 */
const PLACE_NAMES = PLACES.历练点.map(p => p.名称);
Object.entries(SRC).forEach(([mat, txt]) => {
  if (!txt || txt === '未知') return;
  const t = String(txt);
  // 点位（怪 · 概率%）
  const re = /([\u4e00-\u9fa5A-Za-z0-9·（）()\s]{2,20})（([^）]*)·\s*(\d+(?:\.\d+)?)%\s*）/g;
  let m;
  while ((m = re.exec(t))) {
    const pl = normPlace(m[1]);
    if (!PLACE_TIER[pl]) continue;
    let mob = m[2].replace(/首领|普通怪|精英/g, '').replace(/[·\s]/g, '');
    const boss = /首领/.test(m[2]);
    addEv(mat, { 档: PLACE_TIER[pl], 点位: pl, 怪: mob, 怪级: boss ? '首领' : '普通', 概率: Number(m[3]) / 100, 类型: '来源文案' });
  }
  // 野怪掉落：X
  const re2 = /野怪掉落[:：]\s*([^；;，,。]+)/g;
  while ((m = re2.exec(t))) {
    const mob = m[1].trim();
    const pl = MOB_PLACE[mob];
    if (pl && PLACE_TIER[pl]) addEv(mat, { 档: PLACE_TIER[pl], 点位: pl, 怪: mob, 怪级: '', 概率: 0.2, 类型: '来源文案' });
  }
  // 点位名裸出现（无概率）
  PLACE_NAMES.forEach(pn => {
    const bare = pn.replace(/\s+/g, '');
    if (t.replace(/\s+/g, '').includes(bare) && PLACE_TIER[pn]) {
      const already = (ev[mat] || []).some(x => normPlace(x.点位) === pn);
      if (!already) addEv(mat, { 档: PLACE_TIER[pn], 点位: pn, 怪: '', 怪级: '', 概率: 0, 类型: '来源文案·点位' });
    }
  });
});

/* ---------- 材料全集 ---------- */
const GUIDE_MAP = {}; GUIDE.forEach(g => GUIDE_MAP[g.名称] = g);
const NEW_MAP = NEWMAT.材料 || {};
const names = new Set(Object.keys(CRAFT));
GUIDE.forEach(g => names.add(g.名称));
Object.keys(NEW_MAP).forEach(n => names.add(n));
Object.keys(ev).forEach(n => { if (!/[×＋+]/.test(n)) names.add(n); });
Object.keys(SRC).forEach(n => names.add(n));   // 只出现在来源表里的（残魂 / 瘴气瓶）
Object.keys(FIVE).forEach(n => names.add(n));

/* ---------- 分类 ---------- */
const ELEM_CLASS = {
  通用: '通用材料', 食: '食 / 酒', 木: '植物 / 木', 土: '土 / 石', 金: '矿物 / 金',
  火: '火属', 血: '血属', 毒: '毒属', 星: '星属', 骨: '骨属', 月: '月属', 水: '水系',
  魂: '魂道', 气: '气属', 光: '光属', 冰: '冰属', 暗: '暗属', 阵: '阵属', 雷: '雷属',
  人: '人道', 力道: '力道', 风: '风属', 音: '音属', 律: '律属', 运: '运属',
  变化: '变化', 偷: '偷道', 画: '画道'
};
const SUFFIX_CLASS = [
  [/[皮]$/, '兽材 / 皮'], [/[牙]$|[獠牙]$/, '兽材 / 牙'], [/[骨]$/, '兽材 / 骨'],
  [/[筋]$/, '兽材 / 筋'], [/[血]$/, '兽材 / 血'], [/[肉]$/, '兽材 / 肉'],
  [/[角]$/, '兽材 / 角'], [/[鳞]$/, '兽材 / 鳞'], [/[羽]$|[翎]$/, '禽材 / 羽'],
  [/[花]$/, '植物 / 花'], [/[草]$/, '植物 / 草'], [/[竹]$/, '植物 / 竹'], [/[木]$/, '植物 / 木'],
  [/[石]$/, '矿物 / 石'], [/[矿]$/, '矿物 / 矿'], [/[砂]$|[沙]$/, '矿物 / 砂'],
  [/[酒]$|[酿]$/, '食 / 酒'], [/[香]$/, '食 / 香'], [/[魂]$/, '魂道'], [/[毒]$/, '毒属'],
  [/[火]$|[焰]$/, '火属'], [/[水]$|[泉]$/, '水系'], [/[丹]$/, '丹药']
];
function classOf(n) {
  const g = GUIDE_MAP[n];
  if (g && g.分类) return g.分类;
  const nm = NEW_MAP[n];
  if (nm && nm.类目) return nm.类目;
  const c = CRAFT[n];
  if (c && ELEM_CLASS[c.主元素]) return ELEM_CLASS[c.主元素];
  for (const [re, cls] of SUFFIX_CLASS) if (re.test(n)) return cls;
  return '通用材料';
}
/* ---------- 元素补丁（仅补 运行时 未收录的 34 条，按物性给主元素） ---------- */
const E_PATCH = {
  风羽: { 风: 5 }, 风道道痕: { 风: 5 }, 音道蛊材: { 音: 5 }, 魂道道痕: { 魂: 5 },
  星道道痕: { 星: 5 }, 雷磁核: { 雷: 5 }, 剑心核: { 金: 5 }, 断剑残片: { 金: 4 },
  残铁: { 金: 4 }, 剑气晶: { 金: 5 }, 阴土: { 土: 5 }, 顽石: { 土: 4 },
  火晶核: { 火: 5 }, 火炭石: { 火: 4 }, 炎核: { 火: 5 }, 魂丝: { 魂: 4 },
  魂核: { 魂: 5 }, 上古魂晶: { 魂: 5 }, 玄龟甲: { 水: 4 }, 碧空玉竹: { 木: 4 },
  八角星钻: { 星: 5 }, 朝阳荣耀之光: { 光: 5 }, 山吸草: { 木: 4 }, 晦潮花: { 水: 4 },
  地魁兽经皮: { 土: 4 }, 尸毒: { 毒: 5 }, 残魄: { 魂: 4 }, 魂晶: { 魂: 4 },
  血瑰类材料: { 血: 5 }, 黑鬃类材料: { 暗: 4 }, 九种百兽王眼珠: { 通用: 3 },
  白骨山传承材料: { 骨: 4 }, 酸甜苦辣四味美酒: { 食: 5 }, 星道蛊材: { 星: 5 }
};
/* ---------- 材料用途转数（配方反查） ---------- */
const USE_TURN = {};
Object.values(RT.配方 || {}).forEach(r => {
  const t = Number(r.输出转数) || 0;
  const mats = [...(r.输入材料 || []), ...(r.新增材料 || [])];
  mats.forEach(m => { if (typeof m === 'string' && m) USE_TURN[m] = Math.max(USE_TURN[m] || 0, t); });
});

/* 分类 → 落点偏好（按顺序取第一个档位匹配且存在的点位） */
const PREF = [
  [['魂', '骨', '尸', '阴'], ['白骨原']],
  [['月'], ['月兰花海', '月兰花田']],
  [['矿', '石', '金', '铁'], ['黄金山', '铁鳞坡']],
  [['虫', '蛛', '蜂', '毒'], ['毒虫崖', '东坡蜂箱']],
  [['水', '鱼', '贝', '蟹', '冰'], ['深潭·黄贝', '大瀑布', '寒潭']],
  [['火', '炎', '血'], ['赤炎坡']],
  [['雷', '星', '气'], ['轰雷山·禁地', '大瀑布']],
  [['风'], ['月下竹林', '山溪瀑布']],
  [['兽', '牙', '皮', '角', '筋'], ['狮子岭', '豺狼领地', '狗熊岭']],
  [['植物', '草', '花', '木', '竹'], ['月兰花海', '黑棘林', '野松林', '月下竹林']],
  [['食', '酒', '香'], ['花酒行者遗迹']],
  [['阵', '人', '力道'], ['猴群石林', '山脚草甸']],
  [['光'], ['黄金山']],
  [['暗'], ['黑棘林', '白骨原']]
];
const JUNK = /类材料|传承材料|道痕$|^[?？]+$/;
function pickPlace(cls, tier) {
  const cands = [];
  for (const [keys, places] of PREF) if (keys.some(k => cls.includes(k))) cands.push(...places);
  cands.push(...PLACES.历练点.map(p => p.名称));
  for (const nm of cands) if (PLACE_TIER[nm] === tier && PLACE_OBJ[nm]) return nm;
  let best = '', bd = 9;
  for (const nm of cands) {
    if (!PLACE_OBJ[nm]) continue;
    const d = Math.abs(PLACE_TIER[nm] - tier);
    if (d < bd) { bd = d; best = nm; }
  }
  return best;
}

const PRICE_BY_TIER = { 1: 12, 2: 45, 3: 180, 4: 700, 5: 2600 };
/* ---------- 组装 ---------- */
const out = {};
const stats = { 转数: {}, 品相: {}, 来源状态: {}, 证据冲突: [] };
for (const n of [...names].sort()) {
  const c = CRAFT[n] || null;
  const e = (ev[n] || []).filter(x => x.档 > 0);
  const tCraft = c ? Number(c.T) || 0 : 0;

  let tier = 0, tierSrc = '';
  if (e.length) {
    tier = Math.min(...e.map(x => x.档));
    tierSrc = '掉落证据';
  } else {
    const ut = USE_TURN[n] || 0;
    const guess = ut ? Math.max(1, Math.min(5, ut - 1)) : 0;
    tier = Math.max(tCraft || 1, guess);
    tier = Math.max(1, Math.min(5, tier));
    tierSrc = ut ? '配方用途反推' : (tCraft ? '配方反推' : '兜底');
  }

  const hasBoss = e.some(x => x.怪级 === '首领');
  const hasNormal = e.some(x => x.怪级 === '普通' || !x.怪级);
  const R = c ? Number(c.R) || 0 : 0;
  let grade = '凡';
  if (hasBoss && !hasNormal) grade = '珍';
  else if ((c && c.仙材) || R >= 4) grade = '精';
  else if (hasBoss && hasNormal) grade = '精';
  if (n === '元石') { grade = '凡'; tier = Math.min(tier, 2); }

  const cls = classOf(n);
  /* 五转补档：人工定档优先于一切推导 */
  if (FIVE[n]) {
    tier = Number(FIVE[n].T) || 5;
    tierSrc = '人工定档';
    grade = FIVE[n].品相 || grade;
  }
  let sources = FIVE[n]
    ? FIVE[n].来源.map(s => ({ 点位: s.点位, 怪: s.怪, 怪级: s.怪级, 概率: s.概率, 类型: s.类型 }))
    : e.map(x => ({ 点位: x.点位, 怪: x.怪, 怪级: x.怪级, 概率: x.概率, 类型: x.类型 })).filter(x => x.点位 || x.怪);
  const seen = new Set();
  sources = sources.filter(s => { const k = s.点位 + '|' + s.怪; if (seen.has(k)) return false; seen.add(k); return true; });

  /* 商铺口径：2r 基础商铺 / 新增材料 A 档商铺 / 兜底按转数定价 */
  const shop2r = (R2.基础材料商铺 || {})[n] || null;
  const shopNew = (NEWMAT['2uA档商铺'] || {})[n] || null;
  let shop = null;
  if (shop2r) shop = { 买价: shop2r.买价, 卖价: shop2r.卖价, 常驻: !!shop2r.常驻, 来源: '2r基础商铺' };
  else if (shopNew) shop = { 买价: shopNew.买价, 卖价: shopNew.卖价, 常驻: !!shopNew.常驻, 来源: '2u新增A档' };

  let srcState = sources.length ? '已落点' : '需补';
  if (!sources.length) {
    if (JUNK.test(n)) {
      srcState = '占位名·不入掉落';
    } else {
      /* 无掉落实据 → 商铺常驻（按转数定价），保证配方不是死链 */
      const buy = PRICE_BY_TIER[tier] || 12;
      shop = shop || { 买价: buy, 卖价: Math.max(1, Math.round(buy / 2)), 常驻: true, 来源: '分级推导定价' };
      srcState = '商铺在售';
    }
  } else if (!shop && (DROPT.基础材料_商铺常驻 || []).includes(n)) {
    const buy = PRICE_BY_TIER[tier] || 12;
    shop = { 买价: buy, 卖价: Math.max(1, Math.round(buy / 2)), 常驻: true, 来源: '掉落表基础常驻' };
  }

  const patchE = E_PATCH[n] || null;
  const patchMain = patchE ? Object.keys(patchE)[0] : null;
  out[n] = {
    名称: n,
    转数: tier,
    品相: grade,
    分类: cls,
    主元素: c ? c.主元素 : (patchMain || (NEW_MAP[n] && NEW_MAP[n].类目) || '通用'),
    E: c ? c.E : patchE,
    F: c ? c.F : (patchE ? 3 : null), M: c ? c.M : (patchE ? 3 : null),
    R: c ? c.R : null, S: c ? c.S : null,
    T: tier,
    旧T: tCraft || null,
    可作材料: c ? c['可作材料'] !== false : true,
    仙材: c ? !!c.仙材 : !!(GUIDE_MAP[n] && GUIDE_MAP[n].仙材),
    来源: sources.slice(0, 8),
    来源状态: srcState,
    转数依据: tierSrc,
    商铺: shop,
    旧来源文案: SRC[n] || ''
  };
  stats.转数[tier] = (stats.转数[tier] || 0) + 1;
  stats.品相[grade] = (stats.品相[grade] || 0) + 1;
  stats.来源状态[srcState] = (stats.来源状态[srcState] || 0) + 1;
  if (tCraft && Math.abs(tCraft - tier) >= 2) stats.证据冲突.push(n + '：证据' + tier + '转 vs 旧T' + tCraft);
}

const doc = {
  版本: '3a',
  说明: '材料分级唯一真源：转数 1~5 + 品相 凡/精/珍 + 来源落点。由 tools/_建材料总表.js 生成，勿手改。',
  口径: {
    转数: '取该材料全部掉落证据里的最低档（最先可得）；无证据时用配方反推 T；再无则兜底 1',
    品相: '珍=仅首领产出；精=仙材或 R≥4 或 首领+普通同出；凡=其余',
    来源状态: '已落点=有实据；推导补点=按分类补的占位产出点，需人工复核；未落点=仍无产出',
    商铺: '来自 新增材料表.2uA档商铺，其余商铺口径见 掉落表.基础材料_商铺常驻'
  },
  统计: { 总数: Object.keys(out).length, 转数: stats.转数, 品相: stats.品相, 来源状态: stats.来源状态, 证据冲突数: stats.证据冲突.length },
  材料: out
};

console.log('材料总数:', doc.统计.总数);
console.log('按转数:', JSON.stringify(stats.转数));
console.log('按品相:', JSON.stringify(stats.品相));
console.log('来源状态:', JSON.stringify(stats.来源状态));
console.log('\n证据冲突（≥2 档差）', stats.证据冲突.length, '条:');
stats.证据冲突.slice(0, 40).forEach(x => console.log('  ' + x));
const need = Object.values(out).filter(m => m.来源状态 !== '已落点');
console.log('\n需补/推导', need.length, '条:');
need.slice(0, 90).forEach(m => console.log('  [' + m.来源状态 + '] ' + m.转数 + '转 ' + m.名称 + ' → ' + (m.来源[0] ? m.来源[0].点位 + '·' + m.来源[0].怪 : '无')));

if (WRITE) {
  fs.writeFileSync(path.join(ROOT, '材料总表.json'), JSON.stringify(doc, null, 2) + '\n', 'utf8');
  console.log('\n已写出 材料总表.json');
} else {
  console.log('\n（未写盘，加 --write 落盘）');
}