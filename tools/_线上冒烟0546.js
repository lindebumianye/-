// v0.5.45 线上冒烟：开窍 → 本寨商铺货单 361 条（1~3转）→ 抽验低转底档料 → 直连算法验转数上限
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0546', pass = 'test1234', nick = '烟测0546', code = 'TEST-ONLY';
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
const P = () => (snap && snap.player) || {}, W = () => (snap && snap.world) || {}, V = () => (snap && snap.viewport) || {};
const at = () => V().r + ',' + V().c;
async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(200); } return false; }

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
  log('开局 阶段=' + P().phase + ' 天赋=' + P().aptitude + ' 元石=' + P().stones);
  async function goto(r, c) {
    for (let i = 0; i < 12; i++) {
      if (V().r === r && V().c === c) return true;
      ws.send(JSON.stringify({ type: 'move_path', r, c, event_id: evid() }));
      await until(() => V().r === r && V().c === c, 6000);
      if (V().r === r && V().c === c) return true;
    }
    return false;
  }
  if (!(await goto(71, 119))) return log('✗ 走不到商铺 @ ' + at());
  log('本寨商铺摘要=' + JSON.stringify(W().bldStock));
  ws.send(JSON.stringify({ type: 'bld_stock', event_id: evid() }));
  if (!(await until(() => !!stock, 6000))) return log('✗ bld_stock 没回包');
  const mats = stock.mat || [];
  const byT = {}; mats.forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
  log('货单 ' + mats.length + ' 条，转分布 ' + JSON.stringify(byT));
  ['风羽（一转）', '慧心叶（一转）', '契信石（一转）', '阵炼铁（一转）', '风钧砂（一转）', '兽骨（三转）'].forEach(n => {
    const r = mats.find(x => x['名称'] === n);
    log('  抽验 ' + n + ' → ' + (r ? r.转数 + '转 / ' + r.价 + ' 元石' : '不在货单'));
  });
  log('错误汇总：' + JSON.stringify(errs.slice(-5)));
  try { ws.close(); } catch (_) {}
  process.exit(0);
})().catch(e => { log('异常 ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { log('（超时）'); process.exit(0); }, 240000);
