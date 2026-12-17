// 0616l：refine_start 处理器单测（抠出真实 case 块在沙箱里跑）
const fs = require('fs');
const SRC = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const E = require('E:/安卓工程/engine.js');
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
function newP(over) {
  return Object.assign({ phase: 'world', dead: false, fight: null, bag: [], inventory: { '酸味美酒': 2, '甜味美酒': 2, '苦味美酒': 2, '辣味美酒': 2 }, stones: 500, zhenyuan: 500,
    zhuan: 2, xiao: 0, refinedGu: ['酒虫'], damagedGu: {}, benming: '酒虫', refineJobs: [] }, over || {});
}
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } }

console.log('— A. 2 只酒虫（1 本命 + 1 普通）→ 普通不够，必须动用本命');
{
  const p = newP({ bag: ['酒虫', '酒虫'] });
  const r = run(p, { __case: 'refine_start', id: 'HL001' });
  console.log('    toast=' + JSON.stringify(r.toast), '| job=' + JSON.stringify(r.job), '| benming=' + p.benming, '| bag=' + p.bag.join(','));
  ok(r.job && Math.abs(r.job.率 - 1.0) < 1e-9, '率 = min(1, 0.95 + 0.10) = 1.0（实测 ' + (r.job && r.job.率) + '）');
  ok(r.job && r.job.本命投入 === true && r.job.本命名称 === '酒虫', '任务记了 本命投入/本命名称');
  ok(p.benming === null, '开炉后 p.benming 清空（入炉中）');
  ok(p.bag.length === 0, '背包 2 只酒虫都扣掉了');
  ok(r.logs.some(x => /含本命蛊【酒虫】\+10%/.test(x)), '日志写明本命蛊 +10%');
  // 失败结算：归还 + 复名
  p.refineJobs[0].投入蛊 = ['酒虫', '酒虫'];
  let rr = 1.5; // 失败（本命+配方率含加成封顶 1.0，取 rng≥1 强制走失败分支）
  // 用真实 settleRefineJobs：直接读源抠出（与 _测本命蛊0616.js 同法）
  const k1 = SRC.indexOf('function settleRefineJobs(p) {'), k2 = SRC.indexOf('/** ==================== 阶段3i', k1);
  const f2 = new Function('E', 'WORLD', 'log', 'rng', 'grantGu', 'p', `
    ${SRC.slice(k1, k2)}
    settleRefineJobs(p);
  `);
  const LOGS2 = [];
  f2(E, { days: 25 }, (pp, m) => LOGS2.push(m), () => rr, (pp, n) => { pp.bag.push(n); }, p);
  ok(p.benming === '酒虫' && p.bag.filter(x => x === '酒虫').length === 2, '到期失败 → 本命蛊+普通副本都归还，benming 复位（bag=' + p.bag.join(',') + '）');
  ok(LOGS2.some(x => /本命蛊【酒虫】完好无损归还/.test(x)), '日志：本命蛊完好无损归还');
}
console.log('— B. 3 只酒虫（1 本命 + 2 普通）→ 普通够用，不动本命');
{
  const p = newP({ bag: ['酒虫', '酒虫', '酒虫'] });
  const r = run(p, { __case: 'refine_start', id: 'HL001' });
  ok(r.job && Math.abs(r.job.率 - 0.95) < 1e-9, '率 = 0.95 原值（不动本命，无加成）');
  ok(r.job && !r.job.本命投入, '本命投入 = false');
  ok(p.benming === '酒虫' && p.bag.filter(x => x === '酒虫').length === 1, 'benming 保留，背包剩 1 只');
}
console.log('— C. 只有 1 只酒虫（本命）→ 数量不够直接拒绝');
{
  const p = newP({ bag: ['酒虫'] });
  const r = run(p, { __case: 'refine_start', id: 'HL001' });
  ok(!r.job && /缺少蛊虫|酒虫×2/.test(r.toast), '拒绝：' + r.toast);
  ok(p.benming === '酒虫' && p.bag.length === 1, '未动任何东西');
}
console.log('— D. 背包 2 + 空窍 1（共 3 只：1 本命 + 2 普通）需要 2 只：普通够 → 不动本命，按原价 0.95 扣背包那 2 只');
{
  const p = newP({ bag: ['酒虫', '酒虫'], equipped: ['酒虫'] });
  const r = run(p, { __case: 'refine_start', id: 'HL001' });
  console.log('    job=' + JSON.stringify(r.job && { 率: r.job.率, 本命投入: r.job.本命投入 }), ' benming=' + p.benming, ' bag=' + p.bag.join(','));
  ok(r.job && !r.job.本命投入 && Math.abs(r.job.率 - 0.95) < 1e-9, '普通够 → 不动本命，率 0.95');
  ok(p.benming === '酒虫', 'benming 保留');
}
console.log('\n合计 通过 ' + pass + ' / 失败 ' + fail);

