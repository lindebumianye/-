// 真元空壳补齐：真元=0 的非永久型蛊，按转数标准补齐
//   1转36 / 2转165 / 3转700 / 4转2800 / 5转11200
// 保留真元0：十斤之力蛊、一钧之力蛊、十钧之力蛊（永久加力，消耗的是蛊本身）
// 用法：node tools\_修补Q_真元空壳.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_真元空壳_20261214');

const STD = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200, 6: 50000, 7: 210000, 8: 900000 };
const KEEP0 = new Set(['十斤之力蛊', '一钧之力蛊', '十钧之力蛊']);

function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const log = [];
function fix(obj) {
  let n = 0;
  for (const nm in obj) {
    const g = obj[nm]; if (!g || typeof g !== 'object') continue;
    if (KEEP0.has(nm)) continue;
    const zy = Number(g['真元']);
    if (zy > 0) continue;
    const z = Number(g['转数']) || 0;
    const v = STD[z]; if (!v) continue;
    log.push(nm + ' (' + z + '转) 0 → ' + v);
    g['真元'] = v; n++;
  }
  return n;
}

// ---- 战斗表 ----
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const n = fix(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 补 ' + n + ' 条');
}

// ---- engine（4 份） ----
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f); continue; }
  const block = src.slice(b, e);
  const gs = block.indexOf('{', block.indexOf('gu: {'));
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(block.slice(gs, ge + 1));
  const n = fix(obj);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 补 ' + n + ' 条');
}

// 图鉴部分：图鉴里的真元已由 L/M/N 脚本同步过（39 条真元 0 的是舍利蛊/胎蛊/魂蛊等
// 非战斗蛊，本就不吃真元），此处不再改动图鉴。

console.log('\n清单（去重）：');
[...new Set(log)].forEach(x => console.log('  ' + x));
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));