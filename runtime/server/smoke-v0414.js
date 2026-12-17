/* runtime/server/smoke-v0414.js —— v0.4.14 舍利蛊 / 血瑰蛊 / 一心两用 联机冒烟
 * 用法：node runtime/server/smoke-v0414.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8806;
const DB = path.join(__dirname, 'data', 'smoke-v0414.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const E = require(path.join(__dirname, '..', 'engine.js'));
const GU_YUEGUANG = '月光蛊', GU_SHUIJIAN = '水箭蛊';

function mkPlayer(id, nick, zhuan, xiao) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan, xiao, exp: 0, expNeed: 900,
    hpMax: 1000, hp: 1000, qiaoCap: 60, speed: 10, power: 30,
    zhenyuanMax: 600, zhenyuan: 600,
    stones: 0, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: {},
    bag: [GU_YUEGUANG, GU_SHUIJIAN, '白银舍利蛊', '血瑰蛊', '一心两用蛊'],
    equipped: [GU_YUEGUANG, GU_SHUIJIAN, '一心两用蛊'],
    refinedGu: [GU_YUEGUANG, GU_SHUIJIAN, '一心两用蛊'],
    codexSeen: [], customGu: {}, pets: {},
    burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
    global: true, worldRev: '2m', mapR: 60, mapC: 100,
    moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
    cooldowns: {}, buffs: {}, wet: 0, hots: {}, damagedGu: {}, guCare: {},
    equipSince: {}, lastAct: Date.now(), idle: false, logs: [], saveVer: 1
  };
}

let pass = 0, fail = 0;
function chk(c, name, extra) {
  if (c) { pass++; console.log('  PASS ' + name + (extra ? '  ' + extra : '')); }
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
  P() { const s = this.snap(); return s ? s.player : null; }
  lastToast() { const t = this.inbox.filter(m => m.type === 'toast'); return t.length ? String(t[t.length - 1].msg || '') : ''; }
  logs() { const s = this.snap(); return (s && s.player.logs) || []; }
  async till(test, ms) {
    const end = Date.now() + (ms || 6000);
    for (;;) { const s = this.snap(); if (s && test(s)) return s; if (Date.now() > end) return null; await sleep(80); }
  }
  close() { try { this.sock.end(); } catch (e) {} }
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
function finish() { console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail); try { wipe(); } catch (e) {} process.exit(fail ? 1 : 0); }

async function login(id) {
  const C = new Client(id);
  await C.connect();
  C.send({ type: 'hello', account_id: id, code: 'TEST-ONLY', password: 'pw1234' });
  const s = await C.till(x => x.player.realm, 8000);
  return s ? C : null;
}
async function use(C, name) {
  const beforeToast = C.lastToast(), beforeLogs = (C.logs() || []).length;
  const beforeErr = C.inbox.filter(m => m.type === 'error').length;
  C.send({ type: 'gu_use', name });
  await sleep(900);
  const logs = (C.logs() || []).slice(beforeLogs);
  const errs = C.inbox.filter(m => m.type === 'error').slice(beforeErr).map(m => String(m.msg || ''));
  const toast = C.lastToast() !== beforeToast ? C.lastToast() : '';
  return { logs, text: logs.join('\n'), toast, errs, all: [toast].concat(errs).concat(logs).join(' | ') };
}

(async () => {
  const st0 = require('./store.js').open(DB);
  for (const id of ['v0414_a', 'v0414_b', 'v0414_c']) { st0.ensureAccount(id, 'TEST-ONLY'); st0.approve(id); }
  const put = (id, p) => st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run(id, JSON.stringify(p), Date.now());
  put('v0414_a', mkPlayer('v0414_a', '三转甲', 3, 0));
  put('v0414_b', mkPlayer('v0414_b', '一转乙', 1, 0));
  put('v0414_c', mkPlayer('v0414_c', '三转巅峰丙', 3, 3));
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-800)); return finish(); }

  console.log('== ① 白银舍利蛊：三转可用，+1 小阶，不升转 ==');
  const A = await login('v0414_a');
  chk(!!A, '三转号登录');
  if (!A) { await stopServer(); return finish(); }
  const x0 = A.P().xiao, z0 = A.P().zhuan;
  const r1 = await use(A, '白银舍利蛊');
  await sleep(400);
  chk(A.P().xiao === x0 + 1 && A.P().zhuan === z0, '小阶 0 → 1，转数仍为 3',
    'xiao ' + x0 + ' → ' + A.P().xiao + ' / zhuan ' + A.P().zhuan);
  chk(/提升一个小境界|生效/.test(r1.text + r1.toast), '给出升阶反馈', (r1.text || r1.toast).slice(0, 70));
  chk(!(A.P().bag || []).includes('白银舍利蛊'), '用后从背包消耗');

  console.log('== ② 同转限一次 ==');
  const r2 = await use(A, '白银舍利蛊');
  chk(/已经用过|限一次|没有【/.test(r2.all), '第二次使用被拒（每转限一次 / 已消耗）', r2.all.slice(0, 70));
  chk(A.P().xiao === x0 + 1, '小阶没有继续上涨', 'xiao=' + A.P().xiao);

  console.log('== ③ 血瑰蛊：永久 +10% 最大生命，且每人一次 ==');
  const hpBefore = A.P().hpMax;
  const r3 = await use(A, '血瑰蛊');
  await sleep(400);
  const hpAfter = A.P().hpMax;
  const ratio = hpAfter / hpBefore;
  chk(Math.abs(ratio - 1.1) < 0.02, '最大生命 ×1.10', hpBefore + ' → ' + hpAfter + ' (' + ratio.toFixed(3) + ')');
  chk(Math.abs(A.P().hp - hpAfter) < 1, '使用后血量补满', String(A.P().hp));
  const r3b = await use(A, '血瑰蛊');
  chk(/只能使用一次|限一次|没有【/.test(r3b.all), '第二次被拒', r3b.all.slice(0, 60));

  console.log('== ④ 错档使用被拒（一转号用白银舍利蛊）==');
  const B = await login('v0414_b');
  chk(!!B, '一转号登录');
  if (B) {
    const r4 = await use(B, '白银舍利蛊');
    chk(/只对 3 转|只对3转|转蛊师有效/.test(r4.all), '一转用白银 → 拒绝', r4.all.slice(0, 80));
    chk(B.P().zhuan === 1 && B.P().xiao === 0, '一转修为未变');
    B.close();
  }

  console.log('== ⑤ 巅峰不能靠舍利升转（三转 xiao=3）==');
  const Cc = await login('v0414_c');
  chk(!!Cc, '三转巅峰号登录');
  if (Cc) {
    const r5 = await use(Cc, '白银舍利蛊');
    chk(/巅峰|不能升转/.test(r5.all), '巅峰被拒', r5.all.slice(0, 80));
    chk(Cc.P().zhuan === 3 && Cc.P().xiao === 3, '仍为三转巅峰');
    Cc.close();
  }

  console.log('== ⑥ 一心两用：一次行动放两只蛊 ==');
  A.send({ type: 'battle_start', kind: 'boar' });
  const sf = await A.till(x => x.player.fight && x.player.fight.units, 6000);
  chk(!!sf, '开战');
  if (sf) {
    await A.till(x => x.player.waitingAction === true, 9000);
    const before = (A.logs() || []).length;
    A.send({ type: 'battle_action', seq: [GU_YUEGUANG, GU_SHUIJIAN], attack: false, rest: false });
    await sleep(1400);
    const txt = (A.logs() || []).slice(before).join('\n');
    chk(txt.indexOf(GU_YUEGUANG) >= 0 && txt.indexOf(GU_SHUIJIAN) >= 0,
      '两只蛊都结算了（一心两用）', txt.split('\n').filter(l => l.indexOf(GU_YUEGUANG) >= 0 || l.indexOf(GU_SHUIJIAN) >= 0).join(' | ').slice(0, 120));
    A.send({ type: 'battle_leave' });
    await sleep(400);
  }

  A.close();
  await stopServer();
  finish();
})();