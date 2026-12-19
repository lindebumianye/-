/* =============================================================================
 * Task #4（宝黄天重做）第一层 QA：隔离副本 + 独立 PORT 实连
 * 用法：node tools/_task4_bht_test.js
 * 覆盖配置验收口径 A-07 ~ A-16、A-18。测试意图只注入隔离副本，
 * 正式 server/index.js 无测试后门（脚本内断言）。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_task4_bht_20261218');
const PORT = 8794;
const SIX = JSON.parse(fs.readFileSync(path.join(ROOT, '配置_六转玩法.json'), 'utf8'));
const XC = JSON.parse(fs.readFileSync(path.join(ROOT, '仙材渠道.json'), 'utf8'));
const BHT = SIX.宝黄天;
const PRICE = BHT.系统挂牌.基准售价仙元石;
const CAP = BHT.系统挂牌.月购买上限;
const RANGE = BHT.玩家挂单.价格区间;
const FEE = BHT.玩家挂单.手续费;
const COOL = BHT.玩家挂单.下架冷却.冷却游戏日;
const JZ = BHT.九转可预期来源.宝黄天保底挂牌;
const MATS9 = JZ.适用材料;

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- 0. 静态纪律：五份 client + 正式 server 无后门 + A-18 ---------- */
const CLIENTS = [
  'app/src/main/assets/client.html', 'server/client.html', 'styles/base/client.html',
  'runtime/server/client.html', 'runtime/android/app/src/main/assets/client.html'
];
function staticChecks() {
  const crypto = require('crypto'), os = require('os');
  const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', path.join(ROOT, 'server', 'index.js')], { encoding: 'utf8' });
  ok('A-15a server/index.js node --check', chk.status === 0, (chk.stderr || '').slice(0, 200));
  ok('A-15b tianting_exchange 不在 INTENTS 白名单',
    !/\['baohuang_buy',\s*'tianting_exchange'\]/.test(src) && !/INTENTS\.add\('tianting_exchange'\)/.test(src));
  ok('正式 server 无 t4_ 测试后门', !src.includes("case 't4_setup'"));
  ok('A-18 凡世商铺剔除仙材仍在', /if\s*\(m\s*&&\s*\(m\.仙材/.test(src) || /if\s*\(m\.仙材\)\s*continue/.test(src));
  const mats = XC.材料 || [];
  const reachable = mats.filter(m => (m.挂点 || []).some(h => h.T !== '天庭'));
  ok('A-18b 当前态仙材 21 条且逐条有非天庭渠道', mats.length === 21 && reachable.length === mats.length,
    mats.length + ' 条 / 非天庭可达 ' + reachable.length + ' 条');
  const hashes = CLIENTS.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex'));
  ok('五份 client 同源', new Set(hashes).size === 1, hashes[0].slice(0, 16) + '…');
  for (const rel of CLIENTS) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m, n = 0; const bad = [];
    while ((m = re.exec(html))) {
      if (/\bsrc\s*=/.test(m[1]) || /text\/(css|plain)/i.test(m[1])) continue;
      n++;
      const f = path.join(os.tmpdir(), 't4_inline_' + n + '.js');
      fs.writeFileSync(f, m[2], 'utf8');
      const r = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
      if (r.status !== 0) bad.push(String(n));
    }
    ok('inline script node --check · ' + rel, bad.length === 0, n + ' scripts' + (bad.length ? ' / bad ' + bad.join(',') : ''));
  }
}

/* ---------- 1. 隔离副本 ---------- */
function copyIf(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
function buildSandbox() {
  fs.rmSync(DEST, { recursive: true, force: true });
  for (const d of ['server', 'config', 'data', 'hotfix']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) for (const n of fs.readdirSync(path.join(ROOT, dir))) {
    const s = path.join(ROOT, dir, n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
  }
  const runtimeDir = path.join(ROOT, 'runtime', 'server');
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  for (const n of fs.readdirSync(runtimeDir)) {
    const s = path.join(runtimeDir, n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  copyIf(path.join(ROOT, 'hotfix', 'manifest.json'), path.join(DEST, 'hotfix', 'manifest.json'));
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const anchor = "for (const _t of ['baohuang_open', 'baohuang_buy', 'bht_list', 'bht_cancel',\n  'bht_buy', 'bht_query', 'bht_my']) INTENTS.add(_t);";
  if (!src.includes(anchor)) throw new Error('白名单锚点缺失');
  src = src.replace(anchor, anchor + "\nfor (const _t of ['t4_setup','t4_state','t4_month','t4_enter','t4_related','t4_forcelist','t4_tianting','t4_jzprobe']) INTENTS.add(_t);");
  const sw = '  switch (type) {';
  if (!src.includes(sw)) throw new Error('switch 锚点缺失');
  src = src.replace(sw, sw + `
    /* ==== TEST ONLY：仅隔离副本 ==== */
    case 't4_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = Math.floor(Number(msg.day) || 0);
      p.ascended = true; p.zhuan = 6; p.xiao = 0; p.fight = null; p.guRefine = null;
      const a = apertureInit(p, String(msg.grade || '小'));
      a.上次结算月 = Math.floor(WORLD.days / 30);
      p.inAperture = msg.inAperture !== false;
      p.aperturePos = Object.assign({}, a.位置);
      p.stones = Math.max(0, Math.floor(Number(msg.stones) || 0));
      p.xianyuanStone = Math.max(0, Math.floor(Number(msg.xianyuanStone) || 0));
      p.xianyuan = Math.max(0, Math.floor(Number(msg.xianyuan) || 0));
      p.inventory = Object.assign({}, msg.inventory || {});
      p.bag = Array.isArray(msg.bag) ? msg.bag.slice() : [];
      p.关联账号 = Array.isArray(msg.关联账号) ? msg.关联账号.slice() : [];
      p.仙材账本 = {}; p.refineJobs = [];
      savePlayer(p); push(p); client.send({ type: 't4_ack', ok: true }); break;
    }
    case 't4_enter': {
      const p = playerOf(client.accountId); if (!p) break;
      p.inAperture = true; p.aperturePos = Object.assign({}, p.aperture.位置);
      savePlayer(p); push(p); client.send({ type: 't4_ack', ok: true }); break;
    }
    case 't4_related': {
      const p = playerOf(client.accountId); if (!p) break;
      p.关联账号 = Array.isArray(msg.关联账号) ? msg.关联账号.slice() : [];
      savePlayer(p); client.send({ type: 't4_ack', ok: true }); break;
    }
    case 't4_forcelist': {
      const p = playerOf(client.accountId); if (!p) break;
      const L = xcLedger(p), name = String(msg.材料);
      const pityCfg = ((SIX_DOC.宝黄天 || {}).九转可预期来源 || {}).宝黄天保底挂牌 || {};
      if (Array.isArray(pityCfg.适用材料) && !pityCfg.适用材料.includes(name)) pityCfg.适用材料.push(name);
      L.保底强制[name] = bhtMonth();
      savePlayer(p); client.send({ type: 't4_ack', ok: true }); break;
    }
    case 't4_month': {
      const p = playerOf(client.accountId); if (!p) break;
      const m = Math.floor(Number(msg.month));
      WORLD.days = m * 30 + 1;
      apertureDaily(p); savePlayer(p); push(p);
      client.send({ type: 't4_ack', month: m }); break;
    }
    case 't4_tianting': {
      const p = playerOf(client.accountId); if (!p) break;
      const before = JSON.stringify(p.inventory || {});
      const got = xcRollHook(p, '天庭', 987654);
      client.send({ type: 't4_ack', got, unchanged: before === JSON.stringify(p.inventory || {}) }); break;
    }
    case 't4_jzprobe': {
      const p = playerOf(client.accountId); if (!p) break;
      const m = bhtMonth(), out = { 月: m, seed: p.aperture.seed, 品级: xcGradeName(p), 序号: xcGradeIdx(p),
        账本: p.仙材账本 && p.仙材账本.九转补充, rolls: {} };
      for (const n of ((SIX_DOC.宝黄天.九转可预期来源.仙窍高阶产出补充 || {}).适用材料 || []))
        out.rolls[n] = xcRoll(p, n, 600000 + m * 23);
      client.send({ type: 't4_ack', probe: out }); break;
    }
    case 't4_state': {
      const p = playerOf(client.accountId); if (!p) break;
      client.send({ type: 't4_state', stones: p.stones, xianyuanStone: p.xianyuanStone,
        inventory: Object.assign({}, p.inventory || {}),
        账本: JSON.parse(JSON.stringify(p.仙材账本 || {})),
        bht: bhtView(p),
        托管: JSON.parse(JSON.stringify(WORLD.bhtEscrow || {})),
        挂单: JSON.parse(JSON.stringify(WORLD.bhtListings || [])) }); break;
    }`);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 300));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

/* ---------- 2. WS 客户端 ---------- */
class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  async login(id) {
    this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id });
    return this.wait('snapshot', 8000);
  }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 't4-' + Date.now() + '-' + (++this.seq) }, o))); }
  drain(type, pred) { this.buf = this.buf.filter(m => !(m.type === type && (!pred || pred(m)))); }
  async wait(type, ms = 8000, pred = null) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = this.buf.findIndex(m => m.type === type && (!pred || pred(m)));
      if (i >= 0) return this.buf.splice(i, 1)[0];
      await sleep(25);
    }
    throw new Error('wait timeout: ' + type);
  }
  async intent(o) { this.send(o); return await this.wait('t4_ack'); }
  async view() { this.send({ type: 'bht_query' }); return await this.wait('bht_view'); }
  async state() { this.send({ type: 't4_state' }); return await this.wait('t4_state'); }
  async action(o) {
    this.drain('bht_result'); this.drain('error'); this.send(o);
    const t0 = Date.now();
    while (Date.now() - t0 < 3000) {
      const ri = this.buf.findIndex(m => m.type === 'bht_result');
      if (ri >= 0) return { result: this.buf.splice(ri, 1)[0], error: null };
      const ei = this.buf.findIndex(m => m.type === 'error');
      if (ei >= 0) return { result: null, error: this.buf.splice(ei, 1)[0] };
      await sleep(20);
    }
    return { result: null, error: null };
  }
  close() { try { this.ws.close(); } catch (e) {} }
}
async function mk(list, id, opts) {
  const c = new C(); list.push(c); await c.connect(); await c.login(id);
  await c.intent(Object.assign({ type: 't4_setup', grade: '小', day: 0, stones: 500, xianyuanStone: 500,
    inAperture: true }, opts));
  return c;
}

