/* 新系统联机冒烟：魂魄 / 升仙三步 / 仙窍账本 / 六转数值 / 荒兽
 * 用法：node smoke-new-sys.js（在 服_新系统/server 目录下跑）
 */
'use strict';
const net = require('node:net'), crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const { spawn } = require('node:child_process');
const PORT = 8809, DB = path.join(__dirname, 'data', 'smoke-new.db'), SNAP = DB + '.snapshot.json';
for (const f of [DB, DB + '-wal', DB + '-shm', SNAP, SNAP + '.tmp']) { try { fs.unlinkSync(f); } catch (e) {} }
const E = require(path.join(__dirname, '..', 'engine.js'));
const AP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '仙窍.json'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function clientFrame(str) {
  const payload = Buffer.from(String(str), 'utf8'), n = payload.length, mask = crypto.randomBytes(4); let head;
  if (n < 126) { head = Buffer.alloc(2); head[1] = 0x80 | n; }
  else if (n < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = 0x81; const m = Buffer.from(payload); for (let i = 0; i < m.length; i++) m[i] ^= mask[i % 4];
  return Buffer.concat([head, mask, m]);
}
function parseFrames(buf) {
  const out = [];
  for (;;) { if (buf.length < 2) break; let len = buf[1] & 0x7f, off = 2;
    if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
    if (buf.length < off + len) break;
    if ((buf[0] & 0x0f) === 1) out.push(buf.subarray(off, off + len).toString('utf8'));
    buf = buf.subarray(off + len); }
  return { msgs: out, rest: buf };
}
class Client {
  constructor(name) { this.name = name; this.inbox = []; this.buf = Buffer.alloc(0); this.n = 0; this.errIdx = 0; }
  connect() { return new Promise((resolve, reject) => {
    this.sock = net.connect(PORT, '127.0.0.1', () => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock.write('GET / HTTP/1.1\r\nHost: 127.0.0.1:' + PORT + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ' + key + '\r\nSec-WebSocket-Version: 13\r\n\r\n');
    });
    let hs = false, head = Buffer.alloc(0);
    this.sock.on('data', chunk => { if (!hs) { head = Buffer.concat([head, chunk]); const i = head.indexOf('\r\n\r\n'); if (i < 0) return;
        if (!head.subarray(0, i).toString().includes('101')) return reject(new Error('握手失败')); hs = true; const rest = head.subarray(i + 4); if (rest.length) this.feed(rest); resolve(); return; } this.feed(chunk); });
    this.sock.on('error', reject); }); }
  feed(chunk) { this.buf = Buffer.concat([this.buf, chunk]); const { msgs, rest } = parseFrames(this.buf); this.buf = rest; for (const s of msgs) { try { this.inbox.push(JSON.parse(s)); } catch (e) {} } }
  send(o) { const msg = Object.assign({}, o); if (!msg.event_id && msg.type !== 'hello') msg.event_id = this.name + '-' + (++this.n) + '-' + Date.now(); this.sock.write(clientFrame(JSON.stringify(msg))); }
  snap() { return this.inbox.filter(m => m.type === 'snapshot' && m.player && m.player.realm).slice(-1)[0] || null; }
  errs() { return this.inbox.filter(m => m.type === 'error').map(m => m.msg); }
  newErr() { const e = this.errs(); const r = e.slice(this.errIdx).slice(-1)[0] || ''; this.errIdx = e.length; return r; }
  logs() { const s = this.snap(); return (s && s.player.logs) || []; }
  async till(t, ms) { const end = Date.now() + (ms || 5000); for (;;) { const s = this.snap(); if (s && t(s)) return s; if (Date.now() > end) return null; await sleep(80); } }
  close() { try { this.sock.end(); } catch (e) {} }
}
let pass = 0, fail = 0;
const chk = (c, name, ex) => { if (c) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (ex ? ' → ' + ex : '')); } };

