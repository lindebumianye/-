// v0.5.42 线上冒烟：登录 → 快照 → 建筑数据 → npc_talk → building 各 act → bld_buy
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0542', pass = 'test1234', nick = '冒烟0542', code = 'TEST-ONLY';
let ev = 0;
const evid = () => 'e' + Date.now() + '_' + (++ev);
const out = [];
const log = (...a) => { const s = a.join(' '); out.push(s); console.log(s); };

const ws = new WebSocket(WS_URL);
let snap = null, lines = [], toasts = [], errs = [];
const wait = ms => new Promise(r => setTimeout(r, ms));

ws.onopen = () => {
  log('已连接');
  ws.send(JSON.stringify({ type: 'hello', account_id: id, code, password: pass, nick, event_id: evid() }));
};
ws.onmessage = e => {
  let m; try { m = JSON.parse(e.data); } catch (_) { return; }
  const t = m.type || '';
  if (t === 'snapshot' || t === 'init' || m.world) snap = m;
  if (t === 'npc_line') lines.push(m);
  if (t === 'toast') toasts.push(m.msg);
  if (t === 'error') errs.push(m.msg);
};
ws.onerror = e => log('WS错误', e.message || '');
ws.onclose = () => log('已断开');

(async () => {
  await wait(2500);
  if (!snap) { log('✗ 没收到快照'); return done(); }
  const w = snap.world || {};
  log('快照顶层字段：' + Object.keys(snap).join(','));
  log('world 字段（含 bld/bldStock？）：' + ['bld', 'bldStock'].map(k => k + '=' + (k in w)).join(' '));
  log('脚下地块 tile：' + JSON.stringify(snap.tile && snap.tile.name ? snap.tile.name : (w.tileName || '(无)')));
  log('world.bld = ' + JSON.stringify(w.bld));
  log('world.bldStock 件数 = ' + (w.bldStock ? (w.bldStock.gu || []).length + '蛊/' + (w.bldStock.mat || []).length + '料/@' + w.bldStock.价 : '无'));

  // 在视野里找一个建筑格
  const grid = w.grid || [];
  const me = w.me || snap.me || {};
  const pr = me.mapR != null ? me.mapR : w.mapR, pc = me.mapC != null ? me.mapC : w.mapC;
  log('我的坐标 r' + pr + 'c' + pc + '；可见网格 ' + (grid.length ? grid.length + 'x' + (grid[0] || []).length : '无'));
  const names = {};
  grid.forEach(row => (row || []).forEach(cell => { const n = cell && (cell.name || cell.t); if (n) names[n] = (names[n] || 0) + 1; }));
  log('视野内可见地块种类：' + Object.keys(names).slice(0, 18).join(' / '));

  // 尝试直接对话（若脚下不是建筑，应给出提示而不是崩溃）
  ws.send(JSON.stringify({ type: 'npc_talk', event_id: evid() }));
  await wait(700);
  ws.send(JSON.stringify({ type: 'building', act: 'rest', event_id: evid() }));
  ws.send(JSON.stringify({ type: 'building', act: 'news', event_id: evid() }));
  await wait(900);
  log('npc_talk 回包：' + (lines.length ? JSON.stringify(lines[0]) : '（无，可能脚下不是建筑）'));
  log('toast：' + JSON.stringify(toasts.slice(-4)));
  log('error：' + JSON.stringify(errs.slice(-4)));

  // 走向最近的建筑格
  let target = null;
  for (let r = 0; r < grid.length && !target; r++) for (let c = 0; c < (grid[r] || []).length; c++) {
    const cell = grid[r][c] || {}; const n = cell.name || cell.t || '';
    if (/客栈|酒肆|商铺|悬赏|家主阁|赌石|铁匠|税卡|客舍|藏蛊楼|演武|学堂|审案/.test(n)) { target = { r, c, n }; break; }
  }
  if (!target) { log('视野内没有建筑格，跳过着陆测试'); return done(); }
  log('目标建筑格：' + target.n + ' @ r' + target.r + 'c' + target.c + '（网格坐标，需换算世界坐标）');
  log('网格是否为世界绝对坐标待确认：snap.world.viewR=' + w.viewR + ' viewC=' + w.viewC);
  return done();
})().catch(e => { log('异常：' + (e && e.stack || e)); done(); });

function done() { try { ws.close(); } catch (_) {} }
setTimeout(() => { console.log('（超时收尾）'); process.exit(0); }, 20000);
process.on('exit', () => {});