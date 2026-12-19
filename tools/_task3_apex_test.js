/* =============================================================================
 * Task #3（管家 / 炼道大阵）第一层 QA：隔离副本 + 不同 PORT 实连
 * 用法：node tools/_task3_apex_test.js
 * 纪律：正式 server/index.js 不加任何测试后门；本脚本只把补丁写进隔离副本
 *       _test_task3_apex_20261218/，用独立 DB 与 PORT 启动真实服务端。
 * 断言输出：明确列出 PASS / FAIL 数量，不以「通过」笼统带过。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_task3_apex_20261218');
const PORT = 8793;
const SIX = JSON.parse(fs.readFileSync(path.join(ROOT, '配置_六转玩法.json'), 'utf8'));
const FEE = SIX.管家.雇佣月费.按品级;
const FEE_FIELD = SIX.管家.雇佣月费.字段 || SIX.货币口径.管家字段;
const ARRAY_BONUS = SIX.炼道大阵.加成.按品级;
const ARRAY_KEY = SIX.炼道大阵.建筑.键;
const EPS = 1e-9;

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 0. 五份同源 client 的 inline script 语法 + sha256 同源校验 ---------- */
const CLIENTS = [
  'app/src/main/assets/client.html', 'server/client.html', 'styles/base/client.html',
  'runtime/server/client.html', 'runtime/android/app/src/main/assets/client.html'
];
function checkClients() {
  const crypto = require('crypto'), os = require('os');
  const hashes = CLIENTS.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex'));
  const chkServer = cp.spawnSync(process.execPath, ['--check', path.join(ROOT, 'server', 'index.js')], { encoding: 'utf8' });
  ok('server/index.js node --check', chkServer.status === 0, (chkServer.stderr || '').slice(0, 200));
  ok('五份 client 同源（sha256 一致）', new Set(hashes).size === 1, hashes[0].slice(0, 16) + '…');
  for (const rel of CLIENTS) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m, n = 0; const bad = [];
    while ((m = re.exec(html))) {
      if (/\bsrc\s*=/.test(m[1]) || /text\/(css|plain)/i.test(m[1])) continue;
      n++;
      const f = path.join(os.tmpdir(), 't3_client_inline_' + n + '.js');
      fs.writeFileSync(f, m[2], 'utf8');
      const r = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
      if (r.status !== 0) bad.push(n + ':' + (r.stderr || '').split('\n')[0]);
    }
    ok('inline script node --check · ' + rel, bad.length === 0, n + ' scripts' + (bad.length ? ' / ' + bad.join(';') : ''));
  }
}

