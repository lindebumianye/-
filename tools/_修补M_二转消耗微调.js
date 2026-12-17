// 修补 M：把二转蛊消耗从 170 微调到 165
// 原因：500/170=2.94 只有 2 次，要 3 次得 ≤166；2100/165=12.7 仍是 12 次，两头都满足
// 用法：node tools\_修补M_二转消耗微调.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补M_20261214');
const OLD = 170, NEW = 165;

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

// ① 战斗表
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (g && Number(g['转数']) === 2 && g['真元'] === OLD) { g['真元'] = NEW; n++; }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 改 ' + n + ' 条');
}

// ② engine 内置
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
  let n = 0;
  for (const nm in obj) {
    const g = obj[nm];
    if (g && Number(g['转数']) === 2 && g['真元'] === OLD) { g['真元'] = NEW; n++; }
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}

// ③ TUNING 曲线 + 调参.json
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const needle = '      0,\n      36,\n      170,\n      700,';
  if (src.indexOf(needle) < 0) { console.log('  ' + f + ' 曲线未命中'); continue; }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.replace(needle, '      0,\n      36,\n      165,\n      700,'), 'utf8');
  console.log('  ' + f.padEnd(44) + ' TUNING 曲线 170 → 165');
}
for (const f of ['调参.json', 'runtime\\调参.json', 'server\\调参.json', 'runtime\\server\\调参.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  if (!doc['真元'] || !Array.isArray(doc['真元']['曲线'])) { console.log('  ' + f + ' 无真元曲线'); continue; }
  doc['真元']['曲线'][2] = 165;
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 曲线 ' + JSON.stringify(doc['真元']['曲线']));
}

// ④ 图鉴真元与说明
function note(z) {
  const ZY = { 1: 500, 2: 2100, 3: 8820, 4: 37045, 5: 155585, 6: 653457, 7: 2744516, 8: 11526967 };
  const C = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200, 6: 45000, 7: 180000, 8: 720000 };
  return '本转 ' + C[z] + ' 点 · 满真元可放约 ' + Math.floor(ZY[z] / C[z]) + ' 次';
}
function fixCodex(arr) {
  let n = 0;
  for (const x of arr) {
    const z = Number(x['转数']) || 0;
    if (![1, 2, 3, 4, 5, 6, 7, 8].includes(z)) continue;
    if (!/战斗/.test(x['状态'] || '')) continue;
    x['真元'] = z === 2 ? 165 : x['真元'];
    x['真元说明'] = note(z);
    n++;
  }
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 同步 ' + n + ' 条');
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
    if (i > 0) {
      const gs = src.indexOf('{', i);
      let d = 0, ge = -1;
      for (let k = gs; k < src.length; k++) {
        const c = src[k];
        if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
      }
      const doc = JSON.parse(src.slice(gs, ge + 1));
      const n = fixCodex(doc['蛊虫']);
      backup(file);
      if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
      console.log('  runtime\\修订图鉴数据.js'.padEnd(30) + ' 同步 ' + n + ' 条');
    }
  }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));