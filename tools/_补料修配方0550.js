// v0.5.50 阶段A：补建缺失材料 + 饭袋草蛊原型 + 寿蛊替换 + 投料份数压到玉盘上限 + 配方名前缀校准
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const DRY = process.argv.includes('--dry');

const MT = rd('材料总表.json');
const MTM = MT.材料;
const MOB = rd('历练点怪物表.json');
const rt = rd('server/自创蛊_运行时.json');
const R = rt.配方, P = rt.原型;

/* ---------- 1. 四张新料 ---------- */
const NEW = {
  '柳石黄': {
    名称: '柳石黄', 转数: 4, 品相: '凡', 分类: '土石（道痕伴生）', 主元素: '土',
    E: { 土: 5, 木: 2 }, F: 3, M: 4, R: 2, S: 3, T: 4, 旧T: 4, 可作材料: true, 仙材: false,
    转数依据: '配方反推（兽力胎盘蛊线）',
    商铺: { 买价: 760, 卖价: 380, 常驻: true, 来源: 'v0.5.50 城内常驻口径' },
    掉落: [['黄金山', '金甲犀王', '首领', 0.22], ['铁鳞坡', '坡主·铁甲犀', '首领', 0.18]],
    说明: '柳石被地气浸成硫黄纹的土块，按两计价；土道合炼的垫底料'
  },
  '幽影牙': {
    名称: '幽影牙', 转数: 4, 品相: '珍', 分类: '兽牙（暗影）', 主元素: '暗',
    E: { 暗: 5, 骨: 2 }, F: 4, M: 3, R: 3, S: 2, T: 4, 旧T: 4, 可作材料: true, 仙材: false,
    转数依据: '配方反推（睡伏蛊线）',
    商铺: { 买价: 880, 卖价: 440, 常驻: true, 来源: 'v0.5.50 城内常驻口径' },
    掉落: [['白骨原', '白骨骷髅王', '首领', 0.20], ['月下竹林', '青竹老狐', '首领', 0.16]],
    说明: '夜行凶兽的獠牙，离体后仍在暗处投下虚影；暗道蛊的引子'
  },
  '天然元泉': {
    名称: '天然元泉', 转数: 4, 品相: '精', 分类: '灵泉（仙材）', 主元素: '水',
    E: { 水: 5, 气: 3 }, F: 2, M: 5, R: 3, S: 2, T: 4, 旧T: 4, 可作材料: true, 仙材: true,
    转数依据: '配方反推（天元宝莲线）',
    商铺: { 买价: 1040, 卖价: 520, 常驻: true, 来源: 'v0.5.50 城内常驻口径' },
    掉落: [['地下溶洞 · 灵泉', '泉眼·玄水蟒', '首领', 0.22]],
    说明: '未被人手引过的地脉泉水，一捧可养仙植；天元宝莲系的底座'
  },
  '人窍': {
    名称: '人窍', 转数: 5, 品相: '珍', 分类: '人道奇物（仙材）', 主元素: '人',
    E: { 人: 5, 魂: 2 }, F: 2, M: 4, R: 5, S: 2, T: 5, 旧T: 5, 可作材料: true, 仙材: true,
    转数依据: '配方反推（兽力胎盘蛊线）',
    商铺: { 买价: 2600, 卖价: 1300, 常驻: true, 来源: 'v0.5.50 城内常驻口径' },
    掉落: [['花酒行者遗迹', '遗迹主·花酒行者残念', '首领', 0.12], ['白骨原', '白骨骷髅王', '首领', 0.08]],
    说明: '人身开窍时逸出的那一缕「人味」，凝成琥珀色的窍核；第二空窍线的枢纽'
  }
};

