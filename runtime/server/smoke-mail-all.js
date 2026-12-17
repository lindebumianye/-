/* runtime/server/smoke-mail-all.js —— v0.4.18 信件发放通道联机冒烟
 * 验 7 件事：
 *   ① 新号建角 → 不直接加元石，而是收到一封「测试服福利」信（未领取）
 *   ② 领取欢迎信 → 元石 +1000
 *   ③ /admin/mail_all 给所有已建角色发信（未创角账号 skipped）
 *   ④ 同 tag 再发一次 → dup 命中、不重复发、玩家信件数不增
 *   ⑤ 换个 tag → 能再发一封
 *   ⑥ 全员信件可领取，元石真的到账
 *   ⑦ 未创角账号没有被凭空建档
 * 用法：node runtime/server/smoke-mail-all.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8812;
const DB = path.join(__dirname, 'data', 'smoke-mail-all.db');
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
  snap() { return this.inbox.filter(m => m.type === 'snapshot' && m.player && m.player.realm).slice(-1)[0] || null; }
  P() { const s = this.snap(); return s ? s.player : null; }
  mails() { const l = this.inbox.filter(m => m.type === 'mail_state'); return l.length ? l[l.length - 1].mail : null; }
  errors() { return this.inbox.filter(m => m.type === 'error').map(m => String(m.msg || '')); }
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
  st0.ensureAccount('ma_a', 'TEST-ONLY'); st0.approve('ma_a');
  st0.ensureAccount('ma_b', 'TEST-ONLY'); st0.approve('ma_b');   // 只建账号，不创角
  st0.close();

  if (!await start()) { console.log('服务端未起来\n' + out.slice(-800)); return finish(); }

  const A = new Client('ma_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'ma_a', code: 'TEST-ONLY', password: 'pw1234',
    nick: '收信甲', gender: '男', birth: '古月寨' });
  const s0 = await A.till(x => x.player.realm, 12000);
  chk(!!s0, '新号登录并建角成功');
  if (!s0) { await stop(); return finish(); }

  console.log('== ① 建号只发信，不直接加元石 ==');
  chk(Number(A.P().stones) === 0, '建号后元石仍为 0（没直充）', 'stones=' + A.P().stones);
  A.send({ type: 'mail_list' });
  await sleep(800);
  let list = A.mails() || [];
  const welcome = list.find(x => x.tag === 'welcome_stones');
  chk(!!welcome, '收到建号欢迎信', '信件 ' + list.length + ' 封');
  chk(Number(welcome && welcome.stones) === 1000, '欢迎信附件 1000 元石', String(welcome && welcome.stones));
  chk(welcome && welcome.claimed === false, '欢迎信待领取', String(welcome && welcome.claimed));

  console.log('== ② 领取欢迎信 → 元石到账 ==');
  A.send({ type: 'mail_claim', id: welcome.id });
  await sleep(900);
  chk(Number(A.P().stones) === 1000, '领到 1000 元石', 'stones=' + A.P().stones);
  const w2 = (A.mails() || []).find(x => x.id === welcome.id) || {};
  chk(w2.claimed === true, '欢迎信标为已领取', String(w2.claimed));

  console.log('== ③ /admin/mail_all 全员发信 ==');
  const r1 = await (await fetch('http://127.0.0.1:' + PORT + '/admin/mail_all?tag=all_t1&stones=500' +
    '&title=' + encodeURIComponent('测试服补偿') + '&body=' + encodeURIComponent('全员 500 元石'))).json();
  chk(r1 && r1.ok === true, '端点返回 ok', JSON.stringify(r1).slice(0, 110));
  chk(Number(r1.done) === 1, '发给 1 个已建角色账号', 'done=' + r1.done);
  chk(Number(r1.skipped) >= 1, '未创角账号被跳过', 'skipped=' + r1.skipped);
  A.send({ type: 'mail_list' });
  await sleep(800);
  list = A.mails() || [];
  const m1 = list.find(x => x.tag === 'all_t1');
  chk(!!m1 && Number(m1.stones) === 500, '玩家收到 500 元石的信', JSON.stringify(m1 && m1.stones));
  const count1 = list.length;

  console.log('== ④ 同 tag 再发 → 幂等跳过 ==');
  const r2 = await (await fetch('http://127.0.0.1:' + PORT + '/admin/mail_all?tag=all_t1&stones=500' +
    '&title=' + encodeURIComponent('测试服补偿'))).json();
  chk(Number(r2.done) === 0, '同 tag 不再发', 'done=' + r2.done);
  chk(Number(r2.dup) >= 1, '命中幂等标记', 'dup=' + r2.dup);
  A.send({ type: 'mail_list' });
  await sleep(700);
  chk((A.mails() || []).length === count1, '玩家信件数没有增加', count1 + ' → ' + (A.mails() || []).length);

  console.log('== ⑤ 换 tag 能再发一封 ==');
  const r3 = await (await fetch('http://127.0.0.1:' + PORT + '/admin/mail_all?tag=all_t2&stones=200' +
    '&title=' + encodeURIComponent('第二次补偿') + '&items=' + encodeURIComponent('兽皮:3'))).json();
  chk(Number(r3.done) === 1, '新 tag 发放成功', 'done=' + r3.done);
  A.send({ type: 'mail_list' });
  await sleep(800);
  list = A.mails() || [];
  const m2 = list.find(x => x.tag === 'all_t2');
  chk(!!m2 && Number(m2.stones) === 200, '收到 200 元石的信', String(m2 && m2.stones));
  chk((m2 && m2.items || []).some(x => x.n === '兽皮' && Number(x.k) === 3), '附件 兽皮×3',
    JSON.stringify(m2 && m2.items));

  console.log('== ⑥ 领取全员信件，元石真的到账 ==');
  A.send({ type: 'mail_claim', id: m2.id });
  await sleep(900);
  chk(Number(A.P().stones) === 1200, '元石 1000 → 1200', 'stones=' + A.P().stones);
  chk(Number((A.P().inventory || {})['兽皮'] || 0) >= 3, '兽皮到账',
    String((A.P().inventory || {})['兽皮']));

  console.log('== ⑦ 没带 tag / 空信必须被拒，绝不广播 ==');
  const cnt2 = (A.mails() || []).length;
  const r4 = await (await fetch('http://127.0.0.1:' + PORT + '/admin/mail_all')).json();
  chk(r4 && r4.ok === false, '缺 tag 直接拒绝', JSON.stringify(r4).slice(0, 110));
  const r5 = await (await fetch('http://127.0.0.1:' + PORT + '/admin/mail_all?tag=only_tag')).json();
  chk(r5 && r5.ok === false, '有 tag 但没石头没物品也拒绝', JSON.stringify(r5).slice(0, 110));
  await sleep(400);
  chk((A.mails() || []).length === cnt2, '被拒的请求没有给玩家塞信', cnt2 + ' → ' + (A.mails() || []).length);

  console.log('== ⑧ 未创角账号没有被凭空建档 ==');
  const st1 = require('./store.js').open(DB);
  const pb = st1.player('ma_b');
  st1.close();
  chk(!pb, 'ma_b 仍然没有角色存档');

  A.close();
  await stop();
  finish();
})();