/* runtime/server/smoke-mail.js —— v0.4.16 信件系统联机冒烟
 * 验 6 件事：
 *   ① /admin/mail 发信成功（运维通道）
 *   ② 玩家 mail_list 能收到信（标题 / 正文 / 附件）
 *   ③ mail_claim 领到元石与物品，并把信标成已领取
 *   ④ 重复领取被拒
 *   ⑤ mail_read 能把未读标成已读
 *   ⑥ 无附件的信直接算已领取（不需要点领取）
 * 用法：node runtime/server/smoke-mail.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8808;
const DB = path.join(__dirname, 'data', 'smoke-mail.db');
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

const mkPlayer = id => ({
  accountId: id, nick: '收信人', gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
  aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
  kai: { step: 0, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
  zhuan: 1, xiao: 0, exp: 0, expNeed: 900,
  hpMax: 1000, hp: 1000, qiaoCap: 60, speed: 10, power: 30,
  zhenyuanMax: 600, zhenyuan: 600,
  stones: 10, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
  inventory: {}, bag: [], equipped: [], refinedGu: [], codexSeen: [], customGu: {}, pets: {},
  burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
  global: true, worldRev: '2m', mapR: 60, mapC: 100,
  moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
  koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
  cooldowns: {}, buffs: {}, wet: 0, hots: {}, damagedGu: {}, guCare: {},
  equipSince: {}, lastAct: Date.now(), idle: false, logs: [], saveVer: 1
});

async function adminMail(qs) {
  const r = await fetch('http://127.0.0.1:' + PORT + '/admin/mail?' + qs);
  return r.json();
}

(async () => {
  const st0 = require('./store.js').open(DB);
  st0.ensureAccount('mail_a', 'TEST-ONLY'); st0.approve('mail_a');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('mail_a', JSON.stringify(mkPlayer('mail_a')), Date.now());
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-800)); return finish(); }

  const A = new Client('mail_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'mail_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(x => x.player.realm, 8000);
  chk(!!s0, '账号登录');
  if (!s0) { await stopServer(); return finish(); }

  console.log('== ① 运维通道 /admin/mail 发一封带附件的信 ==');
  const r1 = await adminMail('id=mail_a&title=' + encodeURIComponent('测试奖励') +
    '&body=' + encodeURIComponent('这是通过信件发放的测试奖励') + '&stones=123&items=' + encodeURIComponent('灵涎草:2'));
  chk(r1 && r1.ok === true, '/admin/mail 返回 ok', JSON.stringify(r1).slice(0, 90));
  const mailId = r1 && r1.mail && r1.mail.id;

  console.log('== ② 玩家能收到这封信 ==');
  A.send({ type: 'mail_list' });
  await sleep(700);
  const list = A.mails() || [];
  chk(list.length >= 1, '收到 1 封信', '共 ' + list.length + ' 封');
  const m = list.find(x => x.id === mailId) || list[0] || {};
  chk(m.title === '测试奖励', '标题正确', m.title);
  chk(String(m.body || '').includes('测试奖励'), '正文正确', m.body);
  chk(Number(m.stones) === 123, '附件元石 123', String(m.stones));
  chk((m.items || []).some(x => x.n === '灵涎草' && Number(x.k) === 2), '附件物品 灵涎草×2', JSON.stringify(m.items));
  chk(m.read === false, '初始未读');
  chk(m.claimed === false, '初始未领取');

  console.log('== ③ 领取：元石与物品真的到账 ==');
  const stones0 = Number(A.P().stones || 0), inv0 = Number((A.P().inventory || {})['灵涎草'] || 0);
  A.send({ type: 'mail_claim', id: m.id });
  await sleep(900);
  const p1 = A.P();
  chk(Number(p1.stones) === stones0 + 123, '元石 +123', stones0 + ' → ' + p1.stones);
  chk(Number((p1.inventory || {})['灵涎草'] || 0) === inv0 + 2, '灵涎草 +2', inv0 + ' → ' + (p1.inventory || {})['灵涎草']);
  const m2 = (A.mails() || []).find(x => x.id === m.id) || {};
  chk(m2.claimed === true, '信件标为已领取', String(m2.claimed));

  console.log('== ④ 重复领取被拒 ==');
  const errBefore = A.errors().length;
  A.send({ type: 'mail_claim', id: m.id });
  await sleep(700);
  const errs = A.errors().slice(errBefore);
  chk(errs.some(e => /已经领过/.test(e)), '返回「已经领过」', errs.join(' | ').slice(0, 60));
  chk(Number(A.P().stones) === stones0 + 123, '元石没被重复加', String(A.P().stones));

  console.log('== ⑤ 已读标记 ==');
  A.send({ type: 'mail_read', id: m.id });
  await sleep(600);
  const m3 = (A.mails() || []).find(x => x.id === m.id) || {};
  chk(m3.read === true, '邮件变为已读', String(m3.read));

  console.log('== ⑥ 无附件的信不需要领取 ==');
  await adminMail('id=mail_a&title=' + encodeURIComponent('公告') + '&body=' + encodeURIComponent('今天维护到 22:00'));
  A.send({ type: 'mail_list' });
  await sleep(700);
  const nm = (A.mails() || []).find(x => x.title === '公告') || {};
  chk(!!nm.id, '公告信已送达', nm.title);
  chk(nm.claimed === true, '无附件直接视为已领取', String(nm.claimed));

  console.log('== ⑦ 不存在的信被拒 ==');
  const e2 = A.errors().length;
  A.send({ type: 'mail_claim', id: 'M-NOT-EXIST' });
  await sleep(600);
  chk(A.errors().slice(e2).some(e => /不存在/.test(e)), '返回「信件不存在」', A.errors().slice(e2).join(' | ').slice(0, 50));

  A.close();
  await stopServer();
  finish();
})();