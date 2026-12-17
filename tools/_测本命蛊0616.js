// 0616k：本命蛊合炼逻辑单测（从 server/index.js 抠出真实函数在沙箱里跑；算法用真实 自创蛊_算法.js）
const fs = require('fs');
const SRC = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const GuCreate = require('E:/安卓工程/自创蛊_算法.js');
const CRAFT = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8'));

function slice(a, b) {
  const i = SRC.indexOf(a); if (i < 0) throw new Error('找不到起点 ' + a);
  const j = SRC.indexOf(b, i + a.length); if (j < 0) throw new Error('找不到终点 ' + b);
  return SRC.slice(i, j);
}
const srcFns = [
  slice('function craftPool(p) {', 'function craftSplit(p) {'),
  slice('function craftSplit(p) {', 'function craftCheckItems(p, items) {'),
  slice('function craftCheckItems(p, items) {', 'function craftDeduct(p, used) {'),
  slice('function craftDeduct(p, used) {', '/** 自创蛊（库内没有的名字）注入运行时'),
  slice('function returnBenmingGu(p, j) {', 'const teamInvites = new Map();'),
  slice('function settleRefineJobs(p) {', '/** ==================== 阶段3i'),
].join('\n');
const factory = new Function('CRAFT', 'E', 'log', 'WORLD', 'rng', `
  const CRAFT_MATS = CRAFT.材料 || {}, CRAFT_GUS = CRAFT.投料视图 || {}, CRAFT_MIN_QTY = 3, CRAFT_BAN = CRAFT.禁投视图 || {}, CRAFT_EXTRA = {};
  let LOGS = [];
  function craftUniqueName(p, base) { return base; }
  function registerCraftGu(p, name, res, recipe) { p.bag = p.bag || []; p.bag.push(name); }
  function grantGu(p, name, src) { p.bag = p.bag || []; p.bag.push(name); }
  ${srcFns}
  return { craftPool, craftSplit, craftCheckItems, craftDeduct, returnBenmingGu, settleCraftJobs, settleRefineJobs, logs: () => LOGS };
`);
const LOGS = [];
const E = { GU_SKILLS: { 月光蛊: {}, 酒虫: {} }, qiaoSlots: () => 10, refineFailure: () => 'damaged', U2: { FAIL: { damageDays: 2 } } };
const WORLD = { days: 10 };
let RNGVAL = 0.99;
const rng = () => RNGVAL;
const S = factory(CRAFT, E, (p, m) => LOGS.push(m), WORLD, rng);

function newP(over) {
  return Object.assign({ zhuan: 2, xiao: 0, bag: [], equipped: [], guStock: {}, inventory: {}, equippedKill: null, stones: 1000, zhenyuan: 1000,
    refinedGu: ['月光蛊', '酒虫'], benming: '月光蛊', customGu: {}, hp: 100, hpMax: 500, craftJobs: [], refineJobs: [] }, over || {});
}
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } }

/* ===== 1. craftCheckItems：本命蛊可投，同名副本+本命合计校验 ===== */
console.log('— 1. craftCheckItems');
{
  const p = newP({ bag: ['月光蛊', '月光蛊', '月光蛊'], inventory: { 月兰花瓣: 1 } }); // 共 3 只：1 本命 + 2 普通
  const r1 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 2 }, { 名称: '月光蛊', 数量: 1, 本命: true }]);
  ok(r1.ok && r1.used.length === 2 && r1.used[1].本命 === true, '普通×2 + 本命×1 合法（共 3 只全部入盘）');
  const r2 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 3 }, { 名称: '月光蛊', 数量: 1, 本命: true }]);
  ok(!r2.ok && /持有 3，不足 4/.test(r2.reason), '普通×3 + 本命×1 超持有 3 → 拒绝：' + r2.reason);
  const r3 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月光蛊', 数量: 1, 本命: true }]);
  ok(!r3.ok, '本命条目重复 → 拒绝：' + r3.reason);
  const p2 = newP({ bag: ['酒虫'], benming: '月光蛊' });
  const r4 = S.craftCheckItems(p2, [{ 名称: '酒虫', 数量: 1, 本命: true }]);
  ok(!r4.ok && /不是本命蛊/.test(r4.reason), '对非本命蛊打本命标记 → 拒绝：' + r4.reason);
  const r5 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月光蛊', 数量: 1 }, { 名称: '月兰花瓣', 数量: 1 }]);
  ok(r5.ok, '本命×1 + 普通×1 + 材料×1 合法（共 3 份）');
  const r6 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 2 }, { 名称: '月光蛊', 数量: 5, 本命: true }]);
  ok(r6.ok && r6.used[1].数量 === 1, '本命条目数量被强制为 1（客户端传 5 也只算 1）');
  const r7 = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 2 }]);
  ok(!r7.ok && /至少要投 3 份/.test(r7.reason), '普通×2 不足 3 份 → 拒绝：' + r7.reason);
}
/* ===== 2. craftPool：本命蛊不再被标禁投 ===== */
console.log('— 2. craftPool');
{
  const p = newP({});
  const pool = S.craftPool(p);
  ok(pool['月光蛊'] && pool['月光蛊']['可作材料'] !== false, 'pool[月光蛊] 可作材料 不再是 false');
}

