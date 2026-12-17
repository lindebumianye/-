/* server/smoke-v044.js —— v0.4.4 真实联机冒烟
 * 覆盖：① 真元软限制（一转 600 真元：1转蛊放得动、2转只够 3 次、3转一次都放不出，且不再有「需达对应转数」硬拦）
 *       ② 蛊喂养（gu_feed：喜食 +40/+3、每日 8 次上限、拒食不扣料）
 *       ③ 快照 guCare 字段（客户端蛊详情卡的数据源）
 * 自拉临时端口 + 临时库，跑完清理。用法：node server/smoke-v044.js
 */
'use strict';
const net = require('node:net');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 8798;
const DB = path.join(__dirname, 'data', 'smoke-v044.db');
const SNAP = DB + '.snapshot.json';
for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} }

const store = require('./store.js').open(DB);
const E = require(path.join(__dirname, '..', 'engine.js'));
const CRAFT = JSON.parse(fs.readFileSync(path.join(__dirname, '自创蛊_运行时.json'), 'utf8'));
const MATS = Object.keys(CRAFT.材料 || {});

const GU_1 = '溪流蛊', GU_2 = '二星辉映蛊', GU_3 = '三星在天蛊';
const b = E.WORLD.REGIONS['古月寨'].birth;
const inv = {}; for (const m of MATS) inv[m] = 15;     // 187 种材料各 15 份，够跑完「每日 8 次」上限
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
    cooldowns: {}, buffs: {}, wet: 0, lastAct: Date.now(), idle: false, logs: [], guCare: {}
  };
}
store.ensureAccount('v044_a', 'TEST-ONLY'); store.approve('v044_a');
store.savePlayer('v044_a', mkPlayer('v044_a', '养蛊甲'));
store.flush(); store.close();

