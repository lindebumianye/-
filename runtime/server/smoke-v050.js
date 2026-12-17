/* server/smoke-v050.js —— v0.5.0 洞府（选址 / 灵田 / 拜访 / 打坐 / 搬家）· 真实联机冒烟
 * 覆盖：① 可建地块判定（寨内不可建 / 野外草地可建）与一人一府
 *       ② 灵田按现实时间生长、未成熟不收、成熟收 N 份、每日收获上限、种子档位上限
 *       ③ 府中打坐 = 客栈回满 × 打坐倍率（口径来自调参表）
 *       ④ 搬家冷却、搬家清空灵田、视野内洞府对他人可见、拜访只读
 * 灵田成熟 / 冷却 / 站位靠"停服→改存档→重启"制造（服务端有进程内缓存，运行中改库会被覆盖）。
 * 用法：node server/smoke-v050.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8800;
const DB = path.join(__dirname, 'data', 'smoke-v050.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '调参.json'), 'utf8'));
const D = TUNING.洞府;
const E = require(path.join(__dirname, '..', 'engine.js'));
const CONTRACT = JSON.parse(fs.readFileSync(path.join(__dirname, '自创蛊_运行时.json'), 'utf8'));
const MATS = Object.keys(CONTRACT.材料 || {});
const T3 = MATS.find(m => Number(CONTRACT.材料[m].T) === 3);
/* v0.5.2：灵田只收灵植 —— 种子必须来自 engine 的可种白名单 */
const SEED = E.estatePlantableList()[0];
const NOT_PLANT = MATS.find(m => !E.estatePlantable(m) && Number(CONTRACT.材料[m].T) === 1);
const GROW = Number(D.生长分钟.基础) * 60000 + 5000;

/* 找一块可建的野外地块：草地且 engine 判定 ok */
let SITE = null;
outer:
for (let r = 0; r < E.WORLD.rows; r++) {
  for (let c = 0; c < E.WORLD.cols; c++) {
    if (E.tileWorld(r, c) !== '草地') continue;
    if (E.estateBuildableAt(r, c).ok) { SITE = { r: r, c: c }; break outer; }
  }
}
if (!SITE) { console.log('找不到可建草地，测试无法继续'); process.exit(1); }

const b = E.WORLD.REGIONS['古月寨'].birth;
const inv = {}; for (const m of MATS) inv[m] = 15;
function mkPlayer(id, nick, r, c) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 1, xiao: 0, exp: 600, expNeed: 500,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 10, power: 10,
    zhenyuanMax: 600, zhenyuan: 600,
    stones: 100, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: Object.assign({}, inv), bag: [], equipped: [], refinedGu: [],
    codexSeen: [], customGu: {},
    burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
    global: true, worldRev: '2m', mapR: r, mapC: c,
    moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
    cooldowns: {}, buffs: {}, wet: 0, lastAct: Date.now(), idle: false, logs: [], saveVer: 1
  };
}