/* ===== 3. 玉盘 create：投本命 → 失败概率 -10；结果/归还 ===== */
console.log('— 3. createGu 本命加成');
{
  const p = newP({});
  const pool = S.craftPool(p);
  const protos = Object.values(CRAFT.原型).filter(x => x && x['可产出'] !== false);
  // 用真实配方找一个有 失败概率 在 (0,1) 的组合：月光蛊+月兰花瓣+玉石 等随便试
  const usedNo = [{ 名称: '月光蛊', 数量: 1 }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }];
  const usedBm = [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }];
  const r0 = GuCreate.createGu(usedNo, pool, protos, null, { random: () => 0.99 }, true);
  const r1 = GuCreate.createGu(usedBm, pool, protos, null, { random: () => 0.99 }, true);
  console.log('   无本命: 结果=' + r0.结果 + ' 失败概率=' + r0.失败概率 + ' 原型=' + r0.原型 + ' 有效匹配=' + r0.有效匹配度);
  console.log('   有本命: 结果=' + r1.结果 + ' 失败概率=' + r1.失败概率 + ' 本命加成=' + r1.本命加成 + ' 基础=' + r1.基础失败概率);
  ok(r1.本命加成 === 0.1 && (r0.失败概率 === 0 || Math.abs(r0.失败概率 - r1.失败概率 - 0.1) < 1e-6), '失败概率恰少 0.10（或均为 0）');
  // 用 rng=0.55：无本命失败（若 失败概率>0.55），有本命（-0.10 后 <0.55）应变成功
  const a = GuCreate.createGu(usedNo, pool, protos, null, { random: () => 0.5 + (r0.失败概率 || 0) - 0.05 }, true);
  console.log('   （仅参考）rng 边界测试略');
}

/* ===== 4. settleCraftJobs：失败 → 本命完好归还并复名；成功 → 不归还 ===== */
console.log('— 4. settleCraftJobs');
{
  // 失败（普通失败 / 50% 返还路径）
  let p = newP({ bag: ['月兰花瓣', '玉石'], benming: null, craftJobs: [] });
  p.craftJobs.push({ id: 'C1', 名称: '自创蛊', mode: 'create', items: [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }],
    本命投入: true, 本命名称: '月光蛊', result: { 结果: '失败', 材料池: { S: 1 } }, fromDays: 9, untilDays: 10 });
  LOGS.length = 0; S.settleCraftJobs(p);
  ok(p.bag.includes('月光蛊') && p.benming === '月光蛊', '失败 → 本命蛊完好归还并复名（bag=' + p.bag.join(',') + ' benming=' + p.benming + '）');
  ok(p.bag.filter(x => x === '月光蛊').length === 1, '本命蛊只归还 1 只（不被 50% 返还重复计算）');
  ok(p.bag.includes('月兰花瓣'), '其他蛊/材料按 50% 返还规则走（月兰花瓣 ceil(1/2)=1 返还）');
  ok(LOGS.some(x => /本命蛊【月光蛊】完好归还/.test(x)), '日志有「本命蛊完好归还」');
  // 炸蛊
  p = newP({ bag: [], benming: null, hp: 500, hpMax: 500 });
  p.craftJobs.push({ id: 'C2', 名称: '自创蛊', mode: 'create', items: [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }],
    本命投入: true, 本命名称: '月光蛊', result: { 结果: '炸蛊', 材料池: { S: 5 } }, fromDays: 9, untilDays: 10 });
  S.settleCraftJobs(p);
  ok(p.bag.includes('月光蛊') && p.benming === '月光蛊' && p.hp === 425, '炸蛊 → 反噬 15% 气血 75，本命蛊完好归还复名');
  // 成功
  p = newP({ bag: [], benming: null });
  p.craftJobs.push({ id: 'C3', 名称: '自创蛊', mode: 'create', items: [{ 名称: '月光蛊', 数量: 1, 本命: true }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }],
    本命投入: true, 本命名称: '月光蛊', result: { 结果: '完美匹配', 产物: '月痕蛊', 产物转数: 2, 材料池: { S: 1 } }, fromDays: 9, untilDays: 10 });
  LOGS.length = 0; S.settleCraftJobs(p);
  ok(!p.bag.includes('月光蛊') && p.benming === null && p.bag.includes('月痕蛊'), '成功 → 本命蛊不再归还，benming 保持为空，产物入袋');
  ok(LOGS.some(x => /本命蛊【月光蛊】已炼入产物/.test(x)), '日志有「本命蛊已炼入产物」');
}