/* ---------- 1. 搭隔离副本（只复制运行必需文件，不碰正式目录） ---------- */
function copyIf(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
function buildSandbox() {
  fs.rmSync(DEST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DEST, 'server'), { recursive: true });
  fs.mkdirSync(path.join(DEST, 'config'), { recursive: true });
  fs.mkdirSync(path.join(DEST, 'data'), { recursive: true });
  fs.mkdirSync(path.join(DEST, 'hotfix'), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (!fs.statSync(s).isFile()) continue;
    if (!/\.(js|json)$/.test(n) || n === 'package.json') continue;
    copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) {
    for (const n of fs.readdirSync(path.join(ROOT, dir))) {
      const s = path.join(ROOT, dir, n);
      if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
    }
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  // 正式 server/ 目录只放 index.js + 静态资源；ws/store/tap 等运行模块在 runtime/server/
  const alt = path.join(ROOT, 'runtime', 'server');
  for (const n of fs.readdirSync(alt)) {
    const s = path.join(alt, n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  copyIf(path.join(ROOT, 'hotfix', 'manifest.json'), path.join(DEST, 'hotfix', 'manifest.json'));
  // 校验：隔离副本确实拿到了最新权威表与服务端
  const cfg = JSON.parse(fs.readFileSync(path.join(DEST, '配置_六转玩法.json'), 'utf8'));
  ok('隔离副本读到最新货币口径', cfg.货币口径.管家字段 === 'p.stones' && (cfg.管家.雇佣月费.字段 === 'p.stones'),
    '字段=' + cfg.管家.雇佣月费.字段);
  ok('正式 server 无测试后门', !fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8').includes("case 't3_setup'"));

  // 仅给隔离副本注入测试意图
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const whitelistAnchor = "for (const _t of ['steward_hire', 'steward_set', 'steward_fire']) INTENTS.add(_t);";
  if (!src.includes(whitelistAnchor)) throw new Error('隔离副本白名单锚点缺失');
  src = src.replace(whitelistAnchor, whitelistAnchor +
    "\nfor (const _t of ['t3_setup', 't3_state', 't3_month', 't3_move', 't3_setstones', 't3_settle']) INTENTS.add(_t);");
  const switchAnchor = '  switch (type) {';
  if (!src.includes(switchAnchor)) throw new Error('隔离副本 switch 锚点缺失');
  src = src.replace(switchAnchor, switchAnchor + `
    /* ==== TEST ONLY：仅存在于隔离副本，正式服务端无这些 case ==== */
    case 't3_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = Math.floor(Number(msg.day) || 0);
      p.ascended = true; p.zhuan = 6; p.xiao = 0; p.fight = null; p.guRefine = null; p.killmoveDeduce = null;
      const a = apertureInit(p, String(msg.grade || '中'));
      a.上次结算月 = Math.floor(WORLD.days / 30);
      a.建筑 = Array.isArray(msg.buildings) ? msg.buildings.map(x => Object.assign({}, x)) : [];
      a.位置 = msg.pos ? Object.assign({}, msg.pos) : { 行: 0, 列: 0 };
      a.灵田 = [];
      p.inAperture = msg.inAperture !== false;
      p.aperturePos = Object.assign({}, a.位置);
      p.stones = Math.max(0, Math.floor(Number(msg.stones) || 0));
      p.xianyuanStone = Math.max(0, Math.floor(Number(msg.xianyuanStone) || 0));
      p.xianyuan = Math.max(0, Math.floor(Number(msg.xianyuan) || 0));
      p.zhenyuan = Math.max(0, Math.floor(Number(msg.zhenyuan) || 2000));
      p.zhenyuanMax = Math.max(p.zhenyuan, 5000);
      p.inventory = Object.assign({}, msg.inventory || {});
      p.bag = Array.isArray(msg.bag) ? msg.bag.slice() : [];
      p.equipped = []; p.damagedGu = {}; p.refineJobs = []; p.仙材账本 = {};
      savePlayer(p); push(p);
      client.send({ type: 't3_ack', ok: true }); break;
    }
    case 't3_setstones': {
      const p = playerOf(client.accountId); if (!p) break;
      if (msg.stones != null) p.stones = Math.max(0, Math.floor(Number(msg.stones)));
      if (msg.xianyuanStone != null) p.xianyuanStone = Math.max(0, Math.floor(Number(msg.xianyuanStone)));
      savePlayer(p); push(p); client.send({ type: 't3_ack', ok: true }); break;
    }
    case 't3_month': {
      const p = playerOf(client.accountId); if (!p) break;
      const m = Math.floor(Number(msg.month));
      WORLD.days = m * 30 + 1;   // month 号与 apertureDaily 的 floor(days/30) 对齐
      apertureDaily(p); savePlayer(p); push(p);
      client.send({ type: 't3_ack', month: m }); break;
    }
    case 't3_move': {
      const p = playerOf(client.accountId); if (!p) break;
      const pos = { 行: Math.floor(Number(msg.行) || 0), 列: Math.floor(Number(msg.列) || 0) };
      p.inAperture = true; p.aperturePos = pos; p.aperture.位置 = Object.assign({}, pos);
      savePlayer(p); push(p); client.send({ type: 't3_ack', pos }); break;
    }
    case 't3_settle': {
      const p = playerOf(client.accountId); if (!p) break;
      if (msg.days != null) WORLD.days = Math.floor(Number(msg.days));
      if (msg.keepLast && (p.refineJobs || []).length) {
        p.refineJobs[p.refineJobs.length - 1].untilDays = WORLD.days + 10000;
      }
      const before = (p.refineJobs || []).map(j => j.率);
      settleRefineJobs(p); savePlayer(p); push(p);
      client.send({ type: 't3_ack', before, after: (p.refineJobs || []).map(j => j.率) }); break;
    }
    case 't3_state': {
      const p = playerOf(client.accountId); if (!p) break;
      client.send({ type: 't3_state', stones: p.stones, xianyuanStone: p.xianyuanStone,
        xianyuan: p.xianyuan, inventory: Object.assign({}, p.inventory || {}),
        灵田: (p.aperture && p.aperture.灵田 || []).map(x => Object.assign({}, x)),
        管家: p.aperture && p.aperture.管家 ? JSON.parse(JSON.stringify(p.aperture.管家)) : null,
        炼道大阵: p.aperture ? JSON.parse(JSON.stringify(arrayStandInfo(p))) : null,
        refineJobs: (p.refineJobs || []).map(j => ({ 率: j.率, 阵法加成: j.阵法加成 || 0, 阵法品级: j.阵法品级 || '' })),
        结算月: p.aperture ? p.aperture.上次结算月 : null }); break;
    }`);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 300));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

/* ---------- 2. WS 小客户端 ---------- */
class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  login(id) {
    this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id });
    return this.wait('snapshot', 8000);
  }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 't3a-' + Date.now() + '-' + (++this.seq) }, o))); }
  async wait(type, ms = 8000, pred = null) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = this.buf.findIndex(m => m.type === type && (!pred || pred(m)));
      if (i >= 0) return this.buf.splice(i, 1)[0];
      await sleep(30);
    }
    throw new Error('wait timeout: ' + type);
  }
  async intent(o, ackType = 't3_ack') { this.send(o); return await this.wait(ackType); }
  close() { try { this.ws.close(); } catch (e) {} }
}

