/* server/smoke-v045.js —— v0.4.5 调参分层 · 真实联机冒烟
 * 覆盖：① 存档迁移（无 saveVer / 无 guCare 的老档读档自动补字段并回写版本号）
 *       ② 快照 cfg.tuning 随下发，且与主表 runtime/调参.json 逐值相等
 *       ③ 真元曲线 / 喜食饱食 / 虚弱系数等口径由调参表驱动，不在代码里另造
 * 自拉临时端口 + 临时库，跑完清理。用法：node server/smoke-v045.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8799;
const DB = path.join(__dirname, 'data', 'smoke-v045.db');
const SNAP = DB + '.snapshot.json';
for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} }

const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '调参.json'), 'utf8'));
const store = require('./store.js').open(DB);
const E = require(path.join(__dirname, '..', 'engine.js'));
const CRAFT = JSON.parse(fs.readFileSync(path.join(__dirname, '自创蛊_运行时.json'), 'utf8'));
const MATS = Object.keys(CRAFT.材料 || {});

const GU_1 = '溪流蛊', GU_2 = '二星辉映蛊', GU_3 = '三星在天蛊';
const b = E.WORLD.REGIONS['古月寨'].birth;
const inv = {}; for (const m of MATS) inv[m] = 15;
function mkPlayer(id, nick) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 1, xiao: 0, exp: 600, expNeed: 500,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 10, power: 10,
    zhenyuanMax: 600, zhenyuan: 600,
    stones: 100, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: inv, bag: [GU_1, GU_2, GU_3], equipped: [GU_1, GU_2, GU_3], refinedGu: [GU_1, GU_2, GU_3],
    codexSeen: [GU_1, GU_2, GU_3], customGu: {},
    burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
    global: true, worldRev: '2m', mapR: b.r, mapC: b.c,
    moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
    cooldowns: {}, buffs: {}, wet: 0, lastAct: Date.now(), idle: false, logs: []
    // 故意不写 guCare / saveVer：模拟老档
  };
}

// ---- ① 存档迁移：直接往 players 表塞一条无版本号、无 guCare 的老档 ----
store.ensureAccount('v045_a', 'TEST-ONLY'); store.approve('v045_a');
const legacy = mkPlayer('v045_a', '调参甲');
store.db.prepare('INSERT INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
  .run('v045_a', JSON.stringify(legacy), Date.now());
store.flush();

let pass = 0, fail = 0;
function chk(cond, name, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' → ' + extra : '')); }
}

const mig = store.player('v045_a');
chk(mig && mig.saveVer === 1, '老档读档后 saveVer=1', mig && mig.saveVer);
chk(mig && mig.guCare && typeof mig.guCare === 'object' && Object.keys(mig.guCare).length === 0,
  '老档缺 guCare 已兜底为 {}', JSON.stringify(mig && mig.guCare));
// 回写后的库里也带版本号
const back = store.db.prepare('SELECT snapshot FROM players WHERE account_id=?').get('v045_a');
const backObj = JSON.parse(back.snapshot);
chk(backObj.saveVer === 1 && backObj.guCare, '迁移结果已回写存档表', 'saveVer=' + backObj.saveVer);
store.close();

// ---- ② 起真实服务端，WS 验快照口径 ----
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
  async till(test, ms) {
    const end = Date.now() + (ms || 8000);
    for (;;) {
      const s = this.snap();
      if (s && test(s)) return s;
      if (Date.now() > end) return null;
      await sleep(120);
    }
  }
  close() { try { this.sock.end(); } catch (e) {} }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PORT: String(PORT), DB }), stdio: ['ignore', 'pipe', 'pipe']
  });
  let out = '';
  srv.stdout.on('data', d => out += d.toString());
  srv.stderr.on('data', d => out += d.toString());
  const alive = await (async () => { for (let i = 0; i < 60; i++) { if (/监听|listening/.test(out) || out.includes('邀请码')) return true; await sleep(200); } return false; })();
  chk(alive, '服务端起在临时端口 ' + PORT, out.slice(-300));
  chk(/白名单自检=通过/.test(out), '意图白名单自检通过', out.match(/白名单自检=[^\n]*/));

  const A = new Client('A');
  await A.connect();
  A.send({ type: 'hello', account_id: 'v045_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(s => s.player.realm, 8000);
  chk(!!s0, '登录并拿到玩家快照');
  if (!s0) {
    console.log('  · 服务端日志尾：' + out.slice(-600));
    console.log('  · 客户端收到：' + A.inbox.map(m => m.type + (m.msg ? ':' + m.msg : '')).join(' | '));
    A.close(); srv.kill(); return finish();
  }

  const cfg = s0.cfg || {};
  chk(cfg.tuning != null, '快照带 cfg.tuning');
  chk(JSON.stringify(cfg.tuning) === JSON.stringify(TUNING), 'cfg.tuning 与主表逐值相等',
    JSON.stringify(cfg.tuning).length + ' vs ' + JSON.stringify(TUNING).length);

  console.log('== ③ 调参口径驱动 ==');
  const cy = cfg.tuning && cfg.tuning.养蛊, zw = cfg.tuning && cfg.tuning.战斗;
  chk(cy && cy.喜食.饱食 === TUNING.养蛊.喜食.饱食, '喜食饱食来自调参表（' + (cy && cy.喜食.饱食) + '）');
  chk(zw && zw.虚弱.伤害系数 === TUNING.战斗.虚弱.伤害系数, '虚弱伤害系数来自调参表（' + (zw && zw.虚弱.伤害系数) + '）');
  const curve = cfg.tuning && cfg.tuning.真元.曲线;
  chk(Array.isArray(curve) && curve.join() === TUNING.真元.曲线.join(), '真元曲线来自调参表', JSON.stringify(curve));

  const cg = s0.player.guCare || {};
  chk(cg[GU_1] && cg[GU_1].真元 === TUNING.真元.曲线[1], '一转蛊详情真元 = 曲线[1]（' + TUNING.真元.曲线[1] + '）', cg[GU_1] && cg[GU_1].真元);
  chk(cg[GU_2] && cg[GU_2].真元 === TUNING.真元.曲线[2], '二转蛊详情真元 = 曲线[2]（' + TUNING.真元.曲线[2] + '）', cg[GU_2] && cg[GU_2].真元);
  chk(cg[GU_3] && cg[GU_3].真元 === TUNING.真元.曲线[3], '三转蛊详情真元 = 曲线[3]（' + TUNING.真元.曲线[3] + '）', cg[GU_3] && cg[GU_3].真元);

  A.close();
  srv.kill();
  await sleep(500);
  finish();

  function finish() {
    for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} }
    console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
    process.exit(fail ? 1 : 0);
  }
})().catch(e => { console.error('冒烟异常：', e); process.exit(1); });
