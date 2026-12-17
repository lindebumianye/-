/* server/smoke-v052.js —— v0.5.2 洞府可见性改造 · 真实联机冒烟
 * 覆盖：① 一格多府：同一地块允许多人都建府（不再互相占位）
 *       ② 洞府默认隐藏：未受邀者拿不到别人的府，拜访被当作「这里没有洞府」，日志无提示
 *       ③ 邀请做客：受邀后视野数据 / 本格地形数据里才出现这座府，并带「受邀」标记
 *       ④ 撤销邀请：立刻恢复隐形
 *       ⑤ 邀请自己 / 重复邀请 的口径
 * 用法：node runtime/server/smoke-v052.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8802;
const DB = path.join(__dirname, 'data', 'smoke-v052.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '调参.json'), 'utf8'));
const D = TUNING.洞府;
const E = require(path.join(__dirname, '..', 'engine.js'));
const CONTRACT = JSON.parse(fs.readFileSync(path.join(__dirname, '自创蛊_运行时.json'), 'utf8'));
const MATS = Object.keys(CONTRACT.材料 || {});

/* 找一块可建的野外地块 */
let SITE = null;
outer:
for (let r = 0; r < E.WORLD.rows; r++) {
  for (let c = 0; c < E.WORLD.cols; c++) {
    if (E.tileWorld(r, c) !== '草地') continue;
    if (E.estateBuildableAt(r, c).ok) { SITE = { r: r, c: c }; break outer; }
  }
}
if (!SITE) { console.log('找不到可建草地，测试无法继续'); process.exit(1); }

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

function dbOpen() { return require('./store.js').open(DB); }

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

