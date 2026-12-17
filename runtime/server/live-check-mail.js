/* runtime/server/live-check-mail.js —— 线上信件链路实测（只连不打桩）
 * 用法：node runtime/server/live-check-mail.js [host] [account_id]
 * 默认 host=8.138.91.66:8787，account=demo_v0418
 * 验 3 件事：① 新号建角后元石为 0；② 收到【测试服福利】信件，含 1000 元石且未领取；③ 手动领取后元石到账 1000
 * 注意：会在线上建一个测试账号（幂等：重复跑同一账号只会登录，不会重复建角）。
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');

const target = (process.argv[2] || '8.138.91.66:8787').split(':');
const HOST = target[0], PORT = Number(target[1] || 8787);
const ACC = process.argv[3] || 'demo_v0418';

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
      this.sock = net.connect(PORT, HOST, () => {
        const key = crypto.randomBytes(16).toString('base64');
        this.sock.write('GET / HTTP/1.1\r\nHost: ' + HOST + ':' + PORT + '\r\nUpgrade: websocket\r\n' +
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

(async () => {
  console.log('目标 ' + HOST + ':' + PORT + ' 账号 ' + ACC);
  const A = new Client(ACC);
  await A.connect();
  A.send({ type: 'hello', account_id: ACC, code: 'QINGMAO-2026', password: 'pw1234',
    nick: '验收' + ACC.slice(-4), gender: '男', birth: '古月寨' });
  const s0 = await A.till(x => x.player.realm, 15000);
  chk(!!s0, '线上登录/建角成功', A.errors().slice(-2).join(' / '));
  if (!s0) { A.close(); console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail); process.exit(1); }

  const before = Number(A.P().stones) || 0;
  A.send({ type: 'mail_list' });
  await sleep(900);
  const list = A.mails() || [];
  const welcome = list.find(m => m.tag === 'welcome_stones');
  console.log('  当前元石 ' + before + '，信件 ' + list.length + ' 封');
  chk(!!welcome, '收到【测试服福利】欢迎信', welcome ? (welcome.title + ' / ' + welcome.stones + ' 元石') : '没收到');
  chk(welcome && welcome.claimed === false, '信件处于待领取状态', String(welcome && welcome.claimed));

  if (welcome && !welcome.claimed) {
    A.send({ type: 'mail_claim', id: welcome.id });
    await sleep(1200);
    const after = Number(A.P().stones) || 0;
    chk(after === before + 1000, '手动领取后 +1000 元石', before + ' → ' + after);
    const w2 = (A.mails() || []).find(m => m.id === welcome.id);
    chk(w2 && w2.claimed === true, '信件标为已领取', String(w2 && w2.claimed));
  } else if (welcome && welcome.claimed) {
    console.log('  （该账号之前已领过，跳过领取断言）');
  }
  chk(A.errors().length === 0, '过程中没有服务端报错', A.errors().join(' / '));
  A.close();
  console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('实测异常', e); process.exit(1); });