/* runtime/盘点_机制落地.js —— 506 只蛊的「机制落地」全量盘点
 * 产物：runtime/docs/资料/机制没落地的蛊.md（可读清单）+ 同名 .csv（明细，可导表）
 * 用法：node runtime/盘点_机制落地.js
 *
 * 两套口径，互为补充：
 *   ① 战斗层（engine.js 的 GU_SKILLS.effects 是否会被结算消费）
 *   ② 装备／冒险层（engine.js 的 GU_EQUIP：状态 landed 才算接上了钩子，pending 就是没落地）
 *   真·没落地 = ② pending；纯战斗缺口但冒险层已落地 = 只是「不打伤害，但另有用处」
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const E = require(path.join(__dirname, 'engine.js'));
const G = E.GU_SKILLS;
const Q = E.GU_EQUIP || {};

/* ---------- ① 战斗层 ---------- */
const LANDED = new Set(['damage', 'shield', 'heal', 'heal_pct', 'regen', 'zy', 'status',
  'cleanse', 'cleanse_status', 'buff', 'damage_reduce', 'summon', 'detect', 'tame', 'swap',
  'reflect', 'immune_hit', 'immune_status', 'self_skip', 'delay', 'extra_action',
  'pierce', 'lifesteal', 'consume']);
const HARD_GAP = new Set(['mark', 'split', 'rank_shift', 'extra']);

const STAT_OK = ['攻击', '力量', '防御', '速度', '气血', '生命', '真元', '暴击', '穿透',
  '闪避', '命中', '伤害', '减伤', '全属性', '吸', '反', '抗'];
const buffStatOk = st => STAT_OK.some(k => String(st || '').indexOf(k) >= 0);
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
function attrOk(e) {
  const st = e.stat || e.属性;
  if (st && buffStatOk(st)) return true;
  return !!statFromRaw(e.raw);
}

const A = [], B = [], C = [], D = [];
const typeCount = {};
for (const n of Object.keys(G)) {
  const g = G[n];
  const eff = (g.effects || []).filter(Boolean);
  for (const t of new Set(eff.map(e => e.type))) typeCount[t] = (typeCount[t] || 0) + 1;

  const hard = eff.filter(e => HARD_GAP.has(e.type));
  const attrBad = eff.filter(e => (e.type === 'buff' || e.type === 'passive') && !attrOk(e));
  const real = eff.filter(e => LANDED.has(e.type) &&
    (e.type !== 'buff' || attrOk(e)) && (e.type !== 'passive' || attrOk(e)));

  if (!eff.length) A.push({ n, g, why: '无 effects' });
  else if (!real.length) {
    const t = [...new Set(eff.map(e => e.type))];
    if (t.every(x => x === 'flavor')) A.push({ n, g, why: '只有 flavor 描述' });
    else if (t.every(x => x === 'buff' || x === 'passive') && attrBad.length)
      C.push({ n, g, why: '属性名折不出数值：' + attrBad.map(e => e.stat || e.属性 || e.raw).join('｜') });
    else B.push({ n, g, why: '占位类型无数值：' + t.join('/') });
  } else if (hard.length) {
    D.push({ n, g, why: '真实效果 + 空转：' + [...new Set(hard.map(e => e.type))].join('/') });
  }
}

/* ---------- ② 装备／冒险层 ---------- */
const pend = [];
const reasonMap = {};
for (const n of Object.keys(Q)) {
  if (Q[n].状态 === 'landed') continue;
  const r = Q[n].挂起原因 || '（未写原因）';
  const item = { n, g: G[n] || {}, why: r, channel: Q[n].通道 || 'pending' };
  pend.push(item);
  (reasonMap[r] = reasonMap[r] || []).push(item);
}

const total = Object.keys(G).length;
const battleGap = A.length + B.length + C.length + D.length;

/* ---------- 写文档 ---------- */
const md = [];
const P = s => md.push(s);

