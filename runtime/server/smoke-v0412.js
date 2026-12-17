/* runtime/server/smoke-v0412.js —— v0.4.12 多单位战斗 + 奴役 · 真实联机冒烟
 * 覆盖：① 玩家固定 units[0]（id='me'），遇野怪 1~3 只
 *       ② 多敌时单只血 ×0.75 / 攻 ×0.7
 *       ③ 已奴役野兽自动上阵、数值保持原值（不参与多敌削弱）
 *       ④ battle_target 锁定第二只敌人（快照 fight.target）
 *       ⑤ 释放「驭兽蛊（一转）」走奴役结算，日志带出成功率/结果
 *       ⑥ pet_list / pet_release（放生解绑）
 * 用法：node runtime/server/smoke-v0412.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8804;
const DB = path.join(__dirname, 'data', 'smoke-v0412.db');
const SNAP = DB + '.snapshot.json';
function wipe() { for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} } }
wipe();

const E = require(path.join(__dirname, '..', 'engine.js'));
const GU = '驭兽蛊（一转）';

function mkPlayer(id, nick) {
  return {
    accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02,
    kai: { step: 50, round: 3, results: [{ name: '甲等', sea: .6, steps: 50, reason: '封顶' }], picked: 0, done: true, settled: true, holding: false },
    zhuan: 1, xiao: 0, exp: 0, expNeed: 900,
    hpMax: 100000, hp: 100000, qiaoCap: 1000, speed: 10, power: 30,
    zhenyuanMax: 2000, zhenyuan: 2000,
    stones: 0, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 },
    inventory: {}, bag: [GU], equipped: [GU],
    refinedGu: [GU], codexSeen: [], customGu: {},
    // v0.4.12：预置一只已奴役野兽，验证「下次战斗自动上场、数值保持原值」
    pets: { [GU]: { 怪: '黑鳞蟒', max: 800, atk: 60, speed: 9, boss: false } },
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
  st0.ensureAccount('v0412_a', 'TEST-ONLY'); st0.approve('v0412_a');
  st0.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)')
    .run('v0412_a', JSON.stringify(mkPlayer('v0412_a', '试蛊者')), Date.now());
  st0.close();

  if (!await startServer()) { console.log('服务端未起来\n' + srvOut.slice(-500)); return finish(); }

  const A = new Client('v0412_a');
  await A.connect();
  A.send({ type: 'hello', account_id: 'v0412_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(x => x.player.realm, 8000);
  chk(!!s0, '账号登录成功', A.lastErr());
  if (!s0) { await stopServer(); return finish(); }
  chk(Array.isArray(s0.player.pets) && s0.player.pets.length === 1 &&
    s0.player.pets[0]['怪'] === '黑鳞蟒', '快照带出已奴役野兽名单',
    JSON.stringify(s0.player.pets));

  console.log('== ① 开战：玩家居中 + 野怪 1~3 只 ==');
  async function openFight() {
    A.send({ type: 'battle_leave' }); await sleep(220);
    A.send({ type: 'battle_start', kind: 'boar' });
    return await A.till(x => x.player.fight && x.player.fight.units, 6000);
  }
  let sf = await openFight();
  chk(!!sf, '战斗已开始', A.lastErr());
  if (!sf) { await stopServer(); return finish(); }
  // 1~3 只是随机的：多开几场，直到命中多敌阵容，才能验到 0.75/0.7 的折算
  let counts = [];
  for (let i = 0; i < 8; i++) {
    const f = sf.player.fight.units.filter(u => !u.me && !u.pet);
    counts.push(f.length);
    if (f.length > 1) break;
    if (i === 7) break;
    sf = await openFight();
    if (!sf) break;
  }
  const us = sf.player.fight.units;
  const foes = us.filter(u => !u.me && !u.pet);
  chk(us[0].id === 'me' && us[0].me === true, '玩家固定 units[0]（id=me）');
  chk(counts.every(n => n >= 1 && n <= 3), '每场遇野怪都在 1~3 只之间', '各场：' + counts.join(' / '));
  chk(foes.length >= 1 && foes.length <= 3, '当前阵容野怪数合法', '实际 ' + foes.length + ' 只：' +
    foes.map(u => u.name + '(' + u.id + ')').join('、'));
  chk(new Set(us.map(u => u.id)).size === us.length, '单位 id 不重复',
    us.map(u => u.id).join(','));

  console.log('== ② 多敌削弱：血 ×' + E.CFG.MULTI_HP_MUL + ' / 攻 ×' + E.CFG.MULTI_ATK_MUL + ' ==');
  const raw = E.makeEnemy('boar', 100000, null, 'e1');
  if (foes.length > 1) {
    const wantHp = Math.round(raw.max * E.CFG.MULTI_HP_MUL);
    const wantAtk = Math.round(raw.atk * E.CFG.MULTI_ATK_MUL);
    chk(foes.every(u => Math.abs(u.max - wantHp) <= 1), '单只血量按 0.75 折算',
      '期望 ' + wantHp + '，实际 ' + foes.map(u => u.max).join('/'));
    chk(foes.every(u => Math.abs((u.atk || 0) - wantAtk) <= 1), '单只攻击按 0.7 折算',
      '期望 ' + wantAtk + '，实际 ' + foes.map(u => u.atk).join('/'));
  } else {
    chk(foes[0].max === raw.max, '单只时不削弱（血量等于原始值）',
      raw.max + ' → ' + foes[0].max);
  }

  console.log('== ③ 已奴役野兽上阵，数值保持原值 ==');
  const pet = us.find(u => u.pet);
  chk(!!pet, '被奴役的野兽进入我方阵位', pet ? pet.name + ' / ' + pet.id : '未上阵');
  if (pet) {
    chk(pet.id === 'p_' + GU && pet.petGu === GU, '绑定关系：id = p_蛊名', pet.id);
    chk(pet.max === 800 && pet.atk === 60, '数值保持原值（800 血 / 攻 60），不受多敌削弱',
      pet.max + ' / ' + pet.atk);
    chk(pet.me === true && pet.noAct === true, '标记为我方且不自行行动');
  }

  console.log('== ④ battle_target 锁定第二只 ==');
  const alliesN = us.filter(u => u.me).length;
  chk(us.filter(u => u.me).length === alliesN && alliesN <= E.CFG.ALLY_SLOTS,
    '我方占用不超 5 格', alliesN + ' / ' + E.CFG.ALLY_SLOTS);
  if (foes.length > 1) {
    const want = foes[1].id;
    A.send({ type: 'battle_target', targetId: want });
    const sT = await A.till(x => x.player.fight && x.player.fight.target === want, 4000);
    chk(!!sT, '锁定目标已切到 ' + want, '实际 ' + (sT && sT.player.fight.target));
    A.send({ type: 'battle_target', targetId: '不存在的怪' });
    await sleep(250);
    chk(/目标不存在|已倒下/.test(A.lastErr()), '非法目标被拒', A.lastErr());
  } else {
    chk(true, '本次只刷出 1 只野怪，跳过切目标（随机结果）');
  }

  console.log('== ⑤ 释放驭兽蛊（一转）：走奴役结算 ==');
  await A.till(x => x.player.waitingAction === true, 9000);
  const nBefore = A.logs().length;
  A.send({ type: 'battle_action', seq: [GU], attack: false, rest: false });
  await sleep(900);
  const newLogs = A.logs().slice(nBefore);
  chk(newLogs.some(l => new RegExp(GU).test(l)), '战斗日志记录了这次施放',
    newLogs.filter(l => new RegExp(GU).test(l)).slice(-1)[0] || '');
  chk(newLogs.some(l => /奴役|成功率|己方阵位/.test(l)), '奴役结算有明确结果（成功/失败/成功率）',
    newLogs.filter(l => /奴役|成功率/.test(l)).slice(-1)[0] || '');

  console.log('== ⑥ pet_list / pet_release ==');
  A.send({ type: 'pet_list' });
  await sleep(400);
  chk(A.logs().some(l => /奴役名单/.test(l)), 'pet_list 返回名单',
    A.logs().filter(l => /奴役名单/.test(l)).slice(-1)[0] || '');
  A.send({ type: 'pet_release', gu: '根本不存在的蛊' });
  await sleep(300);
  chk(/没有绑在这只蛊上的野兽/.test(A.lastErr()), '放生未绑定的蛊被拒', A.lastErr());
  const petsNow = (A.snap() || {}).player.pets || [];
  const target = petsNow[0];
  if (target) {
    A.send({ type: 'pet_release', gu: target['蛊'] });
    const s6 = await A.till(x => (x.player.pets || []).length === petsNow.length - 1, 4000);
    chk(!!s6, '放生成功，绑定解除', '放生 ' + target['怪']);
    chk(A.logs().some(l => /放生/.test(l)), '日志记录放生',
      A.logs().filter(l => /放生/.test(l)).slice(-1)[0] || '');
  } else {
    chk(true, '当前没有已奴役野兽（本次掷点未成功），跳过放生');
  }

  A.send({ type: 'battle_leave' });
  await sleep(300);
  await stopServer();
  finish();
})();