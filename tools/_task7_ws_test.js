/* Task #7 独立实连验证：隔离副本 PORT=8797，WS 真连。
 * 覆盖：新 intent 拒绝/成功、四渠道、日/月上限、防刷、全量仙材可达、凡铺回归、codex 条数。
 * 脚本自启隔离服：刷新 _test_task7_20261218 数据副本（保留其中 task7_* 测试钩子）后启动；
 * 若 PORT=8797 已在监听则复用现有服务，不误杀他人进程。 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8797;
const SANDBOX = path.join(ROOT, '_test_task7_20261218');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, '仙材渠道.json'), 'utf8').replace(/^\uFEFF/, ''));
const TJ = JSON.parse(fs.readFileSync(path.join(ROOT, '材料图鉴.json'), 'utf8').replace(/^\uFEFF/, ''));
/* 条数期望一律读配置表权威字段：仙材 21→24→27、图鉴 81→86→89 扩容后自动跟随 */
const EXPECT_XC = Number((CFG.覆盖自检 || {}).材料数);
const EXPECT_CODEX = Number((TJ.meta || {}).标称总数);
const NAMES = CFG.材料.map(m => m.材料名);
const META = Object.fromEntries(CFG.材料.map(m => [m.材料名, {
  z: m.仙转数, hooks: (m.挂点 || []).map(h => h.T)
}]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, got = [], seq = 0;
const send = o => ws.send(JSON.stringify(Object.assign(
  { event_id: 't7-' + (++seq) + '-' + Math.random().toString(36).slice(2) }, o)));
async function wait(type, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const i = got.findIndex(m => m.type === type);
    if (i >= 0) return got.splice(i, 1)[0];
    await sleep(25);
  }
  throw new Error('timeout waiting ' + type);
}
async function call(o) {
  send(o);
  const r = await wait('task7_result');
  if (r.error) throw new Error(r.error);
  return r;
}
async function err(o, ms = 3000) { send(o); return await wait('error', ms); }
const R = [];
function ok(name, pass, detail) { R.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) }); }

/* 端口连通性探测：只 connect 不 listen，避免与占用 8797 的进程抢占端口 */
function canConnect(port) {
  return new Promise(resolve => {
    const s = require('net').connect(port, '127.0.0.1');
    const done = v => { try { s.destroy(); } catch (e) {} resolve(v); };
    s.once('connect', () => done(true));
    s.once('error', () => done(false));
    s.setTimeout(300, () => done(false));
  });
}

/* 自启隔离服：把当前权威数据刷新进隔离副本（副本 server/index.js 内已注入 task7_* 钩子），
 * 再在 PORT 上启动。这样扩容后脚本与服务端读同一份数据，不会连到陈旧服误报。 */
