/* 查硬编码.js —— v0.4.5 调参分层护栏（只读扫描，不改文件）
 *
 * 用途：把「高频调参数值」的字面量扫出来，确认它们只出现在允许的位置：
 *   - 调参.json（主表）
 *   - engine.js 的 TUNING 生成块（扫描前先剔除该块）
 *   - 白名单 tools/硬编码白名单.json 里登记的例外（base 区旧 fallback 等）
 *
 * 规则分两级：
 *   level 'hard'：必须 0 命中，否则退出码 1（契约 HARD 之外的二次兜底）
 *   level 'soft'：只在报告里列出，供人工判断是否后续搬进调参表
 *
 * 用法：node tools/查硬编码.js          报告命中，hard 级非白名单命中时退出码 1
 *       node tools/查硬编码.js --report  额外打印规则明细
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const WB = path.join(__dirname, '..');

const RULES = [
  { level: 'hard', name: '真元曲线数组', re: /\[\s*0\s*,\s*45\s*,\s*180\s*,\s*720\s*,\s*2880\s*,\s*11520\s*\]/ },
  { level: 'hard', name: '炼蛊失败概率三件套 0.30/0.60/0.10', re: /0\.30,\s*0\.60,\s*0\.10/ },
  { level: 'hard', name: '召唤位血系数硬编码 0.5', re: /\|\|\s*100\)\s*\*\s*0\.5/ },
  { level: 'hard', name: '召唤位攻系数硬编码 0.6', re: /\|\|\s*10\)\s*\*\s*0\.6/ },
  { level: 'soft', name: '虚弱系数 0.85 残留', re: /0\.85/ },
  { level: 'soft', name: '闪避/潮湿等 0.30·0.05 残留', re: /0\.30|0\.05\s*\*/ }
];

const TARGETS = [
  'runtime/engine.js',
  'engine.js',
  'app/src/main/assets/engine.js',
  'runtime/android/app/src/main/assets/engine.js',
  'server/index.js',
  'runtime/server/index.js',
  'styles/base/client.html',
  'runtime/server/client.html',
  'runtime/android/app/src/main/assets/client.html',
  'app/src/main/assets/client.html',
  'server/client.html',
  'runtime/青茅山.html'
];

const WL_PATH = path.join(WB, 'tools', '硬编码白名单.json');
let whitelist = { files: [], notes: [] };
if (fs.existsSync(WL_PATH)) whitelist = JSON.parse(fs.readFileSync(WL_PATH, 'utf8'));

function stripTuningBlock(src) {
  const b = src.indexOf('/* === TUNING_BEGIN');
  const e = src.indexOf('/* === TUNING_END === */');
  if (b < 0 || e < 0) return src;
  return src.slice(0, b) + src.slice(e + '/* === TUNING_END === */'.length);
}

function scanFile(rel) {
  const abs = path.join(WB, rel);
  if (!fs.existsSync(abs)) return [];
  let src = fs.readFileSync(abs, 'utf8');
  if (rel.endsWith('engine.js')) src = stripTuningBlock(src);
  const lines = src.split(/\r?\n/);
  const hits = [];
  lines.forEach((line, i) => {
    for (const r of RULES) {
      if (r.re.test(line)) hits.push({ file: rel, line: i + 1, rule: r.name, level: r.level, text: line.trim().slice(0, 100) });
    }
  });
  return hits;
}

let all = [];
for (const t of TARGETS) all = all.concat(scanFile(t));

const wlHit = [], fresh = [];
for (const h of all) {
  const ok = (whitelist.files || []).some(w =>
    (w.file === h.file || h.file.endsWith(w.file) || h.file.startsWith(w.file)) && (!w.rule || w.rule === h.rule));
  (ok ? wlHit : fresh).push(h);
}
const hardFresh = fresh.filter(h => h.level === 'hard');

console.log('=== 硬编码扫描：规则 %d 条 / 命中 %d（白名单 %d，待处理 %d，其中 hard %d）===',
  RULES.length, all.length, wlHit.length, fresh.length, hardFresh.length);
for (const h of fresh) console.log('  待处理[%s] %s:%d  [%s]  %s', h.level, h.file, h.line, h.rule, h.text);
for (const h of wlHit) console.log('  白名单   %s:%d  [%s]', h.file, h.line, h.rule);

if (process.argv.includes('--report')) {
  console.log('\n规则清单：');
  for (const r of RULES) console.log('  - [%s] %s', r.level, r.name);
}
process.exit(hardFresh.length ? 1 : 0);
