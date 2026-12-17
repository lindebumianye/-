/* runtime/按权威名单收敛.js —— 以 E 盘「按核查后转数重新分类」634 条为唯一权威名单，对游戏蛊表做对账
 *
 * 权威源：E:\蛊真人_按核查后转数重新分类\按核查后转数重新分类\{一..八}转.txt
 *         8 桶合计 634 条 ◆ 块；「锁类：地牢蛊、地网蛊」拆成 2 只 → 635 个蛊名
 *
 * 分类口径（不是一刀切删）：
 *   A0 真删      —— 名单查无，且考据资料本身已判「非蛊／仙蛊误入／残片／参考蛊不入正表」
 *   A1 分档副本  —— 名字形如「X（N转）」「X（N转档）」，裸名 X 在名单里 → 本游戏的多转数设计分档，保留
 *   A2 异名同物  —— 名单写作另一种写法，改名归一，不删
 *   A3 补进名单  —— 名单漏收，但原著/手册/合炼链明确存在 → 补进名单保留
 *
 * 只读：本脚本不改任何游戏数据，只产出 runtime/docs/资料/ 下 4 张 csv + 1 份 md。
 * 用法：node runtime\按权威名单收敛.js
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const E = require(path.join(__dirname, 'engine.js'));

const G = E.GU_SKILLS || {};
const Q = E.GU_EQUIP || {};
const SRC = 'E:\\蛊真人_按核查后转数重新分类\\按核查后转数重新分类';
const CN = '一二三四五六七八';
const OUT = path.join(__dirname, 'docs', '资料');

/* 异名归一：游戏名 -> 名单名 */
const ALIAS = {
  '阴阳转生蛊': '阴阳转身蛊',
};

/* v0.4.14 已执行的删除（执行后游戏里已无这些名字，脚本重跑时用于保留历史清单） */
const EXECUTED = ['传奇蛊', '力气仙蛊', '灵涎蛊', '三气仙蛊', '地气仙蛊', '定仙游蛊',
  '人气仙蛊', '锁蛊', '天气仙蛊', '招灾蛊', '阴阳转生蛊'];

/* 名单漏收、但原著/手册/合炼链明确存在，补进名单保留 */
const ADD_BACK = {
  '白豕蛊': { 转数: 1, 流派: '力道', why: '手册 1148 行「白豕蛊(一转)＋玉皮蛊＋野猪牙→白玉蛊」；合炼总表 HL021 输入' },
  '黑豕蛊': { 转数: 1, 流派: '变化道', why: '手册 1149 行「青丝蛊(一转)＋黑豕蛊(一转)→黑鬃蛊」；合炼总表 HL023 输入' },
  '青丝蛊': { 转数: 1, 流派: '变化道', why: '同上，鬃毛系起点蛊；二转.txt 备注「黑豕蛊与青丝蛊合炼而成黑鬃蛊」' },
  '青铜舍利蛊': { 转数: 1, 流派: '人道', why: '百度百科「舍利蛊」＋第231集原文「一转的是青铜舍利蛊」；名单漏收' },
  '赤铁舍利蛊': { 转数: 2, 流派: '人道', why: '同上「二转的是赤铁舍利蛊」；名单漏收' },
  '熊力蛊': { 转数: 1, 流派: '力道', why: '手册 274 行「熊家的熊力蛊」；青茅山掉落表 607 行狗熊岭·犬王·铁牙掉落；且是熊家寨本命蛊（BENMING 硬依赖），名单漏收' },
};

function parseBucket(file) {
  const bucket = CN.indexOf(path.basename(file)[0]) + 1;
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const blocks = text.split(/^◆\s*/m).slice(1);
  const out = [];
  for (const b of blocks) {
    const lines = b.split('\n');
    const parts = lines[0].trim().split('｜').map(x => x.trim());
    const rawName = parts[0];
    const names = rawName.replace(/^锁类[:：]/, '').split('、').map(x => x.trim()).filter(Boolean);
    const rec = { names, 块名: rawName, 转数: bucket, 原字段转数: parts[1] || '', 流派原文: parts[2] || '' };
    for (const ln of lines.slice(1)) {
      const m = ln.trim().match(/^(形态类别|来源等级|检索状态|依据摘要|外观描述|活性标记|备注)[:：]\s*(.*)$/);
      if (m) rec[m[1]] = m[2].trim();
    }
    out.push(rec);
  }
  return out;
}