function mkPlayer(id, nick) {
  const inv = { 人气: 10, 天气: 10, 地气: 10, 空窍泥: 5, 残魂: 5, 魂晶: 2, 魂核: 1, 胎魂草: 1, 仙元石: 2 };
  return { accountId: id, nick, gender: '男', birth: '古月寨', village: '古月寨', phase: 'world',
    aptitude: '甲等', seaRatio: 0.6, talentRate: 0.02, kai: { step: 50, round: 3, results: [], picked: 0, done: true, settled: true, holding: false },
    zhuan: 5, xiao: 3, exp: 0, expNeed: 1e9, hpMax: E.levelStats(5, 3).hpMax, hp: 1, qiaoCap: 1000, speed: 10, power: E.levelStats(5, 3).power, zhenyuanMax: 100, zhenyuan: 100,
    stones: 500, merit: { 古月寨: 20, 白家寨: 0, 熊家寨: 0 }, inventory: inv,
    bag: ['驭兽蛊', '小魂蛊', '狼魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊'], equipped: ['驭兽蛊'], refinedGu: ['驭兽蛊', '小魂蛊', '冰魂蛊', '甲一', '甲二', '甲三', '甲四', '甲五', '甲六'], benming: '驭兽蛊',
    codexSeen: [], customGu: {}, burnedDays: 15 * 365, dead: false, task: null, expBuffDays: 0, wineUntilDays: 0,
    global: true, worldRev: '2m', mapR: 8, mapC: 8, moving: false, pathQueue: [], boarCd: 0, boarMiss: 0,
    koUntilDays: null, koPending: false, clanKey: '', fight: null, waitingAction: false,
    cooldowns: {}, buffs: {}, wet: 0, lastAct: Date.now(), idle: false, logs: [], saveVer: 1,
    soul: 999, soulDaily: {}, beastGroups: 0, soulForms: [], ascend: null, aperture: null, xianyuan: 0, xianyuanMax: 0 };
}
let srv = null, srvOut = '';
async function startServer() {
  srv = spawn(process.execPath, [path.join(__dirname, 'index.js')], { cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PORT: String(PORT), DB, QM_TEST_SEC_PER_DAY: '1' }), stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', d => srvOut += d.toString()); srv.stderr.on('data', d => srvOut += d.toString());
  for (let i = 0; i < 80; i++) { if (/邀请码/.test(srvOut)) return true; await sleep(200); } return false;
}
(async () => {
  const st = require('./store.js').open(DB);
  st.ensureAccount('ns_a', 'TEST-ONLY'); st.approve('ns_a');
  st.db.prepare('INSERT OR REPLACE INTO players(account_id,snapshot,updated_at) VALUES(?,?,?)').run('ns_a', JSON.stringify(mkPlayer('ns_a', '升仙测试者')), Date.now());
  st.close();
  chk(await startServer(), '服务端起在 ' + PORT, srvOut.slice(-300));
  const cl = new Client('ns_a'); await cl.connect();
  cl.send({ type: 'hello', account_id: 'ns_a', code: 'TEST-ONLY', password: 'pw1234' });
  let s = await cl.till(x => x.player.realm, 8000);
  chk(!!s && s.player.soul && s.player.soul.值 === 999 && s.player.soul.名 === '百人魂' && s.player.soul.常人极限 === true, '快照下发魂魄面板（百人魂 999 · 常人极限）', s && JSON.stringify(s.player.soul));
  chk(!!s && s.player.ascend && s.player.ascend.步 === 0 && s.player.aperture === null && s.player.zhenyuanMax > 0, '未升仙：ascend.步=0（带前置清单）、aperture 为 null、仍是真元');
  const sf0 = s && s.player.soul.魂形态;
  chk(!!sf0 && sf0.已用 === 0 && sf0.上限 === 9 && sf0.每只 === 0.015 && sf0.满额额外 === 0.045 && sf0.记录.length === 0 && Array.isArray(sf0.背包) && sf0.背包.some(x => x.蛊 === '冰魂蛊' && x.余 === 11) && s.player.soul.魂形态表.length === 12 && !('形态' in s.player.soul), '魂形态快照（r8）：已用 0/9、背包可用的魂形蛊（冰魂蛊 余 11）、魂形态表 12 只；不再有旧「形态」字段', s && JSON.stringify(sf0));

  // ②r8 魂形态蛊：一次性使用 → 背包消失 1 只 + 魂魄铭刻记录（上限 9）；1 只 +1.5%，满 9 只 +18%
  const bagBefore = (s && s.player.bag || []).length;
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  let sf = (cl.snap() && cl.snap().player.soul.魂形态) || {};
  let rec = (sf.记录 || [])[0] || {};
  chk(sf.已用 === 1 && rec.蛊 === '冰魂蛊' && Math.abs(rec.加成 - 0.015) < 1e-9 && rec.满额 === false && cl.snap().player.bag.length === bagBefore - 1 && sf.背包.some(x => x.蛊 === '冰魂蛊' && x.余 === 10), 'soul_form_use 冰魂蛊×1：背包 14→13 只（消耗），魂魄铭刻 1/9，冰道 +1.5%', JSON.stringify({ sf: sf.记录, bag: cl.snap().player.bag.length, err: cl.newErr() }));
  for (let i = 0; i < 8; i++) { cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(140); }
  s = await cl.till(x => x.player.soul.魂形态 && x.player.soul.魂形态.已用 === 9, 4000);
  sf = (s && s.player.soul.魂形态) || {}; rec = (sf.记录 || [])[0] || {};
  chk(!!s && sf.已用 === 9 && sf.已满 === true && rec.次数 === 9 && rec.满额 === true && Math.abs(rec.加成 - 0.18) < 1e-9 && s.player.bag.filter(n => n === '冰魂蛊').length === 2, '冰魂蛊 ×9：满额 9/9 → 13.5%+4.5% = +18%，背包余 2 只', JSON.stringify(rec));
  // ②r9 满 9 条：不指定顶替 → 拦；指定 replace=0 用狼魂蛊顶替第 1 条 → 成功；不可撤回（无撤回意图）
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  { const _e = cl.newErr(); chk(/不可撤回/.test(_e) && /顶替/.test(_e) && cl.snap().player.soul.魂形态.已用 === 9 && cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 2, '已满 9 条再使用且未指定顶替 → 被拦：不可撤回、只能顶替；背包不扣', _e); }
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊', replace: 0 }); await sleep(350);
  let sfR = (cl.snap() && cl.snap().player.soul.魂形态) || {};
  let rIce = (sfR.记录 || []).find(x => x.蛊 === '冰魂蛊') || {}, rWolf = (sfR.记录 || []).find(x => x.蛊 === '狼魂蛊') || {};
  chk(sfR.已用 === 9 && rIce.次数 === 8 && rIce.满额 === false && Math.abs(rIce.加成 - 0.12) < 1e-9 && rWolf.次数 === 1 && Math.abs(rWolf.加成 - 0.015) < 1e-9 && sfR.记录[0] && sfR.记录[0].蛊 === '狼魂蛊' && cl.snap().player.bag.filter(n => n === '狼魂蛊').length === 0, '满 9 条用【狼魂蛊】顶替第 1 条：冰魂 9→8（+12%，满额失效）、狼魂 +1 条（+1.5%），狼魂蛊从背包消耗', JSON.stringify({ 冰: rIce, 狼: rWolf, err: cl.errs().slice(-1)[0] }));
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊' }); await sleep(250);
  chk(/背包里没有/.test(cl.newErr()), '顶替用的魂形蛊不在背包 → 被拦', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊', replace: 1 }); await sleep(250);
  chk(/本来就是/.test(cl.newErr()), '用同一种魂形蛊顶替自己 → 被拦（顶替无意义）', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_remove', index: 0 }); await sleep(250);
  chk(/未知意图/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9, '不存在「撤回魂形态」意图（soul_form_remove 未知意图，铭刻仍 9 条）', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '驭兽蛊' }); await sleep(250);
  chk(/不是魂形态蛊/.test(cl.newErr()), '非魂形蛊（驭兽蛊）使用被拦', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊' }); await sleep(250);
  chk(/背包里没有/.test(cl.newErr()), '背包没有的魂形蛊（狼魂蛊）被拦', cl.errs().slice(-1)[0]);

  // ① 百人魂吞魂材被硬拦
  cl.send({ type: 'soul_swallow', item: '残魂' }); await sleep(250);
  chk(/百人魂/.test(cl.newErr()), '百人魂吞魂材被硬拦（提示破百途径暂未实装）', cl.errs().slice(-1)[0]);

  // ② 荡魂山 / 落魄谷（soul_training）与独立魂道杀招（soul_skill）：已删，intent 拒收；魂魄不因任何操作被扣
  cl.send({ type: 'soul_training', kind: '荡魂山' }); await sleep(250); const eW1 = cl.newErr();
  cl.send({ type: 'soul_training', kind: '落魄谷' }); await sleep(250); const eW2 = cl.newErr();
  cl.send({ type: 'soul_skill', move: '搜魂' }); await sleep(250); const eW3 = cl.newErr();
  const sAfter = cl.snap();
  chk(/未知意图/.test(eW1) && /未知意图/.test(eW2) && /未知意图/.test(eW3) && sAfter && sAfter.player.soul.值 === 999, '荡魂山 / 落魄谷 / 独立魂道杀招 已删（未知意图拒收，魂魄仍 999）', [eW1, eW2, eW3].join(' | '));
  chk(!('杀招' in sAfter.player.soul) && !('杀招开放' in sAfter.player.soul) && !sAfter.player.soul.荡魂山, '魂魄快照无 杀招 / 杀招开放 / 荡魂山 字段');

  // ③ 碎窍（不可逆）
  chk(s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.ok === true, '升仙前置满足（人气 ' + (s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.人气) + '）', JSON.stringify(s.player.ascend && s.player.ascend.前置));
  const _srvTxt = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
  chk(/人气过重 → 自爆/.test(_srvTxt) && /天气过多 → 消融成空/.test(_srvTxt) && /地气过浓 → 化石窒息/.test(_srvTxt), '纳气失衡三类文案（原著：自爆 / 消融成空 / 化石窒息）已入服务端');
  chk(/ascendBalancedOf\(a, bw\)/.test(_srvTxt) && /ascendGradeOf\(p, avg\)/.test(_srvTxt), '纳气平衡条件（三气≥50 且极差≤带宽）与品级评分 v2 已入服务端');
  cl.send({ type: 'ascend_step', op: '碎窍' });
  s = await cl.till(x => x.player.ascend && x.player.ascend.步 === 2, 3000);
  chk(!!s && s.player.zhenyuanMax === 0 && s.player.equipped.length === 0 && s.player.inventory.人气 === 7, '碎窍：步=2、真元清零、空窍清空、扣三气×3+空窍泥×1', s && JSON.stringify({ z: s.player.zhenyuanMax, eq: s.player.equipped, rq: s.player.inventory.人气 }));

  // ④ 纳气配平：每次选当前最低的一气，直到步=3 或失衡
  let step3 = false, tries = 0;
  while (!step3 && tries < 90) {
    tries++;
    const a = s.player.ascend; if (!a || a.步 !== 2) { if (a && a.步 === 3) step3 = true; break; }
    if (!globalThis.__sawMid) { const _vv = s.player.ascend; if (_vv && _vv.步 === 2 && _vv.极差 != null && _vv.均量 != null && _vv.预估) { globalThis.__sawMid = true; chk(['小', '中', '上', '特等'].includes(_vv.预估) && _vv.可放蛊 === false, '纳气中快照带 极差/均量/预估品级（当前预估：' + _vv.预估 + '福地）'); } }
    const g = ['天气', '地气', '人气'].sort((x, y) => a.纳气[x] - a.纳气[y])[0];
    const before = JSON.stringify(a.纳气);
    cl.send({ type: 'ascend_step', op: '纳气', gas: g });
    for (let k = 0; k < 30; k++) { await sleep(60); const sn = cl.snap(); if (sn && JSON.stringify(sn.player.ascend && sn.player.ascend.纳气) !== before || (sn && sn.player.ascend && sn.player.ascend.步 >= 3)) { s = sn; break; } }
    if (s.player.ascend && s.player.ascend.步 === 3) step3 = true;
    if (s.player.ascend && s.player.ascend.步 === 2 && s.player.ascend.纳气.天气 === 0 && s.player.ascend.纳气.地气 === 0) { tries++; } // 失衡重来
  }
  chk(step3, '纳气配平成功 → 进入放蛊一步（共 ' + tries + ' 次）');
  if (step3) {
    // ⑤ 放蛊（r9）：核心蛊最多 2 只、须在背包；本命蛊先投 + 2 只核心蛊后投
    chk(!!s && s.player.ascend.可放蛊 === true && s.player.ascend.预估 && s.player.ascend.均量 >= 50, '三气平衡后可放蛊：预估 ' + s.player.ascend.预估 + '福地（均量 ' + s.player.ascend.均量 + '）');
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['小魂蛊', '冰魂蛊', '狼魂蛊'] }); await sleep(300);
    chk(/最多再投 2 只/.test(cl.newErr()), '放蛊核心蛊超过 2 只 → 被拦', cl.errs().slice(-1)[0]);
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['不存在的蛊'] }); await sleep(250);
    chk(/须在背包里/.test(cl.newErr()), '核心蛊不在背包 → 被拦', cl.errs().slice(-1)[0]);
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['小魂蛊', '冰魂蛊'] });
    s = await cl.till(x => x.player.zhuan === 6, 3000);
    chk(!!s && s.player.zhuan === 6 && s.player.xiao === 0, '放蛊成功 → 六转·初阶');
    chk(!!s && !!s.player.aperture && s.player.xianyuanMax > 0 && s.player.zhenyuanMax === 0, '仙窍成型：xianyuanMax>0、真元上限=0（仙元替换真元）', s && JSON.stringify({ a: s.player.aperture && { 品级: s.player.aperture.品级, 行: s.player.aperture.行, 列: s.player.aperture.列, seed: s.player.aperture.seed }, xm: s.player.xianyuanMax }));
    const g = AP.品级[s.player.aperture.品级];
    chk(s.player.aperture.行 === g.行 && s.player.aperture.列 === g.列, '仙窍尺寸按品级：' + s.player.aperture.品级 + ' → ' + g.行 + '×' + g.列);
    chk(JSON.stringify(s.player.aperture.核心蛊) === JSON.stringify(['小魂蛊', '冰魂蛊']) && !s.player.bag.includes('小魂蛊') && s.player.bag.filter(n => n === '冰魂蛊').length === 1, '核心蛊 2 只已投入仙窍（记入 核心蛊、从背包取出）', JSON.stringify({ c: s.player.aperture.核心蛊, bag: s.player.bag }));
    chk(s.player.aperture.光阴支流 === g.光阴支流 && s.player.aperture.时光流速 === g.时光流速 && s.player.aperture.仙元名 === '青提仙元' && s.player.aperture.原著年产 === g.原著年产, '福地详情：' + s.player.aperture.光阴支流 + ' · 时光流速 1:' + s.player.aperture.时光流速 + ' · 青提仙元（原著年产 ' + s.player.aperture.原著年产 + '）');
    chk(s.player.aperture.灾劫 && s.player.aperture.灾劫.转 === 6 && /10 年/.test(s.player.aperture.灾劫.规则.六转.地灾 || '') && /100 年/.test(s.player.aperture.灾劫.规则.六转.天劫 || '') && s.player.aperture.灾劫.距地灾天 > 0 && typeof s.player.aperture.灾劫.距天劫天 === 'number', '灾劫进度：六转 地灾每10年/天劫每100年，距下次地灾 ' + s.player.aperture.灾劫.距地灾天 + ' 日');
    chk(/放蛊.*本命蛊【驭兽蛊】投入|凡窍已碎、仙窍生成/.test(cl.logs().slice(-8).join('|')), '放蛊日志：本命蛊先投 + 核心蛊稳窍', cl.logs().slice(-3).join('|'));
    chk(s.player.ascend && s.player.ascend.步 === 4 && s.player.ascend.师法 === '', '放蛊后进入「师法自然」三选一');
    cl.send({ type: 'ascend_step', op: '师法', choice: '感悟' });
    s = await cl.till(x => x.player.ascend && x.player.ascend.步 === 5, 3000);
    chk(!!s && /流派感悟/.test(cl.logs().slice(-3).join('|')), '师法自然·感悟：全蛊伤永久 +5%');
    chk(!!s && s.player.soul.魂形态 && s.player.soul.魂形态.已用 === 9 && (s.player.soul.魂形态.记录 || []).find(x => x.蛊 === '冰魂蛊').次数 === 8 && (s.player.soul.魂形态.记录 || []).find(x => x.蛊 === '狼魂蛊').次数 === 1, '升仙（碎窍/纳气/放蛊）后魂魄魂形态记录原样保留：9/9（冰魂×8 + 狼魂×1，顶替结果保留）');
    // ⑥ 仙窍：进入 / 立灵田 / 播种 / 立屋 / 挖矿
    cl.send({ type: 'aperture_enter' }); s = await cl.till(x => x.player.aperture && x.player.aperture.在窍内 === true, 3000);
    chk(!!s && s.player.aperture.在窍内 === true, '入仙窍成功');
    const xy0 = s.player.xianyuan;
    cl.send({ type: 'aperture_action', op: 'build', 键: '灵田' });
    s = await cl.till(x => x.player.aperture && x.player.aperture.建筑.length === 1, 3000);
    chk(!!s && s.player.aperture.建筑[0].键 === '灵田' && s.player.xianyuan === xy0 - 1, '仙窍立【灵田】：扣 1 仙元', s && cl.newErr());
    cl.send({ type: 'aperture_action', op: 'plant', 灵植: '胎魂草' });
    s = await cl.till(x => x.player.aperture && x.player.aperture.灵田.length === 1, 3000);
    chk(!!s && s.player.aperture.灵田[0].熟 === s.player.aperture.灵田[0].播 + 5, '仙窍灵田播下【胎魂草】（5 日后熟）', cl.newErr());
    // 挖矿：算出矿脉格，逐格走过去（每次 move 只准走 1 格）
    const a = s.player.aperture; const R = a.行, C = a.列, seed = a.seed;
    function apexHash(seed, i, j) { let h = ((seed | 0) ^ Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    const 矿 = []; const n矿 = Math.max(3, Math.round(R * C / 260));
    for (let k = 0; k < n矿 * 8 && 矿.length < n矿; k++) { const r = 1 + Math.floor(apexHash(seed, k, 7) * (R - 2)), c = 1 + Math.floor(apexHash(seed, k, 11) * (C - 2)); if (!矿.some(x => x.行 === r && x.列 === c)) 矿.push({ 行: r, 列: c }); }
    chk(矿.length === n矿, 'seed 推矿脉：' + 矿.length + ' 处（与客户端同算法）');
    let pos = Object.assign({}, s.player.aperture.位置), tgt = 矿[0], moves = 0;
    cl.send({ type: 'aperture_action', op: 'mine' }); await sleep(200);
    if (pos.行 === tgt.行 && pos.列 === tgt.列) chk(/不是仙元矿脉/.test(cl.newErr()), '站非矿格挖矿被拦');
    while ((pos.行 !== tgt.行 || pos.列 !== tgt.列) && moves < 200) {
      const dr = tgt.行 > pos.行 ? 1 : tgt.行 < pos.行 ? -1 : 0, dc = dr === 0 ? (tgt.列 > pos.列 ? 1 : -1) : 0;
      cl.send({ type: 'aperture_action', op: 'move', dr, dc }); pos = { 行: pos.行 + dr, 列: pos.列 + dc }; moves++;
      if (moves % 10 === 0) await sleep(60);
    }
    await sleep(400);
    cl.send({ type: 'aperture_action', op: 'mine' }); s = await cl.till(x => /采仙元矿脉/.test(x.player.logs.slice(-2).join('|')), 3000);
    chk(!!s, '走到矿脉格（' + moves + ' 步）并采到仙元 +1', cl.newErr());
    cl.send({ type: 'aperture_action', op: 'mine' }); await sleep(250);
    chk(/已采尽/.test(cl.newErr()), '同一格矿脉采尽后不可再挖（r10 一次性）');
    // ⑥b 仙元石（r10）：六转 1:1 凝结/吸收、双向同比例、校验拦截
    const xyB = (cl.snap() && cl.snap().player.xianyuan) || 0;
    chk(cl.snap().player.aperture.仙元石比 === 1 && cl.snap().player.aperture.仙元石 === 0 && Array.isArray(cl.snap().player.aperture.月产仙元) && cl.snap().player.aperture.账本 && cl.snap().player.aperture.账本.上月 != null, '仙窍快照带 月产仙元/仙元石/仙元石比(六转 1:1)/账本.上月');
    const _mR = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8').match(/function xyStoneRatioOf\(p\) \{[^\n]*\}/);
    const _fnR = _mR ? new Function('ASCEND_DOC', _mR[0] + '; return xyStoneRatioOf;')(JSON.parse(fs.readFileSync(path.join(__dirname, '..', '升仙.json'), 'utf8'))) : null;
    chk(!!_fnR && _fnR({ zhuan: 6 }) === 1 && _fnR({ zhuan: 7 }) === 2 && _fnR({ zhuan: 8 }) === 4 && _fnR({ zhuan: 9 }) === 8, '仙元石比例方向订正：1 颗本转仙元 → N 颗仙元石（六转 1 青提=1 石；七转 1 红枣=2 石，即 1 石=0.5 颗七转仙元；八转 1=4、九转 1=8）');
    cl.send({ type: 'aperture_action', op: 'condense', count: 2 });
    s = await cl.till(x => x.player.xianyuanStone === 2, 3000);
    chk(!!s && s.player.xianyuan === xyB - 2 && /仙元凝结/.test(cl.logs().slice(-2).join('|')), '凝结仙元石：消耗 2 颗青提仙元 → 仙元石 +2（六转 1 仙元 → 1 石）', cl.newErr());
    cl.send({ type: 'aperture_action', op: 'absorb', count: 1 });
    s = await cl.till(x => x.player.xianyuanStone === 1, 3000);
    chk(!!s && s.player.xianyuan === xyB - 1 && /吸收仙元石/.test(cl.logs().slice(-2).join('|')), '吸收仙元石：仙元石 -1 → 仙元 +1（六转 1 石 → 1 仙元）', cl.newErr());
    cl.send({ type: 'aperture_action', op: 'condense', count: 999 }); await sleep(250);
    chk(/仙元不足/.test(cl.newErr()), '凝结 999 颗 → 仙元不足被拦');
    cl.send({ type: 'aperture_action', op: 'absorb', count: 5 }); await sleep(250);
    chk(/仙元石不足/.test(cl.newErr()), '吸收 5 颗（只有 1 颗）→ 仙元石不足被拦');
    // ⑥c 月结（r10）：测试时钟 1 秒 = 1 游戏天，等跨过 30 天月界 → 账本 +1 次，增量在品级月产区间且 ≤5
    const _g = (AP.品级 || {})[s.player.aperture.品级] || {}; const _rg = _g.月产仙元 || [1, 2];
    const _acc0 = s.player.aperture.账本.累计, _xyA = s.player.xianyuan, _capA = s.player.xianyuanMax;
    s = await cl.till(x => x.player.aperture.账本.累计 > _acc0, 40000);
    const _d = s ? (s.player.aperture.账本.累计 - _acc0) : 0;
    chk(!!s && _d >= _rg[0] && _d <= _rg[1] && _d <= 5 && s.player.aperture.账本.上月 === _d && s.player.xianyuan === Math.min(_capA, _xyA + _d) && /仙窍月结/.test(cl.logs().slice(-3).join('|')), '仙元月结（' + s.player.aperture.品级 + '福地）：跨 30 游戏天 +' + _d + ' 仙元（区间 ' + _rg.join('~') + '，≤5，原著年产口径不按日发）', s ? cl.logs().slice(-2).join('|') : 'timeout');
    chk(s && s.player.aperture.下次结算天 >= 0 && s.player.aperture.下次结算天 <= 30, '下次月结倒计时字段存在（' + (s && s.player.aperture.下次结算天) + ' 日）');
    // ⑦ 荒兽狩猎 → 六转战斗
    cl.send({ type: 'aperture_action', op: 'hunt' });
    s = await cl.till(x => x.player.fight && x.player.fight.kind === 'huang', 4000);
    chk(!!s && s.player.fight.units.some(u => u.huang), '仙窍猎荒兽：战斗创建（' + (s && s.player.fight && s.player.fight.huang) + '）', cl.newErr());
    if (s && s.player.fight && s.player.fight.units) {
      const me = s.player.fight.units.find(u => u.me), foe = s.player.fight.units.find(u => !u.me);
      chk(me.max === E.levelStats(6, 0).hpMax || me.max >= E.levelStats(6, 0).hpMax, '六转战斗面板 HP 走六转数值（' + (me && me.max) + ' ≥ ' + E.levelStats(6, 0).hpMax + '）');
      chk(!!foe && foe.soul >= 1000000, '荒级魂兽/荒兽带 荒魂级 魂魄（' + (foe && foe.soul) + '）');
    }
  }
  console.log('\n== 结论：PASS ' + pass + ' / FAIL ' + fail + ' ==');
  try { srv.kill(); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); try { srv.kill(); } catch (x) {} process.exit(1); });