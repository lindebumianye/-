// 修补 O：回元类（zy）按新真元池配平 —— 一次回约 1/3 池
//   4转 2550 → 12000（37045 的 32%）  5转 8500 → 50000（155585 的 32%）
// 用法：node tools\_修补O_回元配平.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补O_20261214');
const MAP = { 4: { old: 2550, now: 12000 }, 5: { old: 8500, now: 50000 } };

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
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
const fmt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

function tune(g, stat) {
  const z = Number(g['转数']) || 0;
  const m = MAP[z]; if (!m) return;
  for (const e of (g.effects || [])) {
    if (e && e.type === 'zy' && Number(e.value) === m.old) {
      e.value = m.now;
      if (typeof e.raw === 'string') e.raw = e.raw.replace(/[\d,]+/, fmt(m.now));
      stat.n = (stat.n || 0) + 1;
    }
  }
}

for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const stat = {};
  for (const nm in doc['蛊虫']) if (doc['蛊虫'][nm] && typeof doc['蛊虫'][nm] === 'object') tune(doc['蛊虫'][nm], stat);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 改 ' + (stat.n || 0) + ' 条');
}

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
  const stat = {};
  for (const nm in obj) if (obj[nm] && typeof obj[nm] === 'object') tune(obj[nm], stat);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + (stat.n || 0) + ' 条');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));