let pass = 0, fail = 0;
function chk(cond, name, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' → ' + extra : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function clientFrame(str) {
  const payload = Buffer.from(String(str), 'utf8'), n = payload.length;
  const mask = crypto.randomBytes(4);
  let head;
  if (n < 126) { head = Buffer.alloc(2); head[1] = 0x80 | n; }
  else if (n < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = 0x81;
  const m = Buffer.from(payload);
  for (let i = 0; i < m.length; i++) m[i] ^= mask[i % 4];
  return Buffer.concat([head, mask, m]);
}
function parseServerFrames(buf) {
  const out = [];
  for (;;) {
    if (buf.length < 2) break;
    let len = buf[1] & 0x7f, off = 2;
    if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
    if (buf.length < off + len) break;
    if ((buf[0] & 0x0f) === 1) out.push(buf.subarray(off, off + len).toString('utf8'));
    buf = buf.subarray(off + len);
  }
  return { msgs: out, rest: buf };
}
class Client {
  constructor(name) { this.name = name; this.inbox = []; this.buf = Buffer.alloc(0); this.n = 0; }
  connect() {
    return new Promise((resolve, reject) => {
      this.sock = net.connect(PORT, '127.0.0.1', () => {
        const key = crypto.randomBytes(16).toString('base64');
        this.sock.write('GET / HTTP/1.1\r\nHost: 127.0.0.1:' + PORT + '\r\nUpgrade: websocket\r\n' +
          'Connection: Upgrade\r\nSec-WebSocket-Key: ' + key + '\r\nSec-WebSocket-Version: 13\r\n\r\n');
      });
      let handshaken = false, head = Buffer.alloc(0);
      this.sock.on('data', chunk => {
        if (!handshaken) {
          head = Buffer.concat([head, chunk]);
          const i = head.indexOf('\r\n\r\n');
          if (i < 0) return;
          if (!head.subarray(0, i).toString().includes('101')) return reject(new Error('握手失败'));
          handshaken = true;
          const rest = head.subarray(i + 4);
          if (rest.length) this.feed(rest);
          resolve();
          return;
        }
        this.feed(chunk);
      });
      this.sock.on('error', reject);
    });
  }
  feed(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    const { msgs, rest } = parseServerFrames(this.buf);
    this.buf = rest;
    for (const s of msgs) { try { this.inbox.push(JSON.parse(s)); } catch (e) {} }
  }
  send(o) {
    const msg = Object.assign({}, o);
    if (!msg.event_id && msg.type !== 'hello') msg.event_id = this.name + '-' + (++this.n) + '-' + Date.now();
    this.sock.write(clientFrame(JSON.stringify(msg)));
  }
  snap() { return this.inbox.filter(m => m.type === 'snapshot' && m.player && m.player.realm).slice(-1)[0] || null; }
  errors() { return this.inbox.filter(m => m.type === 'error').map(m => m.msg); }
  lastErr() { const e = this.errors(); return e[e.length - 1] || ''; }
  logs() { const s = this.snap(); return (s && s.player.logs) || []; }
  async till(test, ms) {
    const end = Date.now() + (ms || 6000);
    for (;;) {
      const s = this.snap();
      if (s && test(s)) return s;
      if (Date.now() > end) return null;
      await sleep(100);
    }
  }
  close() { try { this.sock.end(); } catch (e) {} }
}

/* 停服后改存档：estates / players */
function dbOpen() { return require('./store.js').open(DB); }
function patchEstates(fn) {
  const st = dbOpen();
  const m = st.worldGet('estates', {}) || {};
  fn(m);
  st.worldSet('estates', m);
  st.close();
  return m;
}
function patchPlayer(id, fn) {
  const st = dbOpen();
  const p = st.player(id);
  if (p) { fn(p); st.savePlayer(id, p); }
  st.close();
}

let srv = null, srvOut = '';
async function startServer() {
  srvOut = '';
  srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, { PORT: String(PORT), DB }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  srv.stdout.on('data', d => srvOut += d.toString());
  srv.stderr.on('data', d => srvOut += d.toString());
  for (let i = 0; i < 60; i++) { if (/监听|listening|邀请码/.test(srvOut)) return true; await sleep(200); }
  return false;
}
async function stopServer() { try { srv.kill(); } catch (e) {} await sleep(700); }
async function login(id) {
  const cl = new Client(id);
  await cl.connect();
  cl.send({ type: 'hello', account_id: id, code: 'TEST-ONLY', password: 'pw1234' });
  const s = await cl.till(x => x.player.realm, 8000);
  /* 便于断言：把常用方法代理到返回对象上 */
  return { cl: cl, s: s,
    till: function (f, ms) { return cl.till(f, ms); },
    errors: function () { return cl.errors(); },
    lastErr: function () { return cl.lastErr(); },
    logs: function () { return cl.logs(); } };
}

(async () => {
  const st0 = dbOpen();
  st0.ensureAccount('v050_a', 'TEST-ONLY'); st0.approve('v050_a');
  st0.ensureAccount('v050_b', 'TEST-ONLY'); st0.approve('v050_b');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v050_a', JSON.stringify(mkPlayer('v050_a', '洞府甲', SITE.r, SITE.c)), Date.now());
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v050_b', JSON.stringify(mkPlayer('v050_b', '洞府乙', b.r, b.c)), Date.now());
  st0.close();

  console.log('可建草地 r' + SITE.r + 'c' + SITE.c + ' · 古月寨出生 r' + b.r + 'c' + b.c);

  /* ================= 阶段 1：选址 / 建府 / 播种 ================= */
  console.log('== ① 选址 / 建府 / 一人一府 / 播种 ==');
  chk(await startServer(), '服务端起在临时端口 ' + PORT, srvOut.slice(-300));
  chk(/白名单自检=通过/.test(srvOut), '意图白名单自检通过', (srvOut.match(/意图=[^\n]*/) || [''])[0]);

  const A = await login('v050_a');
  const B = await login('v050_b');
  chk(!!A.s && !!B.s, '两个账号登录成功');
  if (!A.s || !B.s) { await stopServer(); return finish(); }

  const site = A.s.player.estateSite || {};
  chk(site.ok === true, '快照 estateSite.ok（脚下可建府）', JSON.stringify(site));
  chk(A.s.player.estate === null, '未建府时 player.estate 为 null');
  chk(Array.isArray(A.s.player.nearEstates) && A.s.player.nearEstates.length === 0, '未建府时视野内无洞府');

  B.cl.send({ type: 'estate_claim' });
  chk(!!(await B.till(() => B.errors().some(m => /不能建府/.test(m)), 5000)),
    '寨内建府被拒（' + B.lastErr() + '）');

  A.cl.send({ type: 'estate_claim', name: '青茅小筑' });
  const aE = await A.till(x => !!x.player.estate, 6000);
  chk(!!aE, '草地建府成功');
  const est = aE && aE.player.estate;
  chk(est && est.r === SITE.r && est.c === SITE.c, '府址 = 玩家所在地块 r' + (est && est.r) + 'c' + (est && est.c));
  chk(est && est.name === '青茅小筑', '府名按传入值（' + (est && est.name) + '）');
  chk(est && Array.isArray(est.灵田) && est.灵田.length === D.灵田格, '灵田格数 = 调参 ' + D.灵田格);
  chk(est && est.灵田.every(p => p['空'] === true), '新府灵田全空');
  chk(est && est.每日上限 === D.每日收获上限 && est['今日已收'] === 0,
    '每日上限 = 调参 ' + D.每日收获上限 + '，计数从 0 起');
  chk(est && est['可搬家'] === false, '新建府不可立刻搬家（冷却 ' + D.搬迁冷却天 + ' 天）');

  A.cl.send({ type: 'estate_claim' });
  chk(!!(await A.till(() => A.errors().some(m => /已有洞府/.test(m)), 5000)), '重复建府被拒');

  A.cl.send({ type: 'estate_plant', slot: 0, mat: NOT_PLANT });
  chk(!!(await A.till(() => A.errors().some(m => /不是灵植/.test(m)), 5000)),
    '【' + NOT_PLANT + '】不是灵植，被拒（' + A.lastErr() + '）');

  A.cl.send({ type: 'estate_plant', slot: 0, mat: T3 });
  chk(!!(await A.till(() => A.errors().some(m => /不是灵植|档次太高/.test(m)), 5000)),
    'T3 材料（' + T3 + '）作种子被拒（' + A.lastErr() + '）');

  const before = Number((A.s.player.inventory || {})[SEED] || 0);
  A.cl.send({ type: 'estate_plant', slot: 0, mat: SEED });
  const planted = await A.till(x => x.player.estate && x.player.estate.灵田[0]['空'] === false, 6000);
  chk(!!planted, '第 1 格播下灵植 ' + SEED);
  chk(planted && Number(planted.player.inventory[SEED] || 0) === before - 1,
    '播种消耗 1 份（' + before + ' → ' + Number(planted && planted.player.inventory[SEED]) + '）');
  const pl0 = planted && planted.player.estate.灵田[0];
  chk(pl0 && pl0.成熟 === false, '刚种下未成熟');
  chk(pl0 && pl0.剩余分钟 > 0 && pl0.剩余分钟 <= D.生长分钟.基础,
    '剩余分钟 ≤ 调参基础生长 ' + D.生长分钟.基础 + '（实测 ' + (pl0 && pl0.剩余分钟) + '）');

  A.cl.send({ type: 'estate_harvest', slot: 0 });
  chk(!!(await A.till(() => A.errors().some(m => /还没成熟/.test(m)), 5000)), '未成熟收获被拒');

  A.cl.send({ type: 'estate_move' });
  chk(!!(await A.till(() => A.errors().some(m => /搬迁冷却/.test(m)), 5000)), '新建府立刻搬家被冷却拦下');

  A.cl.close(); B.cl.close();
  await stopServer();

  /* ================= 阶段 2：成熟收获 / 打坐 / 拜访 ================= */
  console.log('== ② 生长计时 / 收获份数 / 打坐 / 拜访 ==');
  patchEstates(m => { m['v050_a'].plots[0].at = Date.now() - GROW; });
  patchPlayer('v050_b', p => { p.mapR = SITE.r + 1; p.mapC = SITE.c; });
  patchPlayer('v050_a', p => { p.hp = 1000; p.zhenyuan = 0; });
  chk(await startServer(), '服务端重启（灵田成熟 + B 挪到府旁 + HP 设低）');

  const A2 = await login('v050_a');
  const B2 = await login('v050_b');
  const ripe = A2.s && A2.s.player.estate && A2.s.player.estate.灵田[0];
  chk(ripe && ripe.成熟 === true && ripe.剩余分钟 === 0, '成熟判定按现实分钟（成熟=' + (ripe && ripe.成熟) + '）');

  const inv0 = Number(A2.s.player.inventory[SEED] || 0);
  A2.cl.send({ type: 'estate_harvest', slot: 0 });
  const hv = await A2.till(x => x.player.estate && x.player.estate.灵田[0]['空'] === true, 6000);
  chk(!!hv, '成熟后可收获（灵田清空）');
  chk(hv && Number(hv.player.inventory[SEED] || 0) === inv0 + D.收获份数,
    '收获份数 = 调参 ' + D.收获份数 + '（' + inv0 + ' → ' + Number(hv && hv.player.inventory[SEED]) + '）');
  chk(hv && hv.player.estate['今日已收'] === 1, '今日已收 +1');

  const want = Math.round(A2.s.player.hpMax * TUNING.经济.客栈回满 * D.打坐倍率);
  A2.cl.send({ type: 'estate_meditate' });
  const med = await A2.till(x => x.player.hp > 1000, 5000);
  chk(!!med, '府中打坐回血');
  chk(med && Math.abs(med.player.hp - (1000 + want)) <= 1,
    '回血 = hpMax × 客栈回满(' + TUNING.经济.客栈回满 + ') × 打坐倍率(' + D.打坐倍率 + ') = ' + want +
    '（实际 +' + (med && (med.player.hp - 1000)) + '）');
  chk(med && med.player.zhenyuan > 0, '府中打坐同时回真元（' + (med && med.player.zhenyuan) + '）');

  /* v0.5.2：洞府默认隐藏 —— 未受邀的 B 看不见别人的府，走过去也不该有任何提示 */
  const near = (B2.s && B2.s.player.nearEstates) || [];
  chk(!near.some(x => x.r === SITE.r && x.c === SITE.c), '未受邀时别人的府不在地图数据里（' + JSON.stringify(near) + '）');
  B2.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
  chk(!!(await B2.till(() => B2.errors().some(m => /这里没有洞府/.test(m)), 5000)),
    '未受邀去拜访被当作「这里没有洞府」（' + B2.lastErr() + '）');
  chk(!B2.logs().some(l => /拜访「青茅小筑」/.test(l)), '未受邀者日志里没有拜访提示');

  /* 邀请做客 → B 才看得见 */
  A2.cl.send({ type: 'estate_invite', to: 'v050_b' });
  const invited = await A2.till(x => x.player.estate && x.player.estate['已邀'] >= 1, 6000);
  chk(!!invited, '邀请成功（已邀 ' + (invited && invited.player.estate['已邀']) + '/' + D.邀请上限 + '）');
  const bInv = await B2.till(x => ((x.player.nearEstates || []).some(y => y.r === SITE.r && y.c === SITE.c)), 6000);
  chk(!!bInv, '受邀后 B 的视野数据里有这座府');
  chk(bInv && (bInv.player.nearEstates || []).some(y => y['受邀'] === true), '下发的府带「受邀」标记');
  B2.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
  chk(!!(await B2.till(() => B2.logs().some(l => /拜访「青茅小筑」/.test(l)), 5000)),
    '受邀后拜访写入日志（' + (B2.logs().slice(-1)[0] || '').slice(0, 60) + '）');
  chk(/拿不走东西|只能看/.test(B2.logs().join('\n')), '拜访文案明确只读');

  A2.cl.close(); B2.cl.close();
  await stopServer();

  /* ================= 阶段 3：第 2 茬 ================= */
  console.log('== ③ 每日上限 ==');
  patchEstates(m => {
    m['v050_a'].plots[0] = { mat: SEED, tier: Number(CONTRACT.材料[SEED].T || 1), at: Date.now() - GROW };
  });
  chk(await startServer(), '服务端重启（第 2 茬已成熟）');
  const A3 = await login('v050_a');
  const inv1 = Number(A3.s.player.inventory[SEED] || 0);
  A3.cl.send({ type: 'estate_harvest', slot: 0 });
  const hv2 = await A3.till(x => x.player.estate && x.player.estate['今日已收'] === 2, 6000);
  chk(!!hv2, '第 2 茬收获成功（今日 2 / ' + D.每日收获上限 + '）');
  chk(hv2 && Number(hv2.player.inventory[SEED] || 0) === inv1 + D.收获份数, '第 2 茬份数同样 = ' + D.收获份数);
  A3.cl.close();
  await stopServer();

  /* ================= 阶段 4：上限拦收 + 搬家 ================= */
  patchEstates(m => {
    const e = m['v050_a'];
    e.plots[0] = { mat: SEED, tier: Number(CONTRACT.材料[SEED].T || 1), at: Date.now() - GROW };
    e.movedAt = Date.now() - ((D.搬迁冷却天 + 1) * 86400000);
  });
  patchPlayer('v050_a', p => { p.mapR = SITE.r; p.mapC = SITE.c; });
  chk(await startServer(), '服务端重启（第 3 茬成熟 + 搬迁冷却已过）');
  const A4 = await login('v050_a');
  A4.cl.send({ type: 'estate_harvest', slot: 0 });
  chk(!!(await A4.till(() => A4.errors().some(m => /每日上限|明天再来/.test(m)), 5000)),
    '超过每日收获上限被拒（' + A4.lastErr() + '）');
  A4.cl.send({ type: 'estate_move', name: '新府' });
  const moved = await A4.till(x => x.player.estate && x.player.estate.name === '新府', 6000);
  chk(!!moved, '冷却到点后搬家成功');
  chk(moved && moved.player.estate.灵田.every(p => p['空'] === true), '搬家清空灵田');
  chk(moved && moved.player.estate['今日已收'] === 0, '搬家重置今日收获计数');
  A4.cl.close();
  await stopServer();

  /* ================= 阶段 5：落库 ================= */
  console.log('== ④ 落库 ==');
  const finalMap = patchEstates(() => {});
  chk(!!finalMap['v050_a'], 'world 表 estates 已落库（' + Object.keys(finalMap).join(',') + '）');
  const fe = finalMap['v050_a'];
  chk(fe && fe.name === '新府' && fe.r === SITE.r && fe.c === SITE.c, '落库地址与名称正确');
  chk(fe && Array.isArray(fe.plots) && fe.plots.length === 0, '落库灵田为清空态');
  finish();

  function finish() {
    wipe();
    console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
    process.exit(fail ? 1 : 0);
  }
})().catch(async e => {
  console.error('冒烟异常：', e);
  try { srv && srv.kill(); } catch (x) {}
  wipe();
  process.exit(1);
});