async function startIsolatedServer() {
  if (await canConnect(PORT)) { console.log('[setup] PORT ' + PORT + ' 已在监听，复用现有服务'); return null; }
  const hookServer = path.join(SANDBOX, 'server', 'index.js');
  if (!fs.existsSync(hookServer)) throw new Error('隔离服缺失（须含 task7_* 钩子）: ' + hookServer);
  // 只刷新数据文件，保留副本里带测试钩子的 server/index.js
  for (const n of fs.readdirSync(ROOT)) {
    if (!/\.json$/.test(n) || n === 'package.json') continue;
    fs.copyFileSync(path.join(ROOT, n), path.join(SANDBOX, n));
  }
  for (const dir of ['config']) {
    const dst = path.join(SANDBOX, dir);
    if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
    for (const n of fs.readdirSync(path.join(ROOT, dir))) {
      if (/\.json$/.test(n)) fs.copyFileSync(path.join(ROOT, dir, n), path.join(dst, n));
    }
  }
  const child = cp.spawn(process.execPath, ['server/index.js'], {
    cwd: SANDBOX,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(SANDBOX, 'data', 't7_ws.db'), QM_TEST_SEC_PER_DAY: '3600' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  child.stdout.on('data', d => { log += d.toString(); });
  child.stderr.on('data', d => { log += d.toString(); });
  let up = false;
  for (let i = 0; i < 80 && !up; i++) {
    if (child.exitCode != null) break;
    up = await canConnect(PORT);
    if (!up) await sleep(100);
  }
  if (!up) throw new Error('隔离服未能在 PORT ' + PORT + ' 启动\n' + log.slice(-1500));
  console.log('[setup] 隔离服已启动 PORT=' + PORT + '（仙材 ' + EXPECT_XC + ' / 图鉴 ' + EXPECT_CODEX + '）');
  return child;
}
let serverChild = null;
const stopServer = () => { if (serverChild) { try { serverChild.kill('SIGTERM'); } catch (e) {} serverChild = null; } };

(async () => {
  serverChild = await startIsolatedServer();
  ws = new WebSocket('ws://127.0.0.1:' + PORT);
  ws.onmessage = e => { try { got.push(JSON.parse(e.data)); } catch (x) {} };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const _uid = Date.now().toString().slice(-8);
  send({ type: 'hello', account_id: 'task7_' + _uid, password: 'test1234',
    code: 'QINGMAO-2026', nick: '仙材测试' + _uid });
  await wait('snapshot', 10000);

  // ---------- 1. 门槛拒绝 ----------
  let e = await err({ type: 'baohuang_buy', 材料: '光阴河水' });
  ok('未升仙·宝黄天拒绝', /升仙/.test(e.msg), e.msg);
  e = await err({ type: 'tianting_exchange', 材料: '光明华轮火' });
  ok('未升仙·天庭拒绝', /升仙/.test(e.msg), e.msg);
  await call({ type: 'task7_setup', 品级: '上', 天: 0, 仙元石: 0, 功勋: 0, 清新账本: true });
  let pick = '';
  for (let mo = 0; mo < 20 && !pick; mo++) {
    const sr = await call({ type: 'task7_hook', hook: '查挂牌', 月: mo });
    if (sr.got.length) pick = sr.got[0];
  }
  e = await err({ type: 'baohuang_buy', 材料: pick });
  ok('升仙但仙元石不足·拒绝', /仙元石不足/.test(e.msg), e.msg);
  e = await err({ type: 'task7_no_such_intent' });
  ok('未知意图被白名单拒绝', /未知意图/.test(e.msg), e.msg);

  // ---------- 2. 宝黄天：挂牌 + 扣费 + 月上限 + 防刷 ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 仙元石: 5000, 功勋: 50000, 清新账本: true });
  let nine = null, saleMonth = -1;
  for (let mo = 0; mo < 120 && !nine; mo++) {
    const r = await call({ type: 'task7_hook', hook: '查挂牌', 月: mo });
    nine = r.got.find(n => META[n].z === 9);
    if (nine) saleMonth = mo;
  }
  ok('9转宝黄天存在挂牌月', !!nine, nine + '@月' + saleMonth);
  await call({ type: 'task7_setup', 品级: '特等', 天: saleMonth * 30, 仙元石: 5000, 功勋: 50000, 清新账本: true });
  const s0 = (await call({ type: 'task7_hook', hook: '查挂牌', 月: saleMonth })).stone;
  send({ type: 'baohuang_buy', 材料: nine }); await sleep(220);
  let r = await call({ type: 'task7_hook', hook: '无' });
  ok('宝黄天购买成功', (r.inv[nine] || 0) === 1, 'inv=' + (r.inv[nine] || 0));
  ok('宝黄天扣仙元石=64', s0 - r.stone === 64, '花费=' + (s0 - r.stone));
  ok('宝黄天月账本=1', r.ledger['宝黄天月'] && r.ledger['宝黄天月'][nine] === 1,
    JSON.stringify(r.ledger['宝黄天月']));
  send({ type: 'baohuang_buy', 材料: nine }); await sleep(200);
  e = await wait('error', 3000);
  ok('宝黄天9转月上限=1', /上限/.test(e.msg), e.msg);
  // 同材料换月仍未在售时不变（同 seed 同月复算）—— 重复请求不改变挂牌结果
  const h1 = await call({ type: 'task7_hook', hook: '查挂牌', 月: saleMonth });
  const h2 = await call({ type: 'task7_hook', hook: '查挂牌', 月: saleMonth });
  ok('挂牌按月seed稳定', JSON.stringify(h1.got) === JSON.stringify(h2.got), h1.got.length + '条');

  // ---------- 3. 天庭：9转兑换 + 功勋/仙元石 + 日上限 ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 仙元石: 5000, 功勋: 50000, 清新账本: true });
  const t0 = await call({ type: 'task7_hook', hook: '无' });
  const before9 = t0.inv['光明华轮火'] || 0;
  send({ type: 'tianting_exchange', 材料: '光明华轮火' }); await sleep(220);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('天庭9转兑换成功', (r.inv['光明华轮火'] || 0) - before9 === 1,
    '增量=' + ((r.inv['光明华轮火'] || 0) - before9));
  ok('天庭扣功勋800', t0.merit - r.merit === 800, '花费=' + (t0.merit - r.merit));
  ok('天庭扣仙元石96', t0.stone - r.stone === 96, '花费=' + (t0.stone - r.stone));
  send({ type: 'tianting_exchange', 材料: '惊涛升龙火' }); await sleep(200);
  e = await wait('error', 3000);
  ok('天庭日上限=1', /上限/.test(e.msg), e.msg);
  // 失败的那次不应扣费
  const t1 = await call({ type: 'task7_hook', hook: '无' });
  ok('日上限拒绝不扣费', t1.merit === r.merit && t1.stone === r.stone, '功勋' + t1.merit + '/石' + t1.stone);

  // ---------- 3b. 仙元石落点 + 凝结/吸收回归（Task #8 bug 修复） ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 仙元石: 500, 功勋: 50000, 清新账本: true });
  const st0 = await call({ type: 'task7_hook', hook: '无' });
  send({ type: 'tianting_exchange', 材料: '仙元石' }); await sleep(220);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('仙元石兑换落 p.xianyuanStone', r.stone - st0.stone === 1, '增量=' + (r.stone - st0.stone));
  ok('仙元石不写 inventory 死条目', !r.inv['仙元石'], JSON.stringify(r.inv['仙元石'] || null));
  ok('仙元石兑换只扣功勋100', st0.merit - r.merit === 100, '功勋差=' + (st0.merit - r.merit));
  const beforeCond = r.stone;
  send({ type: 'aperture_action', op: 'condense', count: 2 }); await sleep(200);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('仙元凝结不受影响', r.stone - beforeCond === 2, '增量=' + (r.stone - beforeCond));
  const beforeAbs = r.stone;
  send({ type: 'aperture_action', op: 'absorb', count: 1 }); await sleep(200);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('仙元吸收不受影响', beforeAbs - r.stone === 1, '减量=' + (beforeAbs - r.stone));

  // ---------- 4. 矿脉抽取（挖矿动作 + 每格一次性） ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 清新账本: true });
  const mine = await call({ type: 'task7_hook', hook: '查矿脉' });
  const cell = mine.got[0];
  ok('矿脉格可定位', /^\d+,\d+$/.test(cell), cell);
  const [mr, mc] = String(cell).split(',').map(Number);
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 格: { 行: mr, 列: mc } });
  send({ type: 'aperture_action', op: 'mine' }); await sleep(220);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('挖矿执行无错', !!r, '日计=' + JSON.stringify(r.ledger['日计'] || {}));
  send({ type: 'aperture_action', op: 'mine' }); await sleep(180);
  e = await wait('error', 3000);
  ok('矿脉每格一次性', /已挖|采尽/.test(e.msg), e.msg);

  // ---------- 5. 灵田：仙材灵植可播种 + 5日收获抽取 ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 灵田: true, 清新账本: true });
  send({ type: 'aperture_action', op: 'plant', 灵植: '枣焰' }); await sleep(200);
  const planted = await wait('error', 900).catch(() => null);
  ok('仙材灵植可播种', !planted, planted ? planted.msg : '无错误');
  await call({ type: 'task7_setup', 品级: '特等', 天: 10, 灵田: true });
  send({ type: 'aperture_action', op: 'gather' }); await sleep(220);
  r = await call({ type: 'task7_hook', hook: '无' });
  ok('灵田收获执行无错', !!r && (r.inv['枣焰'] || 0) >= 1, '枣焰=' + (r.inv['枣焰'] || 0));

  // ---------- 6. 猎荒兽胜利 ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 清新账本: true });
  r = await call({ type: 'task7_hook', hook: '猎荒兽real' });
  ok('猎荒兽胜利抽取执行', r.got.includes('huang_win'), r.got.join('/'));

  // ---------- 7. 月结（真实 apertureDaily） ----------
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 清新账本: true, 重置月结: true });
  r = await call({ type: 'task7_hook', hook: '月结real', 天: 30 });
  ok('月结真实调用', r.got.some(x => /^月=/.test(x)), r.got.join('/'));
  const fudiUsed = (r.ledger['月计'] || {}).福地特产 || 0;
  ok('月结有产出且月上限≤特等4', fudiUsed > 0 && fudiUsed <= 4,
    '月计福地特产=' + fudiUsed);

  // ---------- 8. 全量仙材覆盖断言（条数读配置，四抽取 hook 采样 + 挂牌 + 天庭 intent） ----------
  ok('仙材条数=覆盖自检.材料数', NAMES.length === EXPECT_XC, NAMES.length + '/' + EXPECT_XC);
  await call({ type: 'task7_setup', 品级: '特等', 天: 0, 仙元石: 5000, 功勋: 50000, 清新账本: true });
  for (const h of ['矿脉', '灵田', '猎荒兽']) await call({ type: 'task7_hook', hook: h, 采样: 5000 });
  for (let i = 0; i < 10; i++) await call({ type: 'task7_hook', hook: '月结', 采样: 600 });
  await call({ type: 'task7_hook', hook: '宝黄天覆盖' });
  for (const n of NAMES.filter(n => META[n].hooks.includes('天庭'))) {
    await call({ type: 'task7_hook', hook: '重置天庭日计' });
    await call({ type: 'task7_setup', 品级: '特等', 天: 0, 仙元石: 5000, 功勋: 50000 });
    send({ type: 'tianting_exchange', 材料: n }); await sleep(130);
  }
  r = await call({ type: 'task7_hook', hook: '无' });
  const missing = NAMES.filter(n => !(r.ledger['件'] && r.ledger['件'][n] > 0));
  ok(NAMES.length + '条每条≥1条可执行来源', missing.length === 0,
    missing.length ? '缺：' + missing.join('、') : NAMES.length + '/' + NAMES.length + ' 账本有产出记录');
  const invNames = NAMES.filter(n => n !== '仙元石');
  const notInInv = invNames.filter(n => !(r.inv[n] > 0));
  ok('其余' + invNames.length + '条产物正确落 inventory', notInInv.length === 0,
    notInInv.length ? '缺：' + notInInv.join('、') : invNames.length + '/' + invNames.length + ' 背包条目存在');

  // ---------- 9. 回归：凡铺零仙材 / codex 条数=图鉴权威值 ----------
  const shop = await call({ type: 'task7_hook', hook: '查商铺' });
  ok('凡世商铺零仙材', shop.got.includes('仙材=0'), shop.got.join('/'));
  send({ type: 'codex_query', kind: '材料', cats: [], q: '' });
  const cx = await wait('codex');
  ok('codex 条数=图鉴.标称总数(' + EXPECT_CODEX + ')', cx.count === EXPECT_CODEX,
    'count=' + cx.count + ' / 期望=' + EXPECT_CODEX);
  ok('codex 仙材字段下发', (cx.items || []).some(x => x.仙材 && x.仙转数 != null),
    '仙材=' + (cx.items || []).filter(x => x.仙材).length);

  // ---------- 汇总 ----------
  const pass = R.filter(x => x.pass).length;
  console.log('\n===== TASK7 RESULT =====');
  for (const x of R) console.log((x.pass ? 'PASS ' : 'FAIL ') + x.name + (x.detail ? ' | ' + x.detail : ''));
  console.log('===== ' + pass + '/' + R.length + ' PASS =====');
  if (pass !== R.length) process.exitCode = 1;
  stopServer();
  ws.close();
})().catch(e => { console.error('FATAL', e.stack || e.message); if (ws) ws.close(); stopServer(); process.exitCode = 1; });
