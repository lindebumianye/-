// v0.5.48：每个首领一只「兽王眼」材料；九眼酒虫改为「任意九颗兽王眼」
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');

/* 点位 → 兽王眼名（按首领本体取名，不是按点位名） */
const EYE = {
  '东坡蜂箱': '蜂王眼',
  '野松林': '赤须松王眼',
  '狗熊岭': '铁牙犬王眼',
  '白骨原': '白骨骷髅王眼',
  '黄金山': '金甲犀王眼',
  '月兰花海（月兰坡）': '月兰蝶后眼',
  '地下溶洞 · 灵泉': '玄水蟒王眼',
  '大瀑布': '银背猿王眼',
  '深潭 · 黄贝': '老蚌精眼',
  '山脚草甸': '金豪鹿王眼',
  '月下竹林': '青竹狐王眼',
  '狮子岭': '金鬃狮王眼',
  '黑棘林': '黑棘猪王眼',
  '猴群石林': '碎石猿王眼',
  '刺猬岭': '铁球刺王眼',
  '豺狼领地': '银月狼王眼',
  '花酒行者遗迹': '花酒行者眼',
  '月兰花田': '蓝翼蝶母眼',
  '溪湾分支': '玄螺王眼',
  '山溪瀑布': '水蜗王眼',
  '赤炎坡': '炎犀王眼',
  '毒虫崖': '百足王眼',
  '寒潭': '寒螭王眼',
  '铁鳞坡': '铁甲犀王眼',
  '轰雷山·禁地': '雷冠兽王眼'
};

const g = rd('野怪分级.json');
const pts = g.点位;
const doc = rd('材料总表.json');
const M = doc.材料;
const CN = ['', '一', '二', '三', '四', '五'];
const TIER_PRICE = { 1: 12, 2: 45, 3: 180, 4: 700, 5: 2600 };
const priceOf = t => TIER_PRICE[t] || 12;

let made = 0, kept = 0, drift = 0;
Object.keys(pts).forEach(p => {
  const pt = pts[p], boss = pt.首领, T = Number(pt.转数) || 1;
  const eye = EYE[p];
  if (!eye) { console.log('✗ 没配名字：' + p); return; }
  if (M[eye]) { kept++; console.log('· 已存在 ' + eye + '（T' + M[eye].转数 + '，点位' + T + '转）'); if (M[eye].转数 !== T) drift++; return; }
  const ev = 3 + 2 * T;
  const price = priceOf(T);
  const buy = T <= 3 ? '三寨商铺常驻（' + price + ' 元石）／城内材料铺常驻' : '城内材料铺常驻（' + price + ' 元石）／行商随机刷新';
  M[eye] = {
    名称: eye, 转数: T, 品相: '精', 分类: '兽材 / 首领',
    主元素: '通用', E: { '通用': ev }, F: 4 + T, M: 3 + T, R: 3 + T, S: 2 + Math.min(3, T),
    T: T, 旧T: T, 可作材料: true, 仙材: false,
    兽王眼: true, 首领: boss, 点位: p,
    来源: [{ 点位: p, 怪: boss, 怪级: '首领', 概率: 0.35 }],
    来源状态: '已落点',
    转数依据: '首领级专属掉落：兽王眼的档位跟首领转数一致（' + CN[T] + '转首领 → ' + CN[T] + '转材料）',
    商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.43 常驻口径' },
    旧来源文案: '',
    获取文案: '【' + CN[T] + '转·精】掉落：' + p + '·' + boss + '（首领 · 35%）；购买：' + buy
  };
  made++;
});
console.log('兽王眼：新建 ' + made + ' 条 / 已有 ' + kept + ' 条' + (drift ? ('，转数不一致 ' + drift) : ''));

/* 旧的两只「王眼」也纳入兽王眼口径 */
['狼王眼', '百兽王眼珠'].forEach(n => {
  if (M[n]) { M[n].兽王眼 = true; console.log('· 纳入兽王眼：' + n + '（T' + M[n].转数 + '）'); }
});

/* 删掉被替代的 九目兽王珠 */
const gone = ['九目兽王珠'];
gone.forEach(n => { if (M[n]) { delete M[n]; console.log('· 删除 ' + n); } });

/* 重新统计 */
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; byS[m.来源状态] = (byS[m.来源状态] || 0) + 1; });
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
doc.版本 = 'v0.5.48';
doc.口径 = Object.assign({}, doc.口径, {
  兽王眼: '每个首领一只「XX眼」，转数=该首领所在点位的转数；可用于九眼酒虫（任意九颗兽王眼）'
});
wr('材料总表.json', doc);
console.log('材料总表 ' + Object.keys(M).length + ' 条，转分布 ' + JSON.stringify(byT));

/* 掉落：往对应点位的首领掉落里加眼珠 */
const ex = rd('历练点怪物表.json');
let dropAdd = 0;
ex.历练点.forEach(p => {
  const eye = EYE[p.名称];
  if (!eye || !p.首领) return;
  p.首领.掉落 = p.首领.掉落 || [];
  if (!p.首领.掉落.includes(eye)) { p.首领.掉落.push(eye); dropAdd++; }
});
wr('历练点怪物表.json', ex);
console.log('首领掉落补眼珠：' + dropAdd + ' 处');

/* 固定配方 HL003：改为类别投料 */
['合炼配方表.json', 'server/自创蛊_运行时.json'].forEach(f => {
  const o = rd(f);
  const R = o.配方 || {};
  const r = R.HL003;
  if (!r) return console.log('· ' + f + ' 无 HL003');
  r.输入材料 = [];
  r.输入材料原文 = '任意九颗兽王眼（每个首领各出一只，可混搭）';
  r.输入类别 = [{ 类别: '兽王眼', 数量: 9 }];
  r.备注 = 'v0.5.48：九目兽王珠已删除，改为任意九颗兽王眼；兽王眼来自各首领掉落，转数随首领';
  wr(f, o);
  console.log('· ' + f + ' HL003 已改为类别投料');
});