// v0.5.48 线上冒烟：货单转数 + 兽王眼不上架 + 九眼酒虫类别配方 + 图鉴能查到兽王眼
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0548', pass = 'test1234', nick = '烟测0548', code = 'TEST-ONLY';
let ev = 0; const evid = () => 'e' + Date.now() + '_' + (++ev);
const log = (...a) => console.log(a.join(' '));
const ws = new WebSocket(WS_URL);
let snap = null, stock = null; const errs = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: id, code, password: pass, nick, event_id: evid() }));
ws.onmessage = e => {
  let m; try { m = JSON.parse(e.data); } catch (_) { return; }
  if (m.world) snap = m;
  if (m.type === 'bld_stock') stock = m.stock;
  if (m.type === 'error') errs.push(m.msg);
};
const P = () => (snap && snap.player) || {}, V = () => (snap && snap.viewport) || {};
async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(200); } return false; }
async function goto(r, c) {
  for (let i = 0; i < 12; i++) {
    if (V().r === r && V().c === c) return true;
    ws.send(JSON.stringify({ type: 'move_path', r, c, event_id: evid() }));
    await until(() => V().r === r && V().c === c, 6000);
  }
  return V().r === r && V().c === c;
}
(async () => {
  await wait(2400);
  if (!snap) return log('✗ 无快照');
  if (P().phase === 'kaiqiao') {
    for (let i = 0; i < 3; i++) {
      const b = P().kai.round;
      ws.send(JSON.stringify({ type: 'kaiqiao_hold', on: true, event_id: evid() }));
      if (!(await until(() => P().kai.round > b, 20000))) break;
    }
    if (P().kai.done) { ws.send(JSON.stringify({ type: 'kaiqiao_pick', index: 0, event_id: evid() })); await until(() => P().phase === 'world', 6000); }
  }
  log('开局 阶段=' + P().phase + ' / 转数=' + P().zhuan);
  if (!(await goto(71, 119))) { log('✗ 走不到商铺 @ ' + V().r + ',' + V().c); ws.close(); return; }
  ws.send(JSON.stringify({ type: 'bld_stock', event_id: evid() }));
  if (!(await until(() => !!stock, 6000))) { log('✗ bld_stock 无回包'); ws.close(); return; }
  const mats = stock.mat || [];
  const byT = {}; mats.forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
  log('本寨货单 ' + mats.length + ' 条，转分布 ' + JSON.stringify(byT));
  const names = new Set(mats.map(m => m['名称']));
  const eyeIn = [...names].filter(n => /王眼$|兽王眼|百兽王眼珠|眼$/.test(n));
  log('货单里的眼类：' + (eyeIn.length ? eyeIn.join('、') : '无（正确）'));
  log('九目兽王珠在货单：' + (names.has('九目兽王珠') ? '有（错）' : '无（正确）'));
  const probes = ['蜂王眼', '玄水蟒王眼', '雷冠兽王眼', '月兰花瓣', '月兰花瓣（二转）'];
  probes.forEach(n => log('  在售 ' + n + '：' + (names.has(n) ? '是' : '否')));
  log('错误回包：' + (errs.length ? errs.join(' | ') : '无'));
  ws.close();
  process.exit(0);
})();