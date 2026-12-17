/* 2026-12-16 本轮修正：
 *  ① 历练点「月兰花海（月兰坡）」→ 游戏内真实地名「月兰花海」全链路更名
 *  ② 野猪 / 野猪王 补转数分级（一转·普通 / 一转·首领），并补 竹林 点位
 * 只动本轮涉及文件；线上副本从 _定版备份_v0.5.58_20261216 取（= 线上现网版），基于它定点替换。
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = 'E:/安卓工程';
const STAGE = path.join(ROOT, '_本轮修正_20261216');
const BAK = path.join(STAGE, '前');
const OUT = path.join(STAGE, '推');
fs.mkdirSync(BAK, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const OLD = '月兰花海（月兰坡）', NEW = '月兰花海';
const md5 = s => crypto.createHash('md5').update(s).digest('hex');
const cnt = (s, k) => s.split(k).length - 1;

function repl(rel, extra, opts) {
  const p = path.join(ROOT, rel);
  const b = path.join(BAK, rel.replace(/[\\/]/g, '__'));
  if (!fs.existsSync(b)) fs.copyFileSync(p, b);       // 改前备份（只备一次）
  let s = fs.readFileSync(p, 'utf8');
  const before = cnt(s, OLD);
  s = s.split(OLD).join(NEW);
  if (extra) s = extra(s);
  fs.writeFileSync(p, s, 'utf8');
  let stamp = '';
  if (/\.json$/i.test(rel)) { try { JSON.parse(s.replace(/^\uFEFF/, '')); stamp = 'JSON✓'; } catch (e) { stamp = 'JSON✗ ' + e.message; } }
  console.log('[本地]', rel.padEnd(34), '替换', String(before).padStart(2), '处 | 残留月兰坡', cnt(s, '月兰坡'), '|', stamp, '| md5', md5(s).slice(0, 10));
  return s;
}

/* ---------- ① 本地现用数据（与线上 v0.5.58 逐字节一致，已核 md5） ---------- */
repl('历练点怪物表.json', s => s
  .replace('山腰向阳的月兰坡', '山腰向阳的月兰花海')
  .replace('【原著】月兰坡为月光蛊食料产地', '【原著】月兰坡（即月兰花海）为月光蛊食料产地')
  .replace('"依据": "精确（去括号别名）"', '"依据": "精确"'));
repl('怪物战斗表现.json');
repl('app/src/main/assets/怪物战斗表现.json');
repl('材料总表.json');
repl('材料获取方式.json');
repl('材料名录.json');
repl('server/自创蛊_运行时.json');
repl('悬赏任务池·第二辑.json');
repl('2r数据.json');
repl('掉落表.json');
repl('engine.js');
repl('server/client.html');

/* ---------- ② 野怪分级：改名 + 补 竹林 / 野猪 / 野猪王 ---------- */
function patchGrade(G, tag) {
  const P = G.点位, M = G.怪物;
  if (P[OLD]) { P[NEW] = Object.assign({}, P[OLD], { 名称: NEW }); delete P[OLD]; }
  for (const m of Object.values(M)) {
    if (m.点位 === OLD) m.点位 = NEW;
    if (Array.isArray(m.多点位)) m.多点位 = m.多点位.map(x => x === OLD ? NEW : x);
  }
  if (!P['竹林']) P['竹林'] = { 名称: '竹林', 转数: 1, 建议: '建议一转', 大区: '青茅山 · 山寨竹林', 类型: '危险地格', 普通怪: ['野猪'], 首领: '野猪王' };
  if (!M['野猪']) M['野猪'] = { 名称: '野猪', 转数: 1, 阶级: '普通', 点位: '竹林', 显示名: '一转·普通 野猪', HP: 300, 攻: 40, 减伤: 0, 速: 8 };
  if (!M['野猪王']) M['野猪王'] = { 名称: '野猪王', 转数: 1, 阶级: '首领', 点位: '竹林', 显示名: '一转·首领 野猪王', HP: 500, 攻: 60, 减伤: 0, 速: 12 };
  const st = G.统计 || (G.统计 = {});
  st.怪数 = Object.keys(M).length; st.点位数 = Object.keys(P).length;
  const zs = {}, js = {};
  for (const m of Object.values(M)) { zs[m.转数] = (zs[m.转数] || 0) + 1; js[m.阶级] = (js[m.阶级] || 0) + 1; }
  st.按转数 = zs; st.按阶级 = js;
  console.log('[' + tag + '] 野怪分级 → 怪数', st.怪数, '点位数', st.点位数, '按转数', JSON.stringify(zs), '按阶级', JSON.stringify(js));
  return G;
}

/* 本地版（含别窗 01:43 新系统字段，保留原样，只叠加本轮两项） */
{
  const rel = '野怪分级.json';
  const p = path.join(ROOT, rel);
  const b = path.join(BAK, rel.replace(/[\\/]/g, '__'));
  if (!fs.existsSync(b)) fs.copyFileSync(p, b);
  let s = fs.readFileSync(p, 'utf8');
  const G = patchGrade(JSON.parse(s.replace(/^\uFEFF/, '')), '本地');
  s = JSON.stringify(G, null, 2) + '\n';
  fs.writeFileSync(p, s, 'utf8');
  console.log('[本地] 野怪分级.json 残留月兰坡', cnt(s, '月兰坡'), '| 野猪', JSON.stringify(G.怪物['野猪']), '| 野猪王', JSON.stringify(G.怪物['野猪王']));
}

/* ---------- ③ 线上副本：基于 v0.5.58 定版备份做定点替换（不碰别窗半成品） ---------- */
{
  const bEngine = path.join(ROOT, '_定版备份_v0.5.58_20261216', 'engine.js');
  let s = fs.readFileSync(bEngine, 'utf8');
  console.log('[线上副本] 备份 engine.js md5', md5(s).slice(0, 10), '月兰坡', cnt(s, '月兰坡'));
  s = s.split(OLD).join(NEW);
  fs.writeFileSync(path.join(OUT, 'engine.js'), s, 'utf8');
  console.log('[线上副本] engine.js 替换后 残留月兰坡', cnt(s, '月兰坡'), 'md5', md5(s).slice(0, 10), '字节', Buffer.byteLength(s));
}
{
  const b = path.join(ROOT, '_定版备份_v0.5.58_20261216', 'client.html');
  let s = fs.readFileSync(b, 'utf8');
  console.log('[线上副本] 备份 client.html md5', md5(s).slice(0, 10), '月兰坡', cnt(s, '月兰坡'));
  s = s.split(OLD).join(NEW);
  fs.writeFileSync(path.join(OUT, 'client.html'), s, 'utf8');
  console.log('[线上副本] client.html 替换后 残留月兰坡', cnt(s, '月兰坡'), 'md5', md5(s).slice(0, 10), '字节', Buffer.byteLength(s));
}
{
  const b = path.join(ROOT, '_定版备份_v0.5.58_20261216', '野怪分级.json');
  const G = patchGrade(JSON.parse(fs.readFileSync(b, 'utf8').replace(/^\uFEFF/, '')), '线上副本');
  const s = JSON.stringify(G, null, 2) + '\n';
  fs.writeFileSync(path.join(OUT, '野怪分级.json'), s, 'utf8');
  console.log('[线上副本] 野怪分级.json 残留月兰坡', cnt(s, '月兰坡'), 'md5', md5(s).slice(0, 10), '字节', Buffer.byteLength(s), '| 月兰花海点位', JSON.stringify(G.点位[NEW]), '| 竹林', JSON.stringify(G.点位['竹林']));
}