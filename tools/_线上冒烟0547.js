// v0.5.47 线上冒烟：本寨商铺货单 + 新材料在售 + 旧名不出现
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0547', pass = 'test1234', nick = '烟测0547', code = 'TEST-ONLY';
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
  log('开局 阶段=' + P().phase);
  if (!(await goto(71, 119))) return log('✗ 走不到商铺 @ ' + V().r + ',' + V().c);
  ws.send(JSON.stringify({ type: 'bld_stock', event_id: evid() }));
  if (!(await until(() => !!stock, 6000))) return log('✗ bld_stock 无回包');
  const mats = stock.mat || [];
  const byT = {}; mats.forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
  log('货单 ' + mats.length + ' 条，转分布 ' + JSON.stringify(byT));
  const names = mats.map(m => m['名称']);
  ['熊胆', '狼牙', '蟾酥', '鹿茸', '人参', '灵芝', '虎骨', '雷击木'].forEach(n => {
    const r = mats.find(x => x['名称'] === n);
    log('  新料 ' + n + ' → ' + (r ? r.转数 + '转 / ' + r.价 + ' 元石' : '不在货单'));
  });
  ['七味香粉', '音魄砂', '血瑰', '黑鬃', '九目兽王珠', '三皇五帝酒', '酸甜苦辣四味美酒'].forEach(n => {
    const r = mats.find(x => x['名称'] === n);
    log('  改名/提档 ' + n + ' → ' + (r ? r.转数 + '转 / ' + r.价 + ' 元石' : '不在货单'));
  });
  const bad = ['赌石', '白骨山传承材料', '花酒传承', '花酿酒方', '七种香料', '九种百兽王眼珠', '血瑰类材料', '黑鬃类材料', '音道蛊材', '酸甜苦辣四味美酒（二转）'];
  const hit = bad.filter(b => names.includes(b));
  log('旧名在货单出现：' + (hit.length ? hit.join('、') : '0'));
  log('错误汇总：' + JSON.stringify(errs.slice(-4)));
  try { ws.close(); } catch (_) {}
  process.exit(0);
})().catch(e => { log('异常 ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { log('（超时）'); process.exit(0); }, 240000);