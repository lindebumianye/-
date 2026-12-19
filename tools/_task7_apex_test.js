/* =============================================================================
 * Task #7（3 条新增七转仙材）第一层 QA
 * 用法：node tools/_task7_apex_test.js
 * 验收口径：A-17-目标态（全量仙材逐条可达 / 不可达=0 / 7转 / 仙材集合相等 / 凡铺 0）；
 *   条数期望一律读配置表权威字段（覆盖自检.材料数 / 仙转数分布 / 挂点数 / 统计.总数），扩容自动跟随。
 * 测试钩子只注入隔离副本，正式 server/index.js 无后门（脚本内断言）。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, '_test_task7_apex_20261218');
const PORT = 8797;
const R = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

let pass = 0, fail = 0;
/* 期望值从配置表权威字段读取，避免 21→24→27 等扩容造成陈旧断言误报 */
let expectXc = Number((R('仙材渠道.json').覆盖自检 || {}).材料数) || 0,
    expectHookCount = 0, expectCodex = 0, expectDist = {};
/* 解析 "null×5 / 6×11 / 7×4 / 8×4 / 9×3（共27）" → {null:5,6:11,7:4,8:4,9:3} */
function parseDist(s) {
  const out = {};
  for (const m of String(s || '').matchAll(/(null|\d+)\s*×\s*(\d+)/g)) out[m[1]] = Number(m[2]);
  return out;
}
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const CLIENTS = [
  'app/src/main/assets/client.html', 'server/client.html', 'styles/base/client.html',
  'runtime/server/client.html', 'runtime/android/app/src/main/assets/client.html'
];