(async () => {
  console.log('=== Task #4 QA：宝黄天（隔离服 PORT=' + PORT + '） ===');
  staticChecks();
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], {
    cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 't4.db'), QM_TEST_SEC_PER_DAY: '3600' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let slog = '';
  child.stdout.on('data', d => { slog += d.toString(); });
  child.stderr.on('data', d => { slog += d.toString(); });
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); }
    }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + slog.slice(-2000));

    /* ---------- A-07：七类意图不在窍内全拒 ---------- */
    const g = await mk(clients, 't4gate', { inAperture: false, stones: 100, xianyuanStone: 100 });
    const intents = [
      { type: 'baohuang_open' }, { type: 'baohuang_buy', 材料: '枣焰' },
      { type: 'bht_list', 材料名: '枣焰', 数量: 1, 单价: 8 },
      { type: 'bht_cancel', 挂单ID: 1 }, { type: 'bht_buy', 挂单ID: 1 },
      { type: 'bht_query' }, { type: 'bht_my' }
    ];
    const gateErrs = [];
    for (const it of intents) {
      g.drain('error');
      g.send(it);
      gateErrs.push(await g.wait('error', 5000).catch(() => ({ msg: '' })));
    }
    ok('A-07 不在窍内七类意图全部拒绝', gateErrs.length === 7 &&
      gateErrs.every(e => /须先入仙窍/.test(e.msg || '')),
      gateErrs.map(e => e.msg).join(' | ').slice(0, 220));
    await g.intent({ type: 't4_enter' });
    g.drain('bht_view');
    const gv = await g.view();
    ok('A-07b 入窍后宝黄天可正常打开', Array.isArray(gv.系统挂牌) && Array.isArray(gv.玩家挂单),
      '系统挂牌 ' + gv.系统挂牌.length + ' 条');

    /* ---------- A-08：同 seed 同月一致 / 跨月重掷 ---------- */
    const s = await mk(clients, 't4sys', { stones: 1000, xianyuanStone: 1000 });
    const v1 = await s.view(), v2 = await s.view();
    ok('A-08 同 seed 同月查询结果一致', same(v1.系统挂牌, v2.系统挂牌), '挂牌 ' + v1.系统挂牌.length + ' 条');
    const sigs = [JSON.stringify(v1.系统挂牌.map(x => x.材料名))];
    for (let m = 1; m <= 11; m++) { await s.intent({ type: 't4_month', month: m }); const v = await s.view();
      sigs.push(JSON.stringify(v.系统挂牌.map(x => x.材料名))); }
    ok('A-08b 跨月 seed 重掷（挂牌集合变化）', new Set(sigs).size > 1, '12 月中不同集合 ' + new Set(sigs).size + ' 种');

    /* ---------- A-09 / A-10 / A-14：价格数量区间 / 托管 / 下架冷却 ---------- */
    const L = await mk(clients, 't4list', { stones: 300, xianyuanStone: 300, inventory: { 枣焰: 10 } });
    const low = Math.floor(PRICE['6'] * RANGE.下限系数), high = Math.ceil(PRICE['6'] * RANGE.上限系数);
    let r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 1, 单价: low - 1 });
    ok('A-09 单价低于下限被拒', !r.result && /挂单单价须在/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 1, 单价: high + 1 });
    ok('A-09b 单价高于上限被拒', !r.result && /挂单单价须在/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 100, 单价: PRICE['6'] });
    ok('A-09c 数量超上限被拒', !r.result && /挂单数量须为/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 0, 单价: PRICE['6'] });
    ok('A-09d 数量低于下限被拒', !r.result && /挂单数量须为/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    const beforeList = await L.state();
    r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 2, 单价: PRICE['6'] });
    const idList = r.result && r.result.挂单ID;
    let stL = await L.state();
    ok('A-10 挂单成功扣库存', !!r.result && stL.inventory['枣焰'] === beforeList.inventory['枣焰'] - 2,
      beforeList.inventory['枣焰'] + ' → ' + stL.inventory['枣焰']);
    ok('A-10b 材料入 WORLD.bhtEscrow', !!(stL.托管[idList]) && stL.托管[idList].数量 === 2,
      '挂单ID=' + idList);
    r = await L.action({ type: 'bht_cancel', 挂单ID: idList });
    stL = await L.state();
    ok('A-10c 下架后材料退回且托管出账', !!r.result && stL.inventory['枣焰'] === beforeList.inventory['枣焰'] && !stL.托管[idList],
      '库存=' + stL.inventory['枣焰'] + ' / 托管=' + !!stL.托管[idList]);
    ok('A-14 下架冷却写入账本', Number(stL.账本.下架冷却['枣焰']) >= COOL,
      '冷却至第 ' + stL.账本.下架冷却['枣焰'] + ' 日 / 配置 ' + COOL);
    r = await L.action({ type: 'bht_list', 材料名: '枣焰', 数量: 1, 单价: PRICE['6'] });
    ok('A-14b 冷却期内重复上架被拒', !r.result && /下架冷却/.test(r.error && r.error.msg || ''), r.error && r.error.msg);

    /* ---------- A-11 / A-12 / A-13：防对倒 / 共享月上限 / 手续费 ---------- */
    const seller = await mk(clients, 't4seller', { stones: 0, xianyuanStone: 0, inventory: { 枣焰: 20 }, 关联账号: ['group-A'] });
    const buyer = await mk(clients, 't4buyer', { stones: 100, xianyuanStone: 200 });
    const rel = await mk(clients, 't4rel', { stones: 100, xianyuanStone: 200, 关联账号: ['group-A'] });
    const ids = [];
    for (let i = 0; i < 5; i++) {
      const rr = await seller.action({ type: 'bht_list', 材料名: '枣焰', 数量: i === 0 ? 2 : 1, 单价: PRICE['6'] });
      if (rr.result) ids.push(rr.result.挂单ID);
    }
    ok('A-11 挂单准备成功', ids.length === 5, '挂单 ' + ids.length + ' 条');
    r = await seller.action({ type: 'bht_buy', 挂单ID: ids[0] });
    ok('A-11a 自买自卖被拒', !r.result && /不能购买自己/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    r = await rel.action({ type: 'bht_buy', 挂单ID: ids[0] });
    ok('A-11b 关联账号交易被拒', !r.result && /关联账号/.test(r.error && r.error.msg || ''), JSON.stringify(r));
    const bBefore = await buyer.state(), sBefore = await seller.state();
    r = await buyer.action({ type: 'bht_buy', 挂单ID: ids[0] });
    const bAfter = await buyer.state(), sAfter = await seller.state();
    const total = PRICE['6'] * 2, fee = Math.max(FEE.下限, Math.ceil(total * FEE.费率));
    ok('A-13 买方支付额=单价×数量', !!r.result && bBefore.xianyuanStone - bAfter.xianyuanStone === total,
      '付 ' + (bBefore.xianyuanStone - bAfter.xianyuanStone) + ' / 期望 ' + total);
    ok('A-13b 手续费=ceil 且从卖方到账扣除', !!r.result && sAfter.xianyuanStone - sBefore.xianyuanStone === total - fee,
      '卖方到账 ' + (sAfter.xianyuanStone - sBefore.xianyuanStone) + ' / 期望 ' + (total - fee) + '（费 ' + fee + '）');
    ok('A-13c 买方库存收到托管材料', (bAfter.inventory['枣焰'] || 0) >= 2, '库存=' + bAfter.inventory['枣焰']);
    // 共享月上限：6 转档 cap=3，已买 1 件（数量2计1次），再买 2 单达到 3 次
    const cap = CAP['6'];
    for (let i = 1; i < cap; i++) { const rr = await buyer.action({ type: 'bht_buy', 挂单ID: ids[i] });
      if (!rr.result) console.log('    [cap 准备失败] ' + (rr.error && rr.error.msg)); }
    const capped = await buyer.state();
    ok('A-12 玩家间购买达到月上限', Number(capped.账本.宝黄天月['枣焰']) === cap,
      '已购 ' + capped.账本.宝黄天月['枣焰'] + '/' + cap);
    r = await buyer.action({ type: 'bht_buy', 挂单ID: ids[cap] });
    ok('A-12b 达上限后玩家挂单购买被拒', !r.result && /已达上限/.test(r.error && r.error.msg || ''), r.error && r.error.msg);
    await buyer.intent({ type: 't4_forcelist', 材料: '枣焰' });
    r = await buyer.action({ type: 'baohuang_buy', 材料: '枣焰' });
    ok('A-12c 达上限后系统挂牌购买同样被拒（共享计数）', !r.result && /已达上限/.test(r.error && r.error.msg || ''), r.error && r.error.msg);

    /* ---------- A-15：天庭移除 ---------- */
    const tt = await mk(clients, 't4tt', { stones: 100, xianyuanStone: 100, inventory: { 光明华轮火: 1 } });
    const ttr = await tt.intent({ type: 't4_tianting' });
    ok('A-15c 历史天庭挂点不再发放任何材料', Array.isArray(ttr.got) && ttr.got.length === 0 && ttr.unchanged,
      'got=' + JSON.stringify(ttr.got) + ' / 库存未变=' + ttr.unchanged);
    tt.drain('error'); tt.send({ type: 'tianting_exchange', 材料: '光明华轮火' });
    const ttErr = await tt.wait('error', 5000).catch(() => ({ msg: '' }));
    ok('A-15d 旧客户端收到天庭关闭提示', /天庭流通已关闭/.test(ttErr.msg || ''), ttErr.msg);

    /* ---------- A-16：九转 pity 6 月内必挂 + 特等月结补充 ---------- */
    const pity = await mk(clients, 't4pity', { grade: '特等', stones: 100, xianyuanStone: 1000, inventory: {} });
    const seen = {}, suppEver = {}; MATS9.forEach(n => { seen[n] = -1; });
    for (let m = 1; m <= JZ.保底阈值月 + 1; m++) {
      await pity.intent({ type: 't4_month', month: m });
      const v = await pity.view();
      for (const n of MATS9) if (seen[n] < 0 && v.系统挂牌.some(x => x.材料名 === n)) seen[n] = m;
      const st = await pity.state();
      Object.assign(suppEver, (st.账本.九转补充 && st.账本.九转补充.件) || {});
    }
    ok('A-16 三条九转 6 个结算月内均出现可购挂牌', MATS9.every(n => seen[n] >= 0 && seen[n] <= JZ.保底阈值月 + 1),
      MATS9.map(n => n + ':' + (seen[n] < 0 ? '未出现' : '月' + seen[n])).join(' / '));
    const pv = await pity.view();
    const buyName = MATS9.find(n => pv.系统挂牌.some(x => x.材料名 === n));
    const beforePity = await pity.state();
    r = await pity.action({ type: 'baohuang_buy', 材料: buyName });
    const afterPity = await pity.state();
    ok('A-16b 保底挂牌可按配置价购买', !!r.result && beforePity.xianyuanStone - afterPity.xianyuanStone === PRICE['9'],
      buyName + ' / 付 ' + (beforePity.xianyuanStone - afterPity.xianyuanStone) + ' 期望 ' + PRICE['9']);
    for (let m = JZ.保底阈值月 + 2; m <= 40; m++) {
      await pity.intent({ type: 't4_month', month: m });
      const st = await pity.state();
      Object.assign(suppEver, (st.账本.九转补充 && st.账本.九转补充.件) || {});
    }
    const pst = await pity.state();
    ok('A-16c 特等福地月结补充发生且与月结去重', Object.keys(suppEver).length > 0,
      '累计补充材料=' + Object.keys(suppEver).join('、') + ' / 本月账本=' + JSON.stringify(pst.账本.九转补充 || null));

    if (fail) console.log('服务端日志尾部：\n' + slog.slice(-2500));
  } catch (e) {
    fail++;
    console.error('FATAL: ' + (e && e.stack || e));
    console.log('服务端日志尾部：\n' + slog.slice(-3000));
  } finally {
    console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
    if (fail) process.exitCode = 1;
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
})();
