// 0616m：未炼化蛊也可作为合炼材料 单测（玉盘 craftCheckItems/craftDeduct + 固定配方 refine_start）
// 用法：node tools/_测未炼化合炼0616.js [服务端文件，默认 E:/安卓工程/server/index.js]
const fs = require('fs');
const TARGET = process.argv[2] || 'E:/安卓工程/server/index.js';
const SRC = fs.readFileSync(TARGET, 'utf8');
const E = require('E:/安卓工程/engine.js');
const CRAFT = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8'));
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } }
console.log('目标文件：' + TARGET);

/* ===== 0. 静态检查 ===== */
console.log('— 0. 静态检查');
ok(!/尚未炼化，不能参与合炼/.test(SRC), '已无「尚未炼化，不能参与合炼」拦截');
ok(!/不能参与合炼/.test(SRC), '已无「不能参与合炼」残留文案');
ok(/尚未炼化，不能装入空窍/.test(SRC), '保留：未炼化蛊不能装入空窍');
ok(/这只蛊尚未炼化，请先在背包里点「炼化」完成后再上架/.test(SRC), '保留：未炼化蛊不能上架');
ok(/case 'gu_refine':/.test(SRC) && /背包里没有这只未炼化蛊/.test(SRC), '保留：手动炼化流程');
ok(/v0\.5\.60：未炼化的蛊也可以作为合炼材料/.test(SRC), '新注释标记在位');

/* ===== 1. 玉盘 craftCheckItems / craftDeduct（抠真实函数） ===== */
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
].join('\n');
const factory = new Function('CRAFT', 'E', `
  const CRAFT_MATS = CRAFT.材料 || {}, CRAFT_GUS = CRAFT.投料视图 || {}, CRAFT_MIN_QTY = 3, CRAFT_BAN = CRAFT.禁投视图 || {}, CRAFT_EXTRA = {};
  ${srcFns}
  return { craftPool, craftSplit, craftCheckItems, craftDeduct };
`);
const E2 = { GU_SKILLS: Object.assign({ 月光蛊: {}, 酒虫: {} }, E.GU_SKILLS || {}) };
const S = factory(CRAFT, E2);
function newP(over) {
  return Object.assign({ zhuan: 2, xiao: 0, bag: [], equipped: [], guStock: {}, inventory: {}, refinedGu: [], customGu: {},
    benming: null, stones: 1000, zhenyuan: 1000 }, over || {});
}
console.log('— 1. 玉盘 craftCheckItems / craftDeduct');
{
  const p = newP({ bag: ['月光蛊'], inventory: { 月兰花瓣: 5, 玉石: 5 } });
  const r = S.craftCheckItems(p, [{ 名称: '月光蛊', 数量: 1 }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }]);
  ok(r.ok && r.used.length === 3 && r.used[0].名称 === '月光蛊', '未炼化【月光蛊】（refinedGu 为空）可投入玉盘：' + (r.ok ? 'ok' : r.reason));
  if (r.ok) {
    S.craftDeduct(p, r.used);
    ok(p.bag.filter(x => x === '月光蛊').length === 0, '投料后未炼化的蛊从背包扣除');
    ok(p.inventory['月兰花瓣'] === 4 && p.inventory['玉石'] === 4, '材料同步扣除');
  }
  const r2 = S.craftCheckItems(newP({ bag: ['月光蛊'] }), [{ 名称: '月光蛊', 数量: 2 }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }]);
  ok(!r2.ok && /持有 1，不足 2/.test(r2.reason), '未炼化蛊同样按持有量校验（投 2 持 1 → 拒绝：' + r2.reason + '）');
  // 多只未炼化同名蛊：投 2 份
  const p3 = newP({ bag: ['月光蛊', '月光蛊', '月光蛊'], inventory: {} });
  const r3 = S.craftCheckItems(p3, [{ 名称: '月光蛊', 数量: 3 }]);
  ok(r3.ok, '3 只未炼化同名蛊可一次投 3 份');
  // 禁投蛊仍禁投
  const banNames = Object.keys(CRAFT.禁投视图 || {});
  if (banNames.length) {
    const bn = banNames[0];
    const r4 = S.craftCheckItems(newP({ bag: [bn] }), [{ 名称: bn, 数量: 1 }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }]);
    ok(!r4.ok && /禁投/.test(r4.reason), '禁投蛊【' + bn + '】仍被拒绝：' + r4.reason);
  }
  // 自定义蛊维持原逻辑
  const p5 = newP({ customGu: { 自创月刃蛊: { E: { 月: 3 }, F: 1, M: 1, T: 1, R: 1, S: 2, 主元素: '月' } }, bag: ['自创月刃蛊'], inventory: { 月兰花瓣: 1, 玉石: 1 } });
  const r5 = S.craftCheckItems(p5, [{ 名称: '自创月刃蛊', 数量: 1 }, { 名称: '月兰花瓣', 数量: 1 }, { 名称: '玉石', 数量: 1 }]);
  ok(r5.ok, '自创蛊仍可作合炼材料');
}

