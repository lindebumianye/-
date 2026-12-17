// v0.5.43 线上冒烟：开窍 → 走到本寨商铺 → 拉货单 → 校验多档材料与买价
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0543', pass = 'test1234', nick = '烟测0543', code = 'TEST-ONLY';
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

  // 行商（世界层）：4~5 转材料是否在随机货架上
  const pd = W().peddler;
  if (pd && pd.mats) {
    const hi = pd.mats.filter(m => Number(m.转数) >= 4);
    log('行商货架 ' + pd.mats.length + ' 件，其中 4~5 转 ' + hi.length + ' 件：' + hi.slice(0, 4).map(m => m['名称'] + '(' + m.转数 + '转/' + m['价'] + ')').join('、'));
  } else log('行商：当前位置没有行商（正常，行商只在小寨/商队棚户）');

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
  if (!brief) return log('✗ 快照没有货单摘要');

  ws.send(JSON.stringify({ type: 'bld_stock', event_id: evid() }));
  if (!(await until(() => !!stock, 6000))) return log('✗ bld_stock 没回包');
  const mats = stock.mat || [];
  const byT = {}; mats.forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
  log('货单 kind=' + stock.kind + ' tier=' + stock.tier + ' 材料 ' + mats.length + ' 条，转分布 ' + JSON.stringify(byT));
  const wanted = ['月兰花瓣', '月兰花瓣（二转）', '月兰花瓣（三转）', '玉石', '玉石（二转）', '兽皮（二转）'];
  wanted.forEach(n => {
    const r = mats.find(x => x['名称'] === n);
    log('  ' + n + ' → ' + (r ? r.转数 + '转 / ' + r.价 + ' 元石 / ' + (r.品相 || '凡') : '不在货单'));
  });
  const high = mats.filter(m => Number(m.转数) >= 4);
  log('货单里 4~5 转材料：' + high.length + ' 条（寨铺应该为 0）');

  // 买一份二转月兰花瓣（45 元石，测试号只有 10 → 应回「元石不足」而不是「没有这种料」）
  ws.send(JSON.stringify({ type: 'bld_buy', item: '月兰花瓣（二转）', qty: 1, event_id: evid() }));
  await wait(900);
  log('买月兰花瓣（二转）→ ' + JSON.stringify(errs.slice(-1)));

  log('错误汇总：' + JSON.stringify(errs.slice(-5)));
  try { ws.close(); } catch (_) {}
  process.exit(0);
})().catch(e => { log('异常 ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { log('（超时）'); process.exit(0); }, 240000);