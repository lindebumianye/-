// v0.5.47（修订版）：材料命名清理 + 酒类提档 + 原著向补料
// 关键修正：只改「键名/精确值/文本里的旧名」，绝不把旧条目写到承接目标上（避免覆盖 醉仙酿 / 白骨精华）
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');

const RENAME = {
  '七种香料': '七味香粉',
  '九种百兽王眼珠': '九目兽王珠',
  '血瑰类材料': '血瑰',
  '黑鬃类材料': '黑鬃',
  '音道蛊材（三转）': '音魄砂（三转）',
  '音道蛊材（四转）': '音魄砂（四转）',
  '音道蛊材': '音魄砂',
  '酸甜苦辣四味美酒（二转）': '酸甜苦辣四味美酒（三转）'
};
const REDIRECT = { '白骨山传承材料': '白骨精华', '花酒传承': '醉仙酿', '花酿酒方': '陈年佳酿' };
const DROP = ['赌石', '白银赌石', '紫晶赌石', '黄金赌石', '赤铁赌石'];
const DEL_KEYS = Object.keys(REDIRECT).concat(DROP);

// 文本替换：长名优先，避免「音道蛊材」先吃掉「音道蛊材（三转）」
const TXT = [];
Object.keys(RENAME).sort((a, b) => b.length - a.length).forEach(k => TXT.push([k, RENAME[k]]));
TXT.push(['花酒传承', '醉仙酿'], ['花酿酒方', '陈年佳酿'], ['白骨山传承材料', '白骨精华']);

const txt = s => { let v = s; TXT.forEach(([a, b]) => { v = v.split(a).join(b); }); return v; };
const isDropName = v => DROP.includes(v);

function scrub(o, st) {
  if (typeof o === 'string') {
    if (RENAME[o]) { st.ren++; return RENAME[o]; }
    if (REDIRECT[o]) { st.red++; return REDIRECT[o]; }
    const t = txt(o);
    if (t !== o) st.txt++;
    return t;
  }
  if (Array.isArray(o)) {
    const out = [];
    o.forEach(x => {
      if (typeof x === 'string') {
        if (isDropName(x)) { st.drop++; return; }
        out.push(scrub(x, st));
      } else if (x && typeof x === 'object') {
        const nm = x.名称 || x.材料名 || x.材料 || x.m;
        if (typeof nm === 'string' && isDropName(nm)) { st.dropObj++; return; }
        out.push(scrub(x, st));
      } else out.push(x);
    });
    return out;
  }
  if (o && typeof o === 'object') {
    const out = {};
    Object.keys(o).forEach(k => {
      if (DEL_KEYS.includes(k)) { st.delKey++; return; }
      if (isDropName(k)) { st.delKey++; return; }
      let nk = RENAME[k] || k;
      if (nk !== k) { st.renKey++; if (out[nk] !== undefined) { st.renKey--; return; } }
      out[nk] = scrub(o[k], st);
    });
    return out;
  }
  return o;
}

const FILES = ['材料总表.json', '材料图鉴.json', '2r数据.json', '历练点怪物表.json',
  'server/自创蛊_运行时.json', '合炼配方表.json', '材料获取方式.json', '新增材料掉落明细.json', '材料挂点表.json'];
const zero = () => ({ ren: 0, red: 0, txt: 0, drop: 0, dropObj: 0, renKey: 0, delKey: 0 });

FILES.forEach(f => {
  let o; try { o = rd(f); } catch (e) { return; }
  const st = zero();
  const n = scrub(o, st);
  wr(f, n);
  console.log(f + ' → 改名键 ' + st.renKey + ' / 改名值 ' + st.ren + ' / 文本 ' + st.txt + ' / 承接 ' + st.red + ' / 删键 ' + st.delKey + ' / 删列表项 ' + (st.drop + st.dropObj));
});

/* 组合串收尾：HL081 / HL120 的「醉仙酿＋千年松脂＋花酒传承」直接去掉尾项 */
['合炼配方表.json', 'server/自创蛊_运行时.json'].forEach(f => {
  const o = rd(f); let hit = 0;
  const walk = (x) => {
    if (typeof x === 'string') return;
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === 'object') {
      Object.keys(x).forEach(k => {
        if (typeof x[k] === 'string' && x[k].includes('＋醉仙酿') && x[k].includes('醉仙酿[新增]＋千年松脂＋醉仙酿')) {
          x[k] = x[k].replace('＋醉仙酿', ''); hit++;
        }
        walk(x[k]);
      });
    }
  };
  walk(o); wr(f, o); console.log(f + ' 组合串清理 ' + hit + ' 处');
});