/* ===== 5. refineDecision：本命 +10 个百分点 ===== */
console.log('— 5. refineDecision 本命加成');
{
  const p = newP({ bag: ['月光蛊'], inventory: {} });
  const pool = S.craftPool(p);
  const mats = {}, gus = {};
  for (const k in pool) { if (pool[k].__kind === '蛊') gus[k] = pool[k]; else mats[k] = pool[k]; }
  // 找一个 固定配方（输入含 月光蛊）
  let rid = null, rec = null;
  for (const id in CRAFT.配方) {
    const r = CRAFT.配方[id];
    if (!r || !r.可合炼) continue;
    if ((r.输入蛊虫解析 || []).some(x => x && x.n === '月光蛊')) { rid = id; rec = r; break; }
  }
  console.log('   用配方 ' + rid + ' ' + (rec && rec.配方名) + ' 成功率=' + (rec && rec.成功率));
  const tp = CRAFT.原型[rec.输出蛊虫];
  const baseItems = [];
  (rec.输入蛊虫解析 || []).forEach(x => { if (x && !x.泛称 && x.n) baseItems.push({ 名称: x.n, 数量: Number(x.q || 1) }); });
  (rec.输入材料 || []).forEach(m => { if (m) baseItems.push({ 名称: m, 数量: 1 }); });
  const bmItems = baseItems.map(x => x.名称 === '月光蛊' ? { 名称: '月光蛊', 数量: 1, 本命: true } : x);
  const d0 = GuCreate.refineDecision(rec, baseItems, mats, gus, tp, null, { random: () => 0.5 });
  const d1 = GuCreate.refineDecision(rec, bmItems, mats, gus, tp, null, { random: () => 0.5 });
  console.log('   投料:', baseItems.map(x => x.名称 + '×' + x.数量).join('、'));
  console.log('   无本命: 路径=' + d0.路径 + ' 成功率=' + d0.成功率 + ' | 有本命: 路径=' + d1.路径 + ' 成功率=' + d1.成功率 + ' 本命加成=' + d1.本命加成 + ' 基础=' + d1.基础成功率);
  ok(d1.可合炼 && Math.abs(Math.min(1, d0.成功率 + 0.1) - d1.成功率) < 1e-6, '成功率 = min(1, 原+0.10)');
  ok(d0.本命加成 === 0 && d1.本命加成 === 0.1, '本命加成字段正确');
}

/* ===== 6. settleRefineJobs：固定配方合炼 本命失败完好归还 / 成功清 benming ===== */
console.log('— 6. settleRefineJobs');
{
  // 失败：RNGVAL=0.99 → 失败；E.refineFailure 固定 'damaged'
  RNGVAL = 0.99;
  let p = newP({ bag: ['月光蛊'], weighted: 0, benming: null });
  p.refineJobs.push({ id: 'X', 名称: '测试', 输出: '月痕蛊', 率: 0.5, 变异率: 0, 投入蛊: ['月光蛊', '酒虫'], 本命投入: true, 本命名称: '月光蛊', untilDays: 10 });
  S.settleRefineJobs(p);
  ok(p.bag.includes('月光蛊') && p.benming === '月光蛊', '失败 → 本命蛊完好归还并复名（bag=' + p.bag.join(',') + '）');
  ok(!p.damagedGu || !p.damagedGu['月光蛊'], '失败 → 本命蛊不进 damagedGu（不损伤）');
  ok(LOGS.some(x => /本命蛊【月光蛊】完好无损归还/.test(x)), '日志有「完好无损归还」');
  // 成功：RNGVAL=0.01
  RNGVAL = 0.01;
  p = newP({ bag: [], benming: null });
  p.refineJobs.push({ id: 'X', 名称: '测试', 输出: '月痕蛊', 率: 0.5, 变异率: 0, 投入蛊: ['月光蛊', '酒虫'], 本命投入: true, 本命名称: '月光蛊', untilDays: 10 });
  S.settleRefineJobs(p);
  ok(!p.bag.includes('月光蛊') && p.bag.includes('月痕蛊') && p.benming === null, '成功 → 得产物、本命不回、benming 为空');
  // 未标记本命投入的老任务：不误判
  RNGVAL = 0.99;
  p = newP({ bag: [], benming: null });
  p.refineJobs.push({ id: 'X', 名称: '测试', 输出: '月痕蛊', 率: 0.5, 变异率: 0, 投入蛊: ['酒虫'], untilDays: 10 });
  S.settleRefineJobs(p);
  ok(!p.bag.includes('月光蛊') && !p.benming, '普通任务失败不归还任何本命蛊');
}
console.log('\n合计 通过 ' + pass + ' / 失败 ' + fail);