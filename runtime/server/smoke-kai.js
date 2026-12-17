/* runtime/server/smoke-kai.js —— 开窍大典：结算后步数必须归 0
 * 验 3 件事：
 *   ① 走到结算那一刻，服务端下发的 kai.step 已经是 0（不是结算时的 37/50）
 *   ② settled 标志仍为 true，客户端据此定格显示 0
 *   ③ 重新按住后从第 1 步重新累加（settled 清零，step 从 0 起）
 * 用法：node runtime/server/smoke-kai.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8807;
const DB = path.join(__dirname, 'data', 'smoke-kai.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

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
  /** 开窍阶段没有 realm，按 kai 是否存在取快照 */
  snap() { return this.inbox.filter(m => m.type === 'snapshot' && m.player && m.player.kai).slice(-1)[0] || null; }
  K() { const s = this.snap(); return s ? s.player.kai : null; }
  async till(test, ms) {
    const end = Date.now() + (ms || 6000);
    for (;;) { const s = this.snap(); if (s && test(s)) return s; if (Date.now() > end) return null; await sleep(60); }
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

const mkKaiPlayer = id => ({
  accountId: id, nick: '开窍者', gender: '男', birth: '古月寨', village: '古月寨',
  phase: 'kaiqiao', global: true, worldRev: '2m',
  kai: { step: 0, round: 0, results: [], picked: -1, done: false, settled: false, holding: false },
  zhuan: 1, xiao: 0, exp: 0, expNeed: 900, hpMax: 100, hp: 100, qiaoCap: 60,
  speed: 10, power: 30, zhenyuanMax: 60, zhenyuan: 60,
  stones: 0, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
  inventory: {}, bag: [], equipped: [], refinedGu: [], codexSeen: [], customGu: {}, pets: {},
  burnedDays: 0, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
  mapR: 60, mapC: 100, moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
  koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
  cooldowns: {}, buffs: {}, wet: 0, hots: {}, damagedGu: {}, guCare: {},
  equipSince: {}, lastAct: Date.now(), idle: false, logs: [], saveVer: 1
});

(async () => {
  const st0 = require('./store.js').open(DB);
  st0.ensureAccount('kai_a', 'TEST-ONLY'); st0.approve('kai_a');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('kai_a', JSON.stringify(mkKaiPlayer('kai_a')), Date.now());
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-800)); return finish(); }

  const A = new Client('kai_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'kai_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(x => x.player.kai, 8000);
  chk(!!s0, '账号登录并进入开窍阶段');
  if (!s0) { await stopServer(); return finish(); }

  console.log('== ① 按住走到底：结算那一刻 step 必须已经是 0 ==');
  A.send({ type: 'kaiqiao_hold', on: true });
  const s1 = await A.till(x => x.player.kai.round >= 1, 30000);
  const k1 = A.K() || {};
  chk(!!s1, '第 1 次结算发生', 'round=' + k1.round);
  chk(Number(k1.step) === 0, '结算后 step 归 0（不再停在 37/50）', 'step=' + k1.step + ' round=' + k1.round);
  chk(k1.settled === true, 'settled 标志保留（客户端据此定格显示 0）', 'settled=' + k1.settled);
  chk(Array.isArray(k1.results) && k1.results[0] && k1.results[0].steps > 0,
    '本轮成绩仍按实际步数记录（结算数据没被清零）', 'steps=' + (k1.results[0] || {}).steps);
  chk(k1.holding === false, '结算后自动松手，等玩家再按');

  console.log('== ② 重新按住：从第 1 步重新累加 ==');
  A.send({ type: 'kaiqiao_hold', on: true });
  const s2 = await A.till(x => x.player.kai.settled === false && x.player.kai.step > 0, 6000);
  const k2 = A.K() || {};
  chk(!!s2, '重新按住后服务端继续推进');
  chk(k2.settled === false, '重新按住后 settled 复位');
  chk(Number(k2.step) > 0 && Number(k2.step) <= 6, '步数从 0 重新计（不是接着上一轮的 33+）', 'step=' + k2.step);

  console.log('== ③ 三次走完后同样停在 0 ==');
  // 服务端结算后会自动松手（holding=false），真实玩家要再按一次；这里循环补按住
  const guard = Date.now() + 60000;
  while (Date.now() < guard) {
    const k = A.K() || {};
    if (k.done) break;
    if (!k.holding) A.send({ type: 'kaiqiao_hold', on: true });
    await sleep(400);
  }
  const k3 = A.K() || {};
  chk(!!k3.done, '三次走完', 'round=' + k3.round);
  chk(k3.round === 3, '共 3 轮成绩', 'round=' + k3.round);
  chk(Number(k3.step) === 0, '走完后 step 仍是 0', 'step=' + k3.step);

  A.close();
  await stopServer();
  finish();
})();