/* ---------- 0. 静态纪律 + 数据断言（条数读配置权威字段） ---------- */
function staticChecks() {
  // 文件可解析
  let xc, zt, tj;
  for (const [f, key] of [['仙材渠道.json', 'xc'], ['材料总表.json', 'zt'], ['材料图鉴.json', 'tj']]) {
    let d = null, err = '';
    try { d = R(f); } catch (e) { err = e.message; }
    ok(f + ' JSON.parse', !!d, err);
    if (key === 'xc') xc = d; else if (key === 'zt') zt = d; else tj = d;
  }
  if (!xc || !zt || !tj) throw new Error('数据文件解析失败，终止');

  // 备份存在
  ok('备份目录 _bak_task7_apex_20261218 存在', fs.existsSync(path.join(ROOT, '_bak_task7_apex_20261218')));
  for (const f of ['仙材渠道.json', '材料总表.json', '材料图鉴.json'])
    ok('备份含 ' + f, fs.existsSync(path.join(ROOT, '_bak_task7_apex_20261218', f)));

  // 三条材料（Task #7 新增，语义断言保留）
  const NEW = ['孪生冰心', '乌青墨石', '霸铜'];
  // 条数期望读权威字段，扩容（21→24→27）后自动跟随
  expectXc = Number((xc.覆盖自检 || {}).材料数);
  expectHookCount = (xc.材料 || []).reduce((s, m) => s + (m.挂点 || []).length, 0);
  expectDist = parseDist((xc.覆盖自检 || {}).仙转数分布);
  ok('仙材渠道 材料[]=覆盖自检.材料数', xc.材料.length === expectXc, '实际 ' + xc.材料.length + ' / 权威 ' + expectXc);
  // 材料名集合一致性语义保留，只去掉写死的数字
  const xcNames = new Set(xc.材料.map(m => m.材料名));
  const ztXian = new Set(Object.keys(zt.材料).filter(n => zt.材料[n].仙材 === true));
  const onlyXc = [...xcNames].filter(n => !ztXian.has(n));
  const onlyZt = [...ztXian].filter(n => !xcNames.has(n));
  ok(expectXc + ' 条材料名与总表仙材集合相等',
    xcNames.size === expectXc && ztXian.size === expectXc && onlyXc.length === 0 && onlyZt.length === 0,
    '渠道 ' + xcNames.size + ' / 总表仙材 ' + ztXian.size + ' / 权威 ' + expectXc + ' / 差集 ' + (onlyXc.length + onlyZt.length));
  // 分布声明为权威：实际分档数与之不符即 FAIL
  const dist = {};
  for (const m of xc.材料) { const k = m.仙转数 == null ? 'null' : String(m.仙转数); dist[k] = (dist[k] || 0) + 1; }
  const distKeys = new Set([...Object.keys(dist), ...Object.keys(expectDist)]);
  const distOK = Object.keys(expectDist).length > 0 && [...distKeys].every(k => dist[k] === expectDist[k]);
  ok('仙转数分布与覆盖自检声明一致', distOK, '实际 ' + JSON.stringify(dist) + ' / 配置 ' + JSON.stringify(expectDist));
  ok('覆盖自检.材料数=实际条数', xc.覆盖自检.材料数 === xc.材料.length, String(xc.覆盖自检.材料数));
  ok('覆盖自检.仙转数分布条数与材料数一致', String(xc.覆盖自检.仙转数分布).includes('共' + expectXc), xc.覆盖自检.仙转数分布);
  ok('机器可读挂点数=实际挂点总数', xc.覆盖自检.机器可读挂点数 === expectHookCount,
    '配置 ' + xc.覆盖自检.机器可读挂点数 + ' / 实际 ' + expectHookCount);
  ok('7 转仙材数=' + expectDist['7'], dist['7'] === expectDist['7'], String(dist['7']));
  // 三条新增各有可执行非天庭挂点；全量不可达=0
  // 非天庭挂点即视为有可执行渠道（凝结为基础运行时、宝黄天按档、月结按品级概率，均为配置定义的可执行类型）
  const reach = m => (m.挂点 || []).some(h => h.T !== '天庭');
  const unreachable = xc.材料.filter(m => !reach(m)).map(m => m.材料名);
  ok(expectXc + ' 条不可达=0', unreachable.length === 0, '不可达 ' + unreachable.length + (unreachable.length ? ': ' + unreachable.join(',') : ''));
  const expectHooks = { 孪生冰心: ['矿脉', '宝黄天'], 乌青墨石: ['矿脉', '月结'], 霸铜: ['猎荒兽', '宝黄天'] };
  for (const n of NEW) {
    const m = xc.材料.find(x => x.材料名 === n);
    const hooks = m ? (m.挂点 || []).map(h => h.T) : [];
    const exp = expectHooks[n];
    const hookOK = !!m && m.仙转数 === 7 && exp.every(t => hooks.includes(t)) && !hooks.includes('天庭') && m.落点 === '背包材料';
    ok('三条新仙材挂点 ' + n, hookOK, m ? ('仙转数' + m.仙转数 + ' 挂点[' + hooks.join(',') + '] 落点' + m.落点) : '缺失');
  }
  // 总表统计：条目数须与统计.总数一致；仙级渠道数须与渠道表权威条数一致
  ok('材料总表 条目数=统计.总数(' + zt.统计.总数 + ')', Object.keys(zt.材料).length === zt.统计.总数,
    '实际 ' + Object.keys(zt.材料).length + ' / 统计 ' + zt.统计.总数);
  ok('材料总表 仙级渠道=覆盖自检.材料数', zt.统计.来源状态['仙级渠道'] === expectXc,
    String(zt.统计.来源状态['仙级渠道']) + ' / 权威 ' + expectXc);
  for (const n of NEW) {
    const m = zt.材料[n];
    ok('总表条目 ' + n, !!m && m.仙材 === true && m.仙转数 === 7 && m.品相 === '精' && m.转数 === 4 && m.商铺.常驻 === false,
      m ? ('仙材' + m.仙材 + ' 仙转' + m.仙转数 + ' 品相' + m.品相 + ' 转数' + m.转数 + ' 常驻' + m.商铺.常驻) : '缺失');
    ok('总表 ' + n + ' 获取文案不含天庭', !!m && !/天庭/.test(m.获取文案 + m.仙级渠道));
    ok('总表 ' + n + ' 禁写商铺', !!m && !/商铺/.test(m.获取文案.replace(/凡世商铺不售/g, '')));
  }
  // 图鉴：条数读 meta.标称总数（当前表无「元信息」字段）
  expectCodex = Number((tj.meta || {}).标称总数);
  ok('材料图鉴 条数=meta.标称总数(' + expectCodex + ')',
    tj.材料.length === expectCodex && tj.meta.实际列出行数 === expectCodex,
    '数组 ' + tj.材料.length + ' / 实际行数 ' + tj.meta.实际列出行数 + ' / 标称 ' + expectCodex);
  const jz7 = tj.材料.filter(m => m.仙材 && m.仙转数 === 7).length;
  ok('图鉴 7 转展示=' + expectDist['7'], jz7 === expectDist['7'], String(jz7));
  for (const n of NEW) {
    const m = tj.材料.find(x => x.名称 === n);
    ok('图鉴条目 ' + n, !!m && m.仙材 === true && m.仙转数 === 7 && m.玩法转数 === 4 && m.品相 === '精',
      m ? ('仙转' + m.仙转数 + ' 玩法' + m.玩法转数 + ' 品相' + m.品相) : '缺失');
    ok('图鉴 ' + n + ' 文案不含天庭', !!m && !/天庭/.test(m.获取方式 + m.仙级渠道));
  }
  // 凡世商铺命中仙材=0（静态：总表仙材条目的商铺.买价须=0）
  const xianInShop = [...ztXian].filter(n => Number(zt.材料[n].商铺 && zt.材料[n].商铺.买价) > 0);
  ok('凡世商铺命中仙材=0（买价>0 的仙材数）', xianInShop.length === 0, '命中 ' + xianInShop.length + (xianInShop.length ? ': ' + xianInShop.join(',') : ''));

  // 服务端：无硬编码名单 + 商铺过滤仍在
  const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', path.join(ROOT, 'server', 'index.js')], { encoding: 'utf8' });
  ok('server/index.js node --check', chk.status === 0, (chk.stderr || '').slice(0, 160));
  ok('正式 server 无 t7_ 测试后门', !src.includes("case 't7_setup'") && !src.includes("case 't7_probe'"));
  ok('凡世商铺剔除仙材仍在', /m\.仙材 \|\| m\.已剔除 \|\| m\.不参与图鉴/.test(src));
  ok('服务端表驱动 XC_MATS 遍历', /for \(const m of XC_MATS\(\)\)/.test(src));

  // 五份 client 同源（本任务预期不改 client）
  const crypto = require('crypto');
  const hashes = CLIENTS.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex'));
  ok('五份 client 同源（Task #7 不改 client）', new Set(hashes).size === 1, hashes[0].slice(0, 16) + '…');
  return hashes[0];
}

