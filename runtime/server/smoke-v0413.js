/* runtime/server/smoke-v0413.js —— v0.4.13 真元软限制 · 真实联机冒烟
 * 要验的 4 件事：
 *   ① 成本口径统一：扣的就是这只蛊自己的「真元」，不是转数曲线（720/2880/11520）
 *   ② 提示与实际一致：真元够的时候不该再刷「需 N 点真元」
 *   ③ 软限制语义：付不起的那只跳过，付得起的照放，流程不中断
 *   ④ 真元本来就有恢复通道：引擎每日回 15% 上限（约 40 现实秒一天），无需另加回元逻辑
 * 用法：node runtime/server/smoke-v0413.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8805;
const DB = path.join(__dirname, 'data', 'smoke-v0413.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const E = require(path.join(__dirname, '..', 'engine.js'));
const GU_T1 = '月光蛊';        // 一转，真元 50
const GU_T3 = '一钧之力蛊';    // 三转，真元 70（曲线口径会是 720）
const GU_T5 = '奴隶蛊';        // 五转，真元 120（曲线口径会是 11520）
const ZY_MAX = 600;

function mkPlayer(id, nick, zy) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 1, xiao: 0, exp: 0, expNeed: 900,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 10, power: 30,
    zhenyuanMax: ZY_MAX, zhenyuan: zy,
    stones: 0, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: {}, bag: [GU_T1, GU_T3, GU_T5], equipped: [GU_T1, GU_T3, GU_T5],
    refinedGu: [GU_T1, GU_T3, GU_T5], codexSeen: [], customGu: {},
    pets: {},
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
  zy() { const s = this.snap(); return s ? s.player.zhenyuan : null; }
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

/** 打一场并等到底牌可出，返回是否成功 */
async function beginFight(C, tag) {
  C.send({ type: 'battle_start', kind: 'boar' });
  const sf = await C.till(x => x.player.fight && x.player.fight.units, 6000);
  if (!sf) { console.log('  （' + tag + ' 开战失败：' + (C.lastErr() || '超时') + '）'); return false; }
  await C.till(x => x.player.waitingAction === true, 9000);
  return true;
}
/** 调息一次（回 35% 真元），等回合交还 */
async function restOnce(C) {
  const before = (C.logs() || []).length;
  C.send({ type: 'battle_action', seq: [], attack: false, rest: true });
  await C.till(x => (x.player.logs || []).length > before, 8000);
  await C.till(x => x.player.waitingAction === true, 8000);
  await sleep(300);
  return (C.logs() || []).slice(before).join('\n');
}
/** 一次出手并等日志落地 */
async function act(C, seq) {
  const before = (C.logs() || []).length;
  const zyBefore = C.zy();
  C.send({ type: 'battle_action', seq, attack: false, rest: false });
  await C.till(x => (x.player.logs || []).length > before, 8000);
  await C.till(x => x.player.waitingAction === true, 8000);
  await sleep(500);
  const lines = (C.logs() || []).slice(before);
  return { text: lines.join('\n'), lines, zyBefore, zyAfter: C.zy() };
}

