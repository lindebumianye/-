// v0.5.43：材料多档 + 全材料获取途径重写
// 1) 月兰花瓣 / 玉石 定为一转
// 2) 常见自然材料派生 1~3 转多档（同名 +（二转）/（三转），转数越高基数越高）
// 3) 每条材料都写清「哪里掉、哪里买」，不再出现未知 / 占位
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const FILE = path.join(ROOT, '材料总表.json');
const doc = JSON.parse(fs.readFileSync(FILE, 'utf8').replace(/^\uFEFF/, ''));
const M = doc.材料;

// ---- 定价：按转数，品相加权 ----
const TIER_PRICE = { 1: 12, 2: 45, 3: 180, 4: 700, 5: 2600 };
const RANK_MUL = { '凡': 1, '精': 1.6, '珍': 2.6 };
function priceOf(turn, rank) {
  const base = TIER_PRICE[Math.min(5, Math.max(1, Number(turn) || 1))] || 12;
  return Math.round(base * (RANK_MUL[rank] || 1));
}

// ---- 需要派生多档的材料（基础档 = 一转）----
const FAMILIES = [
  ['月兰花瓣', 3], ['玉石', 3], ['花瓣', 3], ['九叶生机草', 3], ['星屑草', 3], ['金簪草', 3],
  ['知心草', 3], ['鬼脸葵', 2], ['木兰', 2], ['仙人掌', 2], ['斑斓霸王花', 2], ['冰心', 3],
  ['地气', 2], ['山气', 2], ['水气', 3], ['泥气', 2], ['天气', 2],
  ['铜汁', 2], ['镔铁', 3], ['青铜', 3], ['黄金', 3], ['金矿', 2],
  ['黄泥', 2], ['黑泥', 2], ['湿泥', 2], ['阴土', 3], ['青冥土', 3], ['玉须土', 2],
  ['兽骨', 2], ['兽皮', 3], ['兽肉', 2], ['蛇骨', 2], ['蟒皮', 3], ['蛇鳞', 3],
  ['虫壳', 2], ['蛛丝', 3], ['翎羽', 3], ['狼皮', 2], ['犬牙', 2], ['兔肉', 2]
];

// 数字后缀：二转 / 三转 / 四转 / 五转
const CN = ['', '一', '二', '三', '四', '五'];
const SUF = t => '（' + CN[t] + '转）';

// 基数随档位抬升：主元素 3+2t，副元素 2+t，六维同步
function scaleStats(base, t) {
  const E0 = Object.assign({}, base.E || {});
  const keys = Object.keys(E0);
  const main = base.主元素 && E0[base.主元素] != null ? base.主元素 : keys[0];
  const E = {};
  keys.forEach(k => { E[k] = (k === main) ? (3 + 2 * t) : (2 + t); });
  if (!keys.length) E[main || '通用'] = 3 + 2 * t;
  return {
    E,
    F: Math.max(1, (Number(base.F) || 2) + (t - 1)),
    M: Math.max(1, (Number(base.M) || 2) + (t - 1)),
    R: Math.max(0, (Number(base.R) || 1) + (t - 1)),
    S: Math.min(3, Math.max(0, (Number(base.S) || 0) + Math.floor((t - 1) / 2)))
  };
}

const added = [], fixed = [];
// ---- 1) 定档：月兰花瓣 / 玉石 一转 ----
['月兰花瓣', '玉石'].forEach(n => {
  const m = M[n];
  if (!m) return console.log('✗ 缺条目', n);
  const before = m.转数;
  m.转数 = 1; m.T = 1;
  m.转数依据 = '人工定档：' + n + ' 为一转基础材料';
  fixed.push(n + ' ' + before + '→1');
});

