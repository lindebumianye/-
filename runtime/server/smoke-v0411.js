/* runtime/server/smoke-v0411.js —— v0.4.11 战斗数值落地 · 真实联机冒烟
 * 覆盖：① 战斗面板初始速度 = 10（等级属性）
 *       ② 释放「臂骨翼蛊」后 speed 变 (10+15)×1.2 = 30（旧版恒为 10）
 *       ③ 3 回合后速度回落 10（持续回合真实计时）
 *       ④ 对敌减速蛊（伤风蛊）真实下调敌方速度
 *       ⑤ 战斗日志带出「实际速度」
 * 用法：node runtime/server/smoke-v0411.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8803;
const DB = path.join(__dirname, 'data', 'smoke-v0411.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const E = require(path.join(__dirname, '..', 'engine.js'));

function mkPlayer(id, nick) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 1, xiao: 0, exp: 0, expNeed: 900,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 10, power: 30,
    // 三转蛊真元档 720（v0.4.4 真元软限制）；这里给足，专测速度接线而不是真元闸
    zhenyuanMax: 2000, zhenyuan: 2000,
    stones: 0, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: {}, bag: ['臂骨翼蛊', '伤风蛊'], equipped: ['臂骨翼蛊', '伤风蛊'],
    refinedGu: ['臂骨翼蛊', '伤风蛊'], codexSeen: [], customGu: {},
    burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
    global: true, worldRev: '2m', mapR: 60, mapC: 100,
    moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
    cooldowns: {}, buffs: {}, wet: 0, hots: {}, damagedGu: {}, guCare: {},
    lastAct: Date.now(), idle: false, logs: [], saveVer: 1
  };
}

let pass = 0, fail = 0;
function chk(cond, name, extra) {
  if (cond) { pass++; console.log('  PASS ' + name + (extra ? '  ' + extra : '')); }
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
      await sleep(80);
    }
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

function finish() {
  console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
  try { wipe(); } catch (e) {}
  process.exit(fail ? 1 : 0);
}

(async () => {
  const st0 = require('./store.js').open(DB);
  st0.ensureAccount('v0411_a', 'TEST-ONLY'); st0.approve('v0411_a');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v0411_a', JSON.stringify(mkPlayer('v0411_a', '试蛊者')), Date.now());
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-500)); return finish(); }

  const A = new Client('v0411_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'v0411_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(x => x.player.realm, 8000);
  chk(!!s0, '账号登录成功', A.lastErr());
  if (!s0) { await stopServer(); return finish(); }
  chk((s0.player.bag || []).includes('臂骨翼蛊') && (s0.player.equipped || []).includes('臂骨翼蛊'),
    '臂骨翼蛊在背包且已入空窍');

  console.log('== ① 开战：初始速度 ==');
  A.send({ type: 'battle_start', kind: 'boar' });
  const sf = await A.till(x => x.player.fight && x.player.fight.units, 6000);
  chk(!!sf, '战斗已开始', A.lastErr());
  if (!sf) { await stopServer(); return finish(); }
  const u0 = sf.player.fight.units[0];
  chk(u0.speed === 10, '开战速度 = 10（等级属性）', '实际 ' + u0.speed);

  console.log('== ② 释放臂骨翼蛊：速度真变 30 ==');
  const w1 = await A.till(x => x.player.waitingAction === true, 6000);
  chk(!!w1, '走满 100，轮到我行动');
  A.send({ type: 'battle_action', seq: ['臂骨翼蛊'], attack: false, rest: false });
  const s2 = await A.till(x => {
    const u = x.player.fight && x.player.fight.units && x.player.fight.units[0];
    return u && u.speed >= 30;
  }, 6000);
  const spd2 = s2 && s2.player.fight.units[0].speed;
  chk(spd2 === 30, '臂骨翼蛊生效：(10+15)×1.2 = 30', '实际 ' + spd2);
  chk(A.logs().some(l => /实际速度 30/.test(l)), '战斗日志带出实际速度',
    A.logs().filter(l => /臂骨翼蛊/.test(l)).slice(-1)[0] || '');

  console.log('== ③ 3 回合后回落 ==');
  for (let i = 0; i < 4; i++) {
    await A.till(x => x.player.waitingAction === true, 8000);
    A.send({ type: 'battle_action', seq: [], attack: true, rest: false });
    await sleep(400);
  }
  const s3 = await A.till(x => {
    const u = x.player.fight && x.player.fight.units && x.player.fight.units[0];
    return u && u.speed === 10;
  }, 6000);
  chk(!!s3, '4 次行动后速度回到 10（3 回合到期）',
    (s3 && s3.player.fight && s3.player.fight.units[0].speed) + '');

  console.log('== ④ 对敌减速蛊：伤风蛊 ==');
  const beforeE = (s3 && s3.player.fight && s3.player.fight.units[1].speed) || 0;
  await A.till(x => x.player.waitingAction === true, 8000);
  A.send({ type: 'battle_action', seq: ['伤风蛊'], attack: false, rest: false });
  const s4 = await A.till(x => {
    const f = x.player.fight; if (!f || !f.units) return false;
    return f.units[1].speed < beforeE;
  }, 6000);
  chk(!!s4, '敌方速度被真实下调', beforeE + ' → ' + (s4 && s4.player.fight.units[1].speed));

  A.send({ type: 'battle_leave' });
  await sleep(300);
  await stopServer();
  finish();
})();