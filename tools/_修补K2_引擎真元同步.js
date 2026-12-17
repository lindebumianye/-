// 修补 K2：把真元标准同步进 engine.js 内置的 GU_BATTLE.gu
// （运行时读的是引擎内置块，蛊虫战斗表.json 只是旁证；两边必须一致）
// 用法：node tools\_修补K2_引擎真元同步.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补K2_20261214');
const C = { 1: 36, 2: 79, 3: 173, 4: 380, 5: 837, 6: 1841, 7: 4049, 8: 8908 };

const FILES = ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js'];

function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.basename(path.dirname(file)) + '_' + path.basename(file));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

for (const f of FILES) {
  const file = path.join(ROOT, f);
  if (!fs.existsSync(file)) { console.log('缺 ' + f); continue; }
  let src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f + ' 找不到 GU_BATTLE 块'); continue; }
  const block = src.slice(b, e);
  const gk = block.indexOf('gu: {');
  const gs = block.indexOf('{', gk);
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(block.slice(gs, ge + 1));
  let changed = 0, zeroed = 0;
  const byTurn = {};
  for (const nm in obj) {
    const g = obj[nm]; if (!g || typeof g !== 'object') continue;
    const z = Number(g['转数']) || 0;
    if (!C[z]) continue;
    const selfCost = (g.effects || []).some(q => q && q.type === 'consume' && /使用后消耗自身/.test(q.raw || ''));
    const old = g['真元'];
    if (selfCost) { g['真元'] = 0; if (old !== 0) zeroed++; continue; }
    g['真元'] = C[z];
    if (old !== C[z]) changed++;
    byTurn[z] = (byTurn[z] || 0) + 1;
  }
  backup(file);
  if (WRITE) {
    src = src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e);
    fs.writeFileSync(file, src, 'utf8');
  }
  console.log('  ' + f.padEnd(44) + ' 改动 ' + changed + ' / 消耗类归零 ' + zeroed + ' / 分布 ' + JSON.stringify(byTurn));
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));