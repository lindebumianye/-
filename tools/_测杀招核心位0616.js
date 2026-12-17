// 0616n：杀招核心位单测 —— 任意空窍蛊（含本命蛊）可入核心位；核心位文案无「核心蛊」
const fs = require('fs');
const SRC = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const CLIENT = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const E = require('E:/安卓工程/engine.js');

function sliceCase(name, nextName) {
  const i = SRC.indexOf("    case '" + name + "': {");
  const j = SRC.indexOf("    case '" + nextName + "': {", i);
  if (i < 0 || j < 0) throw new Error('找不到 case ' + name);
  return SRC.slice(i, j);
}
const blocks = sliceCase('killmove_set', 'killmove_deduce_start') + sliceCase('killmove_deduce_start', 'killmove_name');
const fn = new Function('msg', 'p', 'client', 'need', 'E', 'WORLD', 'log', 'push', 'savePlayer', `
  function kmSlotsOf(p) { const k = p.killmove || {}, aux = Array.isArray(k.aux) ? k.aux.slice(0, 9) : []; while (aux.length < 9) aux.push(null); return [k.core || null].concat(aux.map(x => x || null)); }
  switch (msg.__case) {
${blocks}
  }
`);
let lastToast = '';
const client = { send(o) { if (o && o.msg) lastToast = o.msg; } };
function need(cl, cond, reason) { if (!cond) { lastToast = reason; return false; } return true; }
const WORLD = { days: 100 };
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } }
function newP(over) { return Object.assign({ zhuan: 3, xiao: 0, equipped: [], benming: null, killmove: null, killmoveDeduce: null, killmovePending: null, killmoves: [], damagedGu: {} }, over || {}); }
function run(p, msg) {
  lastToast = '';
  const logs = [];
  fn(msg, p, client, need, E, WORLD, (pp, m) => logs.push(m), () => {}, () => {});
  return { toast: lastToast, logs };
}

console.log('— A. 本命蛊（月光蛊）放核心位 + 2 辅助蛊 → 可装配、可开始推演');
{
  const p = newP({ equipped: ['月光蛊', '酒虫', '月兰蛊'], benming: '月光蛊' });
  run(p, { __case: 'killmove_set', slots: ['月光蛊', '酒虫', '月兰蛊'] });
  ok(p.killmove && p.killmove.core === '月光蛊' && p.killmove.aux[0] === '酒虫' && p.killmove.aux[1] === '月兰蛊', '本命蛊成功放入核心位：' + JSON.stringify(p.killmove && p.killmove.core));
  run(p, { __case: 'killmove_deduce_start' });
  ok(!!p.killmoveDeduce && p.killmoveDeduce.slots[0] === '月光蛊', '推演开始（核心位=本命蛊），无报错：' + JSON.stringify(p.killmoveDeduce && p.killmoveDeduce.slots.slice(0, 3)));
}
console.log('— B. 任意普通空窍蛊（非本命）也可放核心位');
{
  const p = newP({ equipped: ['月光蛊', '酒虫', '月兰蛊'], benming: '月光蛊' });
  run(p, { __case: 'killmove_set', slots: ['酒虫', '月光蛊', '月兰蛊'] });
  ok(p.killmove && p.killmove.core === '酒虫' && p.killmove.aux[0] === '月光蛊', '普通蛊酒虫放核心位 OK（本命蛊也能当辅助位）');
  run(p, { __case: 'killmove_deduce_start' });
  ok(!!p.killmoveDeduce, '推演开始 OK');
}
console.log('— C. 未装进空窍的蛊仍被拒（不论是否本命蛊）');
{
  const p = newP({ equipped: ['酒虫', '月兰蛊'], benming: '月光蛊' });
  run(p, { __case: 'killmove_set', slots: ['月光蛊', '酒虫', '月兰蛊'] });
  ok(!p.killmove && /空窍里已有/.test(lastToast), '未在空窍 → 拒绝：' + lastToast);
}
console.log('— D. 缺核心位 / 辅助不足 → 提示新文案（含「核心位」不含「核心蛊」）');
{
  const p = newP({ equipped: ['月光蛊', '酒虫'], benming: '月光蛊' });
  run(p, { __case: 'killmove_set', slots: ['月光蛊', '酒虫'] });
  run(p, { __case: 'killmove_deduce_start' });
  ok(!p.killmoveDeduce && /核心位/.test(lastToast) && !/核心蛊/.test(lastToast), '提示：' + lastToast);
}
console.log('— E. 源码/客户端文案：不含「核心蛊」，含「核心位」「核心位不挑蛊」');
{
  ok(!SRC.includes('核心蛊'), 'server/index.js 已无「核心蛊」');
  ok(!CLIENT.includes('核心蛊'), 'server/client.html 已无「核心蛊」');
  ok(CLIENT.includes("kiLabel(i){return i===0?'核心位':'辅助蛊';}"), '客户端 kiLabel(0) = 核心位');
  ok(CLIENT.includes('核心位不挑蛊：空窍里任意可用的蛊（含本命蛊）都能放入核心位。'), '客户端浮层提示：核心位不挑蛊（含本命蛊）');
  ok(SRC.includes('需在核心位放入 1 只蛊 + 至少 2 只辅助蛊才能推演'), '服务端提示已改为核心位口径');
  ok(SRC.includes('apertureInit') && !/p\.aperture\.核心蛊|核心蛊: \[\]/.test(SRC), '仙窍初始化不再写 核心蛊 字段');
  const i = SRC.indexOf("if (op === '放蛊') {"), j = SRC.indexOf("if (op === '师法') {", i), seg = SRC.slice(i, j);
  ok(seg.length > 100 && seg.indexOf('cores') >= 0 && /msg\.cores 一律忽略/.test(seg) && seg.indexOf('续投') < 0, '放蛊分支：不再读取/扣除 msg.cores（仅注释说明忽略）');
}
console.log('\n合计 通过 ' + pass + ' / 失败 ' + fail);
if (fail) process.exit(1);