/* runtime/server/smoke-stones.js —— v0.4.17 测试服元石
 * 验 4 件事：
 *   ① 新注册角色不直充，1000 元石发在信件里
 *   ② /admin/stones_all 应急直充 1000（累加）
 *   ③ 未创角账号被跳过，不凭空建档
 *   ④ 重登后元石仍在（真落盘）
 * 用法：node runtime/server/smoke-stones.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8809;
const DB = path.join(__dirname, 'data', 'smoke-stones.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

let pass = 0, fail = 0;
function chk(c, n, e) { if (c) { pass++; console.log('  PASS ' + n + (e ? '  ' + e : '')); } else { fail++; console.log('  FAIL ' + n + (e ? ' → ' + e : '')); } }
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
      let hs = false, head = Buffer.alloc(0);
      this.sock.on('data', chunk => {
        if (!hs) {
          head = Buffer.concat([head, chunk]);
          const i = head.indexOf('\r\n\r\n'); if (i < 0) return;
          if (!head.subarray(0, i).toString().includes('101')) return reject(new Error('握手失败'));
          hs = true; const rest = head.subarray(i + 4); if (rest.length) this.feed(rest); resolve(); return;
        }
        this.feed(chunk);
      });
      this.sock.on('error', reject);
    });
  }
  feed(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    const { msgs, rest } = parseServerFrames(this.buf); this.buf = rest;
    for (const s of msgs) { try { this.inbox.push(JSON.parse(s)); } catch (e) {} }
  }
  send(o) { this.sock.write(clientFrame(JSON.stringify(o))); }
  snap() { return this.inbox.filter(m => m.type === 'snapshot' && m.player && m.player.realm).slice(-1)[0] || null; }
  P() { const s = this.snap(); return s ? s.player : null; }
  async till(test, ms) {
    const end = Date.now() + (ms || 8000);
    for (;;) { const s = this.snap(); if (s && test(s)) return s; if (Date.now() > end) return null; await sleep(60); }
  }
  close() { try { this.sock.end(); } catch (e) {} }
}

let srv = null, out = '';
async function start() {
  out = '';
  srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, { PORT: String(PORT), DB }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  srv.stdout.on('data', d => out += d.toString());
  srv.stderr.on('data', d => out += d.toString());
  for (let i = 0; i < 60; i++) { if (/监听|listening|邀请码/.test(out)) return true; await sleep(200); }
  return false;
}
async function stop() { try { srv.kill(); } catch (e) {} await sleep(700); }
function finish() { console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail); try { wipe(); } catch (e) {} process.exit(fail ? 1 : 0); }

(async () => {
  const st0 = require('./store.js').open(DB);
  st0.ensureAccount('stone_a', 'TEST-ONLY'); st0.approve('stone_a');
  st0.ensureAccount('stone_b', 'TEST-ONLY'); st0.approve('stone_b');   // 只建账号，不创角
  st0.close();

  if (!await start()) { console.log('服务端未起来\n' + out.slice(-800)); return finish(); }

  const A = new Client('stone_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'stone_a', code: 'TEST-ONLY', password: 'pw1234',
    nick: '石头甲', gender: '男', birth: '古月寨' });
  const s0 = await A.till(x => x.player.realm, 10000);
  chk(!!s0, '新号登录并建角成功');
  if (!s0) { await stop(); return finish(); }
  chk(Number(A.P().stones) === 0, '新注册角色不直充元石（v0.4.18 改走信件）', 'stones=' + A.P().stones);
  A.send({ type: 'mail_list' });
  await new Promise(r => setTimeout(r, 700));
  const ml = A.inbox.filter(m => m.type === 'mail_state').slice(-1)[0];
  const wm = ((ml && ml.mail) || []).find(x => x.tag === 'welcome_stones');
  chk(!!wm && Number(wm.stones) === 1000, '建号福利在信件里（1000 元石，待领取）',
      wm ? ('stones=' + wm.stones + ' claimed=' + wm.claimed) : '没收到信');

  console.log('== ② /admin/stones_all 全员再发 1000 ==');
  const r = await (await fetch('http://127.0.0.1:' + PORT + '/admin/stones_all?n=1000')).json();
  chk(r && r.ok === true, '端点返回 ok', JSON.stringify(r).slice(0, 110));
  chk(Number(r.done) === 1, '发放 1 个已建角色的账号', 'done=' + r.done);
  chk(Number(r.skipped) >= 1, '未创角账号被跳过', 'skipped=' + r.skipped);
  await sleep(400);
  chk(Number(A.P().stones) === 1000, '元石累加到 1000', 'stones=' + A.P().stones);

  console.log('== ③ 未创角账号没有被凭空建档 ==');
  const st1 = require('./store.js').open(DB);
  const pb = st1.player('stone_b');
  st1.close();
  chk(!pb, 'stone_b 仍然没有角色存档');

  console.log('== ④ 重登后仍然是 1000（真落盘）==');
  A.close();
  await sleep(600);
  const A2 = new Client('stone_a2');
  await A2.connect();
  A2.send({ type: 'hello', account_id: 'stone_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s2 = await A2.till(x => x.player.realm, 10000);
  chk(!!s2, '重新登录成功');
  if (s2) chk(Number(A2.P().stones) === 1000, '元石仍是 1000', 'stones=' + A2.P().stones);
  A2.close();

  await stop();
  finish();
})();
