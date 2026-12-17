// v0.5.47：材料命名清理（删赌石/传承类、改「类材料/蛊材」名、酒类提档）+ 原著向补料
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');

/* ============ 1) 变更表 ============ */
const RENAME = {
  '七种香料': '七味香粉',
  '九种百兽王眼珠': '九目兽王珠',
  '血瑰类材料': '血瑰',
  '黑鬃类材料': '黑鬃',
  '音道蛊材': '音魄砂',
  '音道蛊材（三转）': '音魄砂（三转）',
  '音道蛊材（四转）': '音魄砂（四转）',
  '酸甜苦辣四味美酒（二转）': '酸甜苦辣四味美酒（三转）'
};
// 删除 + 有承接目标（掉落/配方里的引用改成这个）
const REDIRECT = {
  '白骨山传承材料': '白骨精华',
  '花酒传承': '醉仙酿',
  '花酿酒方': '陈年佳酿'
};
// 删除且无承接（纯杂项：赌石是赌石摊的道具，不该占材料位）
const DROP = ['赌石', '白银赌石', '紫晶赌石', '黄金赌石', '赤铁赌石'];
const DEL_ALL = Object.keys(REDIRECT).concat(DROP);
const ALL_KEY = {};

function scrub(o, stats, path) {
  if (Array.isArray(o)) {
    const out = [];
    o.forEach(x => {
      if (typeof x === 'string') {
        let v = x;
        if (RENAME[v]) { v = RENAME[v]; stats.ren++; }
        else if (REDIRECT[v]) { v = REDIRECT[v]; stats.red++; }
        else if (DROP.includes(v)) { stats.drop++; return; }
        out.push(v);
      } else if (x && typeof x === 'object') {
        const nm = x.名称 || x.name;
        if (typeof nm === 'string' && (DROP.includes(nm))) { stats.dropObj++; return; }
        out.push(scrub(x, stats, path));
      } else out.push(x);
    });
    return out;
  }
  if (o && typeof o === 'object') {
    const out = {};
    Object.keys(o).forEach(k => {
      let nk = k;
      if (RENAME[k]) { nk = RENAME[k]; stats.renKey++; }
      else if (REDIRECT[k]) { nk = REDIRECT[k]; stats.redKey++; }
      else if (DROP.includes(k)) { stats.dropKey++; return; }
      out[nk] = scrub(o[k], stats, path + '.' + nk);
    });
    return out;
  }
  return o;
}

/* ============ 2) 逐文件清理 ============ */
const FILES = ['材料总表.json', '材料图鉴.json', '2r数据.json', '历练点怪物表.json',
  'server/自创蛊_运行时.json', '合炼配方表.json', '材料获取方式.json', '新增材料掉落明细.json', '材料挂点表.json'];
const before = {};
FILES.forEach(f => { try { before[f] = JSON.stringify(rd(f)).length; } catch (e) { console.log('· 跳过 ' + f + '：' + e.message); } });

const results = {};
FILES.forEach(f => {
  let o;
  try { o = rd(f); } catch (e) { return; }
  const st = { ren: 0, red: 0, drop: 0, renKey: 0, redKey: 0, dropKey: 0, dropObj: 0 };
  const n = scrub(o, st, f);
  results[f] = st;
  wr(f, n);
  console.log(f + ' → 改名 ' + (st.ren + st.renKey) + ' / 承接 ' + (st.red + st.redKey) + ' / 删除 ' + (st.drop + st.dropKey + st.dropObj));
});

/* ============ 3) 材料总表：提档 + 定价 + 获取文案 ============ */
const doc = rd('材料总表.json');
const M = doc.材料;
const CN = ['', '一', '二', '三', '四', '五'];
const TIER_PRICE = { 1: 12, 2: 45, 3: 180, 4: 700, 5: 2600 };
const RANK_MUL = { '凡': 1, '精': 1.6, '珍': 2.6 };
const priceOf = (t, r) => Math.round((TIER_PRICE[t] || 12) * (RANK_MUL[r] || 1));

