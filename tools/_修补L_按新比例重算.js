// 图鉴修补 L：按用户 2026-12-14 修正后的比例重算
//   真元池（五成）：500 / 2000 / 8000 / 32000 / 128000 / 512000 / 2048000 / 8192000
//   蛊消耗：        36 / 170 / 700 / 2800 / 11200 / 45000 / 180000 / 720000
//   伤害锚点：二转纯伤害蛊一击 = 一转玩家 80% 血（240）；一转蛊打二转玩家 15%（124）
// 用法：node tools\_修补L_按新比例重算.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补L_20261214');

const ZY = { 1: 500, 2: 2100, 3: 8820, 4: 37044, 5: 155585, 6: 653457, 7: 2744520, 8: 11526984 };
const C = { 1: 36, 2: 170, 3: 700, 4: 2800, 5: 11200, 6: 45000, 7: 180000, 8: 720000 };

const ENGINES = ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js'];
const BATTLES = ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json'];
const CODEX = ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json'];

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
// 一转伤害按 ×2.48 放大，就近取整到 2 的倍数；二转伤害统一 240
const D1 = { 40: 100, 50: 124, 55: 136, 60: 150, 70: 174 };
const D2 = 240;
function newDmg(z, v) {
  if (z === 1) return D1[v] != null ? D1[v] : Math.round(v * 2.48);
  if (z === 2) return D2;
  return v;
}

function tuneOne(g, stat) {
  const z = Number(g['转数']) || 0;
  if (!C[z]) return;
  const selfCost = (g.effects || []).some(q => q && q.type === 'consume' && /使用后消耗自身/.test(q.raw || ''));
  if (selfCost) { g['真元'] = 0; return; }
  g['真元'] = C[z];
  for (const e of (g.effects || [])) {
    if (e && e.type === 'damage' && Number.isFinite(Number(e.value))) {
      const old = Number(e.value), nv = newDmg(z, old);
      if (nv !== old) { e.value = nv; stat.dmg = (stat.dmg || 0) + 1; }
    }
  }
  stat.turn[z] = (stat.turn[z] || 0) + 1;
}

// ① 战斗表
for (const f of BATTLES) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) { console.log('缺 ' + f); continue; }
  const doc = readJSON(file); const g = doc['蛊虫'];
  const stat = { turn: {}, dmg: 0 };
  for (const nm in g) if (g[nm] && typeof g[nm] === 'object') tuneOne(g[nm], stat);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 伤害改动 ' + stat.dmg + ' / 分布 ' + JSON.stringify(stat.turn));
}

// ② engine 内置 GU_BATTLE
for (const f of ENGINES) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f + ' 无 GU_BATTLE'); continue; }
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
  const stat = { turn: {}, dmg: 0 };
  for (const nm in obj) if (obj[nm] && typeof obj[nm] === 'object') tuneOne(obj[nm], stat);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 伤害改动 ' + stat.dmg);
}

// ③ 图鉴：真元 + 说明
function note(z) {
  const n = ZY[z] / C[z];
  return '本转 ' + C[z] + ' 点 · 满真元可放约 ' + Math.floor(n) + ' 次';
}
function fixCodex(arr) {
  let n = 0;
  for (const x of arr) {
    const z = Number(x['转数']) || 0;
    if (!C[z]) continue;
    const st = x['状态'] || '';
    if (!/战斗/.test(st)) { x['真元'] = 0; x['真元说明'] = '非战斗向，不消耗真元'; n++; continue; }
    x['真元'] = C[z];
    x['真元说明'] = note(z);
    n++;
  }
  return n;
}
for (const f of CODEX) {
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

console.log('\n新真元池（五成）：' + JSON.stringify(ZY));
console.log('新蛊消耗：      ' + JSON.stringify(C));
console.log(WRITE ? '已写入。' : '【试运行】加 --write 才落盘');