// ---- 2) 派生多档 ----
for (const [name, top] of FAMILIES) {
  const base = M[name];
  if (!base) { console.log('· 跳过（无基础条目）：' + name); continue; }
  base.转数 = 1; base.T = 1; base.档位 = [1].concat(Array.from({ length: top - 1 }, (_, i) => i + 2));
  base.档位说明 = '同源材料可有一~' + CN[top] + '转，转数越高基数越高';
  base.主元素 = base.主元素 || Object.keys(base.E || {})[0] || '通用';
  for (let t = 2; t <= top; t++) {
    const nm = name + SUF(t);
    // v0.5.44：多档变体只保留主元素 + 少量通用，副元素不再跟着升档，
    // 否则「无关元素污染度」会被副元素顶过 0.30 闸门，复合蛊反而更炼不出
    const mainE = base.主元素 || Object.keys(base.E || {})[0] || '通用';
    const st = scaleStats(base, t);
    st.E = {}; st.E[mainE] = 3 + 2 * t; st.E['通用'] = 1;
    const price = priceOf(t, base.品相);
    M[nm] = {
      名称: nm, 转数: t, 品相: base.品相, 分类: base.分类, 主元素: base.主元素,
      E: st.E, F: st.F, M: st.M, R: st.R, S: st.S, T: t, 旧T: t,
      可作材料: true, 仙材: false, 来源: [], 来源状态: '商铺在售',
      转数依据: '多档同源：' + name + ' 的 ' + CN[t] + '转档（基数按档位抬升）',
      档位: [t], 同源基础: name,
      商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' },
      旧来源文案: ''
    };
    added.push(nm);
  }
}

// ---- 3) 全材料获取途径重写 + 商铺常驻 ----
function dropText(m) {
  const src = (m.来源 || []).filter(s => s && s.点位);
  // 同一点位若已有具名怪，丢掉「普通」这种泛称，避免「月兰花海·月兰蝶；月兰花海（普通）」重复
  const named = {};
  src.forEach(s => { if (s.怪 && s.怪 !== '普通') named[s.点位] = 1; });
  const seen = {}, out = [];
  for (const s of src) {
    if (!s.怪 || s.怪 === '普通') { if (named[s.点位]) continue; }
    const g = s.怪 && s.怪 !== '普通' ? s.怪 : '';
    const key = s.点位 + '|' + g + '|' + (s.怪级 || '');
    if (seen[key]) continue;
    seen[key] = 1;
    const lvl = s.怪级 ? s.怪级 : '';
    const pct = s.概率 ? Math.round(s.概率 * 100) + '%' : '';
    out.push(s.点位 + (g ? '·' + g : '') + ((lvl || pct) ? '（' + [lvl, pct].filter(Boolean).join(' · ') + '）' : ''));
    if (out.length >= 3) break;
  }
  return out.length ? out.join('；') + (out.length >= 3 ? '；等 ' + src.length + ' 处' : '') : '';
}

let shopAll = 0, noShopAfter = 0;
Object.keys(M).forEach(k => {
  const m = M[k];
  const t = Number(m.转数) || 1;
  const price = priceOf(t, m.品相);
  m.商铺 = { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' };
  shopAll++;
  const drop = dropText(m);
  const buy = t <= 3
    ? '三寨商铺常驻（' + price + ' 元石）／城内材料铺常驻'
    : '城内材料铺常驻（' + price + ' 元石）／行商随机刷新';
  const parts = [];
  if (drop) parts.push('掉落：' + drop);
  parts.push('购买：' + buy);
  m.获取文案 = '【' + CN[t] + '转·' + (m.品相 || '凡') + '】' + parts.join('；');
  m.旧来源文案 = m.获取文案;
  m.来源状态 = drop ? '已落点' : '商铺在售';
});

// ---- 4) 统计 ----
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => {
  byT[m.转数] = (byT[m.转数] || 0) + 1;
  byR[m.品相] = (byR[m.品相] || 0) + 1;
  byS[m.来源状态] = (byS[m.来源状态] || 0) + 1;
});
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
doc.说明 = '材料唯一真源：转数 1~5、品相 凡/精/珍、多档同源材料（同名+（X转））、全材料写明掉落点与购买点（v0.5.43）';
doc.口径 = Object.assign({}, doc.口径, {
  多档: '同一种自然材料可有多个转数档，命名「名称（二转）」，转数越高 E/F/M/R/S/T 基数越高',
  商铺: '寨内商铺常驻全部≤3转材料；城内材料铺常驻1~5转；4~5转另可由行商随机刷出',
  获取: '获取文案 = 掉落点（点位·怪·阶·概率）+ 购买点（三寨/城内/行商）'
});
doc.版本 = 'v0.5.43';

fs.writeFileSync(FILE, JSON.stringify(doc, null, 2), 'utf8');
console.log('定档：' + fixed.join(' / '));
console.log('新增多档：' + added.length + ' 条');
console.log('总条数：' + Object.keys(M).length + '，商铺常驻 ' + shopAll + '，无商铺 ' + noShopAfter);
console.log('转分布：' + JSON.stringify(byT));
console.log('来源状态：' + JSON.stringify(byS));