/* ===== 2. 固定配方 refine_start：未炼化输入蛊可开炉 ===== */
console.log('— 2. 固定配方 refine_start');
{
  const i = SRC.indexOf("    case 'refine_start': {");
  const j = SRC.indexOf("    case 'codex_query': {", i);
  if (i < 0 || j < 0) throw new Error('找不到 refine_start 块');
  const block = SRC.slice(i, j - 1);
  const LOGS = [];
  let lastToast = '';
  const fn = new Function('msg', 'p', 'client', 'need', 'E', 'WORLD', 'log', 'push', 'ch1Of', 'adventureOfP', 'soulRefineBonus', `
    switch (msg.__case) {
  ${block}
    }
    return 'fellthrough';
  `);
  const WORLD = { days: 20 };
  const client = { send(o) { lastToast = (o && (o.msg || o.reason)) || JSON.stringify(o); } };
  function need(cl, cond, reason) { if (!cond) { lastToast = reason; return false; } return true; }
  function run(p, msg) {
    lastToast = ''; LOGS.length = 0;
    fn(msg, p, client, need, E, WORLD, (pp, m) => LOGS.push(m), () => {}, () => ({}),
       () => ({ refineBonus: 0, mutateBonus: 0, mutateQuality: 0 }), () => 0);
    return { toast: lastToast, logs: LOGS.slice(), job: (p.refineJobs || [])[0] || null };
  }
  function newR(over) {
    return Object.assign({ phase: 'world', dead: false, fight: null, bag: [], inventory: { '酸味美酒': 1, '甜味美酒': 1, '苦味美酒': 1, '辣味美酒': 1 }, stones: 500, zhenyuan: 500,
      zhuan: 2, xiao: 0, refinedGu: [], damagedGu: {}, benming: null, refineJobs: [] }, over || {});
  }
  // A. 两只酒虫全未炼化（refinedGu 为空）→ 以前被「尚未炼化，不能参与合炼」拦下
  {
    const p = newR({ bag: ['酒虫', '酒虫'] });
    const r = run(p, { __case: 'refine_start', id: 'HL001' });
    console.log('    toast=' + JSON.stringify(r.toast) + ' | job=' + JSON.stringify(r.job && { 名称: r.job.名称, 率: r.job.率 }) + ' | bag=' + p.bag.join(','));
    ok(!!r.job, '未炼化的 2 只酒虫可开炉【酒虫→四味酒虫】');
    ok(r.job && Math.abs(r.job.率 - 0.95) < 1e-9, '成功率 = 配方基准 0.95（与已炼化普通蛊同价，未炼化不额外加减成；实测 ' + (r.job && r.job.率) + '）');
    ok(p.bag.length === 0, '开炉扣除背包内 2 只未炼化酒虫');
    ok(['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'].every(n => (p.inventory[n] || 0) === 0), '开炉扣除材料 酸味美酒+甜味美酒+苦味美酒+辣味美酒 各×1');
    ok(!r.job.本命投入, '未动本命（本命为空）');
  }
  // B. 1 只未炼化 + 背包不足 2 只 → 仍按数量拒绝
  {
    const p = newR({ bag: ['酒虫'], equipped: ['酒虫'] });
    const r = run(p, { __case: 'refine_start', id: 'HL001' });
    ok(!r.job && /酒虫×2|缺少蛊虫/.test(r.toast), '背包未炼化 1 只（空窍另有 1 只不入炉）→ 仍按数量不足拒绝：' + r.toast);
  }
  // C. 已有炼化记录的同名蛊 + 背包副本 → 照常可开炉（回归）
  {
    const p = newR({ bag: ['酒虫', '酒虫'], refinedGu: ['酒虫'], benming: '酒虫' });
    const r = run(p, { __case: 'refine_start', id: 'HL001' });
    ok(!!r.job && Math.abs(r.job.率 - 1.0) < 1e-9, '已炼化酒虫×2（其中 1 只本命）→ 照旧走本命逻辑 +10% = min(1, 0.95+0.10)（实测 ' + (r.job && r.job.率) + '）');
  }
}

console.log('\n合计 通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);