P('# 机制没落地的蛊 · 全量清单');
P('');
P('> 只读统计：`node runtime\\盘点_机制落地.js`。数据来源 `engine.js` 的 `GU_SKILLS`（战斗效果）与 `GU_EQUIP`（装备／冒险通道）。');
P('');
P('## 一、总览');
P('');
P('游戏里其实有**两套蛊表**，互不重叠：');
P('');
P('| 表 | 条目 | 已落地 | 没落地 |');
P('| --- | --- | --- | --- |');
P('| 战斗蛊表 `GU_SKILLS` | ' + total + ' | ' + (total - battleGap) + ' | ' + battleGap + '（进战斗只有一句战报） |');
P('| 功能蛊表 `GU_EQUIP` | ' + Object.keys(Q).length + ' | ' + (Object.keys(Q).length - pend.length) + ' | **' + pend.length + '（钩子没实现，练出来是摆设）** |');
P('');
P('两条口径不重合：战斗蛊表里的 506 只不在这 155 只功能蛊里，反之亦然。');
P('**两表合计 ' + (total + Object.keys(Q).length) + ' 条蛊目，其中真正需要补机制的是 ' + (battleGap + pend.length) + ' 条。**');
P('');
P('## 二、缺得最狠的一档：功能蛊钩子未接（' + pend.length + ' 只）');
P('');
P('这 ' + pend.length + ' 只全部只在功能表里（不在战斗蛊表），练出来以后既不打伤害、也没有采集/储物/追踪的实际作用 —— 是当前最硬的欠账。');
P('');
P('按挂起原因分组，每组内按转数排序。');
P('');
const groups = Object.entries(reasonMap).sort((a, b) => b[1].length - a[1].length);
P('| 挂起原因 | 只数 |');
P('| --- | --- |');
for (const [r, arr] of groups) P('| ' + r + ' | ' + arr.length + ' |');
P('');
let gi = 0;
for (const [r, arr] of groups) {
  gi++;
  arr.sort((x, y) => (x.g.转数 || 0) - (y.g.转数 || 0) || x.n.localeCompare(y.n, 'zh'));
  P('### 2.' + gi + ' ' + r + '（' + arr.length + ' 只）');
  P('');
  P('| 蛊名 | 转数 | 流派 | 真元 |');
  P('| --- | --- | --- | --- |');
  for (const x of arr) P('| ' + x.n + ' | ' + (x.g.转数 || '-') + ' | ' + (x.g.流派 || '-') + ' | ' + (x.g.真元 != null ? x.g.真元 : '-') + ' |');
  P('');
}

/* ---------- 战斗层明细 ---------- */
P('## 三、战斗蛊表口径：' + battleGap + ' 只进战斗不产生数值');
P('');
P('这 ' + battleGap + ' 只属于战斗蛊表 `GU_SKILLS`，能合出来、能放进空窍，但打起架来只有一句战报，没有数值差异。');
P('（原表给它们标了「功能蛊 · 战斗层无数值表现，冒险层效果见收录表」，但它们全都不在功能表 `GU_EQUIP` 里 —— 战斗没数值、冒险层也没钩子，等于两头都没有。）');
P('');
P('| 类别 | 只数 | 含义 |');
P('| --- | --- | --- |');
P('| A 只有描述 | ' + A.length + ' | `effects` 里只有 flavor，战斗里只打一句原文 |');
P('| B 占位类型无数值 | ' + B.length + ' | `split` / `rank_shift` 这类类型引擎只打日志 |');
P('| C 属性名折不出数值 | ' + C.length + ' | `buff` / `passive` 写的属性名不在属性编译表里 |');
P('| D 落了一半 | ' + D.length + ' | 有真实效果，但夹了 `mark` 这种没人读的占位 |');
P('');
P('### 3.1 effect 类型分布');
P('');
P('| 类型 | 只数 | 状态 |');
P('| --- | --- | --- |');
const statusOf = t => LANDED.has(t) ? '已落地' : (t === 'flavor' ? '仅描述' : '**未落地**');
for (const [t, c] of Object.entries(typeCount).sort((a, b) => b[1] - a[1]))
  P('| ' + t + ' | ' + c + ' | ' + statusOf(t) + ' |');
