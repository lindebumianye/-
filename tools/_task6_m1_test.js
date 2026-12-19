/* =============================================================================
 * Task #6 M-1（天庭文案清理）第一层 QA
 * 用法：node tools/_task6_m1_test.js
 * 覆盖：两文件 grep 天庭=0；条数 86/565/24 未变；三气月结串/四段式荒兽串/仙元石说明正确；
 *       codex_query 隔离服实连下发文案无天庭且仙元石说明含凝结/宝黄天。
 * 测试钩子只注入隔离副本，正式 server/index.js 无后门。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_task6_m1_20261218');
const PORT = 8796;
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, '');
const RJ = f => JSON.parse(R(f));

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 0. 静态断言 ---------- */
function staticChecks() {
  for (const f of ['材料图鉴.json', '材料总表.json', '材料获取方式.json']) {
    const txt = R(f);
    ok(f + ' JSON.parse', (() => { try { JSON.parse(txt); return true; } catch (e) { return false; } })());
    ok(f + ' grep「天庭」=0', !txt.includes('天庭'), '出现 ' + (txt.match(/天庭/g) || []).length);
    ok('备份含 ' + f, fs.existsSync(path.join(ROOT, '_bak_task6_m1_20261218', f)));
  }

  const tj = RJ('材料图鉴.json'), zt = RJ('材料总表.json'), xc = RJ('仙材渠道.json'), way = RJ('材料获取方式.json');
  ok('图鉴仍 86 条', tj.材料.length === 86, String(tj.材料.length));
  ok('总表仍 565 条', Object.keys(zt.材料).length === 565, String(Object.keys(zt.材料).length));
  ok('渠道仍 24 条', xc.材料.length === 24, String(xc.材料.length));
  // 获取方式条数未变（与备份对比）
  const wayBak = JSON.parse(fs.readFileSync(path.join(ROOT, '_bak_task6_m1_20261218', '材料获取方式.json'), 'utf8').replace(/^\uFEFF/, ''));
  ok('材料获取方式条数未变', Object.keys(way.获取方式 || {}).length === Object.keys(wayBak.获取方式 || {}).length,
    Object.keys(way.获取方式 || {}).length + ' 条');

  // 三气：月结串
  for (const n of ['天气', '地气', '人气']) {
    const g = tj.材料.find(x => x.名称 === n), z = zt.材料[n];
    ok('三气月结串·图鉴 ' + n, g && g.仙级渠道 === '仙级渠道：仙窍月结；凡世商铺不售' && g.获取方式.endsWith('仙级渠道：仙窍月结；凡世商铺不售'),
      g && g.仙级渠道);
    ok('三气月结串·总表 ' + n, z && z.仙级渠道 === '仙级渠道：仙窍月结；凡世商铺不售' && z.获取文案.endsWith('仙级渠道：仙窍月结；凡世商铺不售'),
      z && z.仙级渠道);
  }
  // 渠道串口径（M-1 核心=所有仙材下发渠道无天庭）：
  //   18 条原有非三气仙材 = 荒兽四段式；3 条三气 = 月结串；3 条 #7 补料 = 各自简化串（本就无天庭）
  const CH4 = '仙级渠道：宝黄天拍卖／仙窍产出／福地特产／荒兽产出；凡世商铺不售';
  const SANQI = new Set(['天气','地气','人气']);
  const BULIAO = new Set(['孪生冰心','乌青墨石','霸铜']);
  const gx = tj.材料.filter(m => m.仙材), zx = Object.values(zt.材料).filter(m => m.仙材);
  // (a) 全部 24 条仙材渠道串无天庭
  ok('图鉴 24 条仙材渠道无天庭', gx.every(m => !/天庭/.test(m.仙级渠道 || '')), gx.length + ' 条');
  ok('总表 24 条仙材渠道无天庭', zx.every(m => !/天庭/.test(m.仙级渠道 || '')), zx.length + ' 条');
  // (b) 18 条原有非三气非补料仙材 = 荒兽四段式
  const g18 = gx.filter(m => !SANQI.has(m.名称) && !BULIAO.has(m.名称));
  const z18 = zx.filter(m => !SANQI.has(m.名称) && !BULIAO.has(m.名称));
  ok('图鉴 18 条原有仙材=荒兽四段式', g18.length === 18 && g18.every(m => m.仙级渠道 === CH4), '符合 ' + g18.filter(m=>m.仙级渠道===CH4).length + '/' + g18.length);
  ok('总表 18 条原有仙材=荒兽四段式', z18.length === 18 && z18.every(m => m.仙级渠道 === CH4), '符合 ' + z18.filter(m=>m.仙级渠道===CH4).length + '/' + z18.length);
  // 仙元石说明
  const NEW_DESC = '仙级货币，仙元凝结／猎荒兽产出／宝黄天交易获得，补充仙元；非炼蛊材料';
  ok('仙元石说明·图鉴', tj.材料.find(x => x.名称 === '仙元石').作用说明 === NEW_DESC);
  ok('仙元石说明·总表', zt.材料['仙元石'].说明 === NEW_DESC);
  // 三处仙材渠道串仍完整可读（前缀+主体+尾部）
  const sample = tj.材料.find(x => x.名称 === '枣焰');
  ok('渠道串完整可读（前缀+主体+尾部）',
    /^【仙\d转·仙材】/.test(sample.获取方式) && sample.获取方式.includes('宝黄天拍卖／仙窍产出／福地特产／荒兽产出') && sample.获取方式.endsWith('凡世商铺不售'),
    sample.获取方式);

  // 静态纪律
  const src = R('server/index.js');
  ok('正式 server 无 t6m1_ 后门', !src.includes("case 't6m1_"));
  ok('node --check server/index.js', cp.spawnSync(process.execPath, ['--check', path.join(ROOT, 'server', 'index.js')], { encoding: 'utf8' }).status === 0);
  const crypto = require('crypto');
  const CLIENTS = ['app/src/main/assets/client.html','server/client.html','styles/base/client.html','runtime/server/client.html','runtime/android/app/src/main/assets/client.html'];
  const hashes = CLIENTS.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex'));
  ok('五份 client 同源（文案改走服务端下发）', new Set(hashes).size === 1, hashes[0].slice(0, 16) + '…');
}

/* ---------- 1. 隔离副本 ---------- */
function copyIf(s, d) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
function buildSandbox() {
  fs.rmSync(DEST, { recursive: true, force: true });
  for (const dir of ['server', 'config', 'data', 'hotfix']) fs.mkdirSync(path.join(DEST, dir), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const n of fs.readdirSync(path.join(ROOT, 'config'))) {
    const s = path.join(ROOT, 'config', n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, 'config', n));
  }
  const rt = path.join(ROOT, 'runtime', 'server');
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n); if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  for (const n of fs.readdirSync(rt)) {
    const s = path.join(rt, n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  copyIf(path.join(ROOT, 'hotfix', 'manifest.json'), path.join(DEST, 'hotfix', 'manifest.json'));
}

/* ---------- 2. WS 客户端 ---------- */
class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  async login(id) { this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id }); return this.wait('snapshot', 8000); }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 'm1-' + Date.now() + '-' + (++this.seq) }, o))); }
  wait(type, ms = 8000) {
    const t0 = Date.now();
    return new Promise((resolve, reject) => {
      const tick = () => {
        const i = this.buf.findIndex(m => m.type === type);
        if (i >= 0) return resolve(this.buf.splice(i, 1)[0]);
        if (Date.now() - t0 >= ms) return reject(new Error('wait timeout: ' + type));
        setTimeout(tick, 25);
      };
      tick();
    });
  }
  close() { try { this.ws.close(); } catch (e) {} }
}

(async () => {
  console.log('=== Task #6 M-1 QA：天庭文案清理（隔离服 PORT=' + PORT + '） ===');
  staticChecks();
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], {
    cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 'm1.db'), QM_TEST_SEC_PER_DAY: '3600' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let slog = '';
  child.stdout.on('data', d => { slog += d.toString(); });
  child.stderr.on('data', d => { slog += d.toString(); });
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); } }
    ok('隔离服启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + slog.slice(-1500));

    const c = new C(); clients.push(c);
    await c.connect();
    await c.login('m1qa');
    // codex_query 材料：全量拉 86 条
    c.send({ type: 'codex_query', kind: '材料', cats: [], q: '' });
    const codex = await c.wait('codex', 12000);
    ok('codex_query 下发材料条数=86', codex.items && codex.items.length === 86, String(codex.items && codex.items.length));
    const hasTT = (codex.items || []).filter(it => JSON.stringify(it).includes('天庭'));
    ok('codex 实连下发文案无天庭', hasTT.length === 0, '含天庭 ' + hasTT.length + (hasTT.length ? ': ' + hasTT.slice(0,3).map(x => x.名称).join(',') : ''));

    // 枣焰：渠道串为荒兽产出版
    const zy = (codex.items || []).find(x => x.名称 === '枣焰');
    ok('枣焰下发渠道串=荒兽产出', zy && zy.仙级渠道.includes('荒兽产出') && !zy.仙级渠道.includes('天庭'), zy && zy.仙级渠道);
    // 三气：月结串
    for (const n of ['天气','地气','人气']) {
      const it = (codex.items || []).find(x => x.名称 === n);
      ok('三气下发月结串 ' + n, it && it.仙级渠道 === '仙级渠道：仙窍月结；凡世商铺不售', it && it.仙级渠道);
    }
    // 仙元石说明：含凝结/宝黄天，无天庭
    const xys = (codex.items || []).find(x => x.名称 === '仙元石');
    ok('仙元石下发说明含凝结/宝黄天且无天庭',
      xys && /凝结/.test(xys.作用说明 || '') && /宝黄天/.test(xys.作用说明 || '') && !/天庭/.test(xys.作用说明 || ''),
      xys && xys.作用说明);
  } finally {
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
  console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error('QA 异常：', e && e.stack || e); process.exit(2); });