/* ---------- ① 权威名单 ---------- */
const auth = new Map();
const nameDupInAuth = [];
const files = fs.readdirSync(SRC).filter(f => /^[一二三四五六七八]转\.txt$/.test(f));
let blocks = 0;
for (const f of files.sort()) {
  for (const r of parseBucket(path.join(SRC, f))) {
    blocks++;
    for (const n of r.names) {
      if (auth.has(n)) nameDupInAuth.push([n, auth.get(n).转数, r.转数]);
      auth.set(n, r);
    }
  }
}
const bucketCnt = {};
for (const r of auth.values()) bucketCnt[r.转数] = (bucketCnt[r.转数] || 0) + 1;

function baseSchool(s) {
  s = (s || '').trim();
  if (!s || s === '待考' || s === '未明确' || s === '—' || s === '-') return '';
  s = s.replace(/[（(].*?[)）]/g, '');
  for (const sep of ['/', '／', '、', ',', '，', '|']) if (s.includes(sep)) s = s.split(sep)[0];
  return s.trim();
}

/* ---------- ② 游戏两张表 ---------- */
const game = new Map();
function addTo(name, table, g) {
  const arr = game.get(name) || [];
  arr.push({ 表: table, 转数: Number(g.转数) || 0, 流派: g.流派 || '', 真元: g.真元,
    效果: (g.effects || []).map(e => e.raw).filter(Boolean).join('；') });
  game.set(name, arr);
}
for (const n of Object.keys(G)) addTo(n, 'GU_SKILLS', G[n]);
for (const n of Object.keys(Q)) addTo(n, 'GU_EQUIP', Q[n]);

/* ---------- ③ 分类 ---------- */
const stripParen = n => n.replace(/[（(][^）)]*[）)]\s*$/, '').trim();

const A0 = [], A1 = [], A2 = [], C = [], OK = [];
for (const [n, arr] of game) {
  const tables = arr.map(x => x.表).join('+');
  const zs = [...new Set(arr.map(x => x.转数))].join('/');
  const 流派 = [...new Set(arr.map(x => x.流派).filter(Boolean))].join('/');
  const 效果 = arr[0].效果 || '';

  if (auth.has(n)) {
    const a = auth.get(n);
    const t = arr[0].转数;
    if (arr.length === 1 && t && t !== a.转数) C.push({ n, 名单转数: a.转数, 游戏转数: t, 表: tables, 流派, 效果 });
    else OK.push({ n, 名单转数: a.转数, 游戏转数: zs, tables });
    continue;
  }
  const bare = stripParen(n);
  if (bare !== n && auth.has(bare)) {
    A1.push({ n, 裸名: bare, 名单转数: auth.get(bare).转数, 游戏转数: zs, 表: tables, 流派, 效果 });
    continue;
  }
  if (ALIAS[n] && auth.has(ALIAS[n])) {
    A2.push({ n, 正名: ALIAS[n], 名单转数: auth.get(ALIAS[n]).转数, 游戏转数: zs, 表: tables, 效果 });
    continue;
  }
  if (ADD_BACK[n]) continue;
  A0.push({ n, 表: tables, 转数: zs, 流派, 效果 });
}

const missing = [];
for (const [n, r] of auth) {
  const has = game.has(n) || [...game.keys()].some(k => stripParen(k) === n || ALIAS[k] === n);
  if (!has) missing.push({ n, 转数: r.转数, 流派: baseSchool(r.流派原文) });
}

