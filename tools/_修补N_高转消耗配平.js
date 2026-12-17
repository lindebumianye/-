// 修补 N：6/7/8 转消耗配平到「本转约 13 次」
//   6转 653457/50000=13.1  7转 2744516/210000=13.1  8转 11526967/900000=12.8
// 用法：node tools\_修补N_高转消耗配平.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补N_20261214');
const MAP = { 6: { old: 45000, now: 50000 }, 7: { old: 180000, now: 210000 }, 8: { old: 720000, now: 900000 } };
const ZY = { 1: 500, 2: 2100, 3: 8820, 4: 37045, 5: 155585, 6: 653457, 7: 2744516, 8: 11526967 };
const C = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200, 6: 50000, 7: 210000, 8: 900000 };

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

for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm]; const z = Number(g && g['转数']);
    if (MAP[z] && g['真元'] === MAP[z].old) { g['真元'] = MAP[z].now; n++; }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 改 ' + n + ' 条');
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
  let n = 0;
  for (const nm in obj) {
    const g = obj[nm]; const z = Number(g && g['转数']);
    if (MAP[z] && g['真元'] === MAP[z].old) { g['真元'] = MAP[z].now; n++; }
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}

// TUNING 曲线 6/7/8 位
{
  const NEW = [0, 36, 165, 700, 2800, 11200, 50000, 210000, 900000];
  const rep = '"曲线": [\n      0,\n      36,\n      165,\n      700,\n      2800,\n      11200,\n      50000,\n      210000,\n      900000\n    ]';
  const pat = /"曲线":\s*\[\s*0,\s*36,\s*165,\s*700,\s*2800,\s*11200,\s*\d+,\s*\d+,\s*\d+\s*\]/;
  for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
    const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
    let s = fs.readFileSync(file, 'utf8');
    if (!pat.test(s)) { console.log('  ' + f + ' 曲线未命中'); continue; }
    backup(file);
    if (WRITE) fs.writeFileSync(file, s.replace(pat, rep), 'utf8');
    console.log('  ' + f.padEnd(44) + ' 曲线 → ' + JSON.stringify(NEW));
  }
  for (const f of ['调参.json', 'runtime\\调参.json', 'server\\调参.json', 'runtime\\server\\调参.json']) {
    const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
    const doc = readJSON(file); doc['真元']['曲线'] = NEW;
    backup(file); saveJSON(file, doc);
    console.log('  ' + f.padEnd(30) + ' 曲线同步');
  }
}

// 图鉴真元说明
function note(z) { return '本转 ' + C[z] + ' 点 · 满真元可放约 ' + Math.floor(ZY[z] / C[z]) + ' 次'; }
function fixCodex(arr) {
  let n = 0;
  for (const x of arr) {
    const z = Number(x['转数']) || 0;
    if (!C[z]) continue;
    if (!/战斗/.test(x['状态'] || '')) continue;
    x['真元'] = C[z]; x['真元说明'] = note(z); n++;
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