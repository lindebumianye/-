/* =============================================================================
 * 工程A 自测：仙元改年结 + 仙蛊核心系统（隔离副本 + 不同 PORT 实连）
 * 用法：node tools/_task_engineer_a_test.js
 * 纪律：正式 server/index.js 不加任何测试后门；只把补丁写进隔离副本，用独立 DB/PORT 启动真实服务端。
 * 覆盖：G-05 事件配方原子占额 / R1 名额释放铁律 / 饱食度饿死释放 / 仙元年结不顶破旧上限 / G-16 材料键不串档
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_engineer_a_20261219');
const PORT = 8791;
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function copyIf(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
function buildSandbox() {
  fs.rmSync(DEST, { recursive: true, force: true });
  for (const d of ['server', 'config', 'data']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) for (const n of fs.readdirSync(path.join(ROOT, dir))) {
    const s = path.join(ROOT, dir, n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n); if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'runtime', 'server'))) {
    const s = path.join(ROOT, 'runtime', 'server', n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const wAnchor = "for (const _t of ['gu_trade', 'tribulation_challenge', 'workshop_action', 'gu_event', 'gu_manage']) INTENTS.add(_t);";
  if (!src.includes(wAnchor)) throw new Error('白名单锚点缺失');
  src = src.replace(wAnchor, wAnchor + "\nfor (const _t of ['ea_setup','ea_call','ea_state']) INTENTS.add(_t);");
  const sAnchor = '  switch (type) {';
  if (!src.includes(sAnchor)) throw new Error('switch 锚点缺失');
  src = src.replace(sAnchor, sAnchor + `
    /* ==== TEST ONLY：仅隔离副本 ==== */
    case 'ea_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = Math.floor(Number(msg.day) || 0); WORLD.guLedger = {};
      p.ascended = true; p.zhuan = 6; p.xiao = 0; p.fight = null; p.guRefine = null;
      p.aperture = apertureInit(p, String(msg.grade || '小'));
      p.aperture.上次结算月 = Math.floor(WORLD.days / 30);
      const AK = (SIX().炼道大阵 || {}).建筑.键 || '炼道大阵';
      p.aperture.建筑 = [{ 键: AK, 行: 5, 列: 5, 高: 3, 宽: 3, 日: 0 }];
      p.inAperture = true; p.aperturePos = { 行: 6, 列: 6 }; p.aperture.位置 = { 行: 6, 列: 6 };
      p.bag = []; p.仙蛊实例 = {}; p.仙蛊序号 = 0; p.codexSeen = [];
      p.inventory = Object.assign({}, msg.inventory || {});
      p.xianyuan = Math.max(0, Number(msg.xianyuan) || 0);
      p.xianyuanStone = Math.max(0, Number(msg.xianyuanStone) || 0);
      p.stones = Math.max(0, Number(msg.stones) || 1000);
      savePlayer(p); push(p); client.send({ type: 'ea_ack', ok: true }); break;
    }
    case 'ea_call': {
      const p = playerOf(client.accountId); if (!p) break;
      let r = null;
      switch (String(msg.fn)) {
        case 'grantGu': grantGu(p, msg.name, '测试', msg.opts || undefined); break;
        case 'guiRunEvent': r = guiRunEvent(p, msg.id, client, msg.choice); break;
        case 'guiYearSettle': guiYearSettle(p, Math.floor(Number(msg.year) || 0)); break;
        case 'apertureDaily': WORLD.days = Math.floor(Number(msg.day) || WORLD.days); apertureDaily(p); break;
        case 'guiReleaseGu': r = guiReleaseGu(p, msg.name, msg.reason || '测试', msg.instId || undefined); break;
        case 'guiSatChange': r = guiSatChange(p, msg.instId, Number(msg.delta) || 0, msg.day != null ? Number(msg.day) : WORLD.days, '测试'); break;
        case 'guiStarveExec': r = guiStarveExec(p, msg.instId, WORLD.days, '测试饿死'); break;
        case 'guiTransferQuota': { const b = playerOf(msg.to); r = !!b && guiTransferQuota(p, b, msg.name, msg.instId); if (b) savePlayer(b); break; }
      }
      persistWorld(); savePlayer(p); push(p);
      client.send({ type: 'ea_ack', ok: true, result: r }); break;
    }
    case 'ea_state': {
      const p = playerOf(client.accountId); if (!p) break;
      const a = p.aperture || {};
      client.send({ type: 'ea_state', ledger: JSON.parse(JSON.stringify(WORLD.guLedger || {})),
        inst: JSON.parse(JSON.stringify(p.仙蛊实例 || {})), bag: (p.bag || []).slice(),
        sat: JSON.parse(JSON.stringify(a.仙蛊饱食度 || {})),
        warm: JSON.parse(JSON.stringify(a.仙蛊温养值 || {})),
        zero: JSON.parse(JSON.stringify(a.仙蛊零日 || {})),
        pend: JSON.parse(JSON.stringify(a.仙蛊待饿死 || {})),
        xianyuan: p.xianyuan, xianyuanStone: p.xianyuanStone, xianyuanMax: p.xianyuanMax,
        prompts: JSON.parse(JSON.stringify(p.仙蛊待确认 || [])), lastYear: a.上次年结,
        inventory: JSON.parse(JSON.stringify(p.inventory || {})) }); break;
    }`);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 300));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() { this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; }); }
  login(id) { this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id }); return this.wait('snapshot', 8000); }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 'ea-' + Date.now() + '-' + (++this.seq) }, o))); }
  async wait(type, ms = 8000, pred = null) { const t0 = Date.now();
    while (Date.now() - t0 < ms) { const i = this.buf.findIndex(m => m.type === type && (!pred || pred(m)));
      if (i >= 0) return this.buf.splice(i, 1)[0]; await sleep(30); }
    throw new Error('wait timeout: ' + type); }
  async intent(o, ack = 'ea_ack') { this.send(o); return await this.wait(ack); }
  close() { try { this.ws.close(); } catch (e) {} }
}
const findInst = (st, name, type) => Object.entries(st.inst).find(([id, it]) => it.名称 === name && (!type || it.类型 === type));

(async () => {
  console.log('=== 工程A 自测：仙元改年结 + 仙蛊核心（隔离服 PORT=' + PORT + '） ===');
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], { cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 'ea.db'), QM_TEST_SEC_PER_DAY: '3600' }), stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  child.stdout.on('data', d => serverLog += d.toString());
  child.stderr.on('data', d => serverLog += d.toString());
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); } }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + serverLog.slice(-2000));

    // G-05 EVENT_SHENYOU 四味酒 → 神游蛊（真，占额）
    const A = new C(); clients.push(A); await A.connect(); await A.login('eashen');
    await A.intent({ type: 'ea_setup', grade: '小', day: 0, inventory: { 杨梅酒: 1, 黄金蜜酒: 1, 苦贝酒: 1, 白粮液: 1 } });
    const ev1 = await A.intent({ type: 'ea_call', fn: 'guiRunEvent', id: 'EVENT_SHENYOU' });
    ok('G-05 EVENT_SHENYOU 触发成功', ev1.result && ev1.result.ok === true, JSON.stringify(ev1.result));
    let st = await A.intent({ type: 'ea_state' }, 'ea_state');
    const sy = findInst(st, '神游蛊', '真');
    ok('G-05 神游蛊=真蛊并占额', !!sy && !!st.ledger['神游蛊'] && st.ledger['神游蛊'].实例ID === sy[0], JSON.stringify(st.ledger['神游蛊'] || null));
    ok('G-05 四味酒各扣1', ['杨梅酒','黄金蜜酒','苦贝酒','白粮液'].every(n => (st.inventory[n] || 0) === 0));

    // G-05 EVENT_DINGXIANYOU：含凡级同名料不串档（G-16），原子释放神游+占额定仙游
    await A.intent({ type: 'ea_call', fn: 'eaNoop' }).catch(() => {});  // no-op, keep sequence simple
    // 补给三仙级催化料 + 凡级碧空玉竹（不应被消耗）
    A.send({ type: 'ea_call', fn: 'guiRunEvent', id: 'EVENT_DINGXIANYOU' });
    await sleep(80);  // 先触发一次缺料（应失败，不影响状态）
    const A2 = new C(); clients.push(A2); await A2.connect(); await A2.login('eadx');
    await A2.intent({ type: 'ea_setup', grade: '小', day: 0,
      inventory: { 杨梅酒: 1, 黄金蜜酒: 1, 苦贝酒: 1, 白粮液: 1,
        '荣耀之光': 1, '碧空玉竹（仙）': 1, '八角星屑': 1, '碧空玉竹': 5, '朝阳荣耀之光': 5, '八角星钻': 5 } });
    await A2.intent({ type: 'ea_call', fn: 'guiRunEvent', id: 'EVENT_SHENYOU' });
    const ev2 = await A2.intent({ type: 'ea_call', fn: 'guiRunEvent', id: 'EVENT_DINGXIANYOU' });
    ok('G-05 EVENT_DINGXIANYOU 触发成功', ev2.result && ev2.result.ok === true, JSON.stringify(ev2.result));
    let st2 = await A2.intent({ type: 'ea_state' }, 'ea_state');
    const dx = findInst(st2, '定仙游蛊', '真');
    ok('G-05 定仙游蛊=真蛊并占额', !!dx && !!st2.ledger['定仙游蛊'] && st2.ledger['定仙游蛊'].实例ID === dx[0], JSON.stringify(st2.ledger['定仙游蛊'] || null));
    ok('G-05/R1 神游蛊名额已释放、实例已销毁', !st2.ledger['神游蛊'] && !findInst(st2, '神游蛊'), JSON.stringify(st2.ledger['神游蛊'] || null));
    ok('G-16 三仙级催化料各扣1', ['荣耀之光','碧空玉竹（仙）','八角星屑'].every(n => (st2.inventory[n] || 0) === 0));
    ok('G-16 凡级同名料不串档（不扣）', (st2.inventory['碧空玉竹'] || 0) === 5 && (st2.inventory['朝阳荣耀之光'] || 0) === 5 && (st2.inventory['八角星钻'] || 0) === 5,
      JSON.stringify({ 碧空玉竹: st2.inventory['碧空玉竹'], 朝阳荣耀之光: st2.inventory['朝阳荣耀之光'], 八角星钻: st2.inventory['八角星钻'] }));

    // R1 名额释放铁律：主动放弃释放真蛊名额
    const B = new C(); clients.push(B); await B.connect(); await B.login('ear1');
    await B.intent({ type: 'ea_setup', grade: '小', day: 0 });
    await B.intent({ type: 'ea_call', fn: 'grantGu', name: '山盟蛊', opts: { 类型: '真' } });
    let sb = await B.intent({ type: 'ea_state' }, 'ea_state');
    ok('R1 前置：真山盟蛊占额', !!sb.ledger['山盟蛊'], JSON.stringify(sb.ledger['山盟蛊'] || null));
    const sm = findInst(sb, '山盟蛊', '真');
    await B.intent({ type: 'ea_call', fn: 'guiReleaseGu', name: '山盟蛊', reason: '主动放弃', instId: sm && sm[0] });
    sb = await B.intent({ type: 'ea_state' }, 'ea_state');
    ok('R1 主动放弃后名额释放、实例销毁', !sb.ledger['山盟蛊'] && !findInst(sb, '山盟蛊'));

    // 饱食度饿死释放：真蛊归零超宽限期 → 二次确认 → 销毁释放
    const D = new C(); clients.push(D); await D.connect(); await D.login('easat');
    await D.intent({ type: 'ea_setup', grade: '小', day: 0 });
    await D.intent({ type: 'ea_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    let sd = await D.intent({ type: 'ea_state' }, 'ea_state');
    const ti = findInst(sd, '铁壁蛊', '真');
    await D.intent({ type: 'ea_call', fn: 'guiSatChange', instId: ti && ti[0], delta: -100, day: 0 });
    // 触发一次年结/月结扫描到宽限期之后（真蛊宽限期 90 日）
    await D.intent({ type: 'ea_call', fn: 'apertureDaily', day: 150 });
    sd = await D.intent({ type: 'ea_state' }, 'ea_state');
    ok('饱食度：真蛊归零进沉睡待确认（未自动饿死）', !!sd.pend[ti[0]] && sd.sat[ti[0]] === 0 &&
      !!sd.ledger['铁壁蛊'], 'sat=' + sd.sat[ti[0]] + ' pend=' + !!sd.pend[ti[0]]);
    await D.intent({ type: 'ea_call', fn: 'guiStarveExec', instId: ti && ti[0] });
    sd = await D.intent({ type: 'ea_state' }, 'ea_state');
    ok('饱食度：真蛊饿死后名额释放、实例销毁', !sd.ledger['铁壁蛊'] && !findInst(sd, '铁壁蛊'));

    // G-07 喂食回归（真实 gu_feed / workshop_action 意图，非 test hook 直接改值）
    // 关键：仙蛊转数 6~9，必须用 仙材渠道.json.仙转数 判定；光阴河水仙转数6，杨梅酒凡级仙转数0。
    const GUI_CFG = JSON.parse(fs.readFileSync(path.join(ROOT, '配置_仙蛊炼制.json'), 'utf8').replace(/^\uFEFF/, ''));
    const GAIN6 = GUI_CFG.饱食度.喂食.按转数恢复['6'];           // 6转喂食恢复量（读表）
    const WR = GUI_CFG.饱食度.喂食.温养值补充比例;               // 温养补充比例（读表）
    const F = new C(); clients.push(F); await F.connect(); await F.login('eafeed');
    await F.intent({ type: 'ea_setup', grade: '小', day: 0,
      inventory: { 光阴河水: 3, 杨梅酒: 3, 象牙焰: 1 } });
    await F.intent({ type: 'ea_call', fn: 'grantGu', name: '铁壁蛊', opts: { 类型: '真' } });
    let sf0 = await F.intent({ type: 'ea_state' }, 'ea_state');
    const fi = findInst(sf0, '铁壁蛊', '真'); const fid = fi && fi[0];
    ok('G-07 前置：6转真蛊已发放、饱食度满值', !!fid && sf0.sat[fid] === 100, 'sat=' + (fid && sf0.sat[fid]));
    // 用 test hook 仅把饱食度打到 0 制造沉睡（喂食本身走真实意图）
    await F.intent({ type: 'ea_call', fn: 'guiSatChange', instId: fid, delta: -100, day: 0 });
    sf0 = await F.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-07 前置：归零进沉睡', sf0.sat[fid] === 0 && sf0.zero[fid] != null,
      'sat=' + sf0.sat[fid] + ' 零日起算=' + sf0.zero[fid]);

    // (a) 凡级低转材喂食应被拒（仙转数0 < 6），不改饱食度/不扣料
    F.send({ type: 'gu_feed', 实例ID: fid, mat: '杨梅酒' });
    let errF = await F.wait('error', 4000, m => /喂食须用/.test(m.msg || '')).catch(() => null);
    let sf1 = await F.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-07 凡级低转材喂食被拒（不再恒真拦截仙材）', !!errF && sf1.sat[fid] === 0 && (sf1.inventory['杨梅酒'] || 0) === 3,
      'err=' + (errF && errF.msg) + ' sat=' + sf1.sat[fid]);

    // (b) 真实 gu_feed 意图：仙转数6 光阴河水喂 6转蛊 → 恢复 GAIN6、扣1件、按比例补温养、退出沉睡
    F.send({ type: 'gu_feed', 实例ID: fid, mat: '光阴河水' });
    await sleep(150);
    let sf2 = await F.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-07 真实gu_feed恢复饱食度=按转数恢复读表', sf2.sat[fid] === GAIN6, 'sat=' + sf2.sat[fid] + ' 期望=' + GAIN6);
    ok('G-07 真实gu_feed扣仙材1件', (sf2.inventory['光阴河水'] || 0) === 2, '光阴河水=' + sf2.inventory['光阴河水']);
    ok('G-07 真实gu_feed按比例补温养值', sf2.warm[fid] === Math.round(GAIN6 * WR), 'warm=' + sf2.warm[fid] + ' 期望=' + Math.round(GAIN6 * WR));
    ok('G-07 喂食后退出沉睡（零日起算清除）', !sf2.zero[fid] && !sf2.pend[fid]);

    // (c) workshop_action action=wenyang 走同一 guiFeed 门槛：仙转数7 象牙焰喂 6转蛊也应成功
    F.send({ type: 'workshop_action', action: 'wenyang', 实例ID: fid, 材料: '象牙焰' });
    const wr = await F.wait('workshop_result', 4000, m => m.action === 'wenyang').catch(() => null);
    let sf3 = await F.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-07 workshop_action wenyang 同门槛也修到', !!wr && wr.ok === true && sf3.sat[fid] === GAIN6 * 2,
      'wr=' + JSON.stringify(wr) + ' sat=' + sf3.sat[fid]);

    // 仙元年结：小品级年产12/上限20（旧上限100），2年后溢出凝结仙元石
    const E = new C(); clients.push(E); await E.connect(); await E.login('eayear');
    await E.intent({ type: 'ea_setup', grade: '小', day: 0, xianyuan: 0, xianyuanStone: 0 });
    await E.intent({ type: 'ea_call', fn: 'apertureDaily', day: 360 });   // 第1年结
    let se = await E.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-11 年结读本表年产=12（小）', se.xianyuan === 12 && se.lastYear === 1, 'xianyuan=' + se.xianyuan + ' 已结年=' + se.lastYear);
    ok('G-11 上限读本表=20（非旧100）', se.xianyuanMax === 20, 'xianyuanMax=' + se.xianyuanMax);
    await E.intent({ type: 'ea_call', fn: 'apertureDaily', day: 720 });   // 第2年结：24→封顶20+凝结4石
    se = await E.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-11 超上限部分1:1凝结仙元石', se.xianyuan === 20 && se.xianyuanStone === 4,
      'xianyuan=' + se.xianyuan + ' stone=' + se.xianyuanStone);
    await E.intent({ type: 'ea_call', fn: 'apertureDaily', day: 720 });   // 同月重复不重复年结
    se = await E.intent({ type: 'ea_state' }, 'ea_state');
    ok('G-11 离线/重复补结幂等', se.xianyuan === 20 && se.xianyuanStone === 4 && se.lastYear === 2);

    // 动机登记 / 仙蛊不上架（静态）
    const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
    ok('G-10 INTENTS 登记 gu_trade/tribulation_challenge/workshop_action',
      /'gu_trade'/.test(src) && /'tribulation_challenge'/.test(src) && /'workshop_action'/.test(src));
    ok('G-10 bht_list 拒绝仙蛊挂牌', /guIsXian\(rawName\)/.test(src));
    ok('G-16 未给三仙级键建 MAT_ALIAS 映射', !/['"]碧空玉竹（仙）['"]\s*:/.test(fs.readFileSync(path.join(ROOT, '材料别名表.json'), 'utf8')));

    if (fail) console.log('服务端日志尾部：\n' + serverLog.slice(-2500));
  } catch (e) {
    fail++; console.error('FATAL: ' + (e && e.stack || e));
    console.log('服务端日志尾部：\n' + serverLog.slice(-3000));
  } finally {
    console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
    if (fail) process.exitCode = 1;
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
})();