/* ---------- ④ 写盘 ---------- */
fs.mkdirSync(OUT, { recursive: true });
const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const writeCsv = (name, head, rows) => {
  const s = [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\r\n');
  fs.writeFileSync(path.join(OUT, name), '\uFEFF' + s + '\r\n', 'utf8');
};

A0.sort((x, y) => String(y.转数).localeCompare(String(x.转数)) || x.n.localeCompare(y.n, 'zh'));

/* 删除依据：考据资料本身的判词 */
const WHY = {
  '传奇蛊': '手册 §「传奇蛊为稀有度称谓、非具体蛊虫」；原文「全力以赴蛊可是传奇蛊」是稀有度描述，被误实体化成全体 800 伤害',
  '力气仙蛊': '手册 §「力气仙蛊为仙蛊名误入凡蛊表，建议移出」；疑为「黑楼兰的力气仙蛊」抽取误录',
  '三气仙蛊': '合炼总表 HL112「三气仙蛊实为天气／地气／人气三只六转仙蛊，已在上一轮从全蛊表移除」',
  '天气仙蛊': '不可使用蛊虫表：六转仙蛊，超出 1~5 转设计范围，暂不启用',
  '地气仙蛊': '同上，六转仙蛊',
  '人气仙蛊': '同上，六转仙蛊',
  '定仙游蛊': '六转宇道仙蛊；合炼总表 HL031 产物标「挂起·暂时不可使用」',
  '招灾蛊': '不可使用蛊虫表「原著提及但未落库／残片／半成品」；HL042 产物挂起',
  '锁蛊': '四至五转手册 1947 行「搜锁蛊｜删除（确认残片）」，原文作「锁蛊」／杀招「无极搜锁」',
  '熊力蛊': '青茅山掉落表 607 行标「参考蛊」（未入正表）；熊家标志蛊不进正表',
  '灵涎蛊': '青茅山掉落表 610 行标「参考蛊」（未入正表）',
};

writeCsv('蛊表收敛_A0_真删清单.csv', ['蛊名', '状态', '所在表', '原转数', '原流派', '原效果原文', '删除依据'],
  EXECUTED.map(n => [n, '已从游戏移除', '', '', '', '', WHY[n] || '']).concat(
    A0.map(x => [x.n, '待删', x.表, x.转数, x.流派, x.效果, WHY[x.n] || '（需补依据）'])));
writeCsv('蛊表收敛_A1_保留分档.csv', ['游戏名', '裸名', '名单转数', '游戏转数', '所在表', '原效果原文'],
  A1.map(x => [x.n, x.裸名, x.名单转数, x.游戏转数, x.表, x.效果]));
writeCsv('蛊表收敛_A2_改名归一.csv', ['游戏名', '名单正名', '名单转数', '游戏转数', '所在表'],
  A2.map(x => [x.n, x.正名, x.名单转数, x.游戏转数, x.表]));
writeCsv('蛊表收敛_A3_补进名单.csv', ['蛊名', '补录转数', '补录流派', '依据'],
  Object.entries(ADD_BACK).map(([n, v]) => [n, v.转数, v.流派, v.why]));
writeCsv('蛊表收敛_C_改转数清单.csv', ['蛊名', '名单转数', '游戏转数', '所在表', '流派', '原效果原文'],
  C.map(x => [x.n, x.名单转数, x.游戏转数, x.表, x.流派, x.效果]));

/* 报告 */
const md = [];
const P = s => md.push(s);
P('# 权威名单 vs 游戏蛊表 · 对账报告');
P('');
P('> 只读统计：`node runtime\\按权威名单收敛.js`。权威源 `E:\\蛊真人_按核查后转数重新分类`。');
P('');
P('## 一、权威名单 ' + auth.size + ' 名（◆ 块 ' + blocks + '）');
P('');
P('| 转数 | 蛊名数 |');
P('| --- | --- |');
let tot = 0;
for (let i = 1; i <= 8; i++) if (bucketCnt[i]) { P('| ' + CN[i - 1] + '转 | ' + bucketCnt[i] + ' |'); tot += bucketCnt[i]; }
P('| **合计** | **' + tot + '** |');
P('');
if (nameDupInAuth.length) P('名单内部撞名：' + nameDupInAuth.map(x => x.join('·')).join('，'));
P('## 二、游戏侧：`GU_SKILLS` ' + Object.keys(G).length + ' + `GU_EQUIP` ' + Object.keys(Q).length + ' = 去同名 ' + game.size + ' 条');
P('');
P('## 三、对账结论');
P('');
P('| 类 | 只数 | 处理 |');
P('| --- | --- | --- |');
P('| **A0 真删** | **' + A0.length + '** | 名单查无，且考据资料本身判为非蛊／仙蛊误入／残片／参考蛊 |');
P('| A1 保留分档 | ' + A1.length + ' | 本游戏多转数设计的分档副本，裸名在名单里，保留 |');
P('| A2 改名归一 | ' + A2.length + ' | 异名同物，改名为名单正名 |');
P('| A3 补进名单 | ' + Object.keys(ADD_BACK).length + ' | 名单漏收但原著明确，补录保留 |');
P('| C 改转数 | ' + C.length + ' | 按名单覆盖转数并联动缩数值 |');
P('| 名单有·游戏无 | ' + missing.length + ' | 需补建 |');
P('| 完全一致 | ' + OK.length + ' | 不动 |');
P('');
P('## 四、A0 真删（' + A0.length + ' 只）');
P('');
P('| 蛊名 | 表 | 转数 | 删除依据 |');
P('| --- | --- | --- | --- |');
for (const x of A0) P('| ' + x.n + ' | ' + x.表 + ' | ' + x.转数 + ' | ' + (WHY[x.n] || '—') + ' |');
P('');
P('## 五、A1 保留分档（' + A1.length + ' 只，不删）');
P('');
P('| 游戏名 | 裸名 | 名单 | 游戏 |');
P('| --- | --- | --- | --- |');
for (const x of A1) P('| ' + x.n + ' | ' + x.裸名 + ' | ' + x.名单转数 + '转 | ' + x.游戏转数 + '转 |');
P('');
P('## 六、A2 改名（' + A2.length + ' 只）');
P('');
for (const x of A2) P('- `' + x.n + '` → `' + x.正名 + '`（名单 ' + x.名单转数 + ' 转，游戏 ' + x.游戏转数 + ' 转）');
P('');
P('## 七、A3 补进名单（' + Object.keys(ADD_BACK).length + ' 只）');
P('');
P('| 蛊名 | 转数 | 流派 | 依据 |');
P('| --- | --- | --- | --- |');
for (const [n, v] of Object.entries(ADD_BACK)) P('| ' + n + ' | ' + v.转数 + ' | ' + v.流派 + ' | ' + v.why + ' |');
P('');
if (C.length) {
  P('## 八、C 改转数（' + C.length + ' 只）');
  P('');
  P('| 蛊名 | 名单 | 游戏 | 表 |');
  P('| --- | --- | --- | --- |');
  for (const x of C) P('| ' + x.n + ' | ' + x.名单转数 + ' | ' + x.游戏转数 + ' | ' + x.表 + ' |');
  P('');
}
if (missing.length) {
  P('## 九、名单有·游戏无（' + missing.length + ' 只，需补建）');
  P('');
  P('| 蛊名 | 名单转数 | 流派 |');
  P('| --- | --- | --- |');
  for (const x of missing) P('| ' + x.n + ' | ' + x.转数 + ' | ' + x.流派 + ' |');
  P('');
}
fs.writeFileSync(path.join(OUT, '权威名单对照报告.md'), md.join('\n'), 'utf8');

console.log('权威名单 ' + auth.size + ' 名（◆ ' + blocks + '）；分桶 ' + JSON.stringify(bucketCnt));
console.log('游戏 GU_SKILLS ' + Object.keys(G).length + ' / GU_EQUIP ' + Object.keys(Q).length + '；去同名 ' + game.size);
console.log('A0 真删 ' + A0.length + ' ｜ A1 保留分档 ' + A1.length + ' ｜ A2 改名 ' + A2.length +
  ' ｜ A3 补名单 ' + Object.keys(ADD_BACK).length + ' ｜ C 改转数 ' + C.length +
  ' ｜ 名单有游戏无 ' + missing.length + ' ｜ 一致 ' + OK.length);
console.log('A0：' + A0.map(x => x.n).join('、'));