(() => {
  const st0 = dbOpen();
  st0.ensureAccount('v052_a', 'TEST-ONLY'); st0.approve('v052_a');
  st0.ensureAccount('v052_b', 'TEST-ONLY'); st0.approve('v052_b');
  st0.ensureAccount('v052_c', 'TEST-ONLY'); st0.approve('v052_c');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v052_a', JSON.stringify(mkPlayer('v052_a', '洞府甲', SITE.r, SITE.c)), Date.now());
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v052_b', JSON.stringify(mkPlayer('v052_b', '洞府乙', SITE.r, SITE.c)), Date.now());
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v052_c', JSON.stringify(mkPlayer('v052_c', '洞府丙', SITE.r, SITE.c)), Date.now());
  st0.close();

  console.log('同一块草地 r' + SITE.r + 'c' + SITE.c + ' 供两人建府 · 邀请上限 ' + D.邀请上限);

  (async () => {
    console.log('== ① 一格多府 ==');
    chk(await startServer(), '服务端起在临时端口 ' + PORT, srvOut.slice(-300));

    const A = await login('v052_a');
    const B = await login('v052_b');
    const C = await login('v052_c');
    chk(!!A.s && !!B.s && !!C.s, '三个账号登录成功');
    if (!A.s || !B.s || !C.s) { await stopServer(); return finish(); }

    A.cl.send({ type: 'estate_claim', name: '甲府' });
    const aE = await A.till(x => !!x.player.estate, 6000);
    chk(!!aE && aE.player.estate.name === '甲府', '甲在同一地块建府成功');

    /* 未受邀的乙（此时还没建府、站在同一格）去探别人的府 */
    const logsBefore = B.logs().length;
    B.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
    chk(!!(await B.till(() => B.errors().some(m => /这里没有洞府/.test(m)), 5000)),
      '未受邀拜访同格别人的府 → 「这里没有洞府」（' + B.lastErr() + '）');
    chk(!B.logs().some(l => /拜访/.test(l)), '未受邀者日志里没有任何拜访提示');
    chk(!B.logs().some(l => /拜访|洞府/.test(l)), '未受邀者日志里不出现任何洞府字样（无影响、无提示）');
    chk(!((B.s && B.s.tile && B.s.tile.estateHere) || []).length, '未受邀时本格地形数据里没有别人的府');

    B.cl.send({ type: 'estate_claim', name: '乙府' });
    const bE = await B.till(x => !!x.player.estate, 6000);
    chk(!!bE && bE.player.estate.name === '乙府', '乙在同一地块也建府成功（一格多府，不再互相占位）',
      B.lastErr());
    chk(!!bE && bE.player.estate.r === SITE.r && bE.player.estate.c === SITE.c, '乙府的坐标与甲重合');

    console.log('== ② 默认隐藏 ==');
    const aAfter = await A.till(x => !!x.player.estate, 4000);
    const hereA = (aAfter && aAfter.tile && aAfter.tile.estateHere) || [];
    chk(hereA.length === 1 && hereA[0]['我的'] === true, '甲的本格地形只看到自己的府（' + JSON.stringify(hereA) + '）');
    chk(Array.isArray(aAfter.player.nearEstates) && aAfter.player.nearEstates.length === 1,
      '甲的视野数据里也只有自己那一个（' + JSON.stringify(aAfter.player.nearEstates) + '）');
    const hereB = (bE.tile && bE.tile.estateHere) || [];
    chk(hereB.length === 1 && hereB[0]['我的'] === true, '乙的本格地形同样只有自己的府（' + JSON.stringify(hereB) + '）');

    console.log('== ③ 邀请做客 ==');
    A.cl.send({ type: 'estate_invite', to: 'v052_a' });
    chk(!!(await A.till(() => A.errors().some(m => /对方不存在/.test(m)), 5000)), '邀请自己被拒（' + A.lastErr() + '）');

    A.cl.send({ type: 'estate_invite', to: 'v052_b' });
    const inv1 = await A.till(x => x.player.estate && x.player.estate['已邀'] === 1, 6000);
    chk(!!inv1, '邀请乙成功（已邀 ' + (inv1 && inv1.player.estate['已邀']) + '/' + D.邀请上限 + '）');
    A.cl.send({ type: 'estate_invite', to: 'v052_b' });
    const inv2 = await A.till(x => x.player.estate && x.player.estate['已邀'] === 1, 4000);
    chk(!!inv2, '重复邀请同一个人不重复计数（仍 1 位）');

    const bSee = await B.till(x => ((x.tile && x.tile.estateHere) || []).length === 2, 6000);
    chk(!!bSee, '受邀后乙的本格地形出现两座府（' + JSON.stringify(bSee && bSee.tile.estateHere) + '）');
    const list = (bSee && bSee.tile.estateHere) || [];
    const mine = list.find(x => x['我的']);
    const other = list.find(x => !x['我的']);
    chk(!!mine && mine.name === '乙府', '列表里保留自己的「乙府」');
    chk(!!other && other.name === '甲府' && other['受邀'] === true,
      '受邀的「甲府」带「受邀」标记（' + JSON.stringify(other) + '）');
    chk(!!bSee && (bSee.player.nearEstates || []).some(x => x.name === '甲府'),
      '受邀后视野数据里也有甲府（可点拜访）');

    B.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
    chk(!!(await B.till(() => B.logs().some(l => /拜访「甲府」/.test(l)), 5000)),
      '受邀后能拜访（' + (B.logs().slice(-1)[0] || '').slice(0, 50) + '）');
    chk(/只能看|拿不走东西/.test(B.logs().join('\n')), '拜访仍然只读');

    C.cl.send({ type: 'estate_claim', name: '丙府' });
    const cE = await C.till(x => !!x.player.estate, 6000);
    chk(!!cE && cE.player.estate.name === '丙府', '第三人在同一地块也建府成功（一格多府 × 3）');

    console.log('== ④ 撤销邀请 ==');
    const guestList = (inv1 && inv1.player.estate['客人']) || [];
    chk(guestList.length === 1 && guestList[0].nick === '洞府乙' && guestList[0].aid === 'v052_b',
      '客人名单带昵称与账号（' + JSON.stringify(guestList) + '）');
    chk(!!guestList.length && guestList[0]['在线'] === true, '客人在线状态正确');

    /* v0.5.3：撤销后对方必须立刻收到推送（否则他地图上还留着这座府） */
    const bPushBefore = B.cl.snap() && B.cl.snap().tile;
    A.cl.send({ type: 'estate_uninvite', to: 'v052_b' });
    const gone = await B.till(x => ((x.tile && x.tile.estateHere) || []).length === 1, 6000);
    chk(!!gone, '撤销后乙立刻看不到甲府（恢复隐形，靠服务端主动推送）');
    chk(!!bPushBefore, '撤销前乙确实有快照（推送对比基线）');
    chk(!!gone && !(gone.player.nearEstates || []).some(x => x.name === '甲府'), '撤销后视野数据里也没有甲府');
    chk(B.cl.inbox.some(m => m.type === 'toast' && /收回了洞府邀请/.test(m.msg || '')),
      '被撤销方收到「收回了洞府邀请」提示');

    A.cl.send({ type: 'estate_uninvite', to: 'v052_b' });
    chk(!!(await A.till(() => A.errors().some(m => /不在你的访客名单/.test(m)), 5000)),
      '重复撤销被拒（' + A.lastErr() + '）');

    /* 用 id8（前 8 位）也能撤销 */
    A.cl.send({ type: 'estate_invite', to: 'v052_b' });
    await A.till(x => x.player.estate && x.player.estate['已邀'] === 1, 5000);
    A.cl.send({ type: 'estate_uninvite', to: 'v052_b'.slice(0, 8) });
    chk(!!(await A.till(x => x.player.estate && x.player.estate['已邀'] === 0, 5000)),
      '用 id8 短号也能撤销');

    console.log('== ④.5 本格地形固定排序 ==');
    /* 甲重新邀请乙（乙能看见甲府），乙再邀请丙 → 乙脚下同格三府，才能验证「我的优先 + 其余按建府先后」 */
    A.cl.send({ type: 'estate_invite', to: 'v052_b' });
    await A.till(x => x.player.estate && x.player.estate['已邀'] === 1, 5000);
    /* 甲没有收到乙的邀请，所以甲看不见乙府（单向邀请不互见），甲的本格地形恒为 1 条 */
    A.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
    await sleep(150);
    const aOnly = ((A.cl.snap() || {}).tile || {}).estateHere || [];
    chk(aOnly.length === 1 && aOnly[0].name === '甲府', '单向邀请：甲仍只看到自己的甲府（' +
      JSON.stringify(aOnly) + '）');

    B.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
    /* 让丙邀请乙（丙的府把乙当客人），乙脚下才有三座可见的府 */
    C.cl.send({ type: 'estate_invite', to: 'v052_b' });
    chk(!!(await C.till(x => x.player.estate && x.player.estate['已邀'] === 1, 5000)), '丙邀请乙成功');
    const bThree = await B.till(x => ((x.tile && x.tile.estateHere) || []).length === 3, 6000);
    const bList = (bThree && bThree.tile.estateHere) || [];
    chk(bList.length === 3, '乙的本格地形三条（' + JSON.stringify(bList.map(x => x.name)) + '）');
    chk(bList[0] && bList[0]['我的'] === true && bList[0].name === '乙府', '自己的府恒在第 1 位');
    chk(bList[1] && bList[1].name === '甲府' && bList[2] && bList[2].name === '丙府',
      '其余按建府先后（甲先建 → 甲在丙前）：' + JSON.stringify(bList.map(x => x.name)));
    /* 连发多次快照，顺序必须稳定 */
    let stable = true;
    for (let i = 0; i < 5; i++) {
      B.cl.send({ type: 'estate_visit', r: SITE.r, c: SITE.c });
      await sleep(60);
      const l = ((B.cl.snap() || {}).tile || {}).estateHere || [];
      if (l.map(x => x.name).join(',') !== bList.map(x => x.name).join(',')) stable = false;
    }
    chk(stable, '连续多次推送顺序不变（不随府表键序漂移）');
    const nearOrder = ((bThree && bThree.player.nearEstates) || []).filter(x => x['我的']).length;
    chk(nearOrder === 1, '视野数据里「我的」标记只有一条');

    /* 收尾：撤销回 0，便于后面落库断言 */
    A.cl.send({ type: 'estate_uninvite', to: 'v052_b' });
    await A.till(x => x.player.estate && x.player.estate['已邀'] === 0, 5000);
    B.cl.send({ type: 'estate_uninvite', to: 'v052_c' });
    await B.till(x => x.player.estate && x.player.estate['已邀'] === 0, 5000);
    C.cl.send({ type: 'estate_uninvite', to: 'v052_b' });
    await C.till(x => x.player.estate && x.player.estate['已邀'] === 0, 5000);

    console.log('== ⑤ 落库 ==');
    const st = dbOpen();
    const m = st.worldGet('estates', {}) || {};
    st.close();
    chk(Object.keys(m).length === 3, 'world 表 estates 三条同格记录都在（' + Object.keys(m).join(',') + '）');
    chk(m['v052_a'] && m['v052_b'] && m['v052_a'].r === m['v052_b'].r && m['v052_a'].c === m['v052_b'].c,
      '两条记录坐标相同（一格多府落库正常）');
    chk(Array.isArray(m['v052_a'].guests) && m['v052_a'].guests.length === 0, '撤销后 guests 已清空');

    A.cl.close(); B.cl.close(); C.cl.close();
    await stopServer();
    finish();
  })().catch(async e => {
    console.error('冒烟异常：', e);
    try { srv && srv.kill(); } catch (x) {}
    wipe();
    process.exit(1);
  });
})();

function finish() {
  wipe();
  console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
  process.exit(fail ? 1 : 0);
}