(async () => {
  const st0 = require('./store.js').open(DB);
  st0.ensureAccount('v0413_a', 'TEST-ONLY'); st0.approve('v0413_a');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v0413_a', JSON.stringify(mkPlayer('v0413_a', '试蛊者', 12)), Date.now());
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-600)); return finish(); }

  console.log('== 口径对照 ==');
  const guZy = [GU_T1, GU_T3, GU_T5].map(n => Number(E.GU_SKILLS[n].真元));
  chk(guZy[0] === 50 && guZy[1] === 70 && guZy[2] === 120, '蛊表真元 = 50 / 70 / 120',
    guZy.join(' / '));
  const curve = (require('../调参.json').真元 || {}).曲线 || [];
  chk(curve[3] === 720 && curve[5] === 11520, '旧曲线口径 720 / 2880 / 11520（曾与蛊表打架）',
    JSON.stringify(curve));
  chk(Number(E.CFG.DAILY_ZY_HEAL) > 0, '引擎本来就有每日真元恢复（无需另加回元逻辑）',
    'DAILY_ZY_HEAL=' + E.CFG.DAILY_ZY_HEAL);

  const A = new Client('v0413_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'v0413_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(x => x.player.realm, 8000);
  chk(!!s0, '账号登录成功', A.lastErr());
  if (!s0) { await stopServer(); return finish(); }
  chk(A.zy() > 0 && A.zy() <= ZY_MAX, '真元按存档读出', String(A.zy()));

  console.log('== ① 真元 12 时放五转（需 120）：跳过 + 提示写 120 ==');
  if (!await beginFight(A, '第一场')) { await stopServer(); return finish(); }
  const r1 = await act(A, [GU_T5]);
  const hint = r1.lines.find(l => /需 \d+ 点真元/.test(l)) || '';
  chk(/需 120 点真元/.test(hint), '提示用蛊表真元 120', hint || r1.text.slice(0, 60));
  chk(!/11520/.test(r1.text), '提示里不再出现曲线口径 11520');
  chk(/跳过/.test(r1.text), '语义是「跳过」不是「硬禁」', hint.slice(0, 40));

  console.log('== ② 战斗内调息一次（回 35% 上限）→ 真元够，五转真的放出来 ==');
  const restLog = await restOnce(A);
  chk(/调息/.test(restLog), '调息生效', restLog.split('\n')[0]);
  chk(A.zy() > 200, '调息后真元回到 200 以上', String(A.zy()));
  const r2 = await act(A, [GU_T5]);
  chk(!/需 \d+ 点真元/.test(r2.text), '真元够时不再刷「需 N 点真元」',
    (r2.lines.find(l => new RegExp(GU_T5).test(l)) || '').slice(0, 60));
  chk(new RegExp(GU_T5).test(r2.text), '五转那只确实结算了',
    (r2.lines.find(l => new RegExp(GU_T5).test(l)) || '').slice(0, 60));
  const spent2 = (r2.zyBefore || 0) - (r2.zyAfter || 0);
  // 120；期间引擎每日恢复会补 4~5 点，给 ±15 容差
  chk(Math.abs(spent2 - 120) <= 15, '五转净扣约 120（不是曲线 11520）',
    '净扣约 ' + spent2.toFixed(2));
  A.send({ type: 'battle_leave' });
  await sleep(600);

  console.log('== ③ 三转单独一场：净扣约 70（不是曲线 720）==');
  if (!await beginFight(A, '第二场')) { await stopServer(); return finish(); }
  if (A.zy() < 80) await restOnce(A);
  const r3 = await act(A, [GU_T3]);
  chk(new RegExp(GU_T3).test(r3.text) && !/需 \d+ 点真元/.test(r3.text),
    '三转那只确实结算了',
    (r3.lines.find(l => new RegExp(GU_T3).test(l)) || '').slice(0, 60));
  const spent3 = (r3.zyBefore || 0) - (r3.zyAfter || 0);
  chk(Math.abs(spent3 - 70) <= 12, '三转净扣约 70（不是曲线 720）',
    '净扣约 ' + spent3.toFixed(2));
  A.send({ type: 'battle_leave' });
  await sleep(500);

  console.log('== ④ 真元见底：只跳过付不起的那只，不锁死整局 ==');
  if (!await beginFight(A, '第三场')) { await stopServer(); return finish(); }
  const r4 = await act(A, [GU_T5]);
  chk(/需 120 点真元/.test(r4.text), '真元不足时给出跳过提示',
    (r4.lines.find(l => /需 120/.test(l)) || '').slice(0, 50));
  chk(/跳过/.test(r4.text), '是跳过、不是报错卡死（软限制）');
  chk(!/error|非法|不能/.test(r4.text), '没有抛错文案');
  A.send({ type: 'battle_leave' });
  await sleep(300);

  A.close();
  await stopServer();
  finish();
})();