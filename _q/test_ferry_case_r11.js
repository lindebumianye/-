const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const src = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const i0 = src.indexOf("case 'ferry_cross': {");
const i1 = src.indexOf('// ===== 阶段2n：申请进入势力层级', i0);
if (i0 < 0 || i1 < 0) throw new Error('找不到 ferry_cross 分支');
const block = src.slice(i0, i1).trimEnd();
console.log('block chars', block.length, 'lines', block.split('\n').length);
// 把真实分支块包进假环境 switch 执行
const harness = `
function mkCtx() {
  const toasts = [], ev = [];
  const client = { send: (m) => { toasts.push(m); } };
  const need = (cl, cond, msg) => { if (!cond) { cl.send({ type: 'toast', msg }); return false; } return true; };
  const exploreAround = (pp, r, c) => ev.push(['explore', r, c]);
  const log = (pp, m) => ev.push(['log', m]);
  const savePlayer = () => ev.push(['save']);
  const push = () => ev.push(['push']);
  function run(p) {
    switch ('ferry_cross') {
${block}
    }
    return { p, toasts, ev };
  }
  return { run };
}
return mkCtx();
`;
const mk = new Function('E', harness)(E);
const pair = E.WORLD.FERRY_PAIRS[0];
const mkP = (r, c) => ({ phase: 'world', dead: false, koPending: false, moving: false, fight: null, mapR: r, mapC: c, stones: 5, pathQueue: [[1, 2]], moving: false, name: '测试' });
const out = []; const ok = (n, c, x) => out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + x : ''));
const { run } = mk;
// 1) 非渡口岸上
let a = run(mkP(0, 0));
ok('岸上不能乘船', a.p.mapR === 0 && a.p.mapC === 0 && a.toasts.some(t => /需站在渡口/.test(t.msg)), JSON.stringify(a.toasts));
// 2) 站在渡口 a
let b = run(mkP(pair.a[0], pair.a[1]));
ok('渡口乘船到对岸', b.p.mapR === pair.b[0] && b.p.mapC === pair.b[1], `(${b.p.mapR},${b.p.mapC}) 期望 (${pair.b})`);
ok('清空寻路与移动态', Array.isArray(b.p.pathQueue) && b.p.pathQueue.length === 0 && b.p.moving === false);
ok('记录渡口冷却 p.ferryAt', typeof b.p.ferryAt === 'number' && b.p.ferryAt > 0 && b.ev.some(e => e[0] === 'log' && /乘船过江【/.test(e[1]) && e[1].includes('r' + pair.b[0] + 'c' + pair.b[1])), b.ev.map(e => e.join(':')).join(' | '));
ok('exploreAround/savePlayer/push 均触发', JSON.stringify(b.ev.filter(e => e[0] !== 'log')) === JSON.stringify([['explore', pair.b[0], pair.b[1]], ['save'], ['push']]));
ok('首版不收费 stones 不变', b.p.stones === 5);
// 3) 冷却内再按
let c = run(b.p);
ok('1.2 秒冷却拦截', c.p.mapR === pair.b[0] && c.p.mapC === pair.b[1] && c.toasts.some(t => /船还没靠岸/.test(t.msg)), JSON.stringify(c.toasts));
// 4) 冷却结束后从对岸回程
b.p.ferryAt = Date.now() - 2000;
let d = run(b.p);
ok('冷却后可回程到原岸', d.p.mapR === pair.a[0] && d.p.mapC === pair.a[1], `(${d.p.mapR},${d.p.mapC}) 期望 (${pair.a})`);
// 5) 战斗中 / 移动中 / 昏迷 / 死亡 拦截
for (const [k, v, label] of [['fight', { on: true }, '战斗中'], ['moving', true, '移动中'], ['koPending', true, '昏迷中'], ['dead', true, '死亡']]) {
  const p = mkP(pair.a[0], pair.a[1]); p[k] = v;
  const r = run(p);
  ok(label + '不能乘船', r.p.mapR === pair.a[0] && r.p.mapC === pair.a[1] && r.toasts.some(t => /当前不能乘船/.test(t.msg)), JSON.stringify(r.toasts));
}
// 6) 所有 7 对渡口双向可达
let pairBad = 0;
for (const f of E.WORLD.FERRY_PAIRS) {
  const p1 = mkP(f.a[0], f.a[1]); const r1 = run(p1);
  const p2 = mkP(f.b[0], f.b[1]); const r2 = run(p2);
  if (r1.p.mapR !== f.b[0] || r1.p.mapC !== f.b[1] || r2.p.mapR !== f.a[0] || r2.p.mapC !== f.a[1]) pairBad++;
}
ok('全部 ' + E.WORLD.FERRY_PAIRS.length + ' 对渡口双向 ferry_cross 可用', pairBad === 0, 'bad=' + pairBad);
console.log(out.join('\n'));
const fails = out.filter(x => x.startsWith('FAIL')).length;
console.log('SUMMARY PASS ' + (out.length - fails) + ' / FAIL ' + fails);
if (fails) process.exit(1);