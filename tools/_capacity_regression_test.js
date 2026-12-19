/* =============================================================================
 * 容量优化回归断言（engineering-lead / Task #6）
 * 用法：node tools/_capacity_regression_test.js
 * 覆盖压测报告 §三② / §四 的两行优化：
 *   1) GRACE_IDLE_MS 默认 30s（原 120s），且仍受 QM_GRACE_IDLE_MS 覆盖、下限 5s；
 *   2) worldTick 只取 id 列表，allPlayerIds() 走 SELECT account_id，不反序列化 snapshot；
 *   3) 需要 snapshot 的调用点（自创蛊注入 / 胜场榜）仍保留 store.allPlayers()，语义未被破坏。
 * 纯静态 + 轻量 SQLite 验证，不启动服务端、不占用端口、不碰线上环境变量。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IDX = path.join(ROOT, 'server', 'index.js');
const src = fs.readFileSync(IDX, 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}

console.log('=== 容量优化回归（静态 + SQLite 等价性） ===');
const graceLine = src.split('\n').find(l => l.includes('const GRACE_IDLE_MS ='));
ok('GRACE_IDLE_MS 默认 30s', !!graceLine && /\|\|\s*30\s*\*\s*1000/.test(graceLine), (graceLine || '').trim());
ok('GRACE_IDLE_MS 仍可被 QM_GRACE_IDLE_MS 覆盖', !!graceLine && graceLine.includes('QM_GRACE_IDLE_MS'));
ok('GRACE_IDLE_MS 仍有 5s 下限', !!graceLine && /Math\.max\(5000/.test(graceLine));

const tickLine = src.split('\n').find(l => l.includes('const ids = new Set([...online.keys()'));
ok('worldTick 用 allPlayerIds() 而非 store.allPlayers()',
  !!tickLine && tickLine.includes('allPlayerIds()') && !tickLine.includes('store.allPlayers()'),
  (tickLine || '').trim());

const fnMatch = src.match(/function allPlayerIds\(\)\s*\{[\s\S]*?\n\}/);
ok('allPlayerIds() 函数存在', !!fnMatch);
if (!fnMatch) { console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + (fail + 1) + ' ==='); process.exit(1); }
const fnSrc = fnMatch[0];
ok('allPlayerIds() 使用只查 id 的 SQL', /SELECT account_id FROM players/.test(fnSrc) && !/SELECT account_id,snapshot/.test(fnSrc));
ok('allPlayerIds() 不解析 JSON', !/JSON\.parse/.test(fnSrc));

const allPlayersLoops = (src.match(/for \(const r of store\.allPlayers\(\)\)/g) || []).length;
ok('store.allPlayers() 仍保留 2 处 snapshot 调用点', allPlayersLoops === 2, 'loops=' + allPlayersLoops);
ok('自创蛊注入与胜场榜仍读全量存档',
  /for \(const r of store\.allPlayers\(\)\)[\s\S]{0,120}playerOf\(r\.account_id\)/.test(src) &&
  /for \(const r of store\.allPlayers\(\)\)[\s\S]{0,120}r\.ch1/.test(src));

// ---- 轻量 SQLite 等价性：同一份库，allPlayerIds() 与 allPlayers().map(id) 结果一致 ----
const storePath = fs.existsSync(path.join(ROOT, 'server', 'store.js'))
  ? path.join(ROOT, 'server', 'store.js')
  : path.join(ROOT, 'runtime', 'server', 'store.js');
const store = require(storePath).open(path.join(os.tmpdir(), 'qm-capacity-' + process.pid + '.db'));
const allPlayerIds = new Function('store', fnSrc + '\nreturn allPlayerIds;')(store);

const ids = ['capA', 'capB', 'capC'];
for (const id of ids) store.savePlayer(id, { nick: id, ch1: { win: 1, spar: 0 }, pad: 'x'.repeat(4096) });
let got = [];
try {
  const origPrepare = store.db.prepare.bind(store.db);
  const sqls = [];
  store.db.prepare = sql => { sqls.push(String(sql)); return origPrepare(sql); };
  got = allPlayerIds().slice();
  ok('allPlayerIds() 只发一条 SQL', sqls.length === 1, 'SQL=' + JSON.stringify(sqls));
  ok('该 SQL 不含 snapshot', sqls.length === 1 && !/snapshot/i.test(sqls[0]));
} catch (e) { ok('allPlayerIds() 可执行', false, e.message); }
const expected = store.allPlayers().map(r => r.account_id).sort();
ok('allPlayerIds() 与 allPlayers().map(id) 等价',
  JSON.stringify(got.slice().sort()) === JSON.stringify(expected),
  'got=' + JSON.stringify(got.slice().sort()) + ' expected=' + JSON.stringify(expected));
ok('allPlayers() 仍返回 snap（未破坏其他调用）',
  store.allPlayers().every(r => r.snap && r.snap.nick));
store.close();
for (const f of [path.join(os.tmpdir(), 'qm-capacity-' + process.pid + '.db'),
                 path.join(os.tmpdir(), 'qm-capacity-' + process.pid + '.db-wal'),
                 path.join(os.tmpdir(), 'qm-capacity-' + process.pid + '.db-shm')]) {
  try { fs.unlinkSync(f); } catch (e) {}
}

console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
if (fail) process.exitCode = 1;
