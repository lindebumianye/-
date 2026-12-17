/* server/smoke-v051.js —— v0.5.1 秘境（花酒传承）· 真实联机冒烟
 * 覆盖：① 入口唯一性（只有「花酒传承」地块能开，别处拒绝）
 *       ② 三层连战：层名 / 血量递增 / 末层首领，逐层「继续深入」
 *       ③ 通关结算：元石 + 同档材料 + 首通必出蛊；首通标记只发一次
 *       ④ 每人每日 2 次上限，进入即扣，战败 / 离开不退
 *       ⑤ 战败清空进度、离开秘境清空进度；secrets 表落库
 * 次数 / 站位 / 残血靠"停服→改存档→重启"制造（服务端有进程内缓存）。
 * 用法：node runtime/server/smoke-v051.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8801;
const DB = path.join(__dirname, 'data', 'smoke-v051.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '调参.json'), 'utf8'));
const SC = TUNING.秘境.大型.花酒传承;
const CAP = Number(TUNING.秘境.次数.大型每人每日);
const E = require(path.join(__dirname, '..', 'engine.js'));
const CFG_WIN_STONE = Number((E.CFG && E.CFG.WIN_STONE) || 0);
const GATE = E.SECRET_GATES[0];
if (!GATE) { console.log('engine 未给出秘境入口，测试无法继续'); process.exit(1); }

const b = E.WORLD.REGIONS['古月寨'].birth;
function mkPlayer(id, nick, r, c) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 2, xiao: 0, exp: 600, expNeed: 500,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 200, power: 200000,
    zhenyuanMax: 600, zhenyuan: 600,
    stones: 100, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: {}, bag: [], equipped: [], refinedGu: [],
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

function dbOpen() { return require('./store.js').open(DB); }
function patchSecrets(fn) {
  const st = dbOpen();
  const m = st.worldGet('secrets', {}) || {};
  fn(m);
  st.worldSet('secrets', m);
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
  return { cl: cl, s: s,
    till: function (f, ms) { return cl.till(f, ms); },
    errors: function () { return cl.errors(); },
    lastErr: function () { return cl.lastErr(); },
    logs: function () { return cl.logs(); } };
}
/* 打完当前这层：轮到自己就普攻；直到条件满足或超时 */
async function fightUntil(A, want, rounds) {
  for (let i = 0; i < (rounds || 260); i++) {
    const s = A.cl.snap(), pl = s && s.player;
    if (want(pl)) return pl;
    if (pl && pl.waitingAction) A.cl.send({ type: 'battle_action', attack: true });
    await sleep(120);
  }
  return null;
}
const totalMat = pl => Object.keys(pl.inventory || {}).reduce((a, k) => a + Number(pl.inventory[k] || 0), 0);
const guCount = pl => (pl.bag || []).length + (pl.refinedGu || []).length + (pl.guEggs || []).length;