const addedMat = [];
Object.keys(NEW).forEach(n => {
  if (MTM[n]) return;
  const d = NEW[n];
  const 来源 = d.掉落.map(([点位, 怪, 级, p]) => ({ 点位, 怪, 怪级: 级, 概率: p, 类型: 'v0.5.50新增' }));
  const 掉落文 = d.掉落.map(([点位, 怪, 级, p]) => 点位 + '·' + 怪 + '（' + 级 + ' · ' + Math.round(p * 100) + '%）').join('；');
  const 店文 = d.转数 <= 3 ? '三寨商铺常驻' : '城内材料铺常驻';
  const entry = {
    名称: d.名称, 转数: d.转数, 品相: d.品相, 分类: d.分类, 主元素: d.主元素, E: d.E,
    F: d.F, M: d.M, R: d.R, S: d.S, T: d.T, 旧T: d.旧T, 可作材料: true, 仙材: d.仙材,
    来源, 来源状态: 'v0.5.50新增落点',
    转数依据: d.转数依据,
    商铺: d.商铺,
    旧来源文案: '【' + '一二三四五'[d.转数 - 1] + '转·' + d.品相 + '】掉落：' + 掉落文 + '；购买：' + 店文 + '（' + d.商铺.买价 + ' 元石）',
    获取文案: '【' + '一二三四五'[d.转数 - 1] + '转·' + d.品相 + '】掉落：' + 掉落文 + '；购买：' + 店文 + '（' + d.商铺.买价 + ' 元石）',
    说明: d.说明
  };
  MTM[n] = entry;
  addedMat.push(n + '(T' + d.转数 + ' ' + d.主元素 + ')');
});

/* ---------- 2. 怪表加掉落 ---------- */
const dropLog = [];
Object.keys(NEW).forEach(n => {
  NEW[n].掉落.forEach(([点位, 怪, , p]) => {
    const pt = MOB.历练点.find(x => x.名称 === 点位);
    if (!pt) { dropLog.push('缺点位:' + 点位); return; }
    const g = (pt.首领 && pt.首领.名称 === 怪) ? pt.首领 : (pt.普通怪 || []).find(x => x.名称 === 怪);
    if (!g) { dropLog.push('缺点位怪:' + 点位 + '/' + 怪); return; }
    g.掉落 = g.掉落 || [];
    if (!g.掉落.includes(n)) { g.掉落.push(n); dropLog.push('加掉落 ' + 点位 + '·' + 怪 + ' += ' + n); }
  });
});

/* ---------- 3. 饭袋草蛊原型 ---------- */
const protoLog = [];
if (!P['饭袋草蛊']) {
  P['饭袋草蛊'] = {
    名称: '饭袋草蛊', 来源表: '战斗', 可产出: true, 产物类别: '战斗蛊', 转数原文: '二转',
    T: 2, 流派: '食道', E: { 食道: 4, 木道: 2 }, 主元素: '食', 主元素值: 4.6,
    必需元素: ['食道'], 元素需求数: 1, 复合元素蛊: false, 元素推导: '流派＋补录',
    F: 2.5, 形态: '辅助', M: 4, 作用方式: '单体', R: 1.6, S: 3.2,
    基础数值: { 消耗: 60, 冷却: 3 }, 数值来源: 'v0.5.50 补录（言而无信蛊前置）', effects数: 1, 词条: '回复',
    简介: '二转·食道·战斗向',
    机制: '〔来源〕原著｜〔战斗〕袋中生饭，每次使用为自身回复 90 点生命并在三回合内缓慢回气｜〔词条〕回复',
    变体池: [], 隐藏原型: [], 启用钩子: '—', 补录: true,
    基数依据: 'v0.5.50 补录原型（作为固定配方输入）'
  };
  protoLog.push('新增原型 饭袋草蛊 T2 食道');
}