(async () => {
  console.log('=== Task #3 QA：管家 + 炼道大阵（隔离服 PORT=' + PORT + '） ===');
  checkClients();
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], {
    cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 't3.db'), QM_TEST_SEC_PER_DAY: '3600' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let serverLog = '';
  child.stdout.on('data', d => { serverLog += d.toString(); });
  child.stderr.on('data', d => { serverLog += d.toString(); });
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); }
    }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + serverLog.slice(-2000));

    /* ---------- A. 管家：雇佣扣费 / 月结产出 ---------- */
    const A = new C(); clients.push(A); await A.connect(); await A.login('t3fee');
    await A.intent({ type: 't3_setup', grade: '中', day: 0, stones: 500, xianyuanStone: 77,
      xianyuan: 100, buildings: [{ 键: '灵田', 行: 2, 列: 2, 高: 2, 宽: 2, 日: 0 }], pos: { 行: 0, 列: 0 } });
    A.send({ type: 'steward_hire' }); await sleep(150);
    let s = await A.intent({ type: 't3_state' }, 't3_state');
    ok('管家雇佣扣费=表值', s.stones === 500 - FEE['中'], 'stones ' + s.stones + ' / 期望 ' + (500 - FEE['中']));
    ok('管家扣的是 p.stones，不动仙元石', s.xianyuanStone === 77, 'xianyuanStone=' + s.xianyuanStone);
    ok('雇佣后账本启用且跳过当月重复扣费', s.管家 && s.管家.启用 === true && s.管家.结算月 === 0,
      '结算月=' + (s.管家 && s.管家.结算月));
    A.send({ type: 'steward_set', 策略: { 种植清单: ['枣焰'], 优先级: [1], 库存上限: 9, 成熟自动收: true } }); await sleep(150);
    await A.intent({ type: 't3_month', month: 1 });
    s = await A.intent({ type: 't3_state' }, 't3_state');
    ok('月结再次按表扣月费', s.stones === 500 - 2 * FEE['中'],
      'stones=' + s.stones + ' / 管家结算月=' + s.管家.结算月 + ' / 窍结算月=' + s.结算月);
    ok('月结仙元石保持不变（双货币隔离）', s.xianyuanStone === 77, 'xianyuanStone=' + s.xianyuanStone);
    ok('月结自动播种发生', s.管家.本月播种 >= 1, '本月播种=' + s.管家.本月播种);
    ok('月结自动产出发生', s.管家.本月产出 >= 1 && (s.inventory['枣焰'] || 0) >= 1,
      '产出=' + s.管家.本月产出 + ' / 库存枣焰=' + (s.inventory['枣焰'] || 0));

    /* ---------- B. 库存上限阻断播种 ---------- */
    const B = new C(); clients.push(B); await B.connect(); await B.login('t3cap');
    await B.intent({ type: 't3_setup', grade: '中', day: 0, stones: 200, xianyuan: 100,
      inventory: { 枣焰: 9 }, buildings: [{ 键: '灵田', 行: 2, 列: 2, 高: 2, 宽: 2, 日: 0 }], pos: { 行: 0, 列: 0 } });
    B.send({ type: 'steward_hire' }); await sleep(150);
    B.send({ type: 'steward_set', 策略: { 种植清单: ['枣焰'], 优先级: [1], 库存上限: 9, 成熟自动收: true } }); await sleep(150);
    await B.intent({ type: 't3_month', month: 1 });
    let sb = await B.intent({ type: 't3_state' }, 't3_state');
    ok('库存达上限时不再播种', sb.管家.本月播种 === 0, '本月播种=' + sb.管家.本月播种);

    /* ---------- C. 欠费：停工不停已种 / 可手动 gather / 连续 3 月停用 ---------- */
    const D = new C(); clients.push(D); await D.connect(); await D.login('t3arrears');
    await D.intent({ type: 't3_setup', grade: '中', day: 0, stones: FEE['中'], xianyuan: 20,
      buildings: [{ 键: '灵田', 行: 2, 列: 2, 高: 2, 宽: 2, 日: 0 }], pos: { 行: 0, 列: 0 } });
    D.send({ type: 'steward_hire' }); await sleep(150);
    D.send({ type: 'aperture_action', op: 'plant', 灵植: '胎魂草' }); await sleep(150);
    let sd0 = await D.intent({ type: 't3_state' }, 't3_state');
    const plantedBefore = sd0.灵田.length;
    await D.intent({ type: 't3_setstones', stones: 0 });
    await D.intent({ type: 't3_month', month: 1 });
    sd0 = await D.intent({ type: 't3_state' }, 't3_state');
    ok('欠费不停已种（灵田未被清空）', sd0.灵田.length === plantedBefore,
      '欠费前=' + plantedBefore + ' / 欠费后=' + sd0.灵田.length);
    ok('欠费月计数递增且策略保留', sd0.管家.欠费月 === 1 && sd0.管家.策略.种植清单.length > 0,
      '欠费月=' + sd0.管家.欠费月);
    ok('欠费月不自动播种', sd0.管家.本月播种 === 0, '本月播种=' + sd0.管家.本月播种);
    D.send({ type: 'aperture_action', op: 'gather' }); await sleep(150);
    sd0 = await D.intent({ type: 't3_state' }, 't3_state');
    ok('欠费期间玩家仍可手动收已成熟灵田', (sd0.inventory['胎魂草'] || 0) >= 1,
      '库存胎魂草=' + (sd0.inventory['胎魂草'] || 0));
    await D.intent({ type: 't3_month', month: 3 });
    sd0 = await D.intent({ type: 't3_state' }, 't3_state');
    ok('连续欠费 3 月自动停用', sd0.管家.启用 === false && sd0.管家.欠费月 === 0,
      '启用=' + sd0.管家.启用 + ' / 欠费月=' + sd0.管家.欠费月);
    ok('自动停用后策略仍保留', sd0.管家.策略 && sd0.管家.策略.种植清单.length > 0);

    /* ---------- D. 跨月补结幂等 ---------- */
    const E = new C(); clients.push(E); await E.connect(); await E.login('t3idem');
    await E.intent({ type: 't3_setup', grade: '小', day: 0, stones: 150, xianyuanStone: 55, xianyuan: 100,
      buildings: [{ 键: '灵田', 行: 2, 列: 2, 高: 2, 宽: 2, 日: 0 }], pos: { 行: 0, 列: 0 } });
    E.send({ type: 'steward_hire' }); await sleep(150);
    const afterHire = 150 - FEE['小'];
    await E.intent({ type: 't3_month', month: 3 });       // 一次补 3 个月
    let se = await E.intent({ type: 't3_state' }, 't3_state');
    const caught = se.stones;
    ok('跨 3 月补结只扣 3 次月费', caught === afterHire - 3 * FEE['小'],
      '期望=' + (afterHire - 3 * FEE['小']) + ' / 实测=' + caught);
    const invCaught = se.inventory['枣焰'] || 0;
    await E.intent({ type: 't3_month', month: 3 });       // 同月重复触发
    se = await E.intent({ type: 't3_state' }, 't3_state');
    ok('同月重复月结不重复扣费', se.stones === caught, 'stones=' + se.stones);
    ok('同月重复月结不重复发材料', (se.inventory['枣焰'] || 0) === invCaught,
      '枣焰=' + (se.inventory['枣焰'] || 0) + ' / 原=' + invCaught);
    ok('跨月补结仙元石仍不变', se.xianyuanStone === 55, 'xianyuanStone=' + se.xianyuanStone);

    /* ---------- E. 炼道大阵：站位 / 多座 / 结算不二次加成 ---------- */
    const R = new C(); clients.push(R); await R.connect(); await R.login('t3array');
    const arrFields = [
      { 键: ARRAY_KEY, 行: 5, 列: 5, 高: 3, 宽: 3, 日: 0 },
      { 键: ARRAY_KEY, 行: 10, 列: 10, 高: 3, 宽: 3, 日: 0 }
    ];
    const bag = ['金杯银盏蛊', '旁推侧引蛊', '移步换形蛊',
      '金杯银盏蛊', '旁推侧引蛊', '移步换形蛊',
      '金杯银盏蛊', '旁推侧引蛊', '移步换形蛊'];
    await R.intent({ type: 't3_setup', grade: '中', day: 0, stones: 3000, xianyuanStone: 999, xianyuan: 10,
      zhenyuan: 3000, buildings: arrFields, pos: { 行: 0, 列: 0 },
      inventory: { 元石: 5 }, bag });
    R.send({ type: 'refine_start', id: 'HL017' });
    const errMiss = await R.wait('error', 8000, m => /站到炼道大阵/.test(m.msg || '')).catch(() => null);
    let sr = await R.intent({ type: 't3_state' }, 't3_state');
    const rateMiss = sr.refineJobs.length ? sr.refineJobs[0].率 : null;
    ok('不在阵法格仍能发起合炼（不拦截）', rateMiss !== null, '率=' + rateMiss);
    ok('不满足站位时发出提示且不加成', !!errMiss && Math.abs((sr.refineJobs[0] || {}).阵法加成 || 0) < EPS,
      '提示=' + (errMiss && errMiss.msg));
    await R.intent({ type: 't3_move', 行: 6, 列: 6 });
    R.send({ type: 'refine_start', id: 'HL017' });
    await sleep(300);
    sr = await R.intent({ type: 't3_state' }, 't3_state');
    const rateHit = sr.refineJobs.length > 1 ? sr.refineJobs[1].率 : null;
    ok('站位命中后 job 记录加成', rateHit !== null && Math.abs(sr.refineJobs[1].阵法加成 - ARRAY_BONUS['中']) < EPS,
      '阵法加成=' + (sr.refineJobs[1] && sr.refineJobs[1].阵法加成));
    ok('命中/不命中 _rate 差值 = 表值加成', rateHit !== null &&
      Math.abs((rateHit - rateMiss) - ARRAY_BONUS['中']) < EPS,
      '差值=' + (rateHit !== null ? (rateHit - rateMiss) : 'NA') + ' / 期望=' + ARRAY_BONUS['中']);
    await R.intent({ type: 't3_move', 行: 11, 列: 11 });
    R.send({ type: 'refine_start', id: 'HL017' });
    await sleep(300);
    sr = await R.intent({ type: 't3_state' }, 't3_state');
    const rateSecond = sr.refineJobs.length > 2 ? sr.refineJobs[2].率 : null;
    ok('多座大阵命中只取一座、不叠加', rateSecond !== null && Math.abs(rateSecond - rateHit) < EPS,
      '第二座率=' + rateSecond + ' / 第一座率=' + rateHit);
    const stAck = await R.intent({ type: 't3_settle', days: 100000, keepLast: true });
    ok('settleRefineJobs 不二次加成（保留 job 率不变）',
      Array.isArray(stAck.after) && stAck.after.length === 1 &&
      Math.abs(stAck.after[0] - rateHit) < EPS,
      '结算前=' + JSON.stringify(stAck.before) + ' / 结算后=' + JSON.stringify(stAck.after));
    const srcFormal = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
    const settleBody = srcFormal.slice(srcFormal.indexOf('function settleRefineJobs'), srcFormal.indexOf('/**', srcFormal.indexOf('function settleRefineJobs') + 10));
    ok('settleRefineJobs 静态源码无阵法加算',
      !/炼道大阵|阵法加成/.test(settleBody) && /j\.率/.test(settleBody));

    if (fail) { console.log('服务端日志尾部：\n' + serverLog.slice(-2500)); process.exitCode = 1; }
  } catch (e) {
    fail++;
    console.error('FATAL: ' + (e && e.stack || e));
    console.log('服务端日志尾部：\n' + serverLog.slice(-3000));
    process.exitCode = 1;
  } finally {
    console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
    if (fail) process.exitCode = 1;
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
})();