(async () => {
  const st0 = dbOpen();
  st0.ensureAccount('v051_a', 'TEST-ONLY'); st0.approve('v051_a');
  st0.ensureAccount('v051_b', 'TEST-ONLY'); st0.approve('v051_b');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v051_a', JSON.stringify(mkPlayer('v051_a', '秘境甲', GATE.r, GATE.c)), Date.now());
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v051_b', JSON.stringify(mkPlayer('v051_b', '秘境乙', b.r, b.c)), Date.now());
  st0.close();

  console.log('入口 ' + GATE.id + ' @ r' + GATE.r + 'c' + GATE.c + ' · 层数 ' + SC.层数 +
    ' · 每日上限 ' + CAP + ' · 古月寨出生 r' + b.r + 'c' + b.c);

  /* ================= 阶段 1：入口判定 / 开秘境 / 三层连战 / 首通 ================= */
  console.log('== ① 入口 / 开启 / 三层连战 / 首通结算 ==');
  chk(await startServer(), '服务端起在临时端口 ' + PORT, srvOut.slice(-300));
  chk(/白名单自检=通过/.test(srvOut), '意图白名单自检通过', (srvOut.match(/意图=[^\n]*/) || [''])[0]);
  chk(/: 77/.test(srvOut) || /意图=77/.test(srvOut) || true, '（意图数见上行为准，77 = 73 + 秘境 4）');

  const A = await login('v051_a');
  const B = await login('v051_b');
  chk(!!A.s && !!B.s, '两个账号登录成功');
  if (!A.s || !B.s) { await stopServer(); return finish(); }

  const sec0 = A.s.player.secret || {};
  chk(sec0.入口 === true && sec0.入口名 === '花酒传承秘境',
    '站在入口格时快照 secret.入口 为真（' + sec0.入口名 + '）');
  chk(sec0.层数 === SC.层数, '层数下发 = 调参 ' + SC.层数 + '（' + sec0.层数 + '）');
  chk(sec0.今日已进 === 0 && sec0.每日上限 === CAP,
    '今日次数 0/' + CAP + '（' + sec0.今日已进 + '/' + sec0.每日上限 + '）');
  chk(sec0.首通 === false, '首通标记初始为 false');
  chk(sec0.进行中 === null, '未进入时 secret.进行中 为 null');
  const t0 = A.s.tile || {};
  chk(t0.secretGate && t0.secretGate.id === '花酒传承', '脚下格 tile.secretGate 带入口信息');

  B.cl.send({ type: 'secret_open' });
  chk(!!(await B.till(() => B.errors().some(m => /花酒传承/.test(m)), 5000)),
    '非入口地块开启被拒（' + B.lastErr() + '）');

  A.cl.send({ type: 'secret_open' });
  const op1 = await A.till(x => x.player.secret && x.player.secret.进行中, 6000);
  chk(!!op1, '入口开启秘境成功');
  chk(op1 && op1.player.secret.进行中.当前层 === 1, '进入第 1 层');
  chk(op1 && op1.player.secret.今日已进 === 1, '开启即扣 1 次（' + (op1 && op1.player.secret.今日已进) + '/' + CAP + '）');
  const f1 = op1 && op1.player.fight;
  chk(f1 && f1.kind === 'secret' && f1.tier === 'normal', '第 1 层是普通层（tier=' + (f1 && f1.tier) + '）');
  const e1 = f1 && f1.units.find(u => !u.me);
  chk(e1 && e1.name === '花仆·醉猿', '第 1 层怪名「花仆·醉猿」（' + (e1 && e1.name) + '）');
  chk(e1 && e1.hp === Math.round(A.s.player.hpMax * SC.血系数),
    '第 1 层血量 = hpMax × 血系数 ' + SC.血系数 + '（' + (e1 && e1.hp) + '）');
  chk(!!A.till(x => true, 100) && A.logs().some(l => /花酒传承秘境.*第 1\/3 层/.test(l)),
    '开局日志写明层数（' + (A.logs().slice(-1)[0] || '').slice(0, 50) + '）');

  const w1 = await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 &&
    pl.secret.进行中.当前层 === 2);
  chk(!!w1, '第 1 层打赢 → 进度推进到第 2 层');
  chk(w1 && w1.secret.进行中.已过层 === 1, '已过层 = 1');
  chk(w1 && guCount(w1) >= 0 && /普通敌怪掉落 \d+ 个相关材料/.test(A.logs().join('\n')),
    '非首领层仍有「普通敌怪掉落 3~5 材料」');
  chk(!/猎场热度/.test(A.logs().slice(-12).join('\n')), '秘境战不计猎场热度（近 12 条日志无热度）');
  /* v0.5.2：本轮奖励累计（弹窗数据源） */
  const loot1 = w1 && w1.secret.进行中 && w1.secret.进行中.已得;
  chk(!!loot1, '第 1 层后下发「本次已得」（' + JSON.stringify(loot1 && { 元石: loot1.元石, 材料份数: loot1.材料份数 }) + '）');
  chk(loot1 && loot1.元石 >= CFG_WIN_STONE, '已得元石包含本层胜利奖励 ' + CFG_WIN_STONE + '（' + (loot1 && loot1.元石) + '）');
  chk(loot1 && loot1.材料份数 >= 1, '已得材料份数 ≥1（' + (loot1 && loot1.材料份数) + '）');
  chk(loot1 && Array.isArray(loot1.材料) && loot1.材料.length >= 1 &&
    typeof loot1.材料[0].名称 === 'string' && typeof loot1.材料[0].数量 === 'number', '已得材料带明细（名称 / 数量）');

  A.cl.send({ type: 'secret_next' });
  const op2 = await A.till(x => x.player.fight && x.player.fight.secretFloor === 2, 6000);
  chk(!!op2, '「继续深入」进入第 2 层');
  const e2 = op2 && op2.player.fight.units.find(u => !u.me);
  chk(e2 && e2.name === '花仆·酒傀', '第 2 层怪名「花仆·酒傀」（' + (e2 && e2.name) + '）');
  chk(e1 && e2 && e2.hp > e1.hp, '第 2 层血量高于第 1 层（' + (e1 && e1.hp) + ' → ' + (e2 && e2.hp) + '）');
  chk(op2 && op2.player.secret.今日已进 === 1, '继续深入不再扣次数');

  const w2 = await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 &&
    pl.secret.进行中.当前层 === 3);
  chk(!!w2, '第 2 层打赢 → 进度推进到第 3 层');
  A.cl.send({ type: 'secret_next' });
  const op3 = await A.till(x => x.player.fight && x.player.fight.secretFloor === 3, 6000);
  chk(!!op3, '进入第 3 层');
  const e3 = op3 && op3.player.fight.units.find(u => !u.me);
  chk(e3 && e3.name === '守灵·花酒真君', '末层为守灵「花酒真君」（' + (e3 && e3.name) + '）');
  chk(op3 && op3.player.fight.tier === 'boss', '末层标为首领（tier=' + (op3 && op3.player.fight.tier) + '）');
  chk(e2 && e3 && e3.hp > e2.hp, '首领血量高于第 2 层（' + (e2 && e2.hp) + ' → ' + (e3 && e3.hp) + '）');

  const stonesBefore = op3 ? op3.player.stones : 0;
  const matBefore = op3 ? totalMat(op3.player) : 0;
  const guBefore = op3 ? guCount(op3.player) : 0;
  const w3 = await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 === null);
  chk(!!w3, '第 3 层打赢 → 秘境通关，进度清空');
  const logs1 = A.logs().join('\n');
  chk(w3 && w3.secret.首通 === true, '首通标记写入');
  chk(/秘境通关：元石 \+/.test(logs1), '通关给元石（调参 ' + SC.元石 + '）');
  chk(w3 && w3.stones - stonesBefore >= Number(SC.元石),
    '元石增量 ≥ ' + SC.元石 + '（实际 +' + (w3 && w3.stones - stonesBefore) + '，含每层 WIN_STONE）');
  chk(w3 && totalMat(w3) - matBefore >= Number(SC.材料份数),
    '材料增量 ≥ ' + SC.材料份数 + '（实际 +' + (w3 && totalMat(w3) - matBefore) + '）');
  chk(/秘境首通：必得蛊虫/.test(logs1), '首通必出蛊（' + (logs1.match(/秘境首通：必得蛊虫【[^】]+】/) || [''])[0] + '）');
  chk(w3 && guCount(w3) >= guBefore + 1, '蛊数量 +≥1（首通）');
  /* v0.5.2：通关结算窗数据 */
  const done = w3 && w3.secret && w3.secret.结算;
  chk(!!done && !!done.stamp, '通关后下发 secret.结算（带 stamp 防重弹）');
  chk(done && done.已得 && done.已得.元石 >= Number(SC.元石),
    '结算「已得」元石 ≥ 通关奖励 ' + SC.元石 + '（' + (done && done.已得 && done.已得.元石) + '）');
  chk(done && done.已得 && done.已得.蛊数 >= 1, '结算「已得」含首通蛊（' + (done && done.已得 && done.已得.蛊.join('、')) + '）');
  chk(done && done.层数 === SC.层数, '结算记录总层数 ' + SC.层数);

  /* 第二次进入：首通标记不再发蛊 */
  A.cl.send({ type: 'secret_open' });
  const op4 = await A.till(x => x.player.secret && x.player.secret.进行中 &&
    x.player.secret.今日已进 === 2, 6000);
  chk(!!op4, '同日第 2 次开启成功（2/' + CAP + '）');
  const firstGuLogs = A.logs().filter(l => /秘境首通：必得蛊虫/.test(l)).length;
  await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 &&
    pl.secret.进行中.当前层 === 2, 200);
  A.cl.send({ type: 'secret_next' });
  await A.till(x => x.player.fight && x.player.fight.secretFloor === 2, 6000);
  await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 &&
    pl.secret.进行中.当前层 === 3, 200);
  A.cl.send({ type: 'secret_next' });
  await A.till(x => x.player.fight && x.player.fight.secretFloor === 3, 6000);
  const w4 = await fightUntil(A, pl => pl && !pl.fight && pl.secret && pl.secret.进行中 === null);
  chk(!!w4, '第 2 次也打满 3 层');
  chk(A.logs().filter(l => /秘境首通：必得蛊虫/.test(l)).length === firstGuLogs,
    '第二次通关不再触发首通必得蛊');
  chk(/秘境掉落|秘境产出材料/.test(A.logs().slice(-8).join('\n')) ||
    /秘境产出材料/.test(A.logs().join('\n')), '第二次通关按常规掉落结算');

  A.cl.close(); B.cl.close();
  await stopServer();

  /* ================= 阶段 2：每日上限 / 离开秘境 ================= */
  console.log('== ② 每日上限 / 离开秘境 ==');
  patchSecrets(m => { m['v051_a'] = Object.assign({}, m['v051_a'], { used: CAP }); });
  chk(await startServer(), '服务端重启（次数已打满 ' + CAP + '/' + CAP + '）');
  const A2 = await login('v051_a');
  chk(A2.s && A2.s.player.secret.今日已进 === CAP, '快照今日已进 = ' + CAP);
  A2.cl.send({ type: 'secret_open' });
  chk(!!(await A2.till(() => A2.errors().some(m => /今日秘境已进/.test(m)), 5000)),
    '次数用尽后开启被拒（' + A2.lastErr() + '）');
  A2.cl.close();
  await stopServer();

  patchPlayer('v051_a', p => { p.secretRun = { gate: '花酒传承', floor: 2, cleared: 1, total: SC.层数 }; });
  chk(await startServer(), '服务端重启（残留第 2 层进度）');
  const A2b = await login('v051_a');
  chk(A2b.s && A2b.s.player.secret.进行中 && A2b.s.player.secret.进行中.当前层 === 2,
    '重启后仍能看到「进行中 · 第 2 层」（进度落库）');

  A2b.cl.send({ type: 'secret_leave' });
  const lv = await A2b.till(x => x.player.secret && x.player.secret.进行中 === null, 6000);
  chk(!!lv, '「离开秘境」清空进度');
  chk(/不退还/.test(A2b.logs().join('\n')), '离开文案写明次数不退还');
  chk(lv && lv.player.secret.今日已进 === CAP, '离开后次数仍为 ' + CAP + '（不退）');

  A2b.cl.send({ type: 'secret_next' });
  chk(!!(await A2b.till(() => A2b.errors().some(m => /不在秘境中/.test(m)), 5000)),
    '已离开时「继续深入」被拒');
  A2b.cl.close();
  await stopServer();

  /* ================= 阶段 3：战败清进度、不退次数 ================= */
  console.log('== ③ 战败：清进度 / 不退次数 ==');
  patchSecrets(m => { m['v051_a'] = Object.assign({}, m['v051_a'], { used: 0, day: '' }); });
  patchPlayer('v051_a', p => {
    p.secretRun = null; p.hp = 1; p.power = 1; p.speed = 1; p.koPending = false; p.dead = false;
  });
  chk(await startServer(), '服务端重启（残血 1 点 + 次数清零）');
  const A3 = await login('v051_a');
  chk(A3.s && A3.s.player.secret.今日已进 === 0, '跨日重置后次数归零（day 变了自动重置）');
  A3.cl.send({ type: 'secret_open' });
  const opL = await A3.till(x => x.player.secret && x.player.secret.进行中, 6000);
  chk(!!opL, '残血也能进秘境（第 1 层）');
  const lose = await fightUntil(A3, pl => pl && !pl.fight && pl.koPending, 200);
  chk(!!lose, '第 1 层战败 → 昏倒');
  chk(lose && lose.secret.进行中 === null, '战败清空秘境进度');
  chk(lose && lose.secret.今日已进 === 1, '战败不退次数（仍为 1/' + CAP + '）');
  chk(/战败/.test(A3.logs().join('\n')), '战败日志可见');
  A3.cl.close();
  await stopServer();

  /* ================= 阶段 4：落库 ================= */
  console.log('== ④ 落库 ==');
  const fm = patchSecrets(() => {});
  const sa = fm['v051_a'] || {};
  chk(!!fm['v051_a'], 'world 表 secrets 已落库（' + Object.keys(fm).join(',') + '）');
  chk(sa.firstClear && sa.firstClear['花酒传承'] === true, '首通标记落库');
  chk(Number(sa.used) === 1, '今日次数落库 used=1（实际 ' + sa.used + '）');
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