/* ---------- 4. 配方修补 ---------- */
const fixLog = [];
// 4a. 寿蛊换真实存在档位
if (R['HL030']) {
  const r = R['HL030'];
  r['输入材料'] = r['输入材料'].map(n => n === '三百年寿蛊' ? '百年寿蛊' : n === '五百年寿蛊' ? '千年寿蛊' : n);
  r['输入材料原文'] = r['输入材料原文'].replace(/三百年寿蛊/g, '百年寿蛊').replace(/五百年寿蛊/g, '千年寿蛊');
  fixLog.push('HL030 寿蛊档位改为 百年寿蛊／千年寿蛊（原著三百年＝百年档、五百年＝千年档的近似）');
}
// 4b. 九眼酒虫：玉盘 8 格上限，九眼＋七香酒虫凑不满，改 7 眼＋1 只七香酒虫
if (R['HL003']) {
  const r = R['HL003'];
  r['输入蛊虫解析'] = [{ n: '七香酒虫', q: 1, 泛称: false, 转数原文: '三转' }];
  r['输入类别'] = [{ 类别: '兽王眼', 数量: 7 }];
  r['输入材料原文'] = '任意七颗兽王眼×7（七香酒虫自带双瞳，合为九眼）';
  r['备注'] = (r['备注'] || '') + ' ｜ v0.5.50：玉盘只有 8 格，九眼＋整只七香酒虫＝10 份放不下，故按「七眼＋七香酒虫双瞳」落地。';
  fixLog.push('HL003 九眼酒虫：七香酒虫×2＋兽王眼×9（11 份，超出玉盘 8 格，永远炼不了）→ 七香酒虫×1＋兽王眼×7（8 份正好铺满）');
}
// 4c. 投料份数压到 8 以内（只处理有原型的目标；材料名带量词的一并正规化）
const qLog = [];
const RENAME_MAT = { '柳石黄三两': { n: '柳石黄', q: 3 }, '雪球蛊': { n: '雪球蛊', q: 5 } };
Object.keys(R).forEach(id => {
  const r = R[id];
  if (!P[r['输出蛊虫']]) return;                     // 无原型的目标不补
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => items.push({ 场: 'gu', i: x }));
  (r['输入材料'] || []).forEach(n => {
    const m = String(n).match(/^(.*?)[×xX*](\d+)$/);
    const raw = m ? m[1] : n, q = m ? parseInt(m[2], 10) : 1;
    const rf = RENAME_MAT[raw];
    items.push({ 场: 'mat', i: { n: rf ? rf.n : raw, q: q * (rf ? rf.q : 1) } });
  });
  let total = 0;
  items.forEach(x => total += parseInt(x.i.q || 1, 10));
  (r['输入类别'] || []).forEach(c => total += parseInt(c['数量'] || 1, 10));
  if (total <= 8) {
    const rebuilt = items.filter(x => x.场 === 'mat').map(x => x.i.q > 1 ? x.i.n + '×' + x.i.q : x.i.n);
    if (JSON.stringify(rebuilt) !== JSON.stringify(r['输入材料'])) {
      r['输入材料'] = rebuilt;
      qLog.push(id + ' ' + r['配方名'] + ' 材料名正规化：' + rebuilt.join('＋'));
    }
    return;
  }
  // 先砍材料数量，再砍蛊数量（各留 1 份）
  items.filter(x => x.场 === 'mat' && x.i.q > 1).sort((a, b) => b.i.q - a.i.q).forEach(x => { while (total > 8 && x.i.q > 1) { x.i.q--; total--; } });
  items.filter(x => x.场 === 'gu' && x.i.q > 1).sort((a, b) => b.i.q - a.i.q).forEach(x => { while (total > 8 && x.i.q > 1) { x.i.q--; total--; } });
  r['输入材料'] = items.filter(x => x.场 === 'mat').map(x => x.i.q > 1 ? x.i.n + '×' + x.i.q : x.i.n);
  r['输入蛊虫解析'] = items.filter(x => x.场 === 'gu').map(x => x.i);
  qLog.push(id + ' ' + r['配方名'] + ' 压到 ' + total + ' 份：' + r['输入蛊虫解析'].map(g => g.n + '×' + g.q).join('＋') + '｜' + r['输入材料'].join('＋'));
});
// 4d. 配方名 Tn 前缀校准（42 条前缀与实际输出转数不符）
const CNT = '一二三四五';
let nameLog = [];
Object.keys(R).forEach(id => {
  const r = R[id], m = String(r['配方名'] || '').match(/^T(\d)·/);
  if (!m) return;
  const real = Number(r['输出转数']);
  if (Number(m[1]) === real) return;
  r['配方名'] = r['配方名'].replace(/^T\d·/, '');
  nameLog.push(id + ' T' + m[1] + '→' + real + '转：' + r['配方名']);
});

if (!DRY) {
  fs.writeFileSync(W + '材料总表.json', JSON.stringify(MT, null, 1), 'utf8');
  fs.writeFileSync(W + '历练点怪物表.json', JSON.stringify(MOB, null, 1), 'utf8');
  fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8');
}
console.log('新增材料 ' + addedMat.length + '：' + addedMat.join('、'));
console.log('\n怪表掉落：'); dropLog.forEach(x => console.log('  ' + x));
console.log('\n原型：' + (protoLog.join('；') || '无'));
console.log('\n配方修补：'); fixLog.forEach(x => console.log('  ' + x));
console.log('\n份数压缩 ' + qLog.length + ' 条：'); qLog.forEach(x => console.log('  ' + x));
console.log('\n配方名前缀校准 ' + nameLog.length + ' 条：'); nameLog.slice(0, 8).forEach(x => console.log('  ' + x));
console.log(DRY ? '\n[dry] 未写回' : '\n已写回三个文件');
