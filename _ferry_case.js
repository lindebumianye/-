
const E = require('E:/安卓工程/runtime/engine.js');
const pair = E.WORLD.FERRY_PAIRS[0];
function mkP(r, c) { return { phase: 'world', dead: false, koPending: false, moving: false, fight: null,
  mapR: r, mapC: c, stones: 0, pathQueue: [1, 2], name: '测试' }; }
function run(p, toasts) {
  const ev = [];
  const client = { send: (m) => { toasts.push(m); } };
  const need = (cl, cond, msg) => { if (!cond) { cl.send({ type: 'toast', msg }); return false; } return true; };
  const exploreAround = (pp, r, c) => ev.push(['explore', r, c]);
  const log = (pp, m) => ev.push(['log', m]);
  const savePlayer = () => ev.push(['save']);
  const push = () => ev.push(['push']);
  (function () {
    switch ('ferry_cross') {
    case 'ferry_cross': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.koPending && !p.moving && !p.fight,
        '当前不能乘船')) break;
      const f = E.ferryOf(p.mapR, p.mapC);
      if (!need(client, !!f, '需站在渡口才能乘船')) break;
      const now = Date.now();
      if (p.ferryAt && now - p.ferryAt < (E.WORLD.FERRY_CD || 1200)) {
        client.send({ type: 'toast', msg: '船还没靠岸，稍等片刻', warn: true, ms: 800 }); break;
      }
      const tr = f.to[0], tc = f.to[1];
      if (!need(client, E.passableWorld(tr, tc), '对岸渡口暂时无法靠岸')) break;
      const fee = E.WORLD.FERRY_FEE || 0;
      if (fee > 0 && (p.stones || 0) < fee) {
        client.send({ type: 'toast', msg: '船资不足：需 ' + fee + ' 枚元石', warn: true, ms: 1200 }); break;
      }
      if (fee > 0) p.stones -= fee;
      p.ferryAt = now;
      p.mapR = tr; p.mapC = tc; p.pathQueue = []; p.moving = false;
      exploreAround(p, tr, tc);
      log(p, '乘船过江【' + (f.pair.name || '渡口') + '】→ r' + tr + 'c' + tc +
        (fee > 0 ? '（船资 ' + fee + ' 元石）' : ''));
      savePlayer(p); push(p); break;
    }
    }
  })();
  return { p, ev };
}
let t = [];
// 1) 站在岸上（非渡口）
let a = run(mkP(pair.a[0] + 3, pair.a[1]), t);
console.log('岸上：', JSON.stringify(a.p.mapR + ',' + a.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
// 2) 站在渡口
t = [];
let b = run(mkP(pair.a[0], pair.a[1]), t);
console.log('渡口：', JSON.stringify(b.p.mapR + ',' + b.p.mapC), '期望', JSON.stringify(pair.b.join(',')),
  '事件=', JSON.stringify(b.ev));
// 3) 冷却内立刻再来一次（复用刚过江的同一个玩家对象）
t = [];
let c = run(b.p, t);
console.log('冷却：', JSON.stringify(c.p.mapR + ',' + c.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
// 4) 战斗状态
t = [];
let p4 = mkP(pair.a[0], pair.a[1]); p4.fight = { on: true };
let d = run(p4, t);
console.log('战斗中：', JSON.stringify(d.p.mapR + ',' + d.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
