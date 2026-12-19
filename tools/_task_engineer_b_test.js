/* =============================================================================
 * 工程B 自测：P0 仙材消耗三 sink + 一对一仙蛊交易（隔离副本 + 独立 PORT 实连）
 * 用法：node tools/_task_engineer_b_test.js
 * 纪律：正式 server/index.js 不加任何测试后门；只把补丁写进隔离副本，用独立 DB/PORT 启动真实服务端。
 * 覆盖：SINK5 拆解产仙元不产仙元石/日限 · SINK2 阵纹加算与封顶 · SINK3 升格扣料+软条件+xyCapOf
 *       gu_trade 原子转移/目标有主/同账号/关联账号/强提醒四要素 · bht_list 仙蛊拒挂
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_engineer_b_' + process.pid);
const PORT = 8795;
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function copyIf(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
function buildSandbox() {
  // 每轮用独立 PID 目录，避免批量删除触发沙箱守卫（不复用/不清旧目录）
  for (const d of ['server', 'config', 'data']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) for (const n of fs.readdirSync(path.join(ROOT, dir))) {
    const s = path.join(ROOT, dir, n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n); if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'runtime', 'server'))) {
    const s = path.join(ROOT, 'runtime', 'server', n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const wAnchor = "for (const _t of ['gu_trade', 'tribulation_challenge', 'workshop_action', 'gu_event', 'gu_manage']) INTENTS.add(_t);";
  if (!src.includes(wAnchor)) throw new Error('白名单锚点缺失');
  src = src.replace(wAnchor, wAnchor + "\nfor (const _t of ['eb_setup','eb_call','eb_state']) INTENTS.add(_t);");
  const sAnchor = '  switch (type) {';
  const sAnchor2 = '  switch (type) {';
  if (!src.includes(sAnchor2)) throw new Error('switch 锚点缺失');
  src = src.replace(sAnchor2, sAnchor2 + `
    /* ==== TEST ONLY：仅隔离副本 ==== */
    case 'eb_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = Math.floor(Number(msg.day) || 0);
      p.ascended = true; p.zhuan = 6; p.xiao = 0; p.fight = null; p.guRefine = null; p.killmoveDeduce = null;
      p.aperture = apertureInit(p, String(msg.grade || '小'));
      p.aperture.起 = Math.floor(Number(msg.起 != null ? msg.起 : (msg.day || 0)));
      p.aperture.上次结算月 = Math.floor(WORLD.days / 30);
      const AK = (SIX().炼道大阵 || {}).建筑.键 || '炼道大阵';
      p.aperture.建筑 = [{ 键: AK, 行: 5, 列: 5, 高: 3, 宽: 3, 日: 0 }];
      p.inAperture = msg.stand !== false;
      p.aperturePos = msg.stand === false ? { 行: 0, 列: 0 } : { 行: 6, 列: 6 };
      p.aperture.位置 = p.aperturePos;
      p.bag = (msg.bag || []).slice(); p.仙蛊实例 = {}; p.仙蛊序号 = 0; p.refineJobs = [];
      p.inventory = Object.assign({}, msg.inventory || {});
      p.xianyuan = Math.max(0, Number(msg.xianyuan) || 0);
      p.xianyuanStone = Math.max(0, Number(msg.xianyuanStone) || 0);
      p.stones = Math.max(0, Number(msg.stones) || 1000);
      p.zhenyuan = Math.max(0, Number(msg.zhenyuan) || 2000);
      p.xianyuanMax = xyCapOf(p);
      p.仙材账本 = {}; p.关联账号 = (msg.关联账号 || []).slice();
      p.仙蛊交易邀约 = {}; p.仙蛊交易发出 = {};   // 交易邀约状态独立重置
      savePlayer(p); push(p); client.send({ type: 'eb_ack', ok: true }); break;
    }
    case 'eb_call': {
      const p = playerOf(client.accountId); if (!p) break;
      let r = null;
      switch (String(msg.fn)) {
        case 'grantGu': r = grantGu(p, msg.name, '测试', Number(msg.zhuan) || 6, msg.opts || { 类型: '真' }); break;
        case 'setDay': WORLD.days = Math.floor(Number(msg.day) || 0); break;
        case 'setZhenyuan': p.zhenyuan = Math.max(0, Number(msg.v) || 0); break;
        case 'setLedger': WORLD.guLedger = WORLD.guLedger || {}; WORLD.guLedger[msg.name] = JSON.parse(JSON.stringify(msg.entry || {})); break;
      }
      persistWorld(); savePlayer(p); push(p);
      client.send({ type: 'eb_ack', ok: true, result: r }); break;
    }
    case 'eb_state': {
      const p = playerOf(client.accountId); if (!p) break;
      const a = p.aperture || {}, L = p.仙材账本 || {};
      client.send({ type: 'eb_state', ledger: JSON.parse(JSON.stringify(WORLD.guLedger || {})),
        inst: JSON.parse(JSON.stringify(p.仙蛊实例 || {})), bag: (p.bag || []).slice(),
        inventory: JSON.parse(JSON.stringify(p.inventory || {})),
        refineJobs: JSON.parse(JSON.stringify(p.refineJobs || [])),
        xianyuan: p.xianyuan, xianyuanStone: p.xianyuanStone, stones: p.stones, xianyuanMax: p.xianyuanMax,
        品级: a.品级, 经营日: Math.max(0, (WORLD.days || 0) - (a.起 || 0)), day: WORLD.days || 0,
        拆解账: JSON.parse(JSON.stringify(L.拆解 || {})),
        交易对手: JSON.parse(JSON.stringify(L.交易对手 || [])), 对倒待审: !!L.对倒待审 }); break;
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
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 'eb-' + Date.now() + '-' + (++this.seq) }, o))); }
  async wait(type, ms = 8000, pred = null) { const t0 = Date.now();
    while (Date.now() - t0 < ms) { const i = this.buf.findIndex(m => m.type === type && (!pred || pred(m)));
      if (i >= 0) return this.buf.splice(i, 1)[0]; await sleep(25); }
    throw new Error('wait timeout: ' + type); }
  async intent(o, ack = 'eb_ack') { this.send(o); return await this.wait(ack); }
  async do(o, okType) { this.buf.length = 0; this.send(o);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) { const i = this.buf.findIndex(m => m.type === okType || m.type === 'error');
      if (i >= 0) return this.buf.splice(i, 1)[0]; await sleep(25); }
    throw new Error('do timeout: ' + okType); }
  async quiet(o, ms = 200) { this.buf.length = 0; this.send(o); await sleep(ms); return this.buf.slice(); }
  close() { try { this.ws.close(); } catch (e) {} }
}
const findInst = (st, name, type) => Object.entries(st.inst).find(([id, it]) => it.名称 === name && (!type || it.类型 === type));