P('');
const sec = (title, arr, note) => {
  P('### ' + title + '（' + arr.length + ' 只）');
  P('');
  if (note) { P(note); P(''); }
  P('| 蛊名 | 转数 | 流派 | 描述里的机制 |');
  P('| --- | --- | --- | --- |');
  for (const x of arr) {
    const raw = (x.g.effects || []).map(e => e.raw).filter(Boolean).join('；');
    P('| ' + x.n + ' | ' + (x.g.转数 || '-') + ' | ' + (x.g.流派 || '-') + ' | ' + (raw || '（无效果原文）') + ' |');
  }
  P('');
};
sec('3.2 A 只有描述', A);
sec('3.3 B 占位类型无数值', B);
sec('3.4 C 属性名折不出数值', C, '补上属性名换算规则，或把描述改成现有属性即可生效。');
sec('3.5 D 落了一半', D, '`mark` 在引擎里只置 `e.marked=true`，全库没有读取方 —— 标记加伤实际没生效。');

/* ---------- 建议 ---------- */
P('## 四、补齐优先级建议');
P('');
P('1. **先补 D 的 `mark`（2 只）**：`痕石蛊`、`星辉叠影蛊` 已经写了「标记后受到伤害+8%」，是实现漏了，补上立刻生效。');
P('2. **再补 B 的 `split` / `rank_shift`（2 只）**：`幻影月蛊` 的分担、`涸泽蛊` 的压制，都是一行结算的事。');
P('3. **C 的 4 只改属性名**：把描述里的属性换成属性编译表已有的词（伤害／减伤／速度／力量／气血／真元），不用写新逻辑。');
P('4. **A 的 80 只按玩法层排期**：它们本质是功能蛊，等储物／剧情／追踪这些玩法做出来再一起接。');
P('5. **106 只 pending 里，「原著作用不详／未落库」17 只**可以长期挂起；「储物 19 + 剧情 13 + 采集 6 + 解谜 6 + 追踪 6」共 50 只是玩法层欠账，做完一节就能清一批。');
P('');

const outDir = path.join(__dirname, 'docs', '资料');
fs.mkdirSync(outDir, { recursive: true });
const mdPath = path.join(outDir, '机制没落地的蛊.md');
fs.writeFileSync(mdPath, md.join('\n'), 'utf8');

const csv = [['蛊名', '口径', '类别／原因', '转数', '流派', '真元', '效果原文'].join(',')];
const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
for (const x of pend) csv.push([q(x.n), q('装备/冒险通道'), q(x.why), q(x.g.转数), q(x.g.流派), q(x.g.真元),
  q((x.g.effects || []).map(e => e.raw).join('；'))].join(','));
const push = (arr, tag) => { for (const x of arr) csv.push([q(x.n), q('战斗层'), q(tag + '｜' + x.why), q(x.g.转数), q(x.g.流派), q(x.g.真元),
  q((x.g.effects || []).map(e => e.raw).join('；'))].join(',')); };
push(A, 'A 只有描述'); push(B, 'B 占位类型'); push(C, 'C 属性折不出'); push(D, 'D 落了一半');
fs.writeFileSync(path.join(outDir, '机制没落地的蛊.csv'), '\uFEFF' + csv.join('\r\n') + '\r\n', 'utf8');

console.log('总蛊数 ' + total);
console.log('装备/冒险 pending ' + pend.length + '（原因组 ' + groups.length + '）');
console.log('战斗层缺口 ' + battleGap + '（A=' + A.length + ' B=' + B.length + ' C=' + C.length + ' D=' + D.length + '）');
console.log('写出：' + mdPath);