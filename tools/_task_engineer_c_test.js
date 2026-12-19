/* =============================================================================
 * 工程C 自测：六转玩法第一批（灾劫 / 建筑树 / 工坊 / 经营深化）——隔离副本 + 独立 PORT 实连
 * 用法：node tools/_task_engineer_c_test.js
 * 纪律：正式 server/index.js 不加任何测试后门；只把 ec_setup/ec_call/ec_state 注入隔离副本，
 *       服务端真实实现（guiTribCycle/guiTribDue/guiBuildPrep/guiSalvageDo/...）被完整保留并实连验证。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_engineer_c_' + process.pid);
const PORT = 8799;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  ' + detail : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  ' + detail : '')); }
}

function buildSandbox() {
  if (!fs.existsSync(DEST)) fs.mkdirSync(DEST, { recursive: true });
  for (const f of fs.readdirSync(ROOT)) {
    if (['.git', 'node_modules', 'tools'].includes(f)) continue;
    const src = path.join(ROOT, f), dst = path.join(DEST, f);
    try {
      const st = fs.statSync(src);
      if (st.isDirectory()) { if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true }); }
      else fs.copyFileSync(src, dst);
    } catch (e) {}
  }
  for (const d of ['server', 'config', 'hotfix']) {
    const sd = path.join(ROOT, d), dd = path.join(DEST, d);
    if (fs.existsSync(sd)) {
      if (!fs.existsSync(dd)) fs.mkdirSync(dd, { recursive: true });
      for (const f of fs.readdirSync(sd)) {
        try { if (fs.statSync(path.join(sd, f)).isFile()) fs.copyFileSync(path.join(sd, f), path.join(dd, f)); } catch (e) {}
      }
    }
  }
  // server/index.js 依赖 runtime/server 的 ws.js / store.js 等同伴文件（沿用 engineer_b 做法）
  const rs = path.join(ROOT, 'runtime', 'server');
  if (fs.existsSync(rs)) {
    if (!fs.existsSync(path.join(DEST, 'server'))) fs.mkdirSync(path.join(DEST, 'server'), { recursive: true });
    for (const n of fs.readdirSync(rs)) {
      if (n === 'index.js' || n === 'client.html') continue;
      const s = path.join(rs, n), t = path.join(DEST, 'server', n);
      try { if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) fs.copyFileSync(s, t); } catch (e) {}
    }
  }
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
  const regAnchor = "for (const _t of ['gu_trade', 'tribulation_challenge', 'workshop_action', 'gu_event', 'gu_manage']) INTENTS.add(_t);";
  if (src.indexOf(regAnchor) < 0) throw new Error('意图登记锚点缺失');
  src = src.replace(regAnchor, regAnchor + "\nfor (const _t of ['ec_setup','ec_call','ec_state']) INTENTS.add(_t);");

  const caseAnchor = "    case 'gu_refine': {   // 阶段3a：手动炼化一只未炼化蛊，一游戏日";
  if (src.indexOf(caseAnchor) < 0) throw new Error('switch 注入锚点缺失');
  src = src.replace(caseAnchor, `
    case 'ec_setup': {
      const p=playerOf(client.accountId); if(!p) break;
      WORLD.days=Math.floor(Number(msg.day)||0);
      p.ascended=true; p.zhuan=6; p.xiao=0; p.fight=null; p.waitingAction=false; p.guRefine=null; p.dead=false;
      p.aperture=apertureInit(p,String(msg.grade||'小'));
      p.aperture.起=Math.floor(Number(msg.起||0));
      p.aperture.上次结算月=Math.floor(WORLD.days/30);
      p.aperture.建筑=(msg.建筑||[]).map(x=>Object.assign({},x));
      p.aperture.劫=Object.assign({地灾:0,天劫:0},msg.劫||{});
      p.inAperture=msg.stand!==false;
      p.aperturePos=msg.stand===false?{行:0,列:0}:Object.assign({行:6,列:6},msg.pos||{});
      p.aperture.位置=Object.assign({},p.aperturePos);
      p.inventory=Object.assign({},msg.inventory||{});
      p.xianyuan=Math.max(0,Number(msg.xianyuan)||0);
      p.xianyuanStone=Math.max(0,Number(msg.xianyuanStone)||0);
      p.stones=Math.max(0,Number(msg.stones)||1000);
      p.xianyuanMax=xyCapOf(p);
      p.仙材账本={}; p.仙蛊实例={}; p.仙蛊序号=0; p.bag=(msg.bag||[]).slice(); p.refineJobs=[];
      p.仙蛊交易邀约={}; p.仙蛊交易发出={}; p.阵纹预备=null;
      savePlayer(p); push(p); client.send({type:'ec_ack',ok:true}); break;
    }
    case 'ec_call': {
      const p=playerOf(client.accountId); if(!p) break; let result=null;
      switch(String(msg.fn)){
        case 'setDay': WORLD.days=Math.floor(Number(msg.day)||0); break;
        case 'grant': xcGrant(p,String(msg.名||''),Math.max(1,Math.floor(Number(msg.数)||1))); break;
        case 'setXy': p.xianyuan=Math.max(0,Number(msg.v)||0); break;
        case 'setPos': p.aperturePos=Object.assign({},msg.pos||{行:6,列:6}); break;
        case 'setLedgerMonth': { const L=xcLedger(p); L.月=Math.floor(Number(msg.m)||0); L.月产=Object.assign({},msg.月产||{}); break; }
        case 'finishBattle': finishBattle(p,msg.win===true); break;
        case 'stewardHire': { const st=stewardStateOf(p); if(st){st.启用=true;st.结算月=Math.floor(WORLD.days/30);} break; }
        case 'apertureDaily': apertureDaily(p); break;
        case 'condenseOnce': { const n=Math.max(1,Math.floor(Number(msg.count)||1)); const ratio=xyStoneRatioOf(p); const bonus=guiCondenseTowerBonus(p); const grant=Math.floor(n*ratio*(1+bonus)); p.xianyuan=Math.max(0,(p.xianyuan||0)-n); p.xianyuanStone=(p.xianyuanStone||0)+grant; result={grant,bonus}; break; }
      }
      savePlayer(p); push(p); client.send({type:'ec_ack',ok:true,result}); break;
    }
    case 'ec_state': {
      const p=playerOf(client.accountId); if(!p) break; const a=p.aperture||{},st=a.管家||{};
      client.send({type:'ec_state',day:WORLD.days||0,zhuan:p.zhuan||6,
        xianyuan:p.xianyuan||0,xianyuanStone:p.xianyuanStone||0,stones:p.stones||0,xianyuanMax:p.xianyuanMax||0,
        inventory:JSON.parse(JSON.stringify(p.inventory||{})),bag:(p.bag||[]).slice(),
        inst:JSON.parse(JSON.stringify(p.仙蛊实例||{})),
        ap:{品级:a.品级,劫:JSON.parse(JSON.stringify(a.劫||{})),道痕:Number(a.道痕)||0,天地改良:Number(a.天地改良)||0,
          建筑:JSON.parse(JSON.stringify(a.建筑||[])),解锁顺序:(guiGet('六转玩法第一批.仙窍建筑树.解锁顺序',[])||[]).slice(),
          管家:{启用:!!st.启用,策略:JSON.parse(JSON.stringify(st.策略||{})),结算月:st.结算月==null?null:st.结算月}},
        fight:p.fight?{kind:p.fight.kind,trib:p.fight.trib||null}:null,
        账本:JSON.parse(JSON.stringify(p.仙材账本||{}))}); break;
    }
` + caseAnchor);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 300));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  login(id) { this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id }); return this.wait('snapshot', 8000); }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 'ec-' + Date.now() + '-' + (++this.seq) }, o))); }
  async wait(type, ms = 8000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = this.buf.findIndex(m => m.type === type);
      if (i >= 0) return this.buf.splice(i, 1)[0];
      await sleep(25);
    }
    throw new Error('wait timeout: ' + type);
  }
  async intent(o, ack = 'ec_ack') { this.buf.length = 0; this.send(o); return this.wait(ack); }
  async do(o, okType) {
    this.buf.length = 0; this.send(o); const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      const i = this.buf.findIndex(m => m.type === okType || m.type === 'error');
      if (i >= 0) return this.buf.splice(i, 1)[0];
      await sleep(25);
    }
    throw new Error('do timeout: ' + okType);
  }
  async quiet(o, ms = 250) { this.buf.length = 0; this.send(o); await sleep(ms); return this.buf.slice(); }
  close() { try { this.ws.close(); } catch (e) {} }
}

(async () => {
  console.log('=== 工程C 自测：六转玩法第一批（隔离服 PORT=' + PORT + '） ===');
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], { cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 'ec.db'), QM_TEST_SEC_PER_DAY: '3600' }), stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  child.stdout.on('data', d => serverLog += d.toString());
  child.stderr.on('data', d => serverLog += d.toString());
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); } }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + serverLog.slice(-2000));

    /* ============ 1. 灾劫周期挑战 ============ */
    const T = new C(); clients.push(T); await T.connect(); await T.login('ectrib');
    await T.intent({ type: 'ec_setup', grade: '小', day: 0, 起: 0, stand: false, inventory: { 光阴河水: 10 }, xianyuan: 20, xianyuanStone: 0, stones: 1000 });
    const eNotDue = await T.do({ type: 'tribulation_challenge' }, 'error');
    ok('灾劫未到劫期被拒（周期引用升仙.json）', /未到劫期/.test(eNotDue.msg || ''), eNotDue.msg);
    const panel0 = await T.intent({ type: 'tribulation_challenge', action: 'panel' }, 'tribulation_panel');
    ok('灾劫面板周期读升仙.json（地灾10年/天劫100年/3次天劫升七转）',
      !!panel0.周期 && panel0.周期.地灾年 === 10 && panel0.周期.天劫年 === 100 && panel0.周期.升转天劫 === 3,
      JSON.stringify(panel0.周期));
    await T.intent({ type: 'ec_call', fn: 'setDay', day: 3600 });
    const due = await T.do({ type: 'tribulation_challenge' }, 'tribulation_result');
    let st = await T.intent({ type: 'ec_state' }, 'ec_state');
    ok('灾劫到期触发渡劫战斗（复用 p.fight / finishBattle）',
      due.ok === true && !!st.fight && st.fight.kind === 'tribulation' && st.fight.trib.类型 === '地灾',
      'typ=' + (due.类型 || '') + ' fight=' + (st.fight && st.fight.kind));
    await T.intent({ type: 'ec_call', fn: 'finishBattle', win: true });
    st = await T.intent({ type: 'ec_state' }, 'ec_state');
    ok('渡劫胜利：道痕+1、天地改良生效、劫计数推进',
      st.ap.道痕 === 1 && st.ap.天地改良 >= 1 && st.ap.劫.地灾 === 1,
      JSON.stringify({ 道痕: st.ap.道痕, 改良: st.ap.天地改良, 劫: st.ap.劫 }));
    ok('渡劫胜利不毁档（不额外产仙元石、不清空仙蛊/账本）', st.xianyuanStone === 0 && st.stones >= 1000,
      '石=' + st.xianyuanStone + ' 元石=' + st.stones);
    // 失败：当月产出 10 件，读配置 20% → 扣 2 件，不毁档不降品级
    await T.intent({ type: 'ec_call', fn: 'setDay', day: 7200 });
    await T.intent({ type: 'ec_call', fn: 'grant', 名: '光阴河水', 数: 10 });
    st = await T.intent({ type: 'ec_state' }, 'ec_state');
    const beforeGrade = st.ap.品级, beforeStone = st.xianyuanStone, beforeMorai = st.stones;
    const due2 = await T.do({ type: 'tribulation_challenge' }, 'tribulation_result');
    st = await T.intent({ type: 'ec_state' }, 'ec_state');
    ok('第二次地灾到期再次可挑战（劫计数推进）', due2.ok === true && !!st.fight && st.fight.trib.序 === 2);
    await T.intent({ type: 'ec_call', fn: 'finishBattle', win: false });
    st = await T.intent({ type: 'ec_state' }, 'ec_state');
    ok('渡劫失败按配置比例扣当月产出（20%，本月产出10件→扣2件）', st.inventory['光阴河水'] === 18,
      '剩=' + st.inventory['光阴河水']);
    ok('渡劫失败不毁档/不降品级/不动仙元石与凡间元石',
      st.ap.品级 === beforeGrade && st.xianyuanStone === beforeStone && st.stones === beforeMorai && st.fight === null,
      '品级=' + st.ap.品级 + ' 石=' + st.xianyuanStone + ' 元石=' + st.stones);

    /* ============ 2. 仙窍建筑树 ============ */
    const B = new C(); clients.push(B); await B.connect(); await B.login('ecbuild');
    const invB = { 光阴河水: 5, 象牙焰: 2, 凤鸣火: 2 };
    await B.intent({ type: 'ec_setup', grade: '小', day: 0, stand: true, pos: { 行: 1, 列: 1 },
      inventory: Object.assign({}, invB), xianyuan: 100, stones: 1000, xianyuanStone: 0 });
    const ePre = await B.do({ type: 'aperture_action', op: 'build', 键: '管家院' }, 'error');
    ok('建筑树前置校验：未建灵田不能建管家院', /前置|须先建成/.test(ePre.msg || ''), ePre.msg);
    await B.quiet({ type: 'aperture_action', op: 'build', 键: '灵田' });
    st = await B.intent({ type: 'ec_state' }, 'ec_state');
    ok('灵田按仙窍.json 原耗仙元建成（无增量条目）', st.ap.建筑.some(b => b.键 === '灵田') && st.xianyuan === 99,
      'xy=' + st.xianyuan);
    await B.intent({ type: 'ec_call', fn: 'setPos', pos: { 行: 3, 列: 1 } });
    await B.quiet({ type: 'aperture_action', op: 'build', 键: '管家院' });
    st = await B.intent({ type: 'ec_state' }, 'ec_state');
    ok('建筑树扣料：管家院耗仙元3 + 6转仙材2件（读增量成本）',
      st.ap.建筑.some(b => b.键 === '管家院') && st.xianyuan === 96 && st.inventory['光阴河水'] === 3,
      'xy=' + st.xianyuan + ' 6转剩=' + st.inventory['光阴河水']);
    await B.intent({ type: 'ec_call', fn: 'setPos', pos: { 行: 5, 列: 1 } });
    await B.quiet({ type: 'aperture_action', op: 'build', 键: '炼道大阵' });
    await B.intent({ type: 'ec_call', fn: 'setPos', pos: { 行: 10, 列: 1 } });
    await B.quiet({ type: 'aperture_action', op: 'build', 键: '蛊屋' });
    await B.intent({ type: 'ec_call', fn: 'setPos', pos: { 行: 12, 列: 1 } });
    await B.quiet({ type: 'aperture_action', op: 'build', 键: '仙元精炼塔' });
    st = await B.intent({ type: 'ec_state' }, 'ec_state');
    ok('建筑树全链解锁（灵田→管家院→炼道大阵→蛊屋→仙元精炼塔）',
      ['灵田', '管家院', '炼道大阵', '蛊屋', '仙元精炼塔'].every(k => st.ap.建筑.some(b => b.键 === k)),
      st.ap.建筑.map(b => b.键).join('→'));
    ok('建筑树按转数分级扣料（6转5件、7转2件、8转2件，扣尽即从背包移除）',
      (st.inventory['光阴河水'] || 0) === 0 && (st.inventory['象牙焰'] || 0) === 0 && (st.inventory['凤鸣火'] || 0) === 0,
      JSON.stringify({ 六: st.inventory['光阴河水'] || 0, 七: st.inventory['象牙焰'] || 0, 八: st.inventory['凤鸣火'] || 0 }));
    const tower = await B.intent({ type: 'ec_call', fn: 'condenseOnce', count: 10 }, 'ec_ack');
    ok('仙元精炼塔凝结加成比例读表（+10%，10仙元→11石）',
      !!tower.result && Math.abs(tower.result.bonus - 0.1) < 1e-9 && tower.result.grant === 11,
      JSON.stringify(tower.result));

    /* ============ 3. 仿蛊工坊站位硬门槛 ============ */
    const W = new C(); clients.push(W); await W.connect(); await W.login('ecws');
    await W.intent({ type: 'ec_setup', grade: '小', day: 0, stand: false, inventory: { 光阴河水: 3 }, xianyuan: 10 });
    const eWs = await W.do({ type: 'workshop_action', action: 'panel' }, 'error');
    ok('工坊面板未站炼道大阵格被拒（硬门槛，与炼蛊/拆解共用）', /阵/.test(eWs.msg || ''), eWs.msg);
    const eChai = await W.do({ type: 'workshop_action', action: 'chaijie', 材料: '光阴河水' }, 'error');
    ok('工坊拆解同样受站位硬门槛约束', /阵/.test(eChai.msg || ''), eChai.msg);

    /* ============ 4. 经营深化 + 三套货币 ============ */
    const E = new C(); clients.push(E); await E.connect(); await E.login('ecsteward');
    await E.intent({ type: 'ec_setup', grade: '小', day: 30, stand: true, inventory: { 光阴河水: 6 }, xianyuan: 10, xianyuanStone: 0, stones: 1000 });
    await E.intent({ type: 'ec_call', fn: 'stewardHire' });
    st = await E.intent({ type: 'ec_state' }, 'ec_state');
    ok('经营深化默认阈值 0=关闭（不动库存）', st.ap.管家.策略.自动拆解阈值 === 0 && st.ap.管家.启用 === true,
      '阈值=' + st.ap.管家.策略.自动拆解阈值);
    await E.quiet({ type: 'steward_set', 策略: { 自动拆解阈值: 0 } });
    await E.intent({ type: 'ec_call', fn: 'apertureDaily' });   // month 2, 阈值 0
    st = await E.intent({ type: 'ec_state' }, 'ec_state');
    ok('阈值关闭时月结不自动拆解（库存不变）', (st.inventory['光阴河水'] || 0) === 6,
      '剩=' + st.inventory['光阴河水']);
    const xy0 = st.xianyuan;
    await E.quiet({ type: 'steward_set', 策略: { 自动拆解阈值: 4 } });
    await E.intent({ type: 'ec_call', fn: 'setDay', day: 60 });
    await E.intent({ type: 'ec_call', fn: 'apertureDaily' });   // month 3, 阈值 4
    st = await E.intent({ type: 'ec_state' }, 'ec_state');
    ok('阈值开启：月结自动拆解溢出部分（6件→4件，走 SINK5 产仙元）',
      (st.inventory['光阴河水'] || 0) === 4 && st.xianyuan === xy0 + 3 * 2,
      '剩=' + st.inventory['光阴河水'] + ' xy=' + st.xianyuan + '(前' + xy0 + ')');
    ok('自动拆解不产仙元石、月费仍走 p.stones（三套货币隔离）',
      st.xianyuanStone === 0 && st.stones === 1000 - 30,
      '石=' + st.xianyuanStone + ' 元石=' + st.stones);
    const before2 = st.xianyuan, inv2 = st.inventory['光阴河水'];
    await E.intent({ type: 'ec_call', fn: 'apertureDaily' });   // 同月重复月结
    st = await E.intent({ type: 'ec_state' }, 'ec_state');
    ok('经营深化月结幂等（同月重复月结不重复扣料/加仙元）',
      st.xianyuan === before2 && st.inventory['光阴河水'] === inv2,
      'xy=' + st.xianyuan + ' 料=' + st.inventory['光阴河水']);

    const M = new C(); clients.push(M); await M.connect(); await M.login('ecmoney');
    await M.intent({ type: 'ec_setup', grade: '小', day: 0, stand: true, pos: { 行: 6, 列: 6 },
      建筑: [{ 键: '炼道大阵', 行: 5, 列: 5, 高: 3, 宽: 3 }],
      inventory: { 光阴河水: 2 }, xianyuan: 20, xianyuanStone: 0, stones: 1000 });
    await M.quiet({ type: 'aperture_action', op: 'condense', count: 2 });
    st = await M.intent({ type: 'ec_state' }, 'ec_state');
    ok('凝结只动仙元池与仙元石（仙元 20→18、仙元石 0→2、凡间元石不动）',
      st.xianyuan === 18 && st.xianyuanStone === 2 && st.stones === 1000,
      'xy=' + st.xianyuan + ' 石=' + st.xianyuanStone + ' 元石=' + st.stones);
    const sRes = await M.do({ type: 'gu_manage', op: 'salvage', 材料: '光阴河水' }, 'gu_manage_result');
    st = await M.intent({ type: 'ec_state' }, 'ec_state');
    ok('拆解只产仙元，不产仙元石/凡间元石（三套货币隔离）',
      sRes.ok === true && st.xianyuan === 21 && st.xianyuanStone === 2 && st.stones === 1000,
      'xy=' + st.xianyuan + ' 石=' + st.xianyuanStone + ' 元石=' + st.stones);
    const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
    ok('源码静态纪律：灾劫/建筑/工坊/经营深化均无仙元石日常产出',
      !/guiTribLoss[\s\S]{0,600}xianyuanStone\s*\+=/.test(src) &&
      !/guiAutoSalvage[\s\S]{0,600}xianyuanStone\s*\+=/.test(src));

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