(async () => {
  console.log('=== 工程B 自测：P0 三 sink + 一对一交易（隔离服 PORT=' + PORT + '） ===');
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], { cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 'eb.db'), QM_TEST_SEC_PER_DAY: '3600' }), stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  child.stdout.on('data', d => serverLog += d.toString());
  child.stderr.on('data', d => serverLog += d.toString());
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); } }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + serverLog.slice(-2000));

    /* ============ SINK5 拆解回收 ============ */
    const A = new C(); clients.push(A); await A.connect(); await A.login('ebsalvage');
    await A.intent({ type: 'eb_setup', grade: '小', day: 0, stand: true,
      inventory: { 光阴河水: 5, 象牙焰: 1 }, xianyuan: 0, xianyuanStone: 0, stones: 1000 });
    let r1 = await A.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'gu_manage_result');
    let st = await A.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK5 6转拆解产仙元=3（读产出.按转数）', r1.ok === true && r1.产出仙元 === 3 && st.xianyuan === 3,
      'out=' + r1.产出仙元 + ' xy=' + st.xianyuan);
    ok('SINK5 不产仙元石/不动凡间元石', st.xianyuanStone === 0 && st.stones === 1000 && r1.仙元石未变 && r1.凡间元石未变,
      'stone=' + st.xianyuanStone + ' morai=' + st.stones);
    ok('SINK5 账本记游戏日', st.拆解账['0'] === 1, JSON.stringify(st.拆解账));
    await A.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'gu_manage_result');
    await A.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'gu_manage_result');
    st = await A.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK5 每日上限=3 生效（第3件成功）', st.拆解账['0'] === 3 && st.xianyuan === 9,
      'day0=' + st.拆解账['0'] + ' xy=' + st.xianyuan);
    const r4 = await A.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'error');
    st = await A.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK5 第4件被拒且状态不变', /上限/.test(r4.msg || '') && st.拆解账['0'] === 3 && st.xianyuan === 9 && (st.inventory['光阴河水'] || 0) === 2,
      'msg=' + r4.msg + ' xy=' + st.xianyuan + ' 剩料=' + st.inventory['光阴河水']);
    await A.intent({ type: 'eb_call', fn: 'setDay', day: 1 });   // 新游戏日，重置日限
    const r7 = await A.do({ type: 'gu_manage', op: 'salvage', 材料: '象牙焰' }, 'gu_manage_result');
    st = await A.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK5 7转产出=6（按转数分档）', r7.ok === true && r7.产出仙元 === 6 && st.xianyuan === 15,
      'out=' + r7.产出仙元 + ' xy=' + st.xianyuan);
    // 非转数材料拒绝
    const rBad = await A.do({ type: 'gu_manage', op: 'salvage', 材料: '仙元石' }, 'error');
    ok('SINK5 非转数材料（仙元石）被拒', /转数仙材/.test(rBad.msg || ''), rBad.msg);
    // 未站阵格拒绝（硬门槛）
    const A2 = new C(); clients.push(A2); await A2.connect(); await A2.login('ebsalv2');
    await A2.intent({ type: 'eb_setup', grade: '小', day: 0, stand: false, inventory: { 光阴河水: 3 } });
    const rStand = await A2.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'error');
    ok('SINK5 未站炼道大阵格被拒（硬门槛）', /阵/.test(rStand.msg || ''), rStand.msg);

    /* ============ SINK2 阵纹耗材 ============ */
    const B = new C(); clients.push(B); await B.connect(); await B.login('ebzhen');
    const zhenBag = ['四窍火楼蛊', '四窍火楼蛊', '四窍火楼蛊', '四窍火楼蛊'];
    const zhenInv = { 火炭石: 2, 火晶核: 2, 光阴河水: 3 };
    await B.intent({ type: 'eb_setup', grade: '小', day: 0, stand: true, bag: zhenBag.slice(), inventory: Object.assign({}, zhenInv), stones: 1000, zhenyuan: 2000 });
    // 未付费：站位命中 +0.08，无阵纹档，不扣阵纹仙材
    await B.quiet({ type: 'refine_start', id: 'HL015' });
    let sb = await B.intent({ type: 'eb_state' }, 'eb_state');
    let j0 = sb.refineJobs[sb.refineJobs.length - 1];
    ok('SINK2 未付费无阵纹档（率=0.4+小福地站位0.05=0.45）', !!j0 && Math.abs(j0.率 - 0.45) < 1e-9 && !j0.阵纹已付,
      '率=' + (j0 && j0.率) + ' 阵纹=' + (j0 && j0.阵纹已付));
    ok('SINK2 未付费不扣阵纹仙材', (sb.inventory['光阴河水'] || 0) === 3, '剩=' + sb.inventory['光阴河水']);
    // 付费：+0.05 加算，扣 1 件≥6转仙材（补真元，避免逐次扣减导致偶发不足）
    await B.intent({ type: 'eb_call', fn: 'setZhenyuan', v: 2000 });
    const msgsPaid = await B.quiet({ type: 'refine_start', id: 'HL015', 阵纹: true });
    const errPaid = msgsPaid.find(m => m.type === 'error');
    sb = await B.intent({ type: 'eb_state' }, 'eb_state');
    let j1 = sb.refineJobs[sb.refineJobs.length - 1];
    ok('SINK2 付费加算稳固+0.05（率=0.45+0.05=0.50）', !errPaid && !!j1 && Math.abs(j1.率 - 0.5) < 1e-9 && j1.阵纹已付 === true && Math.abs(j1.阵纹加成 - 0.05) < 1e-9,
      '率=' + (j1 && j1.率) + ' 加=' + (j1 && j1.阵纹加成) + (errPaid ? ' err=' + errPaid.msg : ''));
    ok('SINK2 付费扣 1 件转数≥6 仙材', (sb.inventory['光阴河水'] || 0) === 2, '剩=' + sb.inventory['光阴河水']);
    // 未站阵格 + 付费 → 拒绝
    const B2 = new C(); clients.push(B2); await B2.connect(); await B2.login('ebzhen2');
    await B2.intent({ type: 'eb_setup', grade: '小', day: 0, stand: false, bag: zhenBag.slice(), inventory: Object.assign({}, zhenInv) });
    const errStand = await B2.do({ type: 'refine_start', id: 'HL015', 阵纹: true }, 'error');
    ok('SINK2 未站阵格使用阵纹被拒', /阵/.test(errStand.msg || ''), errStand.msg);
    // 封顶：HL001 率0.95 + 站位0.08 + 阵纹0.05 → Math.min(1.0,...)=1.0
    const B3 = new C(); clients.push(B3); await B3.connect(); await B3.login('ebcap');
    await B3.intent({ type: 'eb_setup', grade: '小', day: 0, stand: true, bag: ['酒虫', '酒虫'],
      inventory: { 酸味美酒: 1, 甜味美酒: 1, 苦味美酒: 1, 辣味美酒: 1, 光阴河水: 2 }, stones: 1000, zhenyuan: 2000 });
    await B3.quiet({ type: 'refine_start', id: 'HL001', 阵纹: true });
    let s3 = await B3.intent({ type: 'eb_state' }, 'eb_state');
    let jc = s3.refineJobs[s3.refineJobs.length - 1];
    ok('SINK2 与现有加成相加后 Math.min(1.0,...) 封顶', !!jc && jc.率 === 1 && jc.阵纹已付 === true,
      '率=' + (jc && jc.率));

    /* ============ SINK3 福地升格 ============ */
    const D = new C(); clients.push(D); await D.connect(); await D.login('ebfudi');
    await D.intent({ type: 'eb_setup', grade: '小', day: 0, 起: 0, inventory: { 光阴河水: 6 }, xianyuan: 0 });
    let sd = await D.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK3 前置：小品级仙元上限=20', sd.xianyuanMax === 20 && sd.品级 === '小', 'cap=' + sd.xianyuanMax);
    const eSoft = await D.do({ type: 'gu_manage', op: 'upgrade' }, 'error');
    ok('SINK3 经营未满 90 游戏日被拒（软条件）', /经营未满/.test(eSoft.msg || ''), eSoft.msg);
    await D.intent({ type: 'eb_call', fn: 'setDay', day: 90 });
    const upRes = await D.do({ type: 'gu_manage', op: 'upgrade' }, 'gu_manage_result');
    sd = await D.intent({ type: 'eb_state' }, 'eb_state');
    ok('SINK3 小升中扣 5 件 6 转仙材', upRes.ok === true && upRes.消耗转数 === 6 && upRes.消耗件数 === 5 && (sd.inventory['光阴河水'] || 0) === 1,
      '剩料=' + sd.inventory['光阴河水'] + ' 耗=' + upRes.消耗件数);
    ok('SINK3 品级晋升且 xyCapOf 重算（20→40）', sd.品级 === '中' && sd.xianyuanMax === 40,
      '品级=' + sd.品级 + ' cap=' + sd.xianyuanMax);
    // 材料不足拒绝
    const D2 = new C(); clients.push(D2); await D2.connect(); await D2.login('ebfudi2');
    await D2.intent({ type: 'eb_setup', grade: '中', day: 120, 起: 0, inventory: { 光阴河水: 1 } });
    const eMat = await D2.do({ type: 'gu_manage', op: 'upgrade' }, 'error');
    ok('SINK3 材料不足被拒', /材料不足/.test(eMat.msg || ''), eMat.msg);

    /* ============ gu_trade 一对一交易（两阶段 offer/accept） ============ */
    const S = new C(); clients.push(S); await S.connect(); await S.login('ebseller');
    const Y = new C(); clients.push(Y); await Y.connect(); await Y.login('ebbuyer');
    await S.intent({ type: 'eb_setup', grade: '小', day: 0 });
    await Y.intent({ type: 'eb_setup', grade: '小', day: 0 });
    await S.intent({ type: 'eb_call', fn: 'grantGu', name: '山盟蛊', opts: { 类型: '真' } });
    // ①漏洞回归：卖方单发一条自带 买方确认:true 的消息，绝不能成交（只能生成 offer）
    const forged = await S.do({ type: 'gu_trade', 蛊名: '山盟蛊', 买方: 'ebbuyer', 买方确认: true, 卖方确认: true }, 'gu_trade_result');
    let ss = await S.intent({ type: 'eb_state' }, 'eb_state');
    let sy = await Y.intent({ type: 'eb_state' }, 'eb_state');
    ok('R2漏洞回归：伪造买方确认的单一消息不得成交', forged.op === 'offer' && !!forged.offerId &&
      String((ss.ledger['山盟蛊'] || {}).持有者ID) === 'ebseller' && !findInst(sy, '山盟蛊') && !(sy.bag || []).includes('山盟蛊'),
      'op=' + forged.op + ' 归属=' + ((ss.ledger['山盟蛊'] || {}).持有者ID));
    // ②offer 阶段强提醒四要素随邀约下发、名额不转移
    ok('offer 下发强提醒四要素', forged.ok === true && forged.强提醒 &&
      ['唯一', '不可逆', '名额转移', '确认交易对象'].every(k => forged.强提醒.要素.includes(k)) &&
      ['山盟蛊', 'ebseller', 'ebbuyer'].every(k => (forged.强提醒.文案 || '').includes(k)),
      '文案=' + (forged.强提醒 && forged.强提醒.文案));
    ok('offer 阶段名额零转移（仅生成邀约）', !!ss.ledger['山盟蛊'] && !!findInst(ss, '山盟蛊'),
      'ledger=' + JSON.stringify(ss.ledger['山盟蛊']));
    // ④他人/卖方代传 offerId 的 accept 一律拒绝（买方确认必须来自买方本人连接）
    const eProxy = await S.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'error');
    ok('卖方代传 offerId 的 accept 被拒', /只能由买方本人/.test(eProxy.msg || ''), eProxy.msg);
    const Z = new C(); clients.push(Z); await Z.connect(); await Z.login('ebproxy');
    await Z.intent({ type: 'eb_setup', grade: '小', day: 0 });
    const eOther = await Z.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'error');
    ok('第三方代传 offerId 的 accept 被拒', /邀约不存在|买方本人/.test(eOther.msg || ''), eOther.msg);
    // ③买方用自己的连接 accept 才成交（原子转移）
    const deal = await Y.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'gu_trade_result');
    ss = await S.intent({ type: 'eb_state' }, 'eb_state');
    sy = await Y.intent({ type: 'eb_state' }, 'eb_state');
    const buyInst = findInst(sy, '山盟蛊', '真');
    ok('买方本人 accept 成交且强提醒随结果下发', deal.ok === true && deal.op === 'accept' &&
      deal.强提醒 && deal.强提醒.要素.includes('名额转移'), 'ok=' + deal.ok + ' op=' + deal.op);
    ok('accept 后卖方名额释放 + 实例转出', !findInst(ss, '山盟蛊') && !(ss.bag || []).includes('山盟蛊') &&
      String((ss.ledger['山盟蛊'] || {}).持有者ID) === 'ebbuyer',
      '卖方实例=' + JSON.stringify(findInst(ss, '山盟蛊') || null) + ' 账本归属=' + ((ss.ledger['山盟蛊'] || {}).持有者ID));
    ok('accept 后买方占额 + 实例转入 + bag', !!sy.ledger['山盟蛊'] &&
      String(sy.ledger['山盟蛊'].持有者ID) === 'ebbuyer' && !!buyInst && String(sy.ledger['山盟蛊'].实例ID) === buyInst[0] &&
      (sy.bag || []).includes('山盟蛊'), 'entry=' + JSON.stringify(sy.ledger['山盟蛊'] || null));
    // 成交后 offer 已清理：重复 accept 被拒
    const eAgain = await Y.do({ type: 'gu_trade', op: 'accept', offerId: forged.offerId }, 'error');
    ok('成交后 offer 清理（重复 accept 被拒）', /邀约不存在|已处理/.test(eAgain.msg || ''), eAgain.msg);
    // 同对手冷却：买方当日反手发 offer 卖回 → offer 阶段即拒绝
    const eCool = await Y.do({ type: 'gu_trade', 蛊名: '山盟蛊', 买方: 'ebseller' }, 'error');
    ok('gu_trade 同对手 3 游戏日内重复交易被冷却拒绝', /冷却|不得重复交易/.test(eCool.msg || ''), eCool.msg);
    // ⑤过期 offer 被拒并清理
    const S5 = new C(); clients.push(S5); await S5.connect(); await S5.login('ebseller5');
    const Y5 = new C(); clients.push(Y5); await Y5.connect(); await Y5.login('ebbuyer5');
    await S5.intent({ type: 'eb_setup', grade: '小', day: 0 });
    await Y5.intent({ type: 'eb_setup', grade: '小', day: 0 });
    await S5.intent({ type: 'eb_call', fn: 'grantGu', name: '江如故', opts: { 类型: '真' } });
    const off5 = await S5.do({ type: 'gu_trade', 蛊名: '江如故', 买方: 'ebbuyer5' }, 'gu_trade_result');
    await Y5.intent({ type: 'eb_call', fn: 'setDay', day: 10 });
    const eExpired = await Y5.do({ type: 'gu_trade', op: 'accept', offerId: off5.offerId }, 'error');
    let s5 = await S5.intent({ type: 'eb_state' }, 'eb_state');
    ok('过期 offer 被拒且名额未转移', /过期/.test(eExpired.msg || '') &&
      String((s5.ledger['江如故'] || {}).持有者ID) === 'ebseller5' && !!findInst(s5, '江如故'),
      'msg=' + eExpired.msg + ' 归属=' + ((s5.ledger['江如故'] || {}).持有者ID));
    // 目标名第三方占额拒绝
    const S3 = new C(); clients.push(S3); await S3.connect(); await S3.login('ebseller3');
    const Y3 = new C(); clients.push(Y3); await Y3.connect(); await Y3.login('ebbuyer3');
    await S3.intent({ type: 'eb_setup', grade: '小', day: 10 });
    await Y3.intent({ type: 'eb_setup', grade: '小', day: 10 });
    await S3.intent({ type: 'eb_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    await S3.intent({ type: 'eb_call', fn: 'setLedger', name: '铁壁蛊', entry: { 持有者ID: 'ebthird', 类型: '真', 实例ID: 'third#1', 占额游戏日: 0 } });
    const eThird = await S3.do({ type: 'gu_trade', 蛊名: '铁壁蛊', 买方: 'ebbuyer3' }, 'error');
    ok('gu_trade 目标名第三方占额直接拒绝', /名额不在卖方|目标有主/.test(eThird.msg || ''), eThird.msg);
    // 同账号拒绝
    const eSame = await S3.do({ type: 'gu_trade', 蛊名: '铁壁蛊', 买方: 'ebseller3' }, 'error');
    ok('gu_trade 同账号拒绝', /同账号/.test(eSame.msg || ''), eSame.msg);
    // 关联账号拒绝
    const S4 = new C(); clients.push(S4); await S4.connect(); await S4.login('ebseller4');
    const Y4 = new C(); clients.push(Y4); await Y4.connect(); await Y4.login('ebbuyer4');
    await S4.intent({ type: 'eb_setup', grade: '小', day: 10, 关联账号: ['shared-friend'] });
    await Y4.intent({ type: 'eb_setup', grade: '小', day: 10, 关联账号: ['shared-friend'] });
    await S4.intent({ type: 'eb_call', fn: 'grantGu', name: '山如故', opts: { 类型: '真' } });
    const eRel = await S4.do({ type: 'gu_trade', 蛊名: '山如故', 买方: 'ebbuyer4' }, 'error');
    ok('gu_trade 关联账号交集拒绝', /关联账号/.test(eRel.msg || ''), eRel.msg);

    /* ============ bht_list 仙蛊上架被拒 + 仙元石纪律（静态） ============ */
    const eBht = await S.do({ type: 'bht_list', 材料名: '山盟蛊', 数量: 1, 单价: 8 }, 'error');
    ok('bht_list 仙蛊上架被拒（仙蛊绝不进白名单）', /仙蛊|挂牌/.test(eBht.msg || ''), eBht.msg);
    const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
    ok('仙元石纪律：sink 不写 xianyuanStone 增产', !/p\.xianyuanStone\s*\+=/.test(src));
    ok('gu_trade 不走仙元石定价 + 原子转移仍走 guiTransferQuota',
      !/仙元石定价/.test(src) && /guiTransferQuota\(seller, p, name, iid\)/.test(src));
    ok('R2 成交不依赖可伪造的确认标志', !/msg\.买方确认\s*===|msg\.卖方确认\s*===/.test(src));

    if (fail) console.log('服务端日志尾部：\n' + serverLog.slice(-2500));
  } catch (e) {
    fail++; console.error('FATAL: ' + (e && e.stack || e));
    console.log('服务端日志尾部：\n' + serverLog.slice(-3000));
  } finally {
    console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
    if (fail) process.exitCode = 1;
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
})();