/* ============ 提档 + 补料 + 统计 ============ */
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
  m.转数 = t; m.T = t; m.E = E; m.主元素 = Object.keys(E)[0]; m.主元素值 = E[m.主元素];
  m.转数依据 = note;
  const price = priceOf(t, m.品相 || '凡');
  m.商铺 = { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' };
  const buy = t <= 3 ? '三寨商铺常驻（' + price + ' 元石）／城内材料铺常驻' : '城内材料铺常驻（' + price + ' 元石）／行商随机刷新';
  const drop = (m.获取文案 || '').includes('掉落：') ? (m.获取文案.split('掉落：')[1] || '').split('；购买：')[0] : '';
  m.获取文案 = '【' + CN[t] + '转·' + (m.品相 || '凡') + '】' + (drop ? '掉落：' + drop + '；' : '') + '购买：' + buy;
  m.旧来源文案 = m.获取文案;
  console.log('提档 ' + name + '：' + old + '→' + t + ' 转，E=' + JSON.stringify(E) + '，买价 ' + price);
}
retier('三皇五帝酒', 3, { '通用': 9 }, '人工定档：三皇五帝酒是宴饮珍酿，不该与一转浊酒同档 → 三转');
retier('酸甜苦辣四味美酒', 2, { '食': 7 }, '人工定档：四味美酒要四种酒基勾兑 → 二转');
retier('酸甜苦辣四味美酒（三转）', 3, { '食': 9, '通用': 1 }, '随基础档上移：四味美酒的三转档');

const ADD = [
  { 名称: '熊胆', 转数: 1, 分类: '兽材 / 血肉', 主元素: '血', E: { '血': 5 }, F: 4, M: 3, R: 2, S: 2, 依据: '原著向：熊力蛊一类力道蛊的常规主料' },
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
    可作材料: true, 仙材: false, 来源: [], 来源状态: '商铺在售', 转数依据: a.依据,
    商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' },
    旧来源文案: '', 获取文案: '【' + CN[a.转数] + '转·凡】购买：' + buy
  };
  added++;
});
console.log('原著向补料：新增 ' + added + ' 条');

const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; byS[m.来源状态] = (byS[m.来源状态] || 0) + 1; });
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
doc.版本 = 'v0.5.47';
doc.说明 = '材料唯一真源：转数 1~5、品相 凡/精/珍、多档同源材料（同名+（X转））、全材料写明掉落点与购买点（v0.5.47 清理非材料命名）';
doc.口径 = Object.assign({}, doc.口径, {
  命名: '只收正经材料名：赌石一类的赌石摊道具、秘境名、传承点条目一律不占材料位；「XX类材料」「XX蛊材」改成具体物名；原著有的材料按原著定名定档，原著没有的按需自拟'
});
wr('材料总表.json', doc);
console.log('材料总表：' + Object.keys(M).length + ' 条，转分布 ' + JSON.stringify(byT) + '，品相 ' + JSON.stringify(byR));

/* ============ 自检 ============ */
const BAD = Object.keys(RENAME).concat(Object.keys(REDIRECT)).concat(DROP);
let bad = 0;
FILES.forEach(f => {
  const s = fs.readFileSync(W + f, 'utf8');
  BAD.forEach(k => { const n = s.split(k).length - 1; if (n) { console.log('⚠ 残留 ' + f + ' ← ' + k + ' ×' + n); bad += n; } });
});
console.log(bad ? ('残留合计 ' + bad) : '残留自检：清零');
const rt = rd('server/自创蛊_运行时.json');
console.log('运行时：材料 ' + Object.keys(rt.材料).length + ' / 配方 ' + Object.keys(rt.配方).length);
['醉仙酿', '白骨精华', '陈年佳酿', '七味香粉', '音魄砂', '血瑰', '黑鬃', '九目兽王珠'].forEach(n => console.log('  存在 ' + n + '：' + (!!rt.材料[n]) + '（T' + (rt.材料[n] ? rt.材料[n].T : '-') + '）'));