// ---- 客户端 WS 帧 ----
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
  errs() { return this.inbox.filter(m => m.type === 'error').map(m => String(m.msg || '')); }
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
let pass = 0, fail = 0;
function chk(cond, name, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' → ' + extra : '')); }
}

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PORT: String(PORT), DB }), stdio: ['ignore', 'pipe', 'pipe']
  });
  let out = '';
  srv.stdout.on('data', d => out += d.toString());
  srv.stderr.on('data', d => out += d.toString());
  const alive = await (async () => { for (let i = 0; i < 60; i++) { if (/监听|listening/.test(out) || out.includes('邀请码')) return true; await sleep(200); } return false; })();
  chk(alive, '服务端起在临时端口 ' + PORT, out.slice(-300));
  chk(/白名单自检=通过/.test(out), '意图白名单自检通过（gu_feed 已登记）', out.match(/白名单自检=[^\n]*/));

  const A = new Client('A');
  await A.connect();
  A.send({ type: 'hello', account_id: 'v044_a', code: 'TEST-ONLY', password: 'pw1234' });
  const s0 = await A.till(s => s.player.realm, 8000);
  chk(!!s0, '登录并拿到玩家快照');
  if (!s0) { A.close(); srv.kill(); return finish(); }
  const P = s0.player;
  console.log('  · ' + P.nick + ' · ' + P.realm + ' · 真元 ' + P.zhenyuan + '/' + P.zhenyuanMax);

  console.log('== 1. 快照 guCare（详情卡数据源）==');
  const cg = P.guCare || {};
  chk(Object.keys(cg).length >= 3, 'guCare 覆盖空窍三只蛊', Object.keys(cg).join(','));
  const c1 = cg[GU_1] || {};
  chk(c1.饱食 != null && c1.上限 === 100, '一转蛊：饱食有值 + 成长上限 100', JSON.stringify(c1).slice(0, 160));
  chk(c1.真元 === 45, '详情卡直接标一转真元 45', c1.真元);
  chk(cg[GU_2] && cg[GU_2].真元 === 180, '二转蛊详情真元 180', cg[GU_2] && cg[GU_2].真元);
  chk(cg[GU_3] && cg[GU_3].真元 === 720, '三转蛊详情真元 720', cg[GU_3] && cg[GU_3].真元);
  chk(Array.isArray(c1.喜食) && c1.喜食.length === 3, '喜食给前 3 名', JSON.stringify(c1.喜食));
  const food = c1.喜食[0];

  console.log('== 2. gu_feed 喂养 ==');
  const before = Number((P.inventory || {})[food.材料] || 0);
  A.send({ type: 'gu_feed', gu: GU_1, mat: food.材料 });
  const s1 = await A.till(s => s.player.guCare[GU_1].成长 > (c1.成长 || 0) || (s.player.logs || []).some(l => l.includes('喂【')), 6000);
  const after = s1 && s1.player;
  chk(!!after, '喂食有回包');
  if (after) {
    const c2 = after.guCare[GU_1];
    chk(c2.成长 === 3 && c2.饱食 >= 40, '喜食：成长 +3、饱食 +40（原饱食 ' + c1.饱食 + ' → ' + c2.饱食 + '）', JSON.stringify(c2).slice(0, 120));
    chk(Number(after.inventory[food.材料] || 0) === before - 1, '材料扣 1 份（' + before + ' → ' + Number(after.inventory[food.材料] || 0) + '）');
    chk((after.logs || []).some(l => l.includes('喂【' + GU_1 + '】')), '日志有喂养记录');
  }
  // 拒食：三转蛊喂一转材料（材料档位低于「蛊转数−1」）
  const lowMat = MATS.find(m => Number((CRAFT.材料[m] || {}).T || 1) === 1);
  A.send({ type: 'gu_feed', gu: GU_3, mat: lowMat });
  await sleep(600);
  chk(A.errs().some(m => m.includes('拒食')), '三转蛊喂一转材料【' + lowMat + '】→ 拒食', A.errs().slice(-1)[0]);
  // 每日 8 次上限
  const s2 = A.snap();
  chk(!!s2, '喂养后仍有玩家快照');
  if (!s2) { A.close(); srv.kill(); return finish(); }
  s2.player.inventory[food.材料] = 20;
  let lastMsg = '';
  for (let i = 0; i < 10; i++) {
    A.send({ type: 'gu_feed', gu: GU_1, mat: food.材料 });
    await sleep(220);
    lastMsg = (A.snap().player.logs || []).slice(-1)[0] || lastMsg;
  }
  chk(A.errs().some(m => m.includes('吃腻')), '同种材料当日第 9 次被拦（8 次上限）', A.errs().slice(-1)[0]);

  console.log('== 3. 真元软限制（一转 600 真元）==');
  A.send({ type: 'battle_start', kind: 'boar' });
  const sb = await A.till(s => s.player.fight, 8000);
  chk(!!sb, '进入战斗');
  const wait = await A.till(s => s.player.waitingAction === true, 9000);
  chk(!!wait, '轮到玩家行动');
  // 三转蛊：600 真元 < 720 → 一次都放不出
  const zy0 = A.snap().player.zhenyuan;
  A.send({ type: 'battle_action', seq: [GU_3], attack: false, rest: false });
  await sleep(800);
  const s4 = A.snap();
  chk((s4.player.logs || []).some(l => l.includes('放不出')), '三转蛊一次都放不出（真元不够 720）', (s4.player.logs || []).slice(-1)[0]);
  chk(!(s4.player.logs || []).some(l => l.includes('需达对应转数')), '不再出现「需达对应转数」硬拦文案');
  const zyA = s4.player.zhenyuan;
  chk(Math.abs(zyA - zy0) < 60, '放不出时不扣真元（' + zy0 + ' → ' + zyA + '）');
  // 二转蛊：每次 180。战斗可能中途结束，结束了就再开一场接着数
  let casts2 = 0, deltas = [];
  for (let i = 0; i < 5; i++) {
    let w = (await A.till(s => s.player.waitingAction === true, 1500)) || null;
    if (!w) {
      A.send({ type: 'battle_start', kind: 'boar' });
      w = await A.till(s => s.player.waitingAction === true, 8000);
      if (!w) break;
    }
    const z0 = w.player.zhenyuan;
    if (z0 < 180) break;
    A.send({ type: 'battle_action', seq: [GU_2], attack: false, rest: false });
    await sleep(800);
    const s5 = A.snap();
    const z1 = s5.player.zhenyuan;
    if (z1 < z0 - 100) { casts2++; deltas.push(Math.round(z0 - z1)); }
    if (s5.player.fight === null) { A.send({ type: 'battle_leave' }); await sleep(300); }
  }
  chk(casts2 >= 2 && casts2 <= 4, '二转蛊在 600 真元下约 2~4 次（实测 ' + casts2 + ' 次）', JSON.stringify(deltas));
  chk(deltas.length === 0 || deltas.every(d => d >= 120 && d <= 220),
    '每次二转蛊约扣 180 真元', JSON.stringify(deltas));
  const sEnd = A.snap().player;
  console.log('  · 战后真元 ' + sEnd.zhenyuan + '/' + sEnd.zhenyuanMax + ' · 战斗面板 ' + (sEnd.fight ? '仍在' : '已结束'));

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