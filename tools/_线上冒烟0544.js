// v0.5.44 线上冒烟：开窍 → 本寨商铺货单（应为 1~3 转 343 条）→ 抽验补档料 → 试炼一只缺过料的蛊
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0544', pass = 'test1234', nick = '烟测0544', code = 'TEST-ONLY';
let ev = 0; const evid = () => 'e' + Date.now() + '_' + (++ev);
const log = (...a) => console.log(a.join(' '));
const ws = new WebSocket(WS_URL);
let snap = null, stock = null; const errs = [], toasts = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: id, code, password: pass, nick, event_id: evid() }));
ws.onmessage = e => {
  let m; try { m = JSON.parse(e.data); } catch (_) { return; }
  if (m.world) snap = m;
  if (m.type === 'bld_stock') stock = m.stock;
  if (m.type === 'error') errs.push(m.msg);
  if (m.type === 'toast') toasts.push(m.msg);
  if (m.type === 'craft_result' || m.type === 'refine_result') log('合炼回包：' + JSON.stringify(m).slice(0, 300));
};
const P = () => (snap && snap.player) || {}, W = () => (snap && snap.world) || {}, V = () => (snap && snap.viewport) || {};
const at = () => V().r + ',' + V().c;
async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(200); } return false; }

(async () => {
  await wait(2400);
  if (!snap) return log('✗ 无快照');
  log('阶段=' + P().phase + ' @ ' + at());
  if (P().phase === 'kaiqiao') {
    for (let i = 0; i < 3; i++) {
      const b = P().kai.round;
      ws.send(JSON.stringify({ type: 'kaiqiao_hold', on: true, event_id: evid() }));
      if (!(await until(() => P().kai.round > b, 20000))) break;
    }
    if (P().kai.done) { ws.send(JSON.stringify({ type: 'kaiqiao_pick', index: 0, event_id: evid() })); await until(() => P().phase === 'world', 6000); }
  }
  log('开窍后 阶段=' + P().phase + ' 天赋=' + P().aptitude + ' 元石=' + P().stones);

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
  const brief = W().bldStock;
  log('本寨商铺 @ ' + at() + ' 摘要=' + JSON.stringify(brief));
  ws.send(JSON.stringify({ type: 'bld_stock', event_id: evid() }));
  if (!(await until(() => !!stock, 6000))) return log('✗ bld_stock 没回包');
  const mats = stock.mat || [];
  const byT = {}; mats.forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
  log('货单 材料 ' + mats.length + ' 条，转分布 ' + JSON.stringify(byT));
  ['慧心叶（二转）', '兽骨（三转）', '情丝藤（三转）', '千钧石（三转）', '月兰花瓣（三转）'].forEach(n => {
    const r = mats.find(x => x['名称'] === n);
    log('  抽验 ' + n + ' → ' + (r ? r.转数 + '转 / ' + r.价 + ' 元石' : '不在货单'));
  });
  const high = mats.filter(m => Number(m.转数) >= 4);
  log('货单里 4~5 转材料：' + high.length + ' 条（寨铺应为 0）');
  log('错误汇总：' + JSON.stringify(errs.slice(-5)));
  try { ws.close(); } catch (_) {}
  process.exit(0);
})().catch(e => { log('异常 ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { log('（超时）'); process.exit(0); }, 240000);