/* ---------- 1. 隔离副本 + 测试钩子 ---------- */
function copyIf(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
function buildSandbox() {
  fs.rmSync(DEST, { recursive: true, force: true });
  for (const d of ['server', 'config', 'data', 'hotfix']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    const s = path.join(ROOT, n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n) && n !== 'package.json') copyIf(s, path.join(DEST, n));
  }
  for (const dir of ['config']) for (const n of fs.readdirSync(path.join(ROOT, dir))) {
    const s = path.join(ROOT, dir, n); if (fs.statSync(s).isFile()) copyIf(s, path.join(DEST, dir, n));
  }
  const runtimeDir = path.join(ROOT, 'runtime', 'server');
  for (const n of fs.readdirSync(path.join(ROOT, 'server'))) {
    const s = path.join(ROOT, 'server', n);
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  for (const n of fs.readdirSync(runtimeDir)) {
    const s = path.join(runtimeDir, n);
    if (n === 'index.js' || n === 'client.html') continue;
    if (fs.statSync(s).isFile() && /\.(js|json)$/.test(n)) copyIf(s, path.join(DEST, 'server', n));
  }
  copyIf(path.join(ROOT, 'hotfix', 'manifest.json'), path.join(DEST, 'hotfix', 'manifest.json'));
  const f = path.join(DEST, 'server', 'index.js');
  let src = fs.readFileSync(f, 'utf8');
  const wl = "for (const _t of ['steward_hire', 'steward_set', 'steward_fire']) INTENTS.add(_t);";
  if (!src.includes(wl)) throw new Error('白名单锚点缺失');
  src = src.replace(wl, wl + "\nfor (const _t of ['t7_setup','t7_probe']) INTENTS.add(_t);");
  const sw = '  switch (type) {';
  if (!src.includes(sw)) throw new Error('switch 锚点缺失');
  src = src.replace(sw, sw + `
    /* ==== TEST ONLY：仅隔离副本 ==== */
    case 't7_setup': {
      const p = playerOf(client.accountId); if (!p) break;
      WORLD.days = 0;
      p.ascended = true; p.zhuan = 6;
      apertureInit(p, '小');
      p.inAperture = true; p.aperturePos = Object.assign({}, p.aperture.位置);
      p.仙材账本 = {};
      savePlayer(p); push(p); client.send({ type: 't7_ack', ok: true }); break;
    }
    case 't7_probe': {
      const p = playerOf(client.accountId); if (!p) break;
      const names = ['孪生冰心','乌青墨石','霸铜'];
      const mats = names.map(n => {
        const m = XC_MATS().find(x => x.材料名 === n);
        return { 名: n, 存在: !!m, 仙转数: m && m.仙转数,
          挂点: m ? (m.挂点 || []).map(h => h.T) : [],
          宝黄天档: (bhtTierOf(n) || {}).tier || null };
      });
      const ranges = bhtView(p).价格区间;
      // 确定性哈希探测：循环 salt，命中即停（每次重置日计避免上限截断）
      const hit = {};
      for (const [type, n] of [['矿脉','孪生冰心'],['矿脉','乌青墨石'],['猎荒兽','霸铜']]) {
        let gotIt = false;
        for (let s = 0; s < 1200 && !gotIt; s++) {
          if (p.仙材账本 && p.仙材账本.日计) p.仙材账本.日计 = {};
          const got = xcRollHook(p, type, 700000 + s);
          if (got.indexOf(n) >= 0) gotIt = true;
        }
        hit[n] = gotIt;
      }
      client.send({ type: 't7_probe', 材料数: XC_MATS().length, mats,
        价格区间键: Object.keys(ranges), 命中: hit }); break;
    }`);
  fs.writeFileSync(f, src, 'utf8');
  const chk = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok('隔离副本 index.js 语法', chk.status === 0, (chk.stderr || '').slice(0, 240));
  if (chk.status !== 0) throw new Error(chk.stderr || '语法错误');
}

/* ---------- 2. WS 客户端 ---------- */
class C {
  constructor() { this.buf = []; this.seq = 0; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + PORT);
    this.ws.onmessage = e => { try { this.buf.push(JSON.parse(e.data)); } catch (x) {} };
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  async login(id) {
    this.send({ type: 'hello', account_id: id, password: 'test1234', code: 'QINGMAO-2026', nick: id });
    return this.wait('snapshot', 8000);
  }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: 't7-' + Date.now() + '-' + (++this.seq) }, o))); }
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
  console.log('=== Task #7 QA：3 条新增七转仙材（隔离服 PORT=' + PORT + '，目标态 ' + expectXc + ' 条） ===');
  const sha = staticChecks();
  buildSandbox();
  const child = cp.spawn(process.execPath, ['server/index.js'], {
    cwd: DEST,
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1',
      DB: path.join(DEST, 'data', 't7.db'), QM_TEST_SEC_PER_DAY: '3600' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let slog = '';
  child.stdout.on('data', d => { slog += d.toString(); });
  child.stderr.on('data', d => { slog += d.toString(); });
  const clients = [];
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      try { const c = new C(); await c.connect(); c.close(); up = true; } catch (e) { await sleep(150); }
    }
    ok('隔离服在独立 PORT 启动', up, 'PORT=' + PORT);
    if (!up) throw new Error('server not up\n' + slog.slice(-2000));
    ok('服务端载入日志 仙材渠道 ' + expectXc + ' 条 / 挂点 ' + expectHookCount,
      slog.includes('仙材渠道载入：' + expectXc + ' 条 / 挂点 ' + expectHookCount + ' 个'),
      (slog.match(/仙材渠道载入：[^\n]*/) || ['未捕获'])[0]);

    const c = new C(); clients.push(c);
    await c.connect();
    await c.login('t7qa');
    c.send({ type: 't7_setup' });
    await c.wait('t7_ack', 8000);
    c.send({ type: 't7_probe' });
    const pr = await c.wait('t7_probe', 20000);

    ok('A-17 服务端运行时 XC_MATS=' + expectXc, pr.材料数 === expectXc, String(pr.材料数));
    for (const m of pr.mats) {
      ok('服务端识别新仙材 ' + m.名, m.存在 && m.仙转数 === 7, '仙转' + m.仙转数 + ' 挂点[' + m.挂点.join(',') + ']');
    }
    const b = pr.mats.find(x => x.名 === '孪生冰心'), t = pr.mats.find(x => x.名 === '霸铜'), w = pr.mats.find(x => x.名 === '乌青墨石');
    ok('孪生冰心/霸铜 宝黄天档7', b.宝黄天档 === '7' && t.宝黄天档 === '7', '冰心档' + b.宝黄天档 + ' / 霸铜档' + t.宝黄天档);
    ok('乌青墨石 无宝黄天挂点（矿脉+月结）', w.宝黄天档 === null && w.挂点.indexOf('月结') >= 0, '档' + w.宝黄天档 + ' 挂点[' + w.挂点.join(',') + ']');
    ok('价格区间含孪生冰心+霸铜', pr.价格区间键.includes('孪生冰心') && pr.价格区间键.includes('霸铜'),
      '区间材料数 ' + pr.价格区间键.length);
    for (const n of ['孪生冰心', '乌青墨石', '霸铜'])
      ok('表驱动挂点可产出 ' + n, pr.命中[n] === true, String(pr.命中[n]));

    console.log('\n五份 client sha256（本任务未改 client）: ' + sha);
  } finally {
    for (const c of clients) c.close();
    try { child.kill('SIGTERM'); } catch (e) {}
  }
  console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error('QA 异常：', e && e.stack || e); process.exit(2); });
