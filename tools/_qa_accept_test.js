/* =============================================================================
 * QA 独立验收测试（qa-lead）—— 不复用工程师测试作为证据，独立设计断言
 * 用法：node tools/_qa_accept_test.js
 * 纪律：正式 server/index.js 不加任何测试后门；只在 PID 隔离副本注入 qa_ 钩子，
 *       用独立 DB/PORT 启动真实服务端，通过真实 WS 意图验证代码路径。
 * 覆盖：名额账本 / 真伪判定 / 事件配方错误路径 / 饱食度（含真实喂食路径）/
 *       仙元年结 / P0 三 sink / 一对一交易攻击面 / 六转玩法 / 数据 G-16 静态。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_qa_accept_' + process.pid);
const PORT = 8821;
let pass = 0, fail = 0;
const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; FAILS.push(name + (detail ? ' [' + detail + ']' : '')); console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function copyIf(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }

function buildSandbox() {
  for (const d of ['server', 'config', 'data']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) for (const n of fs.readdirSync(ROOT + '/' + dir)) {
    const s = path.join(ROOT, dir, n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  const rs = path.join(ROOT, 'runtime', 'server');
  if (fs.existsSync(rs)) for (const n of fs.readdirSync(rs)) {
    if (n === 'index.js' || n === 'client.html') continue;
    const s = path.join(rs, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const wAnchor = "for (const _t of ['gu_trade', 'tribulation_challenge', 'workshop_action', 'gu_event', 'gu_manage']) INTENTS.add(_t);";
  if (!src.includes(wAnchor)) throw new Error('白名单锚点缺失');
  src = src.replace(wAnchor, wAnchor + "\nfor (const _t of ['qa_setup','qa_call','qa_state']) INTENTS.add(_t);");
  const sAnchor = '  switch (type) {';
  if (!src.includes(sAnchor)) throw new Error('switch 锚点缺失');
  src = src.replace(sAnchor, sAnchor + `
    /* ==== QA TEST ONLY：仅隔离副本 ==== */
    case 'qa_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = Math.floor(Number(msg.day) || 0);
      p.ascended = true; p.zhuan = 6; p.xiao = 0; p.phase = 'world'; p.dead = false;
      p.fight = null; p.waitingAction = false; p.guRefine = null; p.killmoveDeduce = null;
      p.aperture = apertureInit(p, String(msg.grade || '小'));
      p.aperture.起 = Math.floor(Number(msg.起 != null ? msg.起 : (msg.day || 0)));
      p.aperture.上次结算月 = Math.floor(WORLD.days / 30);
      p.aperture.建筑 = (msg.建筑 || [{ 键: (SIX().炼道大阵 || {}).建筑.键 || '炼道大阵', 行: 5, 列: 5, 高: 3, 宽: 3, 日: 0 }]).map(x => Object.assign({}, x));
      p.aperture.劫 = Object.assign({ 地灾: 0, 天劫: 0 }, msg.劫 || {});
      p.inAperture = msg.stand !== false;
      p.aperturePos = msg.stand === false ? { 行: 0, 列: 0 } : Object.assign({ 行: 6, 列: 6 }, msg.pos || {});
      p.aperture.位置 = Object.assign({}, p.aperturePos);
      p.bag = (msg.bag || []).slice(); p.仙蛊实例 = {}; p.仙蛊序号 = 0; p.codexSeen = p.codexSeen || [];
      p.refineJobs = []; p.inventory = Object.assign({}, msg.inventory || {});
      p.xianyuan = Math.max(0, Number(msg.xianyuan) || 0);
      p.xianyuanStone = Math.max(0, Number(msg.xianyuanStone) || 0);
      p.stones = Math.max(0, Number(msg.stones) || 1000);
      p.zhenyuan = Math.max(0, Number(msg.zhenyuan) || 2000);
      p.xianyuanMax = xyCapOf(p);
      p.仙材账本 = {}; p.关联账号 = (msg.关联账号 || []).slice();
      p.仙蛊交易邀约 = {}; p.仙蛊交易发出 = {}; p.阵纹预备 = null;
      savePlayer(p); push(p); client.send({ type: 'qa_ack', ok: true }); break;
    }
    case 'qa_call': {
      const p = playerOf(client.accountId); if (!p) break;
      let r = null;
      switch (String(msg.fn)) {
        case 'grantGu': r = grantGu(p, msg.name, 'QA', msg.opts || undefined); break;
        case 'guiRunEvent': r = guiRunEvent(p, msg.id, client, msg.choice); break;
        case 'guiSatChange': r = guiSatChange(p, msg.iid, Number(msg.delta) || 0, msg.day != null ? Number(msg.day) : WORLD.days, 'QA'); break;
        case 'guiStarveExec': r = guiStarveExec(p, msg.iid, msg.day != null ? Number(msg.day) : WORLD.days, 'QA饿死'); break;
        case 'guiReleaseGu': r = guiReleaseGu(p, msg.name, 'QA放弃', msg.iid || undefined); break;
        case 'apertureDaily': WORLD.days = Math.floor(Number(msg.day) || WORLD.days); apertureDaily(p); break;
        case 'guiYearSettle': guiYearSettle(p, Math.floor(Number(msg.year) || 0)); break;
        case 'setDay': WORLD.days = Math.floor(Number(msg.day) || 0); break;
        case 'clearLedger': WORLD.guLedger = {}; break;
        case 'setLedger': WORLD.guLedger = WORLD.guLedger || {}; WORLD.guLedger[msg.name] = JSON.parse(JSON.stringify(msg.entry || {})); break;
        case 'setXy': p.xianyuan = Math.max(0, Number(msg.v) || 0); break;
        case 'setStones': p.stones = Math.max(0, Number(msg.v) || 0); break;
        case 'setZhenyuan': p.zhenyuan = Math.max(0, Number(msg.v) || 0); break;
        case 'stewardHire': { const st = stewardStateOf(p); if (st) { st.启用 = true; st.结算月 = Math.floor(WORLD.days / 30); } break; }
        case 'finishBattle': finishBattle(p, msg.win === true); break;
      }
      persistWorld(); savePlayer(p); push(p);
      client.send({ type: 'qa_ack', ok: true, result: r }); break;
    }
    case 'qa_state': {
      const p = playerOf(client.accountId); if (!p) break;
      const a = p.aperture || {}, L = p.仙材账本 || {};
      client.send({ type: 'qa_state', ledger: JSON.parse(JSON.stringify(WORLD.guLedger || {})),
        inst: JSON.parse(JSON.stringify(p.仙蛊实例 || {})), bag: (p.bag || []).slice(),
        sat: JSON.parse(JSON.stringify(a.仙蛊饱食度 || {})), warm: JSON.parse(JSON.stringify(a.仙蛊温养值 || {})),
        zero: JSON.parse(JSON.stringify(a.仙蛊零日 || {})), warn: JSON.parse(JSON.stringify(a.仙蛊警告 || {})),
        pend: JSON.parse(JSON.stringify(a.仙蛊待饿死 || {})),
        xianyuan: p.xianyuan, xianyuanStone: p.xianyuanStone, stones: p.stones, xianyuanMax: p.xianyuanMax,
        prompts: JSON.parse(JSON.stringify(p.仙蛊待确认 || [])), lastYear: a.上次年结,
        inventory: JSON.parse(JSON.stringify(p.inventory || {})),
        refineJobs: JSON.parse(JSON.stringify(p.refineJobs || [])),
        品级: a.品级, day: WORLD.days || 0, 拆解账: JSON.parse(JSON.stringify(L.拆解 || {})),
        交易对手: JSON.parse(JSON.stringify(L.交易对手 || [])),
        invites: JSON.parse(JSON.stringify(p.仙蛊交易邀约 || {})), sent: JSON.parse(JSON.stringify(p.仙蛊交易发出 || {})) }); break;
    }
  `);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 300));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() { this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; }); }
  login(id) { this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id }); return this.wait('snapshot', 8000); }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 'qa-' + Date.now() + '-' + (++this.seq) }, o))); }
  async wait(type, ms = 8000, pred = null) { const t0 = Date.now();
    while (Date.now() - t0 < ms) { const i = this.buf.findIndex(m => m.type === type && (!pred || pred(m)));
      if (i >= 0) return this.buf.splice(i, 1)[0]; await sleep(25); }
    throw new Error('wait timeout: ' + type); }
  async intent(o, ack = 'qa_ack') { this.buf.length = 0; this.send(o); return await this.wait(ack); }
  async do(o, okType) { this.buf.length = 0; this.send(o); const t0 = Date.now();
    while (Date.now() - t0 < 8000) { const i = this.buf.findIndex(m => m.type === okType || m.type === 'error');
      if (i >= 0) return this.buf.splice(i, 1)[0]; await sleep(25); }
    throw new Error('do timeout: ' + okType); }
  async quiet(o, ms = 250) { this.buf.length = 0; this.send(o); await sleep(ms); return this.buf.slice(); }
  close() { try { this.ws.close(); } catch (e) {} }
}
const findInst = (st, name, type) => Object.entries(st.inst).find(([id, it]) => it.名称 === name && (!type || it.类型 === type));

(async () => {
  console.log('=== QA 独立验收（隔离服 PORT=' + PORT + '） ===');
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], { cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 'qa.db'), QM_TEST_SEC_PER_DAY: '3600' }), stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  child.stdout.on('data', d => serverLog += d.toString());
  child.stderr.on('data', d => serverLog += d.toString());
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); } }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + serverLog.slice(-2000));

    /* ============ 名额账本 ============ */
    const A = new C(); clients.push(A); await A.connect(); await A.login('qaA');
    const B = new C(); clients.push(B); await B.connect(); await B.login('qaB');
    await A.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await B.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await A.intent({ type: 'qa_call', fn: 'clearLedger' });
    // 同名真蛊不能两只并存
    await A.intent({ type: 'qa_call', fn: 'grantGu', name: '山盟蛊', opts: { 类型: '真' } });
    await B.intent({ type: 'qa_call', fn: 'grantGu', name: '山盟蛊', opts: { 类型: '真' } });
    let sa = await A.intent({ type: 'qa_state' }, 'qa_state');
    let sb = await B.intent({ type: 'qa_state' }, 'qa_state');
    ok('名额：同名真蛊全服仅一只（B 不产出真蛊，账本仍归 A）',
      !!sa.ledger['山盟蛊'] && String(sa.ledger['山盟蛊'].持有者ID) === 'qaA' &&
      !findInst(sb, '山盟蛊', '真') && String((sb.ledger['山盟蛊'] || {}).持有者ID) !== 'qaB',
      'A=' + JSON.stringify(sa.ledger['山盟蛊']) + ' B实例=' + JSON.stringify(findInst(sb, '山盟蛊') || null));
    // 伪蛊不占额
    const C3 = new C(); clients.push(C3); await C3.connect(); await C3.login('qaFake');
    await C3.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await C3.intent({ type: 'qa_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '伪' } });
    let sc = await C3.intent({ type: 'qa_state' }, 'qa_state');
    ok('名额：伪蛊不占额', !!findInst(sc, '铁壁蛊', '伪') && !sc.ledger['铁壁蛊'], JSON.stringify(sc.ledger['铁壁蛊'] || null));

    /* ============ 事件配方错误路径 ============ */
    const E = new C(); clients.push(E); await E.connect(); await E.login('qaEvent');
    await E.intent({ type: 'qa_setup', grade: '小', day: 0, stand: false,
      inventory: { 杨梅酒: 2, 黄金蜜酒: 2, 苦贝酒: 2, 白粮液: 2 } });
    // 不在阵格发起被拒
    const eV1 = await E.do({ type: 'gu_event', id: 'EVENT_SHENYOU' }, 'error');
    ok('事件配方：未站炼道大阵格发起被拒', /阵/.test(eV1.msg || ''), eV1.msg);
    // 站阵 + 材料不足 → 不扣料
    await E.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true, inventory: { 杨梅酒: 1 } });
    const eV2 = await E.do({ type: 'gu_event', id: 'EVENT_SHENYOU' }, 'error');
    let se = await E.intent({ type: 'qa_state' }, 'qa_state');
    ok('事件配方：材料不足被拒且不扣料', /缺少材料/.test(eV2.msg || '') && se.inventory['杨梅酒'] === 1,
      'msg=' + eV2.msg + ' 剩=' + se.inventory['杨梅酒']);
    // 目标真蛊已有主 → E5 提醒、不静默吞料
    await A.intent({ type: 'qa_call', fn: 'clearLedger' });
    await A.intent({ type: 'qa_call', fn: 'grantGu', name: '神游蛊', opts: { 类型: '真' } });
    // 先把 E 的库存补回四味酒各 2（前一步材料不足测试只放了杨梅酒 1）
    await E.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true,
      inventory: { 杨梅酒: 2, 黄金蜜酒: 2, 苦贝酒: 2, 白粮液: 2 } });
    await E.quiet({ type: 'gu_event', id: 'EVENT_SHENYOU' });
    const prompt = E.buf.find(m => m.type === 'gu_owner_prompt') || await E.wait('gu_owner_prompt', 2000).catch(() => null);
    se = await E.intent({ type: 'qa_state' }, 'qa_state');
    ok('事件配方：目标真蛊已有主 → E5 三选项提醒', !!prompt && Array.isArray(prompt.选项) && prompt.选项.length === 3,
      prompt ? '选项=' + prompt.选项.map(o => o.id).join('/') : '无提醒');
    ok('事件配方：目标有主默认取消、四味酒零扣除（不静默吞料）',
      ['杨梅酒','黄金蜜酒','苦贝酒','白粮液'].every(n => (se.inventory[n] || 0) === 2) && !findInst(se, '神游蛊'),
      JSON.stringify({ 杨梅酒: se.inventory['杨梅酒'], 有神游: !!findInst(se, '神游蛊') }));
    // 显式 continue_fake 才产伪并扣料
    const eV3 = await E.do({ type: 'gu_event', id: 'EVENT_SHENYOU', 选择: 'continue_fake' }, 'gu_event_result');
    se = await E.intent({ type: 'qa_state' }, 'qa_state');
    ok('事件配方：显式 continue_fake 才产伪并扣料', eV3.ok === true && !!findInst(se, '神游蛊', '伪') &&
      ['杨梅酒','黄金蜜酒','苦贝酒','白粮液'].every(n => (se.inventory[n] || 0) === 1),
      'evt=' + JSON.stringify(eV3));

    /* ============ 饱食度（含真实喂食路径） ============ */
    const F = new C(); clients.push(F); await F.connect(); await F.login('qaSat');
    await F.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await F.intent({ type: 'qa_call', fn: 'clearLedger' });
    await F.intent({ type: 'qa_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    let sf = await F.intent({ type: 'qa_state' }, 'qa_state');
    const fid = findInst(sf, '铁壁蛊', '真')[0];
    // 沉睡真蛊不能施放（真实 gu_use 意图）
    await F.intent({ type: 'qa_call', fn: 'guiSatChange', iid: fid, delta: -100, day: 0 });
    const eCast = await F.do({ type: 'gu_use', name: '铁壁蛊' }, 'error');
    ok('饱食度：沉睡真蛊施放被拒', /沉睡|归零/.test(eCast.msg || ''), eCast.msg);
    // 宽限期内喂食可恢复（真实 gu_feed 意图，仙材 光阴河水 仙转数=6）
    // 先备齐光照：光阴河水在仙材渠道.json 仙转数=6、在材料总表.json 转数=4
    await F.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true, inventory: { 光阴河水: 3 } });
    await F.intent({ type: 'qa_call', fn: 'clearLedger' });
    await F.intent({ type: 'qa_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    sf = await F.intent({ type: 'qa_state' }, 'qa_state');
    const fid2 = findInst(sf, '铁壁蛊', '真')[0];
    await F.intent({ type: 'qa_call', fn: 'guiSatChange', iid: fid2, delta: -100, day: 0 });
    const feedRes = await F.do({ type: 'gu_feed', 实例ID: fid2, mat: '光阴河水' }, 'error').catch(() => null);
    sf = await F.intent({ type: 'qa_state' }, 'qa_state');
    const feedOk = !(feedRes && feedRes.type === 'error') && (sf.sat[fid2] || 0) > 0 && !sf.zero[fid2];
    ok('饱食度：宽限期内喂食可恢复（真实 gu_feed）', feedOk,
      feedRes && feedRes.type === 'error' ? ('喂食被拒 msg=' + feedRes.msg) : ('sat=' + sf.sat[fid2]));
    // 工坊 wenyang 走同一 guiFeed 路径，验证 6 转仙材能否喂 6 转仙蛊
    const wyRes = await F.do({ type: 'workshop_action', action: 'wenyang', 实例ID: fid2, 材料: '光阴河水' }, 'error').catch(() => null);
    ok('饱食度：工坊 wenyang 用 6 转仙材喂 6 转仙蛊（同 guiFeed）', !(wyRes && wyRes.type === 'error'),
      wyRes && wyRes.type === 'error' ? ('wenyang 被拒 msg=' + wyRes.msg) : ('wenyang=' + JSON.stringify(wyRes)));
    // 真蛊饿死释放名额让他人可再炼
    await F.intent({ type: 'qa_call', fn: 'guiSatChange', iid: fid2, delta: -100, day: 0 });
    await F.intent({ type: 'qa_call', fn: 'apertureDaily', day: 150 });
    await F.intent({ type: 'qa_call', fn: 'guiStarveExec', iid: fid2, day: 150 });
    sf = await F.intent({ type: 'qa_state' }, 'qa_state');
    ok('饱食度：真蛊饿死后名额释放、实例销毁', !sf.ledger['铁壁蛊'] && !findInst(sf, '铁壁蛊'), JSON.stringify(sf.ledger['铁壁蛊'] || null));
    await A.intent({ type: 'qa_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    sa = await A.intent({ type: 'qa_state' }, 'qa_state');
    ok('饱食度：饿死释放后他人可再炼同名真蛊', !!sa.ledger['铁壁蛊'] && String(sa.ledger['铁壁蛊'].持有者ID) === 'qaA', JSON.stringify(sa.ledger['铁壁蛊'] || null));
    // 主动放弃不受饿死保护阻碍
    await A.intent({ type: 'qa_call', fn: 'guiReleaseGu', name: '铁壁蛊' });
    sa = await A.intent({ type: 'qa_state' }, 'qa_state');
    ok('R1：主动放弃真蛊立即释放名额（不受饿死保护阻碍）', !sa.ledger['铁壁蛊'] && !findInst(sa, '铁壁蛊'), JSON.stringify(sa.ledger['铁壁蛊'] || null));
    // 消耗型施放后释放名额（真实 gu_use）——用全新账号避免混入前面的真蛊实例
    const U = new C(); clients.push(U); await U.connect(); await U.login('qaUse');
    await U.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await U.intent({ type: 'qa_call', fn: 'clearLedger' });
    await U.intent({ type: 'qa_call', fn: 'grantGu', name: '江如故', opts: { 类型: '消耗' } });
    let su = await U.intent({ type: 'qa_state' }, 'qa_state');
    ok('前置：消耗型仙蛊持有期间占额', !!su.ledger['江如故'] && !!findInst(su, '江如故', '消耗'), JSON.stringify(su.ledger['江如故'] || null));
    await U.quiet({ type: 'gu_use', name: '江如故' }, 200);
    su = await U.intent({ type: 'qa_state' }, 'qa_state');
    ok('名额：消耗型仙蛊施放后销毁并释放名额', !su.ledger['江如故'] && !findInst(su, '江如故'),
      'ledger=' + JSON.stringify(su.ledger['江如故'] || null));

    /* ============ 仙元年结 ============ */
    const Y = new C(); clients.push(Y); await Y.connect(); await Y.login('qaYear');
    await Y.intent({ type: 'qa_setup', grade: '小', day: 0, xianyuan: 0, xianyuanStone: 0 });
    await Y.intent({ type: 'qa_call', fn: 'apertureDaily', day: 360 });
    let sy = await Y.intent({ type: 'qa_state' }, 'qa_state');
    ok('仙元：年结年产读表=12（小）', sy.xianyuan === 12 && sy.lastYear === 1, 'xy=' + sy.xianyuan + ' 年=' + sy.lastYear);
    await Y.intent({ type: 'qa_call', fn: 'apertureDaily', day: 720 });
    sy = await Y.intent({ type: 'qa_state' }, 'qa_state');
    ok('仙元：上限读表=20、溢出 1:1 凝结仙元石', sy.xianyuan === 20 && sy.xianyuanStone === 4, 'xy=' + sy.xianyuan + ' stone=' + sy.xianyuanStone);
    // 连跨多年一次补结幂等：直接跳到第 5 年
    await Y.intent({ type: 'qa_call', fn: 'apertureDaily', day: 360 });
    await Y.intent({ type: 'qa_call', fn: 'apertureDaily', day: 1800 });
    sy = await Y.intent({ type: 'qa_state' }, 'qa_state');
    ok('仙元：连跨多年补结幂等（不重复发、不顶破上限）', sy.xianyuan === 20 && sy.xianyuanStone === 40 && sy.lastYear === 5,
      'xy=' + sy.xianyuan + ' stone=' + sy.xianyuanStone + ' 年=' + sy.lastYear);
    const stoneBefore = sy.xianyuanStone;
    await Y.intent({ type: 'qa_call', fn: 'apertureDaily', day: 1800 });
    sy = await Y.intent({ type: 'qa_state' }, 'qa_state');
    ok('仙元：同一天重复补结不重复发', sy.xianyuanStone === stoneBefore && sy.lastYear === 5, 'stone=' + sy.xianyuanStone);

    /* ============ P0 三 sink ============ */
    const G = new C(); clients.push(G); await G.connect(); await G.login('qaSalv');
    await G.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true, inventory: { 光阴河水: 5 }, xianyuan: 0, xianyuanStone: 0, stones: 1000 });
    for (let i = 0; i < 3; i++) await G.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'gu_manage_result');
    const e4 = await G.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'error');
    let sg = await G.intent({ type: 'qa_state' }, 'qa_state');
    ok('SINK5：拆解每日超上限(3)被拒且状态不变', /上限/.test(e4.msg || '') && sg.xianyuan === 9 && sg.inventory['光阴河水'] === 2 && sg.xianyuanStone === 0,
      'msg=' + e4.msg + ' xy=' + sg.xianyuan + ' stone=' + sg.xianyuanStone);

    // SINK2 阵纹封顶：Math.min(1.0,...)
    const Z = new C(); clients.push(Z); await Z.connect(); await Z.login('qaZhen');
    await Z.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true,
      bag: ['酒虫', '酒虫'], inventory: { 酸味美酒: 1, 甜味美酒: 1, 苦味美酒: 1, 辣味美酒: 1, 光阴河水: 2 }, zhenyuan: 3000 });
    await Z.quiet({ type: 'refine_start', id: 'HL001', 阵纹: true });
    let sz = await Z.intent({ type: 'qa_state' }, 'qa_state');
    let job = sz.refineJobs[sz.refineJobs.length - 1];
    ok('SINK2：阵纹加算后成功率封顶 ≤1.0', !!job && job.率 === 1 && job.阵纹已付 === true, '率=' + (job && job.率));

    // SINK3 福地升格：经营日不足 / 材料不足被拒
    const Upg = new C(); clients.push(Upg); await Upg.connect(); await Upg.login('qaUpg');
    await Upg.intent({ type: 'qa_setup', grade: '小', day: 0, 起: 0, inventory: { 光阴河水: 6 } });
    const eSoft = await Upg.do({ type: 'gu_manage', op: 'upgrade' }, 'error');
    ok('SINK3：经营未满 90 游戏日升格被拒', /经营未满/.test(eSoft.msg || ''), eSoft.msg);
    const Upg2 = new C(); clients.push(Upg2); await Upg2.connect(); await Upg2.login('qaUpg2');
    await Upg2.intent({ type: 'qa_setup', grade: '小', day: 120, 起: 0, inventory: { 光阴河水: 1 } });
    const eMat = await Upg2.do({ type: 'gu_manage', op: 'upgrade' }, 'error');
    ok('SINK3：材料不足升格被拒', /材料不足/.test(eMat.msg || ''), eMat.msg);

    /* ============ 一对一交易攻击面 ============ */
    const S = new C(), Yb = new C(); clients.push(S, Yb);
    await S.connect(); await S.login('qaSeller'); await Yb.connect(); await Yb.login('qaBuyer');
    await S.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await Yb.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await S.intent({ type: 'qa_call', fn: 'clearLedger' });
    await S.intent({ type: 'qa_call', fn: 'grantGu', name: '定仙游蛊', opts: { 类型: '真' } });
    // 卖方单条带伪造买方确认
    const forged = await S.do({ type: 'gu_trade', 蛊名: '定仙游蛊', 买方: 'qaBuyer', 买方确认: true, 卖方确认: true }, 'gu_trade_result');
    let ss = await S.intent({ type: 'qa_state' }, 'qa_state');
    let syb = await Yb.intent({ type: 'qa_state' }, 'qa_state');
    ok('交易：伪造买方确认的单条消息仅生成 offer、名额不动',
      forged.op === 'offer' && !!forged.offerId && String((ss.ledger['定仙游蛊'] || {}).持有者ID) === 'qaSeller' && !findInst(syb, '定仙游蛊'),
      'op=' + forged.op);
    // 第三方 accept 被拒
    const X = new C(); clients.push(X); await X.connect(); await X.login('qaThird');
    await X.intent({ type: 'qa_setup', grade: '小', day: 0 });
    const eProxy = await X.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'error');
    ok('交易：第三方 accept 他人 offerId 被拒', /邀约不存在|买方本人/.test(eProxy.msg || ''), eProxy.msg);
    // 买方本人 accept 成交
    const deal = await Yb.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'gu_trade_result');
    ss = await S.intent({ type: 'qa_state' }, 'qa_state');
    syb = await Yb.intent({ type: 'qa_state' }, 'qa_state');
    ok('交易：买方本人 accept 才成交（卖方释放+买方占额）', deal.ok === true &&
      !findInst(ss, '定仙游蛊') && !!findInst(syb, '定仙游蛊', '真') && String((syb.ledger['定仙游蛊'] || {}).持有者ID) === 'qaBuyer',
      'deal=' + deal.ok);
    // 成交后重复 accept 被拒
    const eAgain = await Yb.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'error');
    ok('交易：成交后重复 accept 被拒', /邀约不存在|已处理/.test(eAgain.msg || ''), eAgain.msg);
    // 过期 offer 被拒
    const S5 = new C(), Y5 = new C(); clients.push(S5, Y5);
    await S5.connect(); await S5.login('qaSeller5'); await Y5.connect(); await Y5.login('qaBuyer5');
    await S5.intent({ type: 'qa_setup', grade: '小', day: 0 }); await Y5.intent({ type: 'qa_setup', grade: '小', day: 0 });
    await S5.intent({ type: 'qa_call', fn: 'clearLedger' });
    await S5.intent({ type: 'qa_call', fn: 'grantGu', name: '江如故', opts: { 类型: '真' } });
    const off5 = await S5.do({ type: 'gu_trade', 蛊名: '江如故', 买方: 'qaBuyer5' }, 'gu_trade_result');
    await Y5.intent({ type: 'qa_call', fn: 'setDay', day: 10 });
    const eExp = await Y5.do({ type: 'gu_trade', op: 'accept', offerId: off5.offerId }, 'error');
    let ss5 = await S5.intent({ type: 'qa_state' }, 'qa_state');
    ok('交易：过期 offer 被拒且名额不动', /过期/.test(eExp.msg || '') && String((ss5.ledger['江如故'] || {}).持有者ID) === 'qaSeller5', eExp.msg);
    // bht_list 挂仙蛊被拒
    const eBht = await G.do({ type: 'bht_list', 材料名: '山盟蛊', 数量: 1, 单价: 8 }, 'error');
    ok('交易：bht_list 挂仙蛊被拒', /仙蛊|挂牌/.test(eBht.msg || ''), eBht.msg);
    // 同账号 / 关联账号拒绝
    await S.intent({ type: 'qa_call', fn: 'clearLedger' });
    await S.intent({ type: 'qa_call', fn: 'grantGu', name: '百鬼夜行蛊（六转）', opts: { 类型: '真' } });
    const eSame = await S.do({ type: 'gu_trade', 蛊名: '百鬼夜行蛊（六转）', 买方: 'qaSeller' }, 'error');
    ok('交易：同账号拒绝', /同账号/.test(eSame.msg || ''), eSame.msg);
    const RelA = new C(), RelB = new C(); clients.push(RelA, RelB);
    await RelA.connect(); await RelA.login('qaRelA'); await RelB.connect(); await RelB.login('qaRelB');
    await RelA.intent({ type: 'qa_setup', grade: '小', day: 0, 关联账号: ['shared-qa'] });
    await RelB.intent({ type: 'qa_setup', grade: '小', day: 0, 关联账号: ['shared-qa'] });
    await RelA.intent({ type: 'qa_call', fn: 'clearLedger' });
    await RelA.intent({ type: 'qa_call', fn: 'grantGu', name: '搜魂蛊（六转）', opts: { 类型: '真' } });
    const eRel = await RelA.do({ type: 'gu_trade', 蛊名: '搜魂蛊（六转）', 买方: 'qaRelB' }, 'error');
    ok('交易：关联账号交集拒绝', /关联账号/.test(eRel.msg || ''), eRel.msg);
    // 交易失败（目标第三方占额）时名额不悬空、不误转移
    await S.intent({ type: 'qa_call', fn: 'setLedger', name: '定仙游蛊',
      entry: { 持有者ID: 'qaThird', 类型: '真', 实例ID: 'third#1', 占额游戏日: 0 } });
    const eThird = await S.do({ type: 'gu_trade', 蛊名: '定仙游蛊', 买方: 'qaBuyer' }, 'error');
    ss = await S.intent({ type: 'qa_state' }, 'qa_state');
    ok('交易：目标第三方占额拒绝且账本不被误改', /名额不在卖方|目标有主/.test(eThird.msg || '') &&
      String((ss.ledger['定仙游蛊'] || {}).持有者ID) === 'qaThird', eThird.msg);

    /* ============ 六转玩法 ============ */
    const T = new C(); clients.push(T); await T.connect(); await T.login('qaTrib');
    await T.intent({ type: 'qa_setup', grade: '小', day: 0, 起: 0, stand: false });
    const eNotDue = await T.do({ type: 'tribulation_challenge' }, 'error');
    ok('六转：灾劫未到劫期不能挑战', /未到劫期/.test(eNotDue.msg || ''), eNotDue.msg);
    const Bd = new C(); clients.push(Bd); await Bd.connect(); await Bd.login('qaBuild');
    await Bd.intent({ type: 'qa_setup', grade: '小', day: 0, stand: true, pos: { 行: 1, 列: 1 },
      inventory: { 光阴河水: 5 }, xianyuan: 100 });
    const ePre = await Bd.do({ type: 'aperture_action', op: 'build', 键: '管家院' }, 'error');
    ok('六转：建筑前置未满足被拒（未建灵田不能建管家院）', /前置|须先建成/.test(ePre.msg || ''), ePre.msg);
    const St = new C(); clients.push(St); await St.connect(); await St.login('qaStew');
    await St.intent({ type: 'qa_setup', grade: '小', day: 30, stand: true, inventory: { 光阴河水: 6 }, xianyuan: 10 });
    await St.intent({ type: 'qa_call', fn: 'stewardHire' });
    await St.quiet({ type: 'steward_set', 策略: { 自动拆解阈值: 0 } });
    await St.intent({ type: 'qa_call', fn: 'apertureDaily', day: 60 });
    let sst = await St.intent({ type: 'qa_state' }, 'qa_state');
    ok('六转：自动拆解阈值=0 时月结不拆（库存不变）', sst.inventory['光阴河水'] === 6, '剩=' + sst.inventory['光阴河水']);

    /* ============ 数据 G-16 静态 ============ */
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '配置_仙蛊炼制.json'), 'utf8'));
    const codex = JSON.parse(fs.readFileSync(path.join(ROOT, '材料图鉴.json'), 'utf8'));
    const total = JSON.parse(fs.readFileSync(path.join(ROOT, '材料总表.json'), 'utf8'));
    const chan = JSON.parse(fs.readFileSync(path.join(ROOT, '仙材渠道.json'), 'utf8'));
    const alias = JSON.parse(fs.readFileSync(path.join(ROOT, '材料别名表.json'), 'utf8'));
    const XIAN = ['荣耀之光', '碧空玉竹（仙）', '八角星屑'];
    const FAN = ['朝阳荣耀之光', '碧空玉竹', '八角星钻'];
    const codexNames = (codex.材料 || []).map(x => x.名称 || x.材料名);
    const totalNames = Object.keys(total.材料 || {});
    const chanNames = (chan.材料 || []).map(x => x.材料名);
    ok('数据：三仙级材料在图鉴/总表/渠道三处键一致',
      XIAN.every(n => codexNames.includes(n) && totalNames.includes(n) && chanNames.includes(n)),
      XIAN.map(n => n + ':' + [codexNames.includes(n), totalNames.includes(n), chanNames.includes(n)].join('')).join(' '));
    ok('数据：三仙级材料挂点可达且无天庭',
      XIAN.every(n => { const m = (chan.材料 || []).find(x => x.材料名 === n); return m && (m.挂点 || []).length > 0 && !(m.挂点 || []).some(h => h.T === '天庭'); }),
      XIAN.map(n => { const m = (chan.材料 || []).find(x => x.材料名 === n); return n + ':' + (m ? m.挂点.map(h => h.T).join('/') : '无'); }).join(' '));
    ok('数据：凡级三条原名仍在（未改名/未删除）',
      FAN.every(n => totalNames.includes(n) && codexNames.includes(n)), FAN.join('/'));
    const dx = (cfg.炼蛊配方.事件型配方 || []).find(r => r.id === 'EVENT_DINGXIANYOU');
    const dxKeys = ((dx && dx.recipeInputs) || []).filter(x => x.materialKey !== '神游蛊').map(x => x.materialKey);
    ok('数据：事件配方取料键与入表键逐字一致（G-16）',
      XIAN.every(k => dxKeys.includes(k)) && XIAN.every(k => totalNames.includes(k)), dxKeys.join('/'));
    ok('数据：三仙级键未建 MAT_ALIAS 映射', XIAN.every(k => !Object.prototype.hasOwnProperty.call(alias.一对一 || {}, k)), JSON.stringify(Object.keys(alias.一对一 || {})));

    if (fail) console.log('\n服务端日志尾部：\n' + serverLog.slice(-2000));
  } catch (e) {
    fail++; FAILS.push('FATAL: ' + (e && e.message));
    console.error('FATAL: ' + (e && e.stack || e));
    console.log('服务端日志尾部：\n' + serverLog.slice(-3000));
  } finally {
    console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
    if (FAILS.length) console.log('失败清单：\n - ' + FAILS.join('\n - '));
    if (fail) process.exitCode = 1;
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
})();