function retier(name, t, E, note) {
  const m = M[name];
  if (!m) return console.log('✗ 提档失败，缺条目：' + name);
  const old = m.转数;
  m.转数 = t; m.T = t; m.E = E; m.主元素 = Object.keys(E)[0];
  m.主元素值 = E[m.主元素];
  m.转数依据 = note || ('人工定档：' + name + ' 不应是一转，改为' + CN[t] + '转');
  const price = priceOf(t, m.品相 || '凡');
  m.商铺 = { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' };
  const buy = t <= 3 ? '三寨商铺常驻（' + price + ' 元石）／城内材料铺常驻' : '城内材料铺常驻（' + price + ' 元石）／行商随机刷新';
  const drop = (m.获取文案 || '').includes('掉落：') ? (m.获取文案.split('掉落：')[1] || '').split('；购买：')[0] : '';
  m.获取文案 = '【' + CN[t] + '转·' + (m.品相 || '凡') + '】' + (drop ? '掉落：' + drop + '；' : '') + '购买：' + buy;
  m.旧来源文案 = m.获取文案;
  console.log('提档 ' + name + '：' + old + '→' + t + ' 转，E=' + JSON.stringify(E) + '，买价 ' + price);
}
retier('三皇五帝酒', 3, { '通用': 9 }, '人工定档：三皇五帝酒是宴饮珍酿，不该与一转浊酒同档 → 三转');
retier('酸甜苦辣四味美酒', 2, { '食': 7 }, '人工定档：四味美酒要四种酒基勾兑，二转');
retier('酸甜苦辣四味美酒（三转）', 3, { '食': 9, '通用': 1 }, '随基础档上移：四味美酒的三转档');

/* ============ 4) 原著向补料 ============ */
const ADD = [
  { 名称: '熊胆', 转数: 1, 分类: '兽材 / 血肉', 主元素: '血', E: { '血': 5 }, F: 4, M: 3, R: 2, S: 2, 依据: '原著向：熊力蛊／熊胆类力道蛊的常规主料' },
  { 名称: '狼牙', 转数: 1, 分类: '兽材 / 血肉', 主元素: '骨', E: { '骨': 5 }, F: 4, M: 3, R: 2, S: 1, 依据: '原著向：狼群点位普遍掉落，牙骨类通用料' },
  { 名称: '蟾酥', 转数: 1, 分类: '兽材 / 血肉', 主元素: '毒', E: { '毒': 5 }, F: 3, M: 3, R: 2, S: 3, 依据: '原著向：毒道低阶常用毒腺料' },
  { 名称: '鹿茸', 转数: 1, 分类: '兽材 / 血肉', 主元素: '通用', E: { '通用': 3 }, F: 4, M: 3, R: 2, S: 1, 依据: '原著向：补益类通用料' },
  { 名称: '人参', 转数: 1, 分类: '植物 / 草类', 主元素: '木', E: { '木': 5 }, F: 3, M: 3, R: 2, S: 0, 依据: '原著向：山野采集的补元草药' },
  { 名称: '灵芝', 转数: 2, 分类: '植物 / 草类', 主元素: '木', E: { '木': 7, '通用': 1 }, F: 4, M: 3, R: 2, S: 0, 依据: '原著向：二转起可用的老药' },
  { 名称: '虎骨', 转数: 2, 分类: '兽材 / 血肉', 主元素: '骨', E: { '骨': 7, '通用': 1 }, F: 5, M: 4, R: 3, S: 1, 依据: '原著向：虎类首领掉落，筋骨类二转料' },
  { 名称: '雷击木', 转数: 3, 分类: '植物 / 木类', 主元素: '雷', E: { '雷': 9, '通用': 1 }, F: 5, M: 5, R: 3, S: 2, 依据: '原著向：雷雨天被劈的老木，雷道取材' }
];
let added = 0;
ADD.forEach(a => {
  if (M[a.名称]) { console.log('· 已存在，跳过：' + a.名称); return; }
  const price = priceOf(a.转数, '凡');
  const buy = a.转数 <= 3 ? '三寨商铺常驻（' + price + ' 元石）／城内材料铺常驻' : '城内材料铺常驻（' + price + ' 元石）／行商随机刷新';
  M[a.名称] = {
    名称: a.名称, 转数: a.转数, 品相: '凡', 分类: a.分类, 主元素: a.主元素,
    E: a.E, F: a.F, M: a.M, R: a.R, S: a.S, T: a.转数, 旧T: a.转数,
    可作材料: true, 仙材: false, 来源: [], 来源状态: '商铺在售',
    转数依据: a.依据,
    商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' },
    旧来源文案: '', 获取文案: '【' + CN[a.转数] + '转·凡】购买：' + buy
  };
  added++;
});
console.log('原著向补料：新增 ' + added + ' 条');

/* ============ 5) 统计 ============ */
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => {
  byT[m.转数] = (byT[m.转数] || 0) + 1;
  byR[m.品相] = (byR[m.品相] || 0) + 1;
  byS[m.来源状态] = (byS[m.来源状态] || 0) + 1;
});
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
doc.版本 = 'v0.5.47';
doc.说明 = '材料唯一真源：转数 1~5、品相 凡/精/珍、多档同源材料（同名+（X转））、全材料写明掉落点与购买点（v0.5.47 清理非材料命名）';
doc.口径 = Object.assign({}, doc.口径, {
  命名: '只收正经材料名：赌石（赌石摊道具）、花酒传承（秘境名）、白骨山传承材料（传承点）这类不占材料位；「XX类材料」「XX蛊材」一律改成具体物名'
});
wr('材料总表.json', doc);
console.log('材料总表：' + Object.keys(M).length + ' 条，转分布 ' + JSON.stringify(byT));

/* ============ 6) 残留自检 ============ */
const BAD = Object.keys(RENAME).concat(DEL_ALL);
let bad = 0;
FILES.forEach(f => {
  let s;
  try { s = fs.readFileSync(W + f, 'utf8'); } catch (e) { return; }
  BAD.forEach(k => {
    const n = s.split('"' + k + '"').length - 1;
    if (n) { console.log('⚠ 残留 ' + f + ' ← ' + k + ' ×' + n); bad += n; }
  });
});
console.log(bad ? ('残留合计 ' + bad) : '